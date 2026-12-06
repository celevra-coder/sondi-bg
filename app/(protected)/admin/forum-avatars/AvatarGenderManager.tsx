"use client";

import { useEffect, useRef, useState } from "react";

type Avatar = {
  id: string;
  image_url: string;
  category: string;
  avatar_gender: string;
  status: string;
};

const API = "/api/forum/admin/avatar-gender";

const labels = [
  ["male", "Мъжки"],
  ["female", "Женски"],
  ["neutral", "Универсален"],
  ["unknown", "Некатегоризиран"]
];

const categories = [
  ["all", "Всички категории"],
  ["water", "Вода и природа"],
  ["funny", "Забавни"],
  ["animals", "Животни"],
  ["professions", "Професии и хобита"]
];

export default function AvatarGenderManager() {

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("unknown");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [avatars, setAvatars] = useState<Avatar[]>([]);

  const [changes, setChanges] =
    useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const lock = useRef(false);

  const changedCount = Object.keys(changes).length;

  useEffect(() => {

    if (!open) return;

    const controller = new AbortController();

    setLoading(true);
    setError("");

    fetch(
      API +
      "?gender=" + encodeURIComponent(filter) +
      "&category=" + encodeURIComponent(category) +
      "&page=" + page,
      {
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal
      }
    )
      .then(async response => {

        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error("LOAD_FAILED");
        }

        if (controller.signal.aborted) return;

        if (page > data.pages) {
          setPage(data.pages);
          return;
        }

        setAvatars(data.avatars ?? []);
        setTotal(data.total ?? 0);
        setPages(data.pages ?? 1);

      })
      .catch(() => {

        if (!controller.signal.aborted) {
          setError("Изображенията не могат да се заредят.");
        }
      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();

  }, [open, filter, category, page, reload]);

  function choose(id: string, gender: string) {

    setChanges(previous => {

      const next = { ...previous };

      const avatar = avatars.find(a => a.id === id);

      if (avatar?.avatar_gender === gender) {
        delete next[id];
      } else {
        next[id] = gender;
      }

      return next;
    });

  }

  async function save() {

    if (lock.current || !changedCount) return;

    lock.current = true;
    setSaving(true);
    setMessage("");
    setError("");

    try {

      const response = await fetch(API, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          changes: Object.entries(changes).map(
            ([id, gender]) => ({ id, gender })
          )
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error("SAVE_FAILED");
      }

      const saved = new Set<string>(
        data.savedIds ?? []
      );

      setChanges(previous =>
        Object.fromEntries(
          Object.entries(previous).filter(
            ([id]) => !saved.has(id)
          )
        )
      );

      setMessage(
        `Записани: ${data.saved ?? 0}. ` +
        `Неуспешни: ${data.failed ?? 0}.`
      );

      if (data.failed) {
        setError("Част от промените не са записани.");
      }

      if (!data.failed) {
        setReload(value => value + 1);
      }

    } catch {
      setError("Промените не могат да бъдат записани.");

    } finally {

      lock.current = false;
      setSaving(false);
    }
  }

  const busy = loading || saving;
  const navigationDisabled = busy || changedCount > 0;

  return (

    <section className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-5">

      <button
        type="button"
        disabled={saving || changedCount > 0}
        onClick={() => setOpen(value => !value)}
        className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
      >
        {open
          ? "Затвори категоризирането"
          : "Категоризирай аватарите"}
      </button>

      {open && (

        <div className="mt-5">

          <h2 className="text-xl font-bold text-[#14596a]">
            Съпоставяне на аватари
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Определи вида на илюстрацията.
            Настройката се използва само при
            автоматичния избор за редакционни персонажи.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">

            <select
              value={filter}
              disabled={navigationDisabled}
              onChange={event => {
                setFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border p-3"
            >
              <option value="all">Всички изображения</option>

              {labels.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={category}
              disabled={navigationDisabled}
              onChange={event => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border p-3"
            >
              {categories.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>

          </div>

          <p className="mt-4 text-sm font-bold text-[#14596a]">
            Намерени изображения: {total}
          </p>

          {loading && (
            <p role="status" className="mt-3 text-sm">
              Зареждаме изображенията...
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">

            {avatars.map(avatar => {

              const selected =
                changes[avatar.id] ??
                avatar.avatar_gender;

              return (

                <article
                  key={avatar.id}
                  className={
                    "rounded-xl border p-2 " +
                    (changes[avatar.id]
                      ? "border-[#177f98] bg-[#edf7f8]"
                      : "border-[#d9e7e9]")
                  }
                >

                  <img
                    src={avatar.image_url}
                    alt="Илюстрация на аватар"
                    loading="lazy"
                    className="aspect-square w-full rounded-lg object-cover"
                  />

                  <p className="my-1 text-center text-xs text-slate-500">
                    {avatar.status === "assigned"
                      ? "Използван"
                      : "Свободен"}
                  </p>

                  {labels.map(([id, label]) => (

                    <button
                      key={id}
                      type="button"
                      disabled={busy}
                      aria-pressed={selected === id}
                      onClick={() => choose(avatar.id, id)}
                      className={
                        "mt-1 w-full rounded-md px-2 py-2 text-xs font-bold transition active:scale-95 " +
                        (selected === id
                          ? "bg-[#177f98] text-white"
                          : "bg-slate-100 text-slate-700")
                      }
                    >
                      {label}
                    </button>

                  ))}

                </article>

              );
            })}

          </div>

          <div className="sticky bottom-2 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 shadow-lg">

            <span className="text-sm font-bold">
              Променени: {changedCount}
            </span>

            <button
              type="button"
              disabled={busy || !changedCount}
              onClick={() => void save()}
              className="rounded-xl bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-40"
            >
              {saving ? "Записваме..." : "Запази промените"}
            </button>

            <button
              type="button"
              disabled={busy || !changedCount}
              onClick={() => setChanges({})}
              className="rounded-xl border px-3 py-2 text-sm disabled:opacity-40"
            >
              Отмени избора
            </button>

          </div>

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

          <div className="mt-5 flex items-center justify-between">

            <button
              type="button"
              disabled={navigationDisabled || page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="rounded-lg bg-[#177f98] px-5 py-3 text-xl font-bold text-white disabled:opacity-30"
            >
              ‹
            </button>

            <span className="font-bold text-[#14596a]">
              {page} / {pages}
            </span>

            <button
              type="button"
              disabled={navigationDisabled || page >= pages}
              onClick={() => setPage(p => p + 1)}
              className="rounded-lg bg-[#177f98] px-5 py-3 text-xl font-bold text-white disabled:opacity-30"
            >
              ›
            </button>

          </div>

        </div>

      )}

    </section>

  );
}