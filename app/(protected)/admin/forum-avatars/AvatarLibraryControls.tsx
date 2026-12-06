"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

const API = "/api/forum/admin/avatar-library";

const categories = [
  ["water", "Вода и природа"],
  ["funny", "Забавни"],
  ["animals", "Животни"],
  ["professions", "Професии и хобита"]
];

export default function AvatarLibraryControls({
  pending
}: {
  pending: Array<{
    id: string;
    category: string;
  }>;
}) {

  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const lock = useRef(false);

  const [category, setCategory] =
    useState("water");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function upload() {

    const file = fileRef.current?.files?.[0];

    if (lock.current) return;

    if (!file) {
      setError("Първо избери изображение.");
      return;
    }

    if (file.size > 4000000) {
      setError(
        "Листът трябва да бъде до 4 MB. " +
        "При нужда го запази като WebP."
      );
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {

      const form = new FormData();

      form.set("category", category);
      form.set("sheet", file);

      const response = await fetch(API, {
        method: "POST",
        credentials: "same-origin",
        body: form
      });

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(
          result.error || "Качването не бе успешно."
        );
      }

      setMessage(
        `Добавени за преглед: ${result.imported}. ` +
        `Пропуснати сходни: ${result.duplicates}. ` +
        `Неуспешни: ${result.failed}.`
      );

      if (fileRef.current) {
        fileRef.current.value = "";
      }

      router.refresh();

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Възникна грешка."
      );

    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function review(
    ids: string[],
    action: "approve" | "reject"
  ) {

    if (!ids.length || lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    let successful = 0;
    let failed = 0;

    try {

      for (const id of ids) {

        try {

          const response = await fetch(API, {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ id, action })
          });

          const data = await response.json();

          if (response.ok && data.ok) {
            successful++;
          } else {
            failed++;
          }

        } catch {
          failed++;
        }
      }

      setMessage(
        `${action === "approve"
          ? "Одобрени" : "Отхвърлени"}: ${successful}. ` +
        `Неуспешни: ${failed}.`
      );

      router.refresh();

    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <>

      <section className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-5">

        <h2 className="text-xl font-bold text-[#14596a]">
          Качи нови аватари
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Квадратно изображение 4×4 с 16 аватара.
          Минимум 1024×1024 пиксела, до 4 MB.
          PNG, JPG или WebP.
        </p>

        <select
          value={category}
          disabled={busy}
          onChange={event =>
            setCategory(event.target.value)
          }
          className="mt-4 block w-full rounded-xl border p-3"
        >
          {categories.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          className="mt-4 block w-full text-sm"
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => void upload()}
          className="mt-4 rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
        >
          {busy
            ? "Обработване..."
            : "Качи и раздели на 16 аватара"}
        </button>

        {message && (
          <p role="status" className="mt-3 text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 text-red-700">
            {error}
          </p>
        )}

      </section>

      <section className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-5">

        <h2 className="text-xl font-bold text-[#14596a]">
          Аватари за одобрение
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Провери изображенията за качество,
          правилно изрязване и визуални повторения.
        </p>

        {!pending.length ? (
          <p className="mt-4 text-sm text-slate-500">
            Няма изображения за преглед.
          </p>
        ) : (
          <>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (window.confirm(
                  "Одобряваш ли всички показани изображения?"
                )) {
                  void review(
                    pending.map(item => item.id),
                    "approve"
                  );
                }
              }}
              className="mt-4 rounded-xl bg-green-700 px-4 py-2 font-bold text-white disabled:opacity-50"
            >
              Одобри всички показани
            </button>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">

              {pending.map(item => (
                <article
                  key={item.id}
                  className="rounded-xl border p-2"
                >
                  <img
                    src={API + "?id=" + item.id}
                    alt="Аватар за преглед"
                    loading="lazy"
                    className="aspect-square w-full rounded-lg object-cover"
                  />

                  <p className="mt-1 text-center text-xs text-slate-500">
                    {categories.find(
                      c => c[0] === item.category
                    )?.[1]}
                  </p>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void review(
                      [item.id], "approve"
                    )}
                    className="mt-2 w-full rounded-lg bg-green-700 p-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    Одобри
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void review(
                      [item.id], "reject"
                    )}
                    className="mt-1 w-full rounded-lg bg-red-50 p-2 text-xs font-bold text-red-700 disabled:opacity-50"
                  >
                    Отхвърли
                  </button>

                </article>
              ))}

            </div>

          </>
        )}

      </section>

    </>
  );
}