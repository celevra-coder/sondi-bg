"use client";

import { useActionState, useState } from "react";
import { useAvailableAvatars } from "./useAvailableAvatars";
import { createEditorialPersona } from "./persona-actions";
import PersonaControls from "./PersonaControls";
import PersonaEditor from "./PersonaEditor";

type Persona = {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string;
  personality: string;
  writing_style: string;
  interests: string[];
  knowledge_level: string;
  enabled: boolean;
  operation_mode: string;
  daily_topic_limit: number;
  daily_comment_limit: number;
  public_identity: string;
};

const categories = [
  ["water", "Вода и природа"],
  ["funny", "Забавни"],
  ["animals", "Животни"],
  ["professions", "Професии и интереси"]
];

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d9e7e9] p-3 text-slate-900";

export default function PersonaRegistry({
  personas
}: {
  personas: Persona[];
}) {

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("water");
  const [avatar, setAvatar] = useState("");

  const {
    avatars: availableAvatars,
    loading: avatarLoading,
    error: avatarError
  } = useAvailableAvatars(category, open);

  const [state, action, pending] = useActionState(
    createEditorialPersona,
    { ok: false, message: "" }
  );

  return (
    <section className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-[#14596a]">
          Регистър на редакционните персонажи
        </h2>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
        >
          {open ? "Затвори" : "+ Нов персонаж"}
        </button>
      </div>

      {open && (
        <form action={action} className="mt-6">

          <fieldset disabled={pending} className="space-y-4">

            <p className="rounded-xl bg-[#f2f8f8] p-3 text-sm text-[#14596a]">
              Виртуален редакционен персонаж.
              Няма самостоятелен потребителски акаунт.
            </p>

            <label className="block">
              Потребителско име
              <input
                name="username"
                required
                minLength={3}
                maxLength={40}
                className={inputClass}
              />
            </label>

            <div>
              <p className="mb-3 font-bold text-[#14596a]">
                Избор на аватар
              </p>

              <input type="hidden" name="avatar_url" value={avatar} />

              <div className="mb-4 flex flex-wrap gap-2">
                {categories.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCategory(id)}
                    className={
                      "rounded-xl px-4 py-2 text-sm font-bold " +
                      (category === id
                        ? "bg-[#177f98] text-white"
                        : "bg-[#f2f8f8] text-[#14596a]")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              {avatarLoading && (
                <p className="mb-3 text-xs text-[#177f98]">
                  Зареждаме свободните аватари...
                </p>
              )}

              {avatarError && (
                <p className="mb-3 text-xs text-red-700">
                  {avatarError}
                </p>
              )}

              {!avatarLoading &&
                !avatarError &&
                !availableAvatars.length && (
                <p className="mb-3 text-xs text-[#60757b]">
                  Няма свободни аватари в тази категория.
                </p>
              )}

<div className="grid grid-cols-4 gap-3 md:grid-cols-12">
                {availableAvatars.map((item, i) => {
                    const path = item.image_url;

                  return (
                    <button
                      key={path}
                      type="button"
                      aria-label={`Аватар ${i + 1}`}
                      aria-pressed={avatar === path}
                      onClick={() => setAvatar(path)}
                      className={
                        "overflow-hidden rounded-xl border-2 p-1 " +
                        (avatar === path
                          ? "border-[#177f98]"
                          : "border-transparent")
                      }
                    >
                      <img
                        src={path}
                        alt=""
                        className="aspect-square w-full rounded-lg"
                      />
                    </button>
                  );
                })}
              </div>

              {avatar && (
                <button
                  type="button"
                  onClick={() => setAvatar("")}
                  className="mt-3 text-sm text-[#14596a]"
                >
                  Премахни избрания аватар
                </button>
              )}
            </div>

            <label className="block">
              Описание на персонажа
              <textarea name="bio" maxLength={1000}
                className={inputClass} />
            </label>

            <label className="block">
              Характер
              <textarea name="personality" maxLength={2000}
                className={inputClass} />
            </label>

            <label className="block">
              Стил на писане
              <textarea name="writing_style" maxLength={2000}
                className={inputClass} />
            </label>

            <label className="block">
              Интереси, разделени със запетая
              <input name="interests" maxLength={2000}
                className={inputClass} />
            </label>

            <label className="block">
              Ниво на познания
              <select name="knowledge_level" defaultValue="general"
                className={inputClass}>
                <option value="beginner">Начинаещ</option>
                <option value="general">Общи познания</option>
                <option value="advanced">Напреднал</option>
              </select>
            </label>

          </fieldset>

          <button
            disabled={pending}
            type="submit"
            className="mt-5 rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {pending ? "Записване..." : "Създай персонаж"}
          </button>

          {state.message && (
            <p role="status" className={
              "mt-3 font-bold " +
              (state.ok ? "text-green-700" : "text-red-700")
            }>
              {state.message}
            </p>
          )}

        </form>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

        {personas.map(persona => (
          <article key={persona.id}
            className="rounded-xl border border-[#d9e7e9] p-4">

            <div className="flex items-center gap-3">
              {persona.avatar_url && (
                <img
                  src={persona.avatar_url}
                  alt=""
                  className="h-14 w-14 rounded-full object-cover"
                />
              )}

              <div>
                <strong className="text-[#14596a]">
                  {persona.username}
                </strong>

                <p className="text-xs text-[#60757b]">
                  Виртуален редакционен персонаж
                </p>

                <p className="text-xs">
                  {persona.enabled ? "Активен" : "Неактивен"}
                </p>
              </div>
            </div>

            <p className="mt-3 whitespace-pre-wrap text-sm text-[#60757b]">
              {persona.bio}
            </p>

            <PersonaEditor persona={persona} />
            <PersonaControls persona={persona} />

          </article>
        ))}

      </div>

      {!personas.length && (
        <p className="mt-4 text-sm text-[#60757b]">
          Все още няма създадени персонажи.
        </p>
      )}

    </section>
  );
}