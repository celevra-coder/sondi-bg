import MailActions from "./MailActions";
import SondiAdminNavigation from "@/components/SondiAdminNavigation";
import MailComposer from "./MailComposer";
import MailRefresh from "./MailRefresh";
import Link from "next/link";
import { notFound } from "next/navigation";
import sanitizeHtml from "sanitize-html";
import {
  requireMailAdmin,
  getMailFolders,
  getMailMessages,
  getMailContent,
  getMailAttachments,
  searchMail
} from "@/lib/sondi-zoho-mail";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Електронна поща | SONDI.BG",
  robots: { index: false, follow: false }
};

type Folder = {
  folderId: string;
  folderName: string;
  folderType?: string;
  unreadCount?: string | number;
};

type Message = {
  messageId: string;
  folderId: string;
  subject?: string;
  sender?: string;
  fromAddress?: string;
  toAddress?: string;
  summary?: string;
  receivedTime?: string;
  receivedtime?: string;
  status?: string;
  hasAttachment?: string;
};

const labels: Record<string, string> = {
  inbox: "Входящи",
  sent: "Изпратени",
  drafts: "Чернови",
  trash: "Кошче",
  spam: "Спам",
  archive: "Архив",
  outbox: "Изходящи"
};

const idValid = (v: string) => /^\d{1,40}$/.test(v);

function plain(value: unknown) {
  return sanitizeHtml(String(value ?? ""), {
    allowedTags: [],
    allowedAttributes: {}
  });
}

function date(value?: string) {
  const d = new Date(Number(value));
  return Number.isFinite(d.getTime())
    ? d.toLocaleString("bg-BG", {
        timeZone: "Europe/Sofia"
      })
    : "";
}

export default async function MailPage({
  searchParams
}: {
  searchParams: Promise<{
    folder?: string;
    message?: string;
    page?: string;
    q?: string;
  }>;
}) {
  if (!(await requireMailAdmin())) notFound();

  const q = await searchParams;
  const page = Math.min(10000,
    Math.max(1, Math.floor(Number(q.page)) || 1));

  const search = typeof q.q === "string"
    ? q.q.trim().slice(0,200) : "";

  let attachments: {
    attachmentId:string;
    attachmentName:string;
    attachmentSize?:number;
  }[] = [];

  let attachmentError = false;
  let folders: Folder[] = [];
  let messages: Message[] = [];
  let selected: Message | undefined;
  let content = "";
  let error = false;

  let folder = typeof q.folder === "string" &&
    idValid(q.folder) ? q.folder : "";

  try {
    const data = await getMailFolders();
    folders = Array.isArray(data)
      ? data.map(f=>({...f,folderId:String(f.folderId)}))
      : [];

    if (!folders.some(f => f.folderId === folder)) {
      folder = folders.find(f =>
        String(f.folderType ?? f.folderName)
          .toLowerCase() === "inbox"
      )?.folderId ?? folders[0]?.folderId ?? "";
    }

    if (folder) {
      const rows = search
        ? await searchMail(search,(page-1)*30+1)
        : await getMailMessages(folder,(page-1)*30+1);

      messages = Array.isArray(rows)
        ? rows.map(m=>({
          ...m,
          messageId:String(m.messageId),
          folderId:String(m.folderId)
        }))
        : [];

      selected = messages.find(
        m => m.messageId === q.message
      );

      if (selected) {
        const body = await getMailContent(
          selected.folderId,
          selected.messageId
        );

        content = plain(body?.content ?? "");

        if(Number(selected.hasAttachment)>0 ||
           String(selected.hasAttachment)==="true") {
          try {
            const info = await getMailAttachments(
              selected.folderId,selected.messageId
            );
            attachments = Array.isArray(info?.attachments)
              ? info.attachments.map((a:any)=>({
                ...a, attachmentId:String(a.attachmentId)
              }))
              : [];
          } catch {
            attachmentError = true;
          }
        }
      }
    }
  } catch {
    error = true;
  }

  const base = "/admin/mail?folder=" +
    encodeURIComponent(folder) +
    (search ? "&q="+encodeURIComponent(search) : "");

  const inbox = folders.find(f=>
    String(f.folderType ?? f.folderName).toLowerCase()==="inbox"
  );

  const unread = inbox?.unreadCount;

  return (
    <><SondiAdminNavigation active="mail" /><main data-clarity-mask="true" className="min-h-screen bg-[#eff7f7] p-4 sm:p-8">
      <div className="mx-auto max-w-[1500px]">

        <Link href="/admin"
          className="text-sm font-bold text-[#177f98]">
          ← Административен панел
        </Link>

        <header className="my-5 flex flex-wrap items-center
          justify-between gap-3 rounded-2xl bg-[#14596a]
          p-6 text-white">

          <div>
            <h1 className="text-2xl font-bold">
              Електронна поща
            </h1>
            <p className="mt-1 text-[#d9eef2]">
              info@sondi.bg
              {unread !== undefined && (
                <span className="ml-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#14596a]">
                  {String(unread)} непрочетени във входящи
                </span>
              )}
            </p> <MailRefresh />
          </div>

          <a href={base}
            className="rounded-xl bg-white px-4 py-2
            text-sm font-bold text-[#14596a]">
            Обнови
          </a>
        </header>

        {error && (
          <p role="alert"
            className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">
            Пощата временно не може да бъде заредена.
          </p>
        )}

        <div className="grid gap-3 lg:grid-cols-[200px_minmax(0,1fr)]">

          <aside className="rounded-2xl border
            border-[#d9e7e9] bg-white p-3"> <MailComposer />

            <h2 className="mb-3 p-2 font-bold text-[#14596a]">
              Папки
            </h2>

            <form action="/admin/mail" method="get"
              className="mb-4 grid gap-2">
              <input type="hidden" name="folder" value={folder}/>
              <input name="q" defaultValue={search}
                maxLength={200}
                placeholder="Търси в пощата..."
                className="w-full rounded-lg border p-2 text-sm"/>
              <button className="rounded-lg bg-[#177f98] p-2 text-sm font-bold text-white">
                Търси
              </button>
              {search && (
                <Link prefetch={false}
                  href={"/admin/mail?folder="+folder}
                  className="text-xs text-[#177f98]">
                  Изчисти търсенето
                </Link>
              )}
            </form>

            {folders.map(f => (
              <Link
                prefetch={false}
                key={f.folderId}
                href={"/admin/mail?folder=" +
                  encodeURIComponent(f.folderId)}
                className={"mb-1 block rounded-xl p-3 text-sm " +
                  (folder === f.folderId
                    ? "bg-[#177f98] font-bold text-white"
                    : "text-[#14596a] hover:bg-[#edf7f8]")}
              >
                {labels[String(f.folderType ?? f.folderName)
                  .toLowerCase()] ?? plain(f.folderName)}
                {Number(f.unreadCount)>0 && (
                  <span className="ml-2 font-bold">
                    ({String(f.unreadCount)})
                  </span>
                )}
              </Link>
            ))}

          </aside>

          <div className="grid min-w-0 gap-3 xl:grid-cols-2">

            <section className="min-w-0 rounded-2xl border
              border-[#d9e7e9] bg-white">

              <h2 className="border-b border-[#d9e7e9]
                p-4 font-bold text-[#14596a]">
                Съобщения
              </h2>

              {!messages.length && !error && (
                <p className="p-6 text-sm text-gray-500">
                  Няма съобщения в тази папка.
                </p>
              )}

              {messages.map(m => (
                <Link
                  prefetch={false}
                  key={m.messageId}
                  href={base + "&page=" + page +
                    "&message=" +
                    encodeURIComponent(m.messageId)}
                  className={"block border-b border-[#e4eeee] p-4 " +
                    (selected?.messageId === m.messageId
                      ? "bg-[#dceff2]"
                      : "hover:bg-[#f2f8f8]")}
                >
                  <div className="flex justify-between gap-2">
                    <span className="truncate text-sm font-bold">
                      {plain(m.sender || m.fromAddress)}
                    </span>
                    <span className="shrink-0 text-xs text-gray-500">
                      {date(m.receivedTime ?? m.receivedtime)}
                    </span>
                  </div>

                  <div className="mt-1 break-words font-semibold
                    text-[#14596a]">
                    {m.status==="unread" && (
                      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#177f98]"/>
                    )}
                    {plain(m.subject) || "(Без тема)"}
                  </div>

                  <p className="mt-1 truncate text-sm text-gray-500">
                    {plain(m.summary)}
                  </p>
                </Link>
              ))}

              <nav className="flex justify-between p-4
                text-sm font-bold text-[#177f98]">
                {page > 1
                  ? <Link prefetch={false}
                      href={base + "&page=" + (page - 1)}>
                      ← Предишна
                    </Link>
                  : <span />}
                {messages.length === 30 && (
                  <Link prefetch={false}
                    href={base + "&page=" + (page + 1)}>
                    Следваща →
                  </Link>
                )}
              </nav>

            </section>

            <section className="min-w-0 rounded-2xl border
              border-[#d9e7e9] bg-white p-5">

              {selected ? (
                <>
                  <h2 className="break-words text-xl font-bold
                    text-[#14596a]">
                    {plain(selected.subject) || "(Без тема)"}
                  </h2>

                  <div className="mt-4 grid gap-2 border-b
                    border-[#d9e7e9] pb-4 text-sm">
                    <p><strong>От:</strong>{" "}
                      {plain(selected.fromAddress)}</p>
                    <p><strong>До:</strong>{" "}
                      {plain(selected.toAddress)}</p>
                    <p>{date(selected.receivedTime ?? selected.receivedtime)}</p>
                  </div>

                  <div className="mt-4">
  <MailComposer
    key={selected.messageId}
    recipient={selected.fromAddress ?? ""}
    subject={"Re: " + (selected.subject ?? "")}
    replyTo={selected.messageId}
  />
  <div className="mt-2">
    <MailComposer
      key={"forward-"+selected.messageId}
      forward
      subject={"Fwd: "+(selected.subject ?? "")}
      initialBody={"\n\n--- Препратено писмо ---\nОт: "+
        (selected.fromAddress ?? "")+"\nТема: "+
        (selected.subject ?? "")+"\n\n"+content}
    />
  </div>
</div>
<MailActions
  key={selected.messageId}
  messageId={selected.messageId}
  folderId={selected.folderId}
/>
<div className="mt-5 whitespace-pre-wrap
                    break-words text-sm leading-relaxed">
                    {content}

                    {attachmentError && (
                      <p className="mt-4 text-red-700">
                        Приложенията временно не могат да бъдат заредени.
                      </p>
                    )}

                    {attachments.length>0 && (
                      <section className="mt-6 border-t pt-4">
                        <h3 className="font-bold text-[#14596a]">
                          Прикачени файлове
                        </h3>
                        {attachments.map(f=>(
                          <a
                            key={f.attachmentId}
                            href={"/api/admin/mail/attachment?"+
                              new URLSearchParams({
                                folder:selected.folderId,
                                message:selected.messageId,
                                id:f.attachmentId
                              })}
                            download
                            className="mt-2 block break-all rounded-lg border p-3 font-bold text-[#177f98]"
                          >
                            📎 {f.attachmentName}
                          </a>
                        ))}
                      </section>
                    )}
                  </div>
                </>
              ) : (
                <p className="p-8 text-center text-gray-500">
                  Избери съобщение за преглед.
                </p>
              )}

            </section>

          </div>
        </div>
      </div>
    </main></>
  );
}