"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

const MAX_SIZE = 750 * 1024;

export default function BannerImageInput() {

  const input = useRef<HTMLInputElement>(null);

  const generation = useRef(0);

  const [preview, setPreview] =
    useState<string | null>(null);

  const [error, setError] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [info, setInfo] =
    useState("");

  useEffect(() => {

    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };

  }, [preview]);

  async function prepare(file: File) {

    const current = ++generation.current;

    setBusy(true);
    setError("");
    setInfo("");
    setPreview(null);

    try {

      if (
        !["image/jpeg", "image/png", "image/webp"]
          .includes(file.type) ||
        file.size > 20 * 1024 * 1024
      ) {
        throw new Error(
          "Изберете JPG, PNG или WebP до 20 MB."
        );
      }

      const bitmap =
        await createImageBitmap(file);

      let prepared: File;

      try {

        if (
          bitmap.width * bitmap.height >
          25000000
        ) {
          throw new Error(
            "Изображението е с прекалено голяма резолюция."
          );
        }

        const scale = Math.min(
          1,
          2000 / bitmap.width,
          1200 / bitmap.height
        );

        const canvas =
          document.createElement("canvas");

        canvas.width =
          Math.round(bitmap.width * scale);

        canvas.height =
          Math.round(bitmap.height * scale);

        if (
          canvas.width < 100 ||
          canvas.height < 50
        ) {
          throw new Error(
            "Минималният размер е 100 × 50 px."
          );
        }

        const ctx =
          canvas.getContext("2d");

        if (!ctx) {
          throw new Error(
            "Изображението не може да бъде обработено."
          );
        }

        ctx.drawImage(
          bitmap,
          0,
          0,
          canvas.width,
          canvas.height
        );

        let output: Blob | null = null;

        for (const quality of [
          0.90,
          0.80,
          0.70,
          0.55,
          0.40,
        ]) {

          output = await new Promise<Blob | null>(
            (resolve) =>
              canvas.toBlob(
                resolve,
                "image/webp",
                quality
              )
          );

          if (
            output &&
            output.type === "image/webp" &&
            output.size <= MAX_SIZE
          ) break;

        }

        if (
          !output ||
          output.type !== "image/webp" ||
          output.size > MAX_SIZE
        ) {
          throw new Error(
            "Изображението не може да бъде оптимизирано под 750 KB."
          );
        }

        prepared = new File(
          [output],
          "banner.webp",
          {
            type: "image/webp",
          }
        );

        if (current !== generation.current) {
          return;
        }

        const transfer = new DataTransfer();

        transfer.items.add(prepared);

        if (!input.current) return;

        input.current.files =
          transfer.files;

        setPreview(
          URL.createObjectURL(prepared)
        );

        setInfo(
          canvas.width +
          " × " +
          canvas.height +
          " px · " +
          Math.ceil(prepared.size / 1024) +
          " KB"
        );

      } finally {

        bitmap.close();

      }

    } catch (reason) {

      if (current !== generation.current) {
        return;
      }

      if (input.current) {
        input.current.value = "";
      }

      setError(
        reason instanceof Error
          ? reason.message
          : "Грешка при обработката."
      );

    } finally {

      if (current === generation.current) {
        setBusy(false);
      }

    }

  }

  return (

    <div className="grid gap-3">

      <label className="block text-sm font-semibold text-[#365d66]">

        Рекламен банер

        <input

          ref={input}

          name="banner"

          type="file"

          accept="image/jpeg,image/png,image/webp"

          required

          disabled={busy}

          className="mt-2 block w-full rounded-xl border border-[#cbdedf] p-3 text-sm"

          onChange={(event) => {

            const file =
              event.currentTarget.files?.[0];

            if (file) {

              void prepare(file);

            } else {

              generation.current++;

              setPreview(null);
              setInfo("");
              setError("");
              setBusy(false);

            }

          }}

        />

      </label>

      {busy && (
        <p className="text-sm text-[#177f98]">
          Оптимизиране на изображението...
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {preview && (

        <div className="rounded-xl border border-[#d9e7e9] bg-[#f2f8f8] p-3">

          <div className="mb-2 text-xs font-bold text-[#60757b]">
            ПРЕДВАРИТЕЛЕН ПРЕГЛЕД
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}

          <img
            src={preview}
            alt="Предварителен преглед на рекламния банер"
            className="mx-auto max-h-80 max-w-full object-contain"
          />

          <p className="mt-2 text-center text-xs text-[#60757b]">
            {info}
          </p>

        </div>

      )}

      <button

        type="submit"

        disabled={busy || !preview || !!error}

        className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white disabled:opacity-40"

      >

        Качи банера

      </button>

    </div>

  );
}