"use client";

import {
  useState,
  useRef,
  useEffect,
  type RefObject,
} from "react";

import { prepareImage } from "./MediaUpload";

const emojis = [
  "😀","😃","😄","😁","😆","😂","🤣","🙂",
  "😉","😊","😍","🥰","😘","😎","🤔","🙄",
  "😅","😇","😴","😢","😭","😡","😱","🤩",
  "👍","👎","👏","🙌","🤝","🙏","💪","👌",
  "❤️","💙","💚","🔥","✨","🎉","💯","✅",
  "💧","🌊","🌍","🌱","🌳","☀️","🌧️","☕",
  "📍","🏡","🚜","🔧","⛏️","📷","💬","👋",
  "🐟","🐶","🐱","🍀","🌻","🍺","🎂","🤗",
];

export type ComposerPhoto = {
  id: string;
  file: File;
  url: string;
};

export function useComposerPhotos(maximum: number) {

  const [photos, setPhotos] =
    useState<ComposerPhoto[]>([]);

  const [photoError, setPhotoError] =
    useState("");

  const current = useRef<ComposerPhoto[]>([]);

  useEffect(() => {

    return () => {
      current.current.forEach(
        (item) => URL.revokeObjectURL(item.url)
      );
    };

  }, []);

  function add(files: File[]) {

    setPhotoError("");

    const valid = files.filter(
      (file) =>
        ["image/jpeg","image/png","image/webp"]
          .includes(file.type) &&
        file.size > 0 &&
        file.size <= 20 * 1024 * 1024
    );

    if (valid.length !== files.length) {

      setPhotoError(
        "Някои снимки не могат да бъдат добавени."
      );

    }

    const remaining = Math.max(
      0,
      maximum - current.current.length
    );

    if (valid.length > remaining) {

      setPhotoError(
        "Можеш да добавиш до " + maximum + " снимки."
      );

    }

    const added = valid
      .slice(0, remaining)
      .map((file) => ({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
      }));

    current.current = [
      ...current.current,
      ...added,
    ];

    setPhotos(current.current);

  }

  function remove(id: string) {

    const item = current.current.find(
      (photo) => photo.id === id
    );

    if (item) URL.revokeObjectURL(item.url);

    current.current = current.current.filter(
      (photo) => photo.id !== id
    );

    setPhotos(current.current);
    setPhotoError("");

  }

  async function prepareAll() {

    const prepared: {
      id: string;
      file: File;
    }[] = [];

    for (const photo of current.current) {

      prepared.push({
        id: photo.id,
        file: await prepareImage(photo.file, false),
      });

    }

    return prepared;

  }

  async function uploadAll(
    kind: "topic" | "post",
    targetId: string,
    prepared?: { id: string; file: File }[]
  ) {

    const items = prepared ?? await prepareAll();

    for (const photo of items) {

      const form = new FormData();

      form.set("kind", kind);
      form.set("target_id", targetId);
      form.set("file", photo.file);

      const response = await fetch(
        "/api/forum/media/upload",
        {
          method: "POST",
          credentials: "same-origin",
          body: form,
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

      remove(photo.id);

    }

  }

  return {
    photos,
    photoError,
    add,
    remove,
    prepareAll,
    uploadAll,
  };

}

export default function ComposerToolbar({
  editor,
  value,
  onChange,
  media,
  disabled = false,
  textDisabled = false,
}: {
  editor: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  media: ReturnType<typeof useComposerPhotos>;
  disabled?: boolean;
  textDisabled?: boolean;
}) {

  const fileInput = useRef<HTMLInputElement>(null);

  const [emojiOpen, setEmojiOpen] =
    useState(false);

  function insertEmoji(emoji: string) {

    if (disabled || textDisabled) return;

    const field = editor.current;

    const start =
      field?.selectionStart ?? value.length;

    const end =
      field?.selectionEnd ?? start;

    const updated =
      value.slice(0, start) +
      emoji +
      value.slice(end);

    if (
      field &&
      field.maxLength >= 0 &&
      updated.length > field.maxLength
    ) return;

    onChange(updated);
    setEmojiOpen(false);

    requestAnimationFrame(() => {

      field?.focus();

      field?.setSelectionRange(
        start + emoji.length,
        start + emoji.length
      );

    });

  }

  return (

    <div className="-mt-1">

      <div className="flex items-center gap-2 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-2">

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled}
          className="hidden"
          onChange={(event) => {

            media.add(
              Array.from(event.target.files ?? [])
            );

            event.target.value = "";

          }}
        />

        <button
          type="button"
          disabled={disabled}
          title="Прикачи снимки"
          aria-label="Прикачи снимки"
          onClick={() => fileInput.current?.click()}
          className="rounded-lg p-2 text-[#177f98] hover:bg-[#dceff2] disabled:opacity-40"
        >

          <svg
            width="25"
            height="25"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m21.4 11.6-8.9 8.9a6 6 0 0 1-8.5-8.5l9.8-9.8a4 4 0 0 1 5.7 5.7L9.7 17.7a2 2 0 0 1-2.8-2.8l8.9-8.9" />
          </svg>

        </button>

        <button
          type="button"
          disabled={disabled || textDisabled}
          title="Емотиконки"
          aria-label="Емотиконки"
          aria-expanded={emojiOpen}
          onClick={() => setEmojiOpen(!emojiOpen)}
          className="rounded-lg p-2 text-[#177f98] hover:bg-[#dceff2] disabled:opacity-40"
        >

          <svg
            width="25"
            height="25"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M8 14a4 4 0 0 0 8 0" />
            <path d="M9 9h.01M15 9h.01" strokeWidth="3" />
          </svg>

        </button>

      </div>

      {emojiOpen && !disabled && !textDisabled && (

        <div className="mt-2 grid max-w-sm grid-cols-8 gap-1 rounded-xl border border-[#d9e7e9] bg-white p-3 shadow-sm">

          {emojis.map((emoji) => (

            <button
              key={emoji}
              type="button"
              onMouseDown={(event) =>
                event.preventDefault()
              }
              onClick={() => insertEmoji(emoji)}
              className="rounded-lg p-1 text-xl hover:bg-[#e5f2f4]"
            >
              {emoji}
            </button>

          ))}

        </div>

      )}

      {media.photos.length > 0 && (

        <div className="mt-3 flex flex-wrap gap-3">

          {media.photos.map((photo) => (

            <div
              key={photo.id}
              className="relative"
            >

              <img
                src={photo.url}
                alt="Избрана снимка"
                className="h-24 w-24 rounded-xl border border-[#d9e7e9] object-cover"
              />

              <button
                type="button"
                disabled={disabled}
                aria-label="Премахни избраната снимка"
                onClick={() => media.remove(photo.id)}
                className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#14596a] text-lg text-white shadow disabled:opacity-40"
              >
                ×
              </button>

            </div>

          ))}

        </div>

      )}

      {media.photoError && (

        <p role="alert" className="mt-2 text-sm text-red-700">
          {media.photoError}
        </p>

      )}

    </div>

  );

}