"use client";

import { useEffect, useRef, useState } from "react";

type Avatar = {
  id: string;
  image_url: string;
};

type Props = {
  disabled: boolean;
  onSelect: (file: File, avatarId: string) => void;
};

export default function AvatarGallery({
  disabled,
  onSelect
}: Props) {

  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState("");
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  useEffect(() => {

    if (!open) return;

    const controller = new AbortController();

    setLoading(true);
    setError("");

    fetch(
      "/api/forum/avatars?mode=pages&page=" + page,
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

        if (controller.signal.aborted) return;

        setAvatars(data.avatars ?? []);
        setPages(data.pages ?? 1);
        setTotal(data.total ?? 0);

        if (data.page !== page) {
          setPage(data.page);
        }

      })
      .catch(() => {

        if (!controller.signal.aborted) {
          setAvatars([]);
          setError(
            "Галерията не може да бъде заредена."
          );
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      });

    return () => controller.abort();

  }, [open, page]);

  async function choose(avatar: Avatar) {

    if (disabled || loading || lock.current) return;

    lock.current = true;
    setChoosing(true);
    setSelected(avatar.id);
    setError("");

    try {

      const response = await fetch(
        avatar.image_url,
        { credentials: "same-origin" }
      );

      if (!response.ok) {
        throw new Error("IMAGE_UNAVAILABLE");
      }

      const blob = await response.blob();

      if (
        blob.type !== "image/webp" ||
        blob.size < 1 ||
        blob.size > 524288
      ) {
        throw new Error("INVALID_AVATAR");
      }

      onSelect(
        new File(
          [blob],
          "sondi-avatar.webp",
          { type: "image/webp" }
        ),
        avatar.id
      );

      setOpen(false);

    } catch {

      setSelected("");
      setError(
        "Аватарът не може да бъде зареден."
      );

    } finally {

      lock.current = false;
      setChoosing(false);

    }
  }

  return (

    <div className="w-full">

      <div className="flex justify-center">

        <button
          type="button"
          disabled={disabled || choosing}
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
          aria-busy={loading || choosing}
          className="mt-4 rounded-2xl border border-[#d9e7e9] bg-[#f2f8f8] p-3 sm:p-4"
        >

          <h3 className="text-center font-bold text-[#14596a]">
            Намери своя аватар
          </h3>

          <p className="mt-1 text-center text-xs text-[#60757b]">
            {total} свободни уникални аватара
          </p>

          <div
            className={
              "mt-4 grid grid-cols-4 gap-2 sm:gap-3 " +
              (loading ? "opacity-40" : "")
            }
          >

            {avatars.map((avatar, index) => (

              <button
                key={avatar.id}
                type="button"
                disabled={disabled || loading || choosing}
                aria-label={
                  "Избери аватар " +
                  ((page - 1) * 12 + index + 1)
                }
                aria-pressed={selected === avatar.id}
                onClick={() => void choose(avatar)}
                className={
                  "aspect-square overflow-hidden rounded-xl border-2 transition " +
                  (selected === avatar.id
                    ? "border-[#177f98] ring-2 ring-[#177f98]"
                    : "border-white hover:border-[#177f98]")
                }
              >

                <img
                  src={avatar.image_url}
                  alt=""
                  width={256}
                  height={256}
                  decoding="async"
                  className="h-full w-full object-cover"
                />

              </button>

            ))}

          </div>

          <nav
            aria-label="Страници с аватари"
            className="mt-4 flex items-center justify-between gap-3"
          >

            <button
              type="button"
              aria-label="Предишни аватари"
              disabled={disabled || choosing || loading || page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#177f98] text-2xl font-bold text-white disabled:opacity-30"
            >
              ‹
            </button>

            <span className="text-sm font-bold text-[#14596a]">
              {page} / {pages}
            </span>

            <button
              type="button"
              aria-label="Следващи аватари"
              disabled={disabled || choosing || loading || page >= pages}
              onClick={() => setPage(p => p + 1)}
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#177f98] text-2xl font-bold text-white disabled:opacity-30"
            >
              ›
            </button>

          </nav>

          {(loading || choosing) && (
            <p role="status" className="mt-3 text-center text-sm text-[#177f98]">
              Зареждаме...
            </p>
          )}

          {!loading && !avatars.length && !error && (
            <p className="mt-3 text-center text-sm text-[#60757b]">
              Няма свободни аватари.
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 text-center text-sm text-red-700">
              {error}
            </p>
          )}

        </section>

      )}

    </div>

  );
}