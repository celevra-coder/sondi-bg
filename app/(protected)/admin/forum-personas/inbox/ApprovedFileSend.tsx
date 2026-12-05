"use client";

import { useRef, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import {
  editorialInboxAction
} from "./actions";

type PreparedFile = {
  id: string;
  name: string;
};

const extensions = [
  "pdf", "doc", "docx",
  "xls", "xlsx", "txt",
  "csv", "dat", "kml",
  "kmz", "gpx", "geojson"
];

export default function ApprovedFileSend({
  draftId,
  conversationId
}: {
  draftId: string;
  conversationId: string;
}) {

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [files, setFiles] =
    useState<PreparedFile[]>([]);

  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);
  const prepared = useRef<PreparedFile[]>([]);

  function update(next: PreparedFile[]) {
    prepared.current = next;
    setFiles(next);
  }

  async function removePending(id: string) {

    const response = await fetch(
      "/api/forum/editorial-files/" +
        encodeURIComponent(id),
      {
        method: "DELETE",
        credentials: "same-origin"
      }
    );

    if (
      !response.ok &&
      response.status !== 404
    ) throw new Error(
      "Файлът не може да бъде премахнат."
    );
  }

  async function json(
    response: Response
  ) {

    const data =
      await response.json().catch(() => null);

    if (!response.ok || data?.ok !== true) {

      throw new Error(
        data?.error ||
        "Файлът не може да бъде обработен."
      );
    }

    return data;
  }

  async function uploadFile(file: File) {

    let pendingId: string | null = null;

    try {

      if (
        ["image/jpeg","image/png","image/webp"]
          .includes(file.type)
      ) {

        if (
          file.size < 1 ||
          file.size > 20 * 1024 * 1024
        ) throw new Error(
          "Избери снимка до 20 MB."
        );

        let source = file;

        if (file.size > 3 * 1024 * 1024) {

          const bitmap = await createImageBitmap(file);

          try {

            const canvas =
              document.createElement("canvas");

            const scale = Math.min(
              1,
              1800 / Math.max(
                bitmap.width,
                bitmap.height
              )
            );

            canvas.width = Math.max(
              1,
              Math.round(bitmap.width * scale)
            );

            canvas.height = Math.max(
              1,
              Math.round(bitmap.height * scale)
            );

            const context = canvas.getContext("2d");

            if (!context) {
              throw new Error(
                "Снимката не може да бъде обработена."
              );
            }

            context.drawImage(
              bitmap, 0, 0,
              canvas.width, canvas.height
            );

            const blob = await new Promise<Blob | null>(
              resolve => canvas.toBlob(
                resolve, "image/webp", 0.72
              )
            );

            if (
              !blob ||
              blob.size > 3 * 1024 * 1024
            ) throw new Error(
              "Снимката е прекалено голяма."
            );

            source = new File(
              [blob],
              "photo.webp",
              { type: "image/webp" }
            );

          } finally {
            bitmap.close();
          }
        }

        const form = new FormData();

        form.set(
          "conversation_id",
          conversationId
        );

        form.set("file", source);

        const uploaded = await json(
          await fetch(
            "/api/forum/editorial-files",
            {
              method: "POST",
              credentials: "same-origin",
              body: form
            }
          )
        );

        return {
          id: String(uploaded.attachment_id),
          name: file.name
        };
      }

      const extension =
        file.name.split(".").pop()?.toLowerCase() ?? "";

      if (
        !extensions.includes(extension) ||
        file.size < 1 ||
        file.size > 20 * 1024 * 1024
      ) throw new Error(
        "Неподдържан документ или размер над 20 MB."
      );

      const reservation = await json(
        await fetch(
          "/api/forum/editorial-files",
          {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              action: "reserve",
              conversation_id: conversationId,
              filename: file.name,
              file_size: file.size
            })
          }
        )
      );

      pendingId = String(
        reservation.attachment_id
      );

      const uploaded = await supabase.storage
        .from("forum-editorial-documents")
        .uploadToSignedUrl(
          reservation.storage_path,
          reservation.upload_token,
          new Blob(
            [file],
            { type: "application/octet-stream" }
          ),
          {
            contentType: "application/octet-stream",
            upsert: false
          }
        );

      if (uploaded.error) {
        throw new Error(
          "Документът не може да бъде качен."
        );
      }

      await json(
        await fetch(
          "/api/forum/editorial-files",
          {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              action: "complete",
              attachment_id: pendingId
            })
          }
        )
      );

      return {
        id: pendingId,
        name: file.name
      };

    } catch (failure) {

      if (pendingId) {
        await removePending(pendingId)
          .catch(() => undefined);
      }

      throw failure;
    }
  }

  async function add(selected: File[]) {

    if (lock.current || sending) return;

    if (
      prepared.current.length + selected.length > 4
    ) {
      setError("Максимум 4 прикачени файла.");
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");
    setConfirmed(false);

    try {

      for (const file of selected) {

        const uploaded = await uploadFile(file);

        update([
          ...prepared.current,
          uploaded
        ]);
      }

    } catch (failure) {

      setError(
        failure instanceof Error
          ? failure.message
          : "Качването е неуспешно."
      );

    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function remove(id: string) {

    if (lock.current || sending) return;

    lock.current = true;
    setBusy(true);
    setError("");
    setConfirmed(false);

    try {

      await removePending(id);

      update(
        prepared.current.filter(
          item => item.id !== id
        )
      );

    } catch {

      setError(
        "Файлът не може да бъде премахнат."
      );

    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (

    <form
      action={editorialInboxAction}
      data-clarity-mask="true"
      className="mt-3 grid gap-3 rounded-xl border border-[#d9e7e9] p-3"
      onSubmit={event => {

        if (
          lock.current ||
          busy ||
          sending ||
          !confirmed
        ) {
          event.preventDefault();
          return;
        }

        setSending(true);
      }}
    >

      <input
        type="hidden"
        name="operation"
        value="send"
      />

      <input
        type="hidden"
        name="id"
        value={draftId}
      />

      <input
        type="hidden"
        name="conversation_id"
        value={conversationId}
      />

      {files.map(file => (

        <div
          key={file.id}
          className="flex items-center justify-between gap-2 rounded-lg bg-[#edf5f6] p-2 text-sm"
        >

          <input
            type="hidden"
            name="attachment_id"
            value={file.id}
          />

          <span className="min-w-0 truncate">
            {file.name}
          </span>

          <button
            type="button"
            disabled={busy || sending}
            onClick={() => void remove(file.id)}
            className="shrink-0 rounded px-2 text-red-700"
          >
            Премахни
          </button>

        </div>
      ))}

      <label className="text-sm font-bold text-[#14596a]">

        Прикачи снимки или документи

        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.dat,.kml,.kmz,.gpx,.geojson"
          disabled={
            busy || sending || files.length >= 4
          }
          onChange={event => {

            const selected = Array.from(
              event.currentTarget.files ?? []
            );

            event.currentTarget.value = "";

            if (selected.length) {
              void add(selected);
            }
          }}
          className="mt-2 block w-full text-sm"
        />

      </label>

      <p className="text-xs text-[#60757b]">
        {files.length}/4 файла · до 20 MB на документ
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <label className="flex items-center gap-2 text-sm">

        <input
          type="checkbox"
          name="confirmed"
          value="1"
          checked={confirmed}
          disabled={busy || sending}
          onChange={event =>
            setConfirmed(event.target.checked)
          }
          required
        />

        Потвърждавам изпращането

      </label>

      <button
        type="submit"
        disabled={
          busy || sending || !confirmed
        }
        className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
      >

        {busy
          ? "Обработка на файловете..."
          : sending
            ? "Изпращане..."
            : "Изпрати одобрения отговор"}

      </button>

    </form>
  );
}