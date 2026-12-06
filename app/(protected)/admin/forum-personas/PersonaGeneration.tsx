"use client";

import { useActionState, useState } from "react";

import {
  generatePersonaProposals,
  reviewPersonaProposals
} from "./generation-actions";

type Proposal = {
  id: string;
  username: string;
  avatar_url: string | null;
  bio: string;
  personality: string;
  writing_style: string;
  interests: string[];
  knowledge_level: string;
  status: string;
  created_at: string;
};

type Props = {
  proposals: Proposal[];
  batchSize: number;
  dailyBudget: number;
  model: string;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d9e7e9] p-3 text-slate-900";

const initialState = {
  ok: false,
  message: ""
};

export default function PersonaGeneration({
  proposals,
  batchSize,
  dailyBudget,
  model
}: Props) {

  const [selected, setSelected] =
    useState<string[]>([]);

  const [count, setCount] =
    useState(Math.min(5, batchSize));

  const [generationState, generate, generating] =
    useActionState(
      generatePersonaProposals,
      initialState
    );

  const [reviewState, review, reviewing] =
    useActionState(
      reviewPersonaProposals,
      initialState
    );

  const pending = proposals.filter(
    item => item.status === "pending"
  );

  const selectedIds = pending
    .filter(item => selected.includes(item.id))
    .map(item => item.id);

  const busy = generating || reviewing;

  function toggle(id: string) {
    setSelected(current =>
      current.includes(id)
        ? current.filter(value => value !== id)
        : [...current, id]
    );
  }

  return (
    <section
      id="persona-generation"
      className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6"
    >

      <h2 className="text-xl font-bold text-[#14596a]">
        Масово AI генериране
      </h2>

      <p className="mt-2 text-sm text-[#60757b]">
        Създаване на предложения за обозначени
        виртуални редакционни персонажи.
        Всички предложения подлежат на одобряване.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">

        {[
          ["AI модел", model],
          ["Максимална партида", batchSize],
          ["Дневен бюджет", `${dailyBudget} EUR`]
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-xl bg-[#f2f8f8] p-4"
          >
            <div className="text-xs text-[#60757b]">
              {label}
            </div>

            <strong className="text-[#14596a]">
              {value}
            </strong>
          </div>
        ))}

      </div>

      <form action={generate} className="mt-5">

        <fieldset
          disabled={busy || dailyBudget <= 0}
          className="space-y-4"
        >

          <label className="block text-sm font-bold">
            Брой персонажи

            <input
              type="number"
              name="count"
              min={1}
              max={batchSize}
              step={1}
              required
              value={count}
              onChange={event =>
                setCount(Number(event.target.value))
              }
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-bold">
            Тематична насоченост

            <textarea
              name="direction"
              maxLength={2000}
              rows={4}
              placeholder="Например: напояване, кладенци, минерални води, земеделие и образователни дискусии."
              className={inputClass}
            />
          </label>

          <button
            type="submit"
            disabled={
              busy ||
              dailyBudget <= 0 ||
              count < 1 ||
              count > batchSize ||
              !Number.isInteger(count)
            }
            className="rounded-xl bg-[#177f98] px-6 py-3 font-bold text-white disabled:opacity-50"
          >
            {generating
              ? "Генериране..."
              : `Генерирай ${count} предложения`}
          </button>

        </fieldset>

        {dailyBudget <= 0 && (
          <p className="mt-3 text-sm text-amber-700">
            AI генерирането е блокирано,
            защото дневният бюджет е 0 EUR.
          </p>
        )}

        {generationState.message && (
          <p
            role="status"
            className={
              "mt-4 text-sm font-bold " +
              (generationState.ok
                ? "text-green-700"
                : "text-red-700")
            }
          >
            {generationState.message}
          </p>
        )}

      </form>

      <div className="mt-8 border-t border-[#d9e7e9] pt-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h3 className="text-lg font-bold text-[#14596a]">
            Предложения за одобряване ({pending.length})
          </h3>

          <button
            type="button"
            disabled={busy || !pending.length}
            onClick={() =>
              setSelected(
                selectedIds.length === pending.length
                  ? []
                  : pending.map(item => item.id)
              )
            }
            className="rounded-lg bg-[#f2f8f8] px-4 py-2 text-sm font-bold text-[#14596a] disabled:opacity-50"
          >
            {pending.length > 0 &&
             selectedIds.length === pending.length
              ? "Премахни избора"
              : "Избери всички"}
          </button>

        </div>

        <form action={review} className="mt-4">

          {selectedIds.map(id => (
            <input
              key={id}
              type="hidden"
              name="proposal_id"
              value={id}
            />
          ))}

          <div className="grid gap-4 md:grid-cols-2">

            {pending.map(item => (
              <article
                key={item.id}
                className="rounded-xl border border-[#d9e7e9] p-5"
              >

                <div className="flex items-start gap-3">

                  <input
                    type="checkbox"
                    checked={selected.includes(item.id)}
                    disabled={busy}
                    onChange={() => toggle(item.id)}
                    aria-label={`Избери ${item.username}`}
                    className="mt-2 h-5 w-5"
                  />

                  {item.avatar_url &&
                   /^(?:\/forum-avatars\/(?:water|funny|animals|professions)\/(?:0[1-9]|1[0-2])\.webp|\/api\/forum\/avatar-library\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(item.avatar_url) && (
                    <img
                      src={item.avatar_url}
                      alt=""
                      className="h-14 w-14 rounded-full object-cover"
                    />
                  )}

                  <div>
                    <strong className="text-[#14596a]">
                      {item.username}
                    </strong>

                    <p className="text-xs text-[#60757b]">
                      Виртуален редакционен персонаж
                    </p>
                  </div>

                </div>

                <p className="mt-4 whitespace-pre-wrap text-sm">
                  {item.bio}
                </p>

                <details className="mt-4">

                  <summary className="cursor-pointer text-sm font-bold text-[#14596a]">
                    Пълни характеристики
                  </summary>

                  <div className="mt-3 space-y-3 text-sm">

                    <div>
                      <strong>Характер:</strong>
                      <p>{item.personality}</p>
                    </div>

                    <div>
                      <strong>Стил на писане:</strong>
                      <p>{item.writing_style}</p>
                    </div>

                    <div>
                      <strong>Интереси:</strong>
                      <p>{item.interests.join(", ")}</p>
                    </div>

                    <div>
                      <strong>Ниво на познания:</strong>
                      <p>
                        {item.knowledge_level === "beginner"
                          ? "Начинаещ"
                          : item.knowledge_level === "advanced"
                            ? "Напреднал"
                            : "Общи познания"}
                      </p>
                    </div>

                  </div>

                </details>

              </article>
            ))}

          </div>

          {!pending.length && (
            <p className="mt-4 text-sm text-[#60757b]">
              Няма предложения за одобряване.
            </p>
          )}

          {pending.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-3">

              <span className="text-sm font-bold">
                Избрани: {selectedIds.length}
              </span>

              <button
                type="submit"
                name="decision"
                value="approved"
                disabled={
                  busy ||
                  selectedIds.length === 0 ||
                  selectedIds.length > 50
                }
                className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                Одобри избраните
              </button>

              <button
                type="submit"
                name="decision"
                value="rejected"
                disabled={
                  busy ||
                  selectedIds.length === 0 ||
                  selectedIds.length > 50
                }
                className="rounded-xl border border-red-200 px-5 py-3 text-sm font-bold text-red-700 disabled:opacity-50"
              >
                Отхвърли избраните
              </button>

            </div>
          )}

          {reviewing && (
            <p role="status" className="mt-3 text-sm">
              Обработване на предложенията...
            </p>
          )}

          {reviewState.message && (
            <p
              role="status"
              className={
                "mt-4 text-sm font-bold " +
                (reviewState.ok
                  ? "text-green-700"
                  : "text-red-700")
              }
            >
              {reviewState.message}
            </p>
          )}

        </form>

      </div>

      <details className="mt-6 border-t border-[#d9e7e9] pt-4">

        <summary className="cursor-pointer font-bold text-[#14596a]">
          История на обработените предложения
        </summary>

        <div className="mt-4 space-y-2">

          {proposals
            .filter(item => item.status !== "pending")
            .map(item => (
              <div
                key={item.id}
                className="flex flex-wrap justify-between gap-3 rounded-lg bg-[#f2f8f8] p-3 text-sm"
              >
                <span>{item.username}</span>

                <strong>
                  {item.status === "approved"
                    ? "Одобрен"
                    : "Отхвърлен"}
                </strong>
              </div>
            ))}

        </div>

      </details>

    </section>
  );
}