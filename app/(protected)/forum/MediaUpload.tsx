"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  kind: "avatar" | "topic" | "post";
  targetId?: string;
  existingCount?: number;
};

const MAX_REQUEST_FILE = 3 * 1024 * 1024;
const MAX_ORIGINAL_FILE = 20 * 1024 * 1024;

export async function prepareImage(file: File, avatar: boolean) {
  if (
    file.size < 1 ||
    file.size > MAX_ORIGINAL_FILE
  ) {
    throw new Error("Снимката трябва да бъде до 20 MB.");
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Изберете снимка във формат JPG, PNG или WebP.");
  }

  if (file.size <= MAX_REQUEST_FILE) {
    return file;
  }

  const bitmap = await createImageBitmap(file);

  try {
    const maximum = avatar ? 512 : 1600;

    const scale = Math.min(
      1,
      maximum / Math.max(bitmap.width, bitmap.height)
    );

    const canvas = document.createElement("canvas");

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
      throw new Error("Снимката не може да бъде обработена.");
    }

    context.drawImage(
      bitmap,
      0,
      0,
      canvas.width,
      canvas.height
    );

    for (const quality of [0.85, 0.72, 0.55, 0.4]) {

      const blob = await new Promise<Blob | null>(
        (resolve) => canvas.toBlob(
          resolve,
          "image/webp",
          quality
        )
      );

      if (
        blob &&
        blob.type === "image/webp" &&
        blob.size <= MAX_REQUEST_FILE
      ) {
        return new File(
          [blob],
          "forum-image.webp",
          { type: "image/webp" }
        );
      }
    }

    throw new Error("Снимката е прекалено голяма.");

  } finally {
    bitmap.close();
  }
}

export default function MediaUpload({
  kind,
  targetId,
  existingCount = 0,
}: Props) {

  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const avatar = kind === "avatar";

  const maximum =
    avatar ? 1 : kind === "topic" ? 6 : 4;

  const remaining = avatar
    ? 1
    : Math.max(0, maximum - existingCount);

  async function uploadFiles(files: File[]) {

    if (!files.length || busyRef.current) return;

    setError("");
    setSuccess("");

    if (files.length > remaining) {
      setError(
        "Можете да добавите още " +
        remaining + " снимки."
      );
      return;
    }

    busyRef.current = true;
    setBusy(true);

    let completed = 0;

    try {

      for (let i = 0; i < files.length; i++) {

        setProgress(
          "Обработка и качване " +
          (i + 1) + " от " + files.length
        );

        const image = await prepareImage(
          files[i],
          avatar
        );

        const formData = new FormData();

        formData.append("kind", kind);

        if (targetId) {
          formData.append("target_id", targetId);
        }

        formData.append("file", image);

        const response = await fetch(
          "/api/forum/media/upload",
          {
            method: "POST",
            body: formData,
            credentials: "same-origin",
          }
        );

        const result = await response
          .json()
          .catch(() => null);

        if (!response.ok || !result?.ok) {
          throw new Error(
            result?.error ||
            "Снимката не може да бъде качена."
          );
        }

        completed++;
      }

      setSuccess(
        avatar
          ? "Профилната снимка е обновена."
          : "Снимките са добавени успешно."
      );

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Възникна грешка при качването."
      );

      if (completed > 0) {
        setSuccess(
          "Успешно качени снимки: " + completed
        );
      }

    } finally {

      setBusy(false);
      busyRef.current = false;
      setProgress("");

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      router.refresh();
    }
  }

  if (!remaining) return null;

  return (
    <div className="mt-4 rounded-xl border border-dashed border-[#b8d5dc] bg-[#f5fafa] p-4">

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={!avatar}
        disabled={busy}
        className="hidden"
        onChange={(event) => {
          void uploadFiles(
            Array.from(event.target.files ?? [])
          );
        }}
      />

      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {busy
          ? "Качва се..."
          : avatar
            ? "📷 Смени профилната снимка"
            : "📷 Добави снимки"}
      </button>





      {progress && (
        <p role="status" className="mt-3 text-sm font-semibold text-[#177f98]">
          {progress}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="mt-3 text-sm text-green-700">
          {success}
        </p>
      )}

    </div>
  );
}