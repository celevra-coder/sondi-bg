"use client";

import { useActionState } from "react";
import { updateEditorialPersona } from "./persona-actions";

type Persona = {
  id: string;
  operation_mode: string;
  daily_topic_limit: number;
  daily_comment_limit: number;
};

const inputClass =
  "mt-2 w-full rounded-lg border border-[#d9e7e9] p-2 text-slate-900";

export default function PersonaControls({
  persona
}: {
  persona: Persona;
}) {
  const [state, action, pending] = useActionState(
    updateEditorialPersona,
    { ok: false, message: "" }
  );

  return (
    <details className="mt-4 border-t border-[#d9e7e9] pt-3">

      <summary className="cursor-pointer text-sm font-bold text-[#14596a]">
        Индивидуални настройки
      </summary>

      <form action={action} className="mt-4 space-y-3">

        <input
          type="hidden"
          name="persona_id"
          value={persona.id}
        />

        <fieldset disabled={pending} className="space-y-3">

          <label className="block text-sm">
            Режим на работа

            <select
              name="operation_mode"
              defaultValue={persona.operation_mode}
              className={inputClass}
            >
              <option value="manual">Ръчен</option>
              <option value="semi_automatic">
                Полуавтоматичен
              </option>
              <option value="automatic">
                Автоматичен
              </option>
            </select>
          </label>

          <label className="block text-sm">
            Дневен лимит за теми
            <input
              type="number"
              name="daily_topic_limit"
              min={0}
              max={20}
              step={1}
              required
              defaultValue={persona.daily_topic_limit}
              className={inputClass}
            />
          </label>

          <label className="block text-sm">
            Дневен лимит за коментари
            <input
              type="number"
              name="daily_comment_limit"
              min={0}
              max={100}
              step={1}
              required
              defaultValue={persona.daily_comment_limit}
              className={inputClass}
            />
          </label>

        </fieldset>

        <p className="text-xs text-[#60757b]">
          Публичната активност остава изключена
          до завършване на интеграцията.
        </p>

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[#177f98] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {pending ? "Записване..." : "Запази"}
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