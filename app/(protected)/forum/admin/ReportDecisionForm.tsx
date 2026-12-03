"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { resolveForumContentReport } from "../actions";

type ContentAction =
  "none" | "hide" | "lock" | "unlock";

const actionLabels: Record<ContentAction, string> = {
  none: "Без промяна",
  hide: "Скрий докладваното съдържание",
  lock: "Заключи темата",
  unlock: "Отключи темата"
};

function SaveButton({
  ready
}: {
  ready: boolean;
}) {

  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={!ready || pending}
      className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
    >
      {pending ? "Запазване..." : "Запази решението"}
    </button>
  );

}

export default function ReportDecisionForm({
  reportId,
  availableActions
}: {
  reportId: string;
  availableActions: ContentAction[];
}) {

  const [decision, setDecision] =
    useState<"" | "valid" | "invalid">("");

  const [action, setAction] =
    useState<ContentAction>("none");

  return (

    <form
      action={resolveForumContentReport}
      className="mt-5 grid gap-5 border-t border-[#d9e7e9] pt-5"
    >

      <input
        type="hidden"
        name="report_id"
        value={reportId}
      />

      <fieldset className="grid gap-2">

        <legend className="mb-3 font-bold text-[#14596a]">
          1. Решение по сигнала
        </legend>

        {[
          ["valid", "Основателен сигнал"],
          ["invalid", "Неоснователен сигнал"]
        ].map(([value, label]) => (

          <label
            key={value}
            className={
              "flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm " +
              (decision === value
                ? "border-[#177f98] bg-[#edf7f8]"
                : "border-[#d9e7e9]")
            }
          >
            <input
              type="radio"
              name="decision"
              required
              value={value}
              checked={decision === value}
              onChange={() => {
                setDecision(value as "valid" | "invalid");
                setAction("none");
              }}
              className="accent-[#177f98]"
            />

            {label}

          </label>

        ))}

      </fieldset>

      <fieldset className="grid gap-2">

        <legend className="mb-3 font-bold text-[#14596a]">
          2. Действие върху съдържанието
        </legend>

        <input
          type="hidden"
          name="content_action"
          value={decision === "valid" ? action : "none"}
        />

        {availableActions.map(value => (

          <label
            key={value}
            className={
              "flex items-center gap-3 rounded-xl border p-3 text-sm " +
              (action === value
                ? "border-[#177f98] bg-[#edf7f8]"
                : "border-[#d9e7e9]") +
              (value !== "none" && decision !== "valid"
                ? " opacity-40"
                : " cursor-pointer")
            }
          >

            <input
              type="radio"
              checked={action === value}
              disabled={
                value !== "none" &&
                decision !== "valid"
              }
              onChange={() => setAction(value)}
              className="accent-[#177f98]"
            />

            {actionLabels[value]}

          </label>

        ))}

        {decision === "invalid" && (
          <p className="text-xs text-[#60757b]">
            При неоснователен сигнал съдържанието остава без промяна.
          </p>
        )}

      </fieldset>

      <label className="grid gap-2 text-sm font-bold text-[#14596a]">

        3. Вътрешна административна бележка

        <textarea
          name="reason"
          maxLength={2000}
          rows={3}
          placeholder="Основание за решението (по желание)"
          className="w-full rounded-xl border border-[#cbdedf] p-3 text-sm font-normal"
        />

      </label>

      <p className="text-xs leading-relaxed text-[#60757b]">
        Решението и бележката се записват в историята на модерацията.
        Подателят на сигнала не получава известие.
      </p>

      <div className="flex justify-end">
        <SaveButton ready={decision !== ""} />
      </div>

    </form>

  );

}
