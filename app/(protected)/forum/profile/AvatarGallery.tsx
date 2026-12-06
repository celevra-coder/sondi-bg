"use client";

import { useEffect, useState } from "react";

const categories = [
  { id: "water", label: "💧 Вода и природа" },
  { id: "funny", label: "😂 Забавни" },
  { id: "animals", label: "🐾 Животни" },
  { id: "professions", label: "🌱 Професии и хобита" },
] as const;

type Props = {
  disabled: boolean;
  onSelect: (file: File, avatarId: string) => void;
};

export default function AvatarGallery({
  disabled,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("water");
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [avatars, setAvatars] = useState<
    Array<{ id: string; image_url: string }>
  >([]);

  const [galleryLoading, setGalleryLoading] =
    useState(false);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    setAvatars([]);
    setError("");
    setGalleryLoading(true);

    fetch(
      "/api/forum/avatars?category=" +
      encodeURIComponent(category),
      {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal
      }
    )
      .then(async response => {
        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error("GALLERY_FAILED");
        }

        if (!controller.signal.aborted) {
          setAvatars(data.avatars ?? []);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Галерията не може да бъде заредена.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setGalleryLoading(false);
        }
      });

    return () => controller.abort();
  }, [open, category]);

  async function choose(url: string, avatarId: string) {
    if (disabled || loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(url, {
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("AVATAR_UNAVAILABLE");
      }

      const blob = await response.blob();

      if (
        blob.type !== "image/webp" ||
        blob.size < 1 ||
        blob.size > 262144
      ) {
        throw new Error("INVALID_AVATAR");
      }

      const file = new File(
        [blob],
        "sondi-avatar.webp",
        { type: "image/webp" }
      );

      onSelect(file, avatarId);
      setSelected(url);
      setOpen(false);
    } catch {
      setError(
        "Аватарът не може да бъде зареден. Опитай отново."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <div className="flex justify-center">
        <button
          type="button"
          disabled={disabled || loading}
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
          className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
        >
          {open
            ? "Затвори галерията"
            : "🎨 Избери готов аватар"}
        </button>
      </div>

      {open && (
        <section
          aria-label="Галерия с аватари"
          className="mt-4 rounded-2xl border border-[#d9e7e9] bg-[#f2f8f8] p-3 sm:p-4"
        >
          <h3 className="text-center font-bold text-[#14596a]">
            Намери своя аватар
          </h3>

          <p className="mt-1 text-center text-xs text-[#60757b]">
            Избери свободен уникален аватар.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {categories.map(item => (
              <button
                key={item.id}
                type="button"
                disabled={disabled || loading}
                aria-pressed={category === item.id}
                onClick={() => setCategory(item.id)}
                className={
                  "rounded-xl px-2 py-3 text-xs font-bold transition " +
                  (category === item.id
                    ? "bg-[#177f98] text-white"
                    : "border border-[#cbdedf] bg-white text-[#14596a]")
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
            {avatars.map((avatar, index) => {
              const url = avatar.image_url;

              return (
                <button
                  key={url}
                  type="button"
                  disabled={disabled || loading}
                  aria-label={"Избери аватар " + (index + 1)}
                  aria-pressed={selected === url}
                  onClick={() => void choose(url, avatar.id)}
                  className={
                    "aspect-square overflow-hidden rounded-xl border-2 transition hover:scale-105 disabled:opacity-50 " +
                    (selected === url
                      ? "border-[#177f98] ring-2 ring-[#177f98]"
                      : "border-white hover:border-[#177f98]")
                  }
                >
                  <img
                    src={url}
                    alt={"Аватар " + (index + 1)}
                    width={256}
                    height={256}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>

          {galleryLoading && (
            <p className="mt-3 text-center text-sm text-[#177f98]">
              Зареждаме свободните аватари...
            </p>
          )}

          {!galleryLoading && !avatars.length && !error && (
            <p className="mt-3 text-center text-sm text-[#60757b]">
              В тази категория няма свободни аватари.
            </p>
          )}

          {loading && (
            <p role="status" className="mt-3 text-center text-sm text-[#177f98]">
              Зареждаме аватара...
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          )}
        </section>
      )}

      {error && !open && (
        <p role="alert" className="mt-2 text-center text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}