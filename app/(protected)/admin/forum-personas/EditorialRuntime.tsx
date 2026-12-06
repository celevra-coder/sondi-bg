"use client";

import { useActionState, useState } from "react";
import { editorialRuntimeAction } from "./runtime-actions";

type Persona = {
  id: string;
  username: string;
  enabled: boolean;
  operation_mode: string;
  daily_topic_limit: number;
  daily_comment_limit: number;
};

type Draft = {
  id: string;
  persona_id: string | null;
  content_type: string;
  title: string | null;
  body: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  last_error: string | null;
};

type Publication = {
  id: string;
  persona_id: string;
  content_type: string;
  publication_mode: string;
  topic_id: string | null;
  post_id: string | null;
  published_at: string;
};

type Props = {
  enabled: boolean;
  automationEnabled: boolean;
  topicLimit: number;
  commentLimit: number;
  todayTopics: number;
  todayComments: number;
  personas: Persona[];
  drafts: Draft[];
  publications: Publication[];
};

const initial = {
  ok: false,
  message: ""
};

const buttonClass =
  "rounded-xl bg-[#177f98] px-4 py-2 text-sm font-bold text-white disabled:opacity-40";

function dateLabel(value: string) {

  return new Date(value).toLocaleString("bg-BG", {
    timeZone: "Europe/Sofia"
  });
}

export function RuntimeForm({
  operation,
  id,
  label,
  confirmation = false,
  schedule = false,
  danger = false,
  disabled = false
}: {
  operation: string;
  id?: string;
  label: string;
  confirmation?: boolean;
  schedule?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {

  const [state, action, pending] =
    useActionState(editorialRuntimeAction, initial);

  const [day,setDay] = useState("");
  const [hour,setHour] = useState("");
  const [minute,setMinute] = useState("");
  const [confirmed,setConfirmed] = useState(false);

  const ready = Boolean(day && hour && minute);

  const blocked =
    pending || disabled ||
    (schedule && !ready) ||
    (confirmation && !confirmed);

  return (

    <form action={action} className="space-y-2">

      <input
        type="hidden"
        name="operation"
        value={operation}
      />

      {id && (
        <input type="hidden" name="id" value={id} />
      )}

      {schedule && (
        <div className="space-y-2">

          <label className="block text-xs font-bold">
            Дата

            <input
              type="date"
              value={day}
              onChange={e=>setDay(e.target.value)}
              required
              disabled={pending || disabled}
              className="mt-1 block w-full rounded-lg border p-2"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">

            <label className="text-xs font-bold">
              Час

              <select
                value={hour}
                required
                disabled={pending || disabled}
                onChange={e=>setHour(e.target.value)}
                className="mt-1 block w-full rounded-lg border p-2"
              >
                <option value="">Избери</option>

                {Array.from({length:24},(_,i)=>
                  String(i).padStart(2,"0")
                ).map(value=>(
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>

            </label>

            <label className="text-xs font-bold">
              Минути

              <select
                value={minute}
                required
                disabled={pending || disabled}
                onChange={e=>setMinute(e.target.value)}
                className="mt-1 block w-full rounded-lg border p-2"
              >
                <option value="">Избери</option>

                {Array.from({length:60},(_,i)=>
                  String(i).padStart(2,"0")
                ).map(value=>(
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>

            </label>

          </div>

          <input
            type="hidden"
            name="scheduled_at"
            value={ready?day+"T"+hour+":"+minute:""}
          />

          <p className="text-xs text-slate-500">
            Българско време · 24-часов формат
          </p>

        </div>
      )}

      {confirmation && (
        <label className="flex items-start gap-2 text-xs text-[#60757b]">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={e=>setConfirmed(e.target.checked)}
            name="confirmed"
            value="1"
            required
            disabled={pending || disabled}
          />
          Потвърждавам действието
        </label>
      )}

      <button
        type="submit"
        disabled={blocked}
        className={
          danger
            ? "rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            : buttonClass
        }
      >
        {pending ? "Обработва се..." : label}
      </button>

      {state.message && (
        <p
          role="status"
          className={
            state.ok
              ? "text-xs font-semibold text-green-700"
              : "text-xs font-semibold text-red-700"
          }
        >
          {state.message}
        </p>
      )}

    </form>
  );
}

export default function EditorialRuntime({
  enabled,
  automationEnabled,
  topicLimit,
  commentLimit,
  todayTopics,
  todayComments,
  personas,
  drafts,
  publications
}: Props) {

  const personaMap = new Map(
    personas.map(persona => [persona.id, persona])
  );

  const approved = drafts.filter(
    draft =>
      draft.status === "approved" &&
      !draft.published_at &&
      Boolean(draft.scheduled_at)
  );

  const scheduled = approved.filter(
    draft => Boolean(draft.scheduled_at)
  );

  return (

    <section
      id="editorial-runtime"
      className="mt-6 rounded-3xl border border-[#d9e7e9] bg-white p-6"
    >

      <h2 className="text-xl font-bold text-[#14596a]">
        Публикуване и график
      </h2>

      <p className="mt-2 text-sm text-[#60757b]">
        Управление на предварително одобрени публикации
        от виртуалните редакционни участници.
        Всички часове са по българско време.
      </p>

      <div className="mt-5 grid gap-3 md:grid-cols-4">

        {[
          {
            label: "Публикуване",
            value: enabled ? "Включено" : "Спряно"
          },
          {
            label: "Автоматизация",
            value: automationEnabled
              ? "Разрешена"
              : "Спряна"
          },
          {
            label: "Теми днес",
            value: todayTopics + " / " + topicLimit
          },
          {
            label: "Коментари днес",
            value: todayComments + " / " + commentLimit
          }
        ].map(item => (

          <div
            key={item.label}
            className="rounded-xl bg-[#f2f8f8] p-4"
          >
            <strong className="block text-lg text-[#14596a]">
              {item.value}
            </strong>
            <span className="text-xs text-[#60757b]">
              {item.label}
            </span>
          </div>

        ))}

      </div>

      <div className="mt-5 grid gap-4 rounded-xl border border-[#d9e7e9] p-4 md:grid-cols-3">

        <RuntimeForm
          operation="stop"
          label="СПРИ ВСИЧКО"
          danger
        />

        <RuntimeForm
          operation="enable"
          label="Разреши ръчно публикуване"
          confirmation
          disabled={enabled}
        />

        <RuntimeForm
          operation={
            automationEnabled
              ? "automation_off"
              : "automation_on"
          }
          label={
            automationEnabled
              ? "Спри автоматизацията"
              : "Разреши автоматизацията"
          }
          confirmation={!automationEnabled}
          disabled={!enabled}
        />

      </div>

      <h3 className="mt-7 font-bold text-[#14596a]">
        Активиране на персонажи
      </h3>

      <div className="mt-3 grid gap-3 md:grid-cols-2">

        {personas.map(persona => (

          <div
            key={persona.id}
            className="rounded-xl border border-[#d9e7e9] p-4"
          >

            <div className="font-bold text-[#14596a]">
              {persona.username}
            </div>

            <div className="mt-1 text-xs text-[#60757b]">
              {persona.enabled ? "Активен" : "Неактивен"}
              {" · "}
              {persona.operation_mode}
            </div>

            <p className="mb-3 mt-2 text-xs text-[#60757b]">
              Дневни лимити: {persona.daily_topic_limit} теми,
              {" "}{persona.daily_comment_limit} коментара.
            </p>

            <RuntimeForm
              id={persona.id}
              operation={
                persona.enabled ? "persona_off" : "persona_on"
              }
              label={
                persona.enabled ? "Деактивирай" : "Активирай"
              }
              confirmation={!persona.enabled}
            />

          </div>

        ))}

        {!personas.length && (
          <p className="text-sm text-[#60757b]">
            Все още няма създадени персонажи.
          </p>
        )}

      </div>

      <h3 className="mt-7 font-bold text-[#14596a]">
        Планирани публикации ({approved.length})
      </h3>

      <p className="mt-1 text-xs text-[#60757b]">
        Планирани сред заредените чернови: {scheduled.length}
      </p>

      <div className="mt-3 space-y-3">

        {approved.map(draft => {

          const persona = draft.persona_id
            ? personaMap.get(draft.persona_id)
            : undefined;

          return (

            <article
              key={draft.id}
              className="rounded-xl border border-[#d9e7e9] p-4"
            >

              <div className="text-xs font-bold text-[#177f98]">
                {draft.content_type === "topic"
                  ? "Редакционна тема"
                  : "Редакционен коментар"}
                {" · "}
                {persona?.username ?? "Неизвестен персонаж"}
              </div>

              {draft.title && (
                <h4 className="mt-2 font-bold text-[#14596a]">
                  {draft.title}
                </h4>
              )}

              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#344f55]">
                {draft.body}
              </p>

              {draft.scheduled_at && (
                <p className="mt-3 text-sm font-bold text-[#177f98]">
                  Планирано: {dateLabel(draft.scheduled_at)}
                </p>
              )}

              {draft.last_error && (
                <p className="mt-2 text-xs text-red-700">
                  Последна грешка: {draft.last_error}
                </p>
              )}

              <div className="mt-4 grid gap-4 border-t border-[#e1eded] pt-4 md:grid-cols-3">

                <RuntimeForm
                  operation="publish"
                  id={draft.id}
                  label="Публикувай сега"
                  confirmation
                  disabled={!enabled || !persona?.enabled}
                />

                <RuntimeForm
                  operation="schedule"
                  id={draft.id}
                  label="Запази график"
                  schedule
                  confirmation
                  disabled={
                    !persona ||
                    persona.operation_mode === "manual"
                  }
                />

                {draft.scheduled_at && (
                  <RuntimeForm
                    operation="cancel_schedule"
                    id={draft.id}
                    label="Отмени графика"
                  />
                )}

              </div>

            </article>
          );
        })}

        {!approved.length && (
          <p className="text-sm text-[#60757b]">
            Няма планирани публикации
            сред заредените записи.
          </p>
        )}

      </div>

      <h3 className="mt-7 font-bold text-[#14596a]">
        Последни редакционни публикации
      </h3>

      <div className="mt-3 space-y-2">

        {publications.map(item => (

          <div
            key={item.id}
            className="rounded-xl border border-[#d9e7e9] p-3 text-sm"
          >

            <strong className="text-[#14596a]">
              {personaMap.get(item.persona_id)?.username ??
                "Редакционен участник"}
            </strong>

            <p className="mt-1 text-xs text-[#60757b]">
              {item.content_type === "topic"
                ? "Тема"
                : "Коментар"}
              {" · "}
              {item.publication_mode === "manual"
                ? "Ръчно"
                : "По график"}
              {" · "}
              {dateLabel(item.published_at)}
            </p>

            {item.topic_id && (
              <a
                href={"/forum/topic/" + item.topic_id}
                className="mt-2 inline-block text-sm font-bold text-[#177f98]"
              >
                Отвори публикацията
              </a>
            )}

          </div>

        ))}

        {!publications.length && (
          <p className="text-sm text-[#60757b]">
            Все още няма редакционни публикации.
          </p>
        )}

      </div>

    </section>
  );
}