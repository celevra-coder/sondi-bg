import "server-only";
import { createClient } from "@/lib/supabase-server";

let token = "";
let expires = 0;
let refreshing: Promise<string> | null = null;

function config(name: string) {
  const value = process.env[name];
  if (!value) throw new Error("MAIL_NOT_CONFIGURED");
  return value;
}

async function refreshToken(): Promise<string> {
  const response = await fetch(
    "https://accounts.zoho.eu/oauth/v2/token",
    {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: config("ZOHO_CLIENT_ID"),
        client_secret: config("ZOHO_CLIENT_SECRET"),
        refresh_token: config("ZOHO_REFRESH_TOKEN")
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    }
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    throw new Error("MAIL_AUTH_FAILED");
  }

  token = data.access_token;
  expires = Date.now() +
    Math.max(0, Number(data.expires_in || 3600) - 120) * 1000;

  return token;
}

async function accessToken(): Promise<string> {
  if (token && Date.now() < expires) return token;

  if (!refreshing) {
    refreshing = refreshToken().finally(() => {
      refreshing = null;
    });
  }

  return refreshing;
}

export async function requireMailAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) return false;

  const permission =
    await supabase.rpc("forum_is_admin");

  return !permission.error && permission.data === true;
}

function numericId(value: string) {
  if (!/^\d{1,40}$/.test(value)) {
    throw new Error("INVALID_MAIL_ID");
  }
  return value;
}

async function mailGet(path: string) {
  if (!(await requireMailAdmin())) {
    throw new Error("MAIL_ACCESS_DENIED");
  }

  const account = numericId(config("ZOHO_ACCOUNT_ID"));
  const url = `https://mail.zoho.eu/api/accounts/${account}${path}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const currentToken = await accessToken();

    const response = await fetch(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${currentToken}`,
        Accept: "application/json"
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    });

    if (response.status === 401 && attempt === 0) {
      if (token === currentToken) expires = 0;
      continue;
    }

    if (!response.ok) {
      throw new Error("MAIL_REQUEST_FAILED");
    }

    const raw = await response.text();
    const result = JSON.parse(
      raw.replace(/("(?:messageId|folderId|attachmentId|accountId|threadId)"\s*:\s*)(\d+)(?=\s*[,}])/g,'$1"$2"')
    );

    if (Number(result.status?.code) !== 200) {
      throw new Error("MAIL_API_FAILED");
    }

    return result.data;
  }

  throw new Error("MAIL_AUTH_FAILED");
}

export async function getMailFolders() {
  return mailGet("/folders");
}

export async function getMailMessages(
  folderId?: string,
  start = 1
) {
  const query = new URLSearchParams({
    start: String(Math.max(1, Math.floor(start) || 1)),
    limit: "30"
  });

  if (folderId) {
    query.set("folderId", numericId(folderId));
  }

  return mailGet("/messages/view?" + query.toString());
}

export async function getMailContent(
  folderId: string,
  messageId: string
) {
  return mailGet(
    `/folders/${numericId(folderId)}/messages/${numericId(messageId)}/content`
  );
}

export async function getMailDetails(
  folderId: string,
  messageId: string
) {
  return mailGet(
    `/folders/${numericId(folderId)}/messages/${numericId(messageId)}/details`
  );
}

export async function getMailAttachments(
  folderId: string,
  messageId: string
) {
  return mailGet(
    `/folders/${numericId(folderId)}/messages/${numericId(messageId)}/attachmentinfo`
  );
}

export async function sendMail(input: {
  to: string;
  subject: string;
  content: string;
  replyTo?: string;
  files?: File[];
}) {
  if (!(await requireMailAdmin())) {
    throw new Error("MAIL_ACCESS_DENIED");
  }

  const to = input.to.trim();
  const subject = input.subject.trim();
  const content = input.content;

  if (
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to) ||
    to.length > 254 ||
    /[\r\n]/.test(subject) ||
    !subject ||
    subject.length > 250 ||
    !content.trim() ||
    content.length > 100000
  ) {
    throw new Error("INVALID_MAIL_INPUT");
  }

  const account = numericId(config("ZOHO_ACCOUNT_ID"));
  const attachments = await uploadMailFiles(input.files ?? []);
  const path = input.replyTo
    ? "/messages/" + numericId(input.replyTo)
    : "/messages";

  const currentToken = await accessToken();

  const response = await fetch(
    `https://mail.zoho.eu/api/accounts/${account}${path}`,
    {
      method: "POST",
      headers: {
        Authorization: `Zoho-oauthtoken ${currentToken}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        fromAddress: "info@sondi.bg",
        toAddress: to,
        subject,
        content,
        mailFormat: "plaintext",
        encoding: "UTF-8",
        ...(attachments.length ? { attachments } : {}),
        ...(input.replyTo ? { action: "reply" } : {})
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000)
    }
  );

  const result = await response.json();

  if (!response.ok || Number(result.status?.code) !== 200) {
    throw new Error("MAIL_SEND_NOT_CONFIRMED");
  }

  return { ok: true };

}

export async function updateMail(
  messageId: string,
  action: string
) {
  if (!(await requireMailAdmin())) {
    throw new Error("MAIL_ACCESS_DENIED");
  }

  const id = numericId(messageId);

  const modes: Record<string, string> = {
    read: "markAsRead",
    unread: "markAsUnread",
    archive: "archiveMails",
    unarchive: "unArchiveMails",
    trash: "moveMessage"
  };

  if (!Object.hasOwn(modes, action)) {
    throw new Error("INVALID_MAIL_ACTION");
  }

  let body = JSON.stringify({
    mode: modes[action]
  }).slice(0, -1) + `,"messageId":[${id}]`;

  if (action === "trash") {
    const folders = await getMailFolders();

    const trash = folders.find((f: {
      folderType?: string;
      folderName?: string;
      folderId: string;
    }) =>
      String(f.folderType ?? f.folderName)
        .toLowerCase() === "trash"
    );

    if (!trash) throw new Error("TRASH_NOT_FOUND");

    body += `,"destfolderId":${numericId(String(trash.folderId))},"isArchive":true`;
  }

  body += "}";

  const account = numericId(config("ZOHO_ACCOUNT_ID"));
  const currentToken = await accessToken();

  const response = await fetch(
    `https://mail.zoho.eu/api/accounts/${account}/updatemessage`,
    {
      method: "PUT",
      headers: {
        Authorization: `Zoho-oauthtoken ${currentToken}`,
        "Content-Type": "application/json"
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    }
  );

  const result = await response.json();

  if (!response.ok || Number(result.status?.code) !== 200) {
    throw new Error("MAIL_UPDATE_FAILED");
  }
}

export async function searchMail(query: string, start = 1) {
  const value = query.trim().slice(0,200);
  if (!value) return [];

  const params = new URLSearchParams({
    searchKey: "entire:" + value,
    start: String(start),
    limit: "30",
    receivedTime: String(Date.now()),
    includeto: "true"
  });

  return mailGet("/messages/search?" + params);
}

export async function downloadMailAttachment(
  folder: string,
  message: string,
  attachment: string
) {
  if (!(await requireMailAdmin()))
    throw new Error("MAIL_ACCESS_DENIED");

  const account = numericId(config("ZOHO_ACCOUNT_ID"));

  const url = "https://mail.zoho.eu/api/accounts/" +
    account + "/folders/" + numericId(folder) +
    "/messages/" + numericId(message) +
    "/attachments/" + numericId(attachment);

  const response = await fetch(url,{
    headers:{
      Authorization:"Zoho-oauthtoken " + await accessToken(),
      Accept:"application/octet-stream"
    },
    redirect:"error",
    cache:"no-store",
    signal:AbortSignal.timeout(30000)
  });

  if(!response.ok || !response.body)
    throw new Error("ATTACHMENT_FAILED");

  return response;
}

async function uploadMailFiles(files: File[]) {
  if (!files.length) return [];

  if (!(await requireMailAdmin()))
    throw new Error("MAIL_ACCESS_DENIED");

  if(files.length > 5 ||
    files.reduce((n,f)=>n+f.size,0)>3000000)
    throw new Error("INVALID_MAIL_INPUT");

  const form = new FormData();

  for(const file of files) {
    if(!file.size || file.name.length>200)
      throw new Error("INVALID_MAIL_INPUT");

    form.append("attach",file,file.name);
  }

  const account = numericId(config("ZOHO_ACCOUNT_ID"));

  const response = await fetch(
    "https://mail.zoho.eu/api/accounts/" +
    account + "/messages/attachments?uploadType=multipart",
    {
      method:"POST",
      headers:{
        Authorization:"Zoho-oauthtoken " + await accessToken()
      },
      body:form,
      redirect:"error",
      cache:"no-store",
      signal:AbortSignal.timeout(30000)
    }
  );

  const result = await response.json();

  if(!response.ok ||
    Number(result.status?.code)!==200 ||
    !Array.isArray(result.data))
    throw new Error("ATTACHMENT_UPLOAD_FAILED");

  if(result.data.length !== files.length)
    throw new Error("ATTACHMENT_UPLOAD_FAILED");

  return result.data.map((a: any)=>{
    if(!a.attachmentName || !a.attachmentPath || !a.storeName)
      throw new Error("ATTACHMENT_UPLOAD_FAILED");

    return {
      attachmentName:a.attachmentName,
      attachmentPath:a.attachmentPath,
      storeName:a.storeName
    };
  });
}
