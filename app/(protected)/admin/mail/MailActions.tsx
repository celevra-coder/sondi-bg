"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

export default function MailActions({
  messageId,
  folderId
}: {
  messageId: string;
  folderId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const lock = useRef(false);

  const actions = [
    ["read", "Прочетено"],
    ["unread", "Непрочетено"],
    ["archive", "Архивирай"],
    ["unarchive", "Възстанови от архив"],
    ["trash", "В кошчето"]
  ];

  async function apply(action: string) {
    if (lock.current) return;

    if (action === "trash" &&
      !window.confirm("Преместване на писмото в кошчето?")) {
      return;
    }

    lock.current = true;
    setBusy(true);
    setNotice("");

    try {
      const response = await fetch("/api/admin/mail/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, action })
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error("FAILED");
      }

      setNotice("Промяната е запазена.");

      if (action === "trash" || action === "archive") {
        router.replace("/admin/mail?folder=" +
          encodeURIComponent(folderId));
      } else {
        router.refresh();
      }

    } catch {
      setNotice("Действието не е потвърдено. Обнови пощата.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="my-4 border-y border-[#d9e7e9] py-3">
      <div className="flex flex-wrap gap-2">
        {actions.map(([value, label]) => (
          <button
            key={value}
            type="button"
            disabled={busy}
            onClick={() => void apply(value)}
            className={"rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40 " +
              (value === "trash"
                ? "border-red-200 text-red-700"
                : "border-[#cbdedf] text-[#177f98]")}
          >
            {label}
          </button>
        ))}
      </div>
      {notice && (
        <p role="status" className="mt-2 text-xs">
          {notice}
        </p>
      )}
    </div>
  );
}