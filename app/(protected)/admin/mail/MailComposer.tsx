"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

export default function MailComposer({
  recipient = "",
  subject = "",
  replyTo,
  forward = false,
  initialBody = ""
}: {
  recipient?: string;
  subject?: string;
  replyTo?: string;
  forward?: boolean;
  initialBody?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(recipient);
  const [title, setTitle] = useState(subject);
  const [body, setBody] = useState(initialBody);
  const [files,setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);

  async function send() {
    if (lock.current || uncertain) return;
    if (!window.confirm("Да изпратим ли писмото до " + to + "?")) return;

    if(files.length>5 ||
      files.reduce((n,f)=>n+f.size,0)>3000000) {
      setNotice("Максимум 5 файла, общо до 3 MB.");
      return;
    }

    lock.current = true;
    setBusy(true);
    setNotice("");

    try {
      const form = new FormData();
      form.set("to",to);
      form.set("subject",title);
      form.set("content",body);

      if(replyTo) form.set("replyTo",replyTo);

      files.forEach(f=>form.append("files",f));

      const response = await fetch("/api/admin/mail/send", {
        method:"POST",
        body:form
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        if (response.status >= 500) setUncertain(true);
        setNotice(result.error || "Писмото не е потвърдено.");
        return;
      }

      setBody("");
      setFiles([]);
      setOpen(false);
      setNotice("Писмото е изпратено.");
      router.refresh();

    } catch {
      setUncertain(true);
      setNotice("Провери папка Изпратени преди нов опит.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl bg-[#177f98] px-4 py-3
          text-sm font-bold text-white"
      >
        {forward ? "Препрати" : replyTo ? "Отговори" : "+ Нов имейл"}
      </button>

      {notice && !open && (
        <p role="status" className="mt-2 text-sm text-[#177f98]">
          {notice}
        </p>
      )}

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center
          justify-center bg-black/40 p-3">

          <form
            onSubmit={e => {
              e.preventDefault();
              void send();
            }}
            className="w-full max-w-2xl rounded-2xl bg-white
              p-5 text-[#14596a] shadow-xl"
          >
            <div className="mb-4 flex justify-between">
              <h2 className="text-xl font-bold">
                {forward ? "Препращане" : replyTo ? "Отговор на писмо" : "Нов имейл"}
              </h2>
              <button type="button" disabled={busy}
                onClick={() => {
                  if (!body.trim() || window.confirm(
                    "Да затворим ли незавършеното писмо?"
                  )) setOpen(false);
                }}>
                Затвори
              </button>
            </div>

            <p className="mb-3 text-sm">От: info@sondi.bg</p>

            <input type="email" required maxLength={254}
              disabled={busy || uncertain}
              value={to} onChange={e => setTo(e.target.value)}
              placeholder="До:"
              className="mb-3 w-full rounded-lg border p-3"
            />

            <input required maxLength={250}
              disabled={busy || uncertain}
              value={title} onChange={e => setTitle(e.target.value)}
              placeholder="Тема"
              className="mb-3 w-full rounded-lg border p-3"
            />

            <textarea required maxLength={100000}
              disabled={busy || uncertain}
              value={body} onChange={e => setBody(e.target.value)}
              placeholder="Напиши съобщението..."
              rows={10}
              className="w-full rounded-lg border p-3"
            />

            <label className="mt-3 block text-sm font-bold">
              Прикачени файлове
              <input
                type="file"
                multiple
                disabled={busy || uncertain}
                onChange={e=>setFiles(Array.from(e.target.files ?? []))}
                className="mt-2 block w-full text-sm"
              />
            </label>

            <p className="mt-1 text-xs text-gray-500">
              До 5 файла, общо до 3 MB.
            </p>

            {files.map((f,i)=>(
              <div key={i} className="mt-1 break-all text-xs">
                {f.name} ({Math.ceil(f.size/1024)} KB)
              </div>
            ))}

            {forward && (
              <p className="mt-2 text-xs text-gray-500">
                Оригиналният текст е включен. При нужда добави
                приложенията от оригиналното писмо ръчно.
              </p>
            )}

            {notice && (
              <p role="status" className="mt-2 text-sm">
                {notice}
              </p>
            )}

            <button type="submit" disabled={busy || uncertain}
              className="mt-4 rounded-xl bg-[#177f98] px-6 py-3
                font-bold text-white disabled:opacity-40">
              {busy ? "Изпращане..." : "Изпрати"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}