"use client";

import { useActionState, useState } from "react";
import { useAvailableAvatars } from "./useAvailableAvatars";
import { editEditorialPersona } from "./persona-actions";

type Persona = {
  id: string;
  username: string;
  bio: string;
  personality: string;
  writing_style: string;
  interests: string[];
  knowledge_level: string;
  avatar_url: string | null;
};

const inputClass =
  "mt-2 w-full rounded-lg border border-[#d9e7e9] p-3 text-slate-900";

const categories = [
  ["water", "Вода и природа"],
  ["funny", "Забавни"],
  ["animals", "Животни"],
  ["professions", "Професии"]
];

export default function PersonaEditor({
  persona
}: {
  persona: Persona;
}) {
  const [avatar, setAvatar] =
    useState(persona.avatar_url ?? "");

  const [category, setCategory] =
    useState("water");

  const [gallery, setGallery] =
    useState(false);

  const {
    avatars: availableAvatars,
    loading: avatarLoading,
    error: avatarError
  } = useAvailableAvatars(category, gallery);

  const [state, action, pending] = useActionState(
    editEditorialPersona,
    { ok: false, message: "" }
  );

  return (
    <details className="mt-4 border-t border-[#d9e7e9] pt-3">
      <summary className="cursor-pointer text-sm font-bold text-[#14596a]">
        Редактирай характеристиките
      </summary>

      <form action={action} className="mt-4 space-y-4">

        <input
          type="hidden"
          name="persona_id"
          value={persona.id}
        />

        <input
          type="hidden"
          name="avatar_url"
          value={avatar}
        />

        <fieldset disabled={pending} className="space-y-4">

          <label className="block text-sm">
            Име на персонажа
            <input
              name="username"
              defaultValue={persona.username}
              minLength={3}
              maxLength={40}
              required
              className={inputClass}
            />
          </label>

          <div className="flex items-center gap-3">

            {avatar && (
              <img
                src={avatar}
                alt=""
                className="h-16 w-16 rounded-full object-cover"
              />
            )}

            <button
              type="button"
              onClick={() => setGallery(!gallery)}
              className="rounded-lg bg-[#f2f8f8] px-3 py-2 text-sm font-bold text-[#14596a]"
            >
              Смени аватара
            </button>

            {avatar && (
              <button
                type="button"
                onClick={() => setAvatar("")}
                className="text-sm text-[#60757b]"
              >
                Премахни
              </button>
            )}
          </div>

          {gallery && (
            <div className="rounded-xl border border-[#d9e7e9] p-3">

              <div className="mb-3 flex flex-wrap gap-2">
                {categories.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCategory(id)}
                    className={
                      "rounded-lg px-2 py-2 text-xs font-bold " +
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

<div className="grid grid-cols-4 gap-2">
                {availableAvatars.map((item, i) => {
                    const path = item.image_url;

                  return (
                    <button
                      key={path}
                      type="button"
                      aria-label={`Аватар ${i + 1}`}
                      aria-pressed={avatar === path}
                      onClick={() => {
                        setAvatar(path);
                        setGallery(false);
                      }}
                      className={
                        "rounded-lg border-2 p-1 " +
                        (avatar === path
                          ? "border-[#177f98]"
                          : "border-transparent")
                      }
                    >
                      <img
                        src={path}
                        alt=""
                        className="aspect-square w-full rounded-md"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="block text-sm">
            Описание
            <textarea
              name="bio"
              defaultValue={persona.bio}
              maxLength={1000}
              className={inputClass}
            />
          </label>

          <label className="block text-sm">
            Характер
            <textarea
              name="personality"
              defaultValue={persona.personality}
              maxLength={2000}
              className={inputClass}
            />
          </label>

          <label className="block text-sm">
            Стил на писане
            <textarea
              name="writing_style"
              defaultValue={persona.writing_style}
              maxLength={2000}
              className={inputClass}
            />
          </label>

          <label className="block text-sm">
            Интереси
            <textarea
              name="interests"
              defaultValue={persona.interests.join(", ")}
              maxLength={2000}
              className={inputClass}
            />
          </label>

          <label className="block text-sm">
            Ниво на познания
            <select
              name="knowledge_level"
              defaultValue={persona.knowledge_level}
              className={inputClass}
            >
              <option value="beginner">Начинаещ</option>
              <option value="general">Общи познания</option>
              <option value="advanced">Напреднал</option>
            </select>
          </label>

        </fieldset>

        <p className="text-xs text-[#60757b]">
          Виртуален редакционен персонаж.
          Промените не активират публично публикуване.
        </p>

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[#177f98] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {pending ? "Записване..." : "Запази промените"}
        </button>

        {state.message && (
          <p role="status" className={
            "text-sm " +
            (state.ok ? "text-green-700" : "text-red-700")
          }>
            {state.message}
          </p>
        )}

      </form>
    </details>
  );
}