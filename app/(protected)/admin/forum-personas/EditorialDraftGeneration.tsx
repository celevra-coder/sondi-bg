"use client";

import { useActionState } from "react";
import { generateDraftAction } from "./draft-generation-actions";

type Item = {
  id: string;
  username?: string;
  title?: string;
};

type Props = {
  personas: Item[];
  categories: Item[];
  dailyBudget: number;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d9e7e9] p-3 text-slate-900";

export default function EditorialDraftGeneration({
  personas,
  categories,
  dailyBudget
}: Props) {

  const [state, action, pending] =
    useActionState(generateDraftAction, {
      ok: false,
      message: ""
    });

  const disabled =
    pending ||
    dailyBudget <= 0 ||
    !personas.length ||
    !categories.length;

  return (
    <section
      id="editorial-draft-generation"
      className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6"
    >

      <h2 className="text-xl font-bold text-[#14596a]">
        AI генериране на редакционно съдържание
      </h2>

      <p className="mt-2 text-sm text-[#60757b]">
        Генериране на теми от виртуални редакционни
        участници. Съдържанието се записва като
        чернова за предварителен преглед.
      </p>

      <form action={action} className="mt-5">

        <fieldset
          disabled={disabled}
          className="space-y-4"
        >

          <label className="block text-sm font-bold">
            Редакционен персонаж

            <select
              name="persona_id"
              required
              defaultValue=""
              className={inputClass}
            >
              <option value="">
                Избери персонаж
              </option>

              {personas.map(item => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.username}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-bold">
            Тип съдържание

            <select
              className={inputClass}
              defaultValue="topic"
            >
              <option value="topic">
                Нова редакционна тема
              </option>
              <option value="comment" disabled>
                Коментар — предстои интеграция
              </option>
            </select>
          </label>

          <label className="block text-sm font-bold">
            Категория

            <select
              name="category_id"
              required
              defaultValue=""
              className={inputClass}
            >
              <option value="">
                Избери категория
              </option>

              {categories.map(item => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-bold">
            Тематична насоченост

            <textarea
              name="direction"
              maxLength={2000}
              rows={5}
              placeholder="Например: практическа дискусия за напояване, кладенци или минерални води."
              className={inputClass}
            />
          </label>

          <button
            type="submit"
            disabled={disabled}
            className="rounded-xl bg-[#177f98] px-6 py-3 font-bold text-white disabled:opacity-50"
          >
            {pending
              ? "Генериране..."
              : "Генерирай с AI"}
          </button>

        </fieldset>

        {dailyBudget <= 0 && (
          <p className="mt-3 text-sm text-amber-700">
            AI генерирането е блокирано при бюджет 0 EUR.
          </p>
        )}

        {!personas.length && (
          <p className="mt-3 text-sm text-amber-700">
            Първо създай редакционен персонаж.
          </p>
        )}

        {state.message && (
          <p
            role="status"
            className={
              "mt-4 text-sm font-bold " +
              (state.ok
                ? "text-green-700"
                : "text-red-700")
            }
          >
            {state.message}
          </p>
        )}

      </form>

    </section>
  );
}