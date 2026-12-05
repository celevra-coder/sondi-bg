"use client";

import { useActionState } from "react";
import { saveEditorialSettings } from "./settings-actions";

type Settings = {
  daily_topic_limit: number;
  daily_comment_limit: number;
  daily_ai_budget_eur: number;
};

export default function EditorialSettings({
  settings
}: {
  settings: Settings;
}) {
  const [state, action, pending] = useActionState(
    saveEditorialSettings,
    { ok: false, message: "" }
  );

  const fields = [
    {
      name: "daily_topic_limit",
      label: "Общ дневен лимит за теми",
      value: settings.daily_topic_limit,
      max: 100,
      step: 1
    },
    {
      name: "daily_comment_limit",
      label: "Общ дневен лимит за коментари",
      value: settings.daily_comment_limit,
      max: 500,
      step: 1
    },
    {
      name: "daily_ai_budget_eur",
      label: "Дневен AI бюджет (EUR)",
      value: settings.daily_ai_budget_eur,
      max: 1000,
      step: 0.0001
    }
  ];

  return (
    <section className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6">
      <h2 className="text-xl font-bold text-[#14596a]">
        Управление на лимитите
      </h2>

      <p className="mt-2 text-sm text-[#60757b]">
        Общи дневни ограничения за редакционния модул.
      </p>

      <form action={action} className="mt-5">
        <fieldset
          disabled={pending}
          className="grid gap-4 md:grid-cols-3"
        >
          {fields.map(field => (
            <label key={field.name} className="block">
              <span className="text-sm font-bold text-[#14596a]">
                {field.label}
              </span>

              <input
                type="number"
                name={field.name}
                defaultValue={field.value}
                min={0}
                max={field.max}
                step={field.step}
                required
                className="mt-2 w-full rounded-xl border border-[#d9e7e9] p-3 text-slate-900"
              />
            </label>
          ))}
        </fieldset>

        <div className="mt-5 rounded-xl bg-[#f2f8f8] p-4 text-sm text-[#60757b]">
          Публичното публикуване и автоматизацията
          остават изключени до финалните проверки.
        </div>

        <button
          type="submit"
          disabled={pending}
          className="mt-5 rounded-xl bg-[#177f98] px-6 py-3 font-bold text-white disabled:opacity-50"
        >
          {pending ? "Записване..." : "Запази настройките"}
        </button>

        {state.message && (
          <p
            role="status"
            className={`mt-4 text-sm font-bold ${
              state.ok ? "text-green-700" : "text-red-700"
            }`}
          >
            {state.message}
          </p>
        )}
      </form>
    </section>
  );
}