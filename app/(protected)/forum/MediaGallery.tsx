"use client";

import { useState, useEffect, useRef } from "react";
import MediaRemove from "./MediaRemove";

export type GalleryImage = {
  id: string;
  width: number;
  height: number;
  sort_order: number;
};

export default function MediaGallery({
  images,
  canRemove = false,
}: {
  images: GalleryImage[];
  canRemove?: boolean;
}) {

  const [selected, setSelected] =
    useState<number | null>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const current =
    selected === null ? null : images[selected];

  useEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) return;

    if (current && !dialog.open) {
      dialog.showModal();
    }

    if (!current && dialog.open) {
      dialog.close();
    }

  }, [current]);

  if (!images.length) return null;

  return (
    <section
      aria-label="Снимки към публикацията"
      className="mt-5"
    >

      <div className={
        images.length === 1
          ? "grid grid-cols-1 gap-2"
          : "grid grid-cols-2 gap-2 md:grid-cols-3"
      }>

        {images.map((image, index) => (

          <div key={image.id} className="min-w-0">

          <button
            type="button"
            onClick={() => setSelected(index)}
            aria-label={"Отвори снимка " + (index + 1)}
            className="overflow-hidden rounded-xl border border-[#d9e7e9] bg-[#edf5f6]"
          >

            <img
              src={"/api/forum/media/" + image.id}
              alt={"Снимка към публикацията " + (index + 1)}
              loading="lazy"
              decoding="async"
              width={image.width}
              height={image.height}
              className={
                images.length === 1
                  ? "max-h-[520px] w-full object-contain"
                  : "aspect-square w-full object-cover"
              }
            />

          </button>

          {canRemove && (
            <MediaRemove
              kind="attachment"
              id={image.id}
            />
          )}

          </div>

        ))}

      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setSelected(null);
          }
        }}
        className="fixed inset-0 m-auto max-h-[95dvh] w-[96vw] max-w-6xl overflow-auto rounded-2xl bg-[#102e36] p-3 text-white backdrop:bg-black/85"
      >

        {current && (

          <div className="grid gap-3">

            <div className="flex items-center justify-between">

              <span className="text-sm">
                Снимка {(selected ?? 0) + 1} от {images.length}
              </span>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Затвори галерията"
                className="rounded-lg bg-white/15 px-4 py-2 font-bold"
              >
                ✕
              </button>

            </div>

            <img
              src={"/api/forum/media/" + current.id}
              alt="Увеличена снимка"
              className="mx-auto max-h-[74dvh] w-full object-contain"
            />

            {images.length > 1 && (

              <div className="flex justify-between gap-3">

                <button
                  type="button"
                  disabled={selected === 0}
                  onClick={() => setSelected(
                    (value) => Math.max(0, (value ?? 0) - 1)
                  )}
                  className="rounded-xl bg-white/15 px-5 py-3 disabled:opacity-30"
                >
                  ← Предишна
                </button>

                <button
                  type="button"
                  disabled={selected === images.length - 1}
                  onClick={() => setSelected(
                    (value) => Math.min(
                      images.length - 1,
                      (value ?? 0) + 1
                    )
                  )}
                  className="rounded-xl bg-white/15 px-5 py-3 disabled:opacity-30"
                >
                  Следваща →
                </button>

              </div>

            )}

          </div>

        )}

      </dialog>

    </section>
  );
}