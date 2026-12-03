
import {
  requireMailAdmin,
  downloadMailAttachment,
  getMailAttachments
} from "@/lib/sondi-zoho-mail";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await requireMailAdmin()))
    return new Response(null,{status:403});

  const q = new URL(request.url).searchParams;
  const folder = q.get("folder") ?? "";
  const message = q.get("message") ?? "";
  const id = q.get("id") ?? "";

  if(![folder,message,id].every(v=>/^\d{1,40}$/.test(v)))
    return new Response(null,{status:400});

  try {
    const data = await getMailAttachments(folder,message);
    const item = (data?.attachments ?? []).find(
      (a:any)=>String(a.attachmentId)===id
    );

    if(!item)
      return new Response(null,{status:404});

    const response = await downloadMailAttachment(
      folder,message,id
    );

    const name = String(item.attachmentName ?? "attachment")
      .replace(/[\r\n]/g,"")
      .slice(0,200);

    return new Response(response.body,{
      headers:{
        "Content-Type":"application/octet-stream",
        "Content-Disposition":
          "attachment; filename*=UTF-8''"+
          encodeURIComponent(name).replace(/['()*]/g,
            c=>"%"+c.charCodeAt(0).toString(16)),
        "Cache-Control":"private, no-store",
        "X-Content-Type-Options":"nosniff",
        "Cross-Origin-Resource-Policy":"same-origin",
        "Content-Security-Policy":"default-src 'none'; sandbox",
        "X-Robots-Tag":"noindex"
      }
    });
  } catch {
    return new Response(null,{
      status:502,
      headers:{"Cache-Control":"no-store"}
    });
  }
}
