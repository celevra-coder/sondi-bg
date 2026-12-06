"use client";

import { useActionState, useState } from "react";

import {
  saveEditorialDraft,
  reviewEditorialDraft,
  deleteEditorialDraft
} from "./draft-actions";

import {RuntimeForm} from "./EditorialRuntime";

type Persona = {
  id: string;
  username: string;
  enabled: boolean;
  operation_mode: string;
};

type Category = {
  id: string;
  title: string;
};

type Topic = {
  id: string;
  title: string;
};

type Draft = {
  id: string;
  persona_id: string | null;
  content_type: string;
  category_id: string | null;
  topic_id: string | null;
  reply_to_post_id: string | null;
  title: string | null;
  body: string;
  editorial_notes: string;
  status: string;
  ai_generated: boolean;
  created_at: string;
  published_at: string | null;
  scheduled_at: string | null;
  last_error: string | null;
};

type Props = {
  personas: Persona[];
  categories: Category[];
  topics: Topic[];
  drafts: Draft[];
  contentType: "topic" | "comment";
  enabled: boolean;
  automationEnabled: boolean;
};

const initialState = {
  ok: false,
  message: ""
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d9e7e9] p-3 text-slate-900";

const labels: Record<string, string> = {
  draft: "Чернова",
  approved: "Одобрена",
  rejected: "Отхвърлена",
  archived: "Архивирана"
};

function DraftForm({
  personas,
  categories,
  topics,
  draft,
  fixedType
}: {
  personas: Persona[];
  categories: Category[];
  topics: Topic[];
  draft?: Draft;
  fixedType?: "topic" | "comment";
}) {

  const [type] = useState(
    draft?.content_type ?? fixedType ?? "topic"
  );

  const [state, action, pending] =
    useActionState(
      saveEditorialDraft,
      initialState
    );

  return (
    <form action={action} className="mt-4 space-y-4">

      {draft && (
        <input
          type="hidden"
          name="draft_id"
          value={draft.id}
        />
      )}

      <fieldset
        disabled={pending}
        className="space-y-4"
      >

        {draft ? (
          <>
            <input
              type="hidden"
              name="persona_id"
              value={draft.persona_id ?? ""}
            />

            <input
              type="hidden"
              name="content_type"
              value={type}
            />
          </>
        ) : (
          <>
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

            <input type="hidden" name="content_type" value={type}/>
          </>
        )}

        {type === "topic" ? (
          <>

            <label className="block text-sm font-bold">
              Категория

              <select
                name="category_id"
                required
                defaultValue={draft?.category_id ?? ""}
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
              Заглавие

              <input
                name="title"
                defaultValue={draft?.title ?? ""}
                maxLength={180}
                className={inputClass}
              />
            </label>

          </>
        ) : (
          <>

            <label className="block text-sm font-bold">
              Тема за коментиране

              <select
                name="topic_id"
                required
                defaultValue={draft?.topic_id ?? ""}
                className={inputClass}
              >
                <option value="">
                  Избери тема
                </option>

                {topics.map(item => (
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
              ID на коментар за отговор (незадължително)

              <input
                name="reply_to_post_id"
                defaultValue={
                  draft?.reply_to_post_id ?? ""
                }
                maxLength={36}
                className={inputClass}
              />
            </label>

          </>
        )}

        <label className="block text-sm font-bold">
          Съдържание

          <textarea
            name="body"
            rows={7}
            defaultValue={draft?.body ?? ""}
            maxLength={
              type === "topic" ? 20000 : 12000
            }
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-bold">
          Вътрешни редакционни бележки

          <textarea
            name="editorial_notes"
            rows={3}
            maxLength={4000}
            defaultValue={
              draft?.editorial_notes ?? ""
            }
            className={inputClass}
          />
        </label>

      </fieldset>

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {pending
          ? "Записване..."
          : draft
            ? "Запази промените"
            : "Създай чернова"}
      </button>

      {state.message && (
        <p
          role="status"
          className={
            "text-sm font-bold " +
            (state.ok
              ? "text-green-700"
              : "text-red-700")
          }
        >
          {state.message}
        </p>
      )}

    </form>
  );
}

function ReviewForm({
  draftId
}: {
  draftId: string;
}) {

  const [state, action, pending] =
    useActionState(
      reviewEditorialDraft,
      initialState
    );

  return (
    <form
      action={action}
      className="mt-4 flex flex-wrap gap-3"
    >

      <input
        type="hidden"
        name="draft_id"
        value={draftId}
      />

      <button
        type="submit"
        name="decision"
        value="approved"
        disabled={pending}
        className="rounded-lg bg-[#177f98] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
      >
        Одобри
      </button>

      <button
        type="submit"
        name="decision"
        value="rejected"
        disabled={pending}
        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700 disabled:opacity-50"
      >
        Отхвърли
      </button>

      {state.message && (
        <p
          role="status"
          className={
            "w-full text-sm " +
            (state.ok
              ? "text-green-700"
              : "text-red-700")
          }
        >
          {state.message}
        </p>
      )}

    </form>
  );
}

function DeleteDraftForm({id}:{id:string}) {

  const [state,action,pending] = useActionState(
    deleteEditorialDraft,initialState
  );

  return (
    <form
      action={action}
      onSubmit={event=>{
        if (!window.confirm(
          "Изтриване на черновата? Графикът също ще бъде премахнат."
        )) event.preventDefault();
      }}
      className="mt-3"
    >
      <input type="hidden" name="draft_id" value={id}/>
      <input type="hidden" name="confirmed" value="1"/>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-40"
      >
        {pending?"Изтриване...":"Изтрий черновата"}
      </button>

      {!state.ok && state.message && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.message}
        </p>
      )}

    </form>
  );
}
export default function EditorialDrafts({
  personas,
  categories,
  topics,
  drafts,
  contentType,
  enabled,
  automationEnabled
}: Props) {

  const [filter, setFilter] = useState("active");
  const [open, setOpen] = useState(false);

  const visible = drafts.filter(item =>
    item.content_type === contentType &&
    (
      filter === "published"
        ? Boolean(item.published_at)
        : !item.published_at && (
            filter === "all" ||
            (filter === "active" &&
              ["draft","approved"].includes(item.status)) ||
            (filter === "scheduled" &&
              Boolean(item.scheduled_at)) ||
            item.status === filter
          )
    )
  );

  return (
    <section
      id={"editorial-drafts-"+contentType}
      className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6"
    >

      <div className="flex flex-wrap items-center justify-between gap-3">

        <h2 className="text-xl font-bold text-[#14596a]">
          {contentType==="topic"?"Чернови на теми":"Чернови на коментари"}
        </h2>

        <button
          type="button"
          disabled={!personas.length}
          onClick={() => setOpen(!open)}
          className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
        >
          {open
            ? "Затвори формата"
            : "+ Нова чернова"}
        </button>

      </div>

      <p className="mt-2 text-sm text-[#60757b]">
        Редактиране, одобряване и публикуване на едно място.
        Одобряването не публикува съдържанието.
      </p>

      {!personas.length && (
        <p className="mt-4 text-sm text-amber-700">
          Първо създай редакционен персонаж.
        </p>
      )}

      {open && personas.length > 0 && (
        <DraftForm
          personas={personas}
          categories={categories}
          topics={topics}
          fixedType={contentType}
        />
      )}

      <div className="mt-6 flex flex-wrap gap-2">

        {[
          ["active","За обработване"],
          ["all","Всички непубликувани"],
          ["scheduled","Планирани"],
          ["published","Публикувани"],
          ["draft", "Чернови"],
          ["approved", "Одобрени"],
          ["rejected", "Отхвърлени"],
          ["archived", "Архивирани"]
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={
              "rounded-lg px-4 py-2 text-sm font-bold " +
              (filter === id
                ? "bg-[#177f98] text-white"
                : "bg-[#f2f8f8] text-[#14596a]")
            }
          >
            {label}
          </button>
        ))}

      </div>

      <div className="mt-5 space-y-4">

        {visible.map(draft => {

          const author = personas.find(
            item => item.id === draft.persona_id
          );

          const editable =
            !draft.published_at &&
            draft.status !== "archived";

          return (
            <article
              key={draft.id}
              className="rounded-xl border border-[#d9e7e9] p-5"
            >

              <div className="flex flex-wrap justify-between gap-3">

                <div>

                  <strong className="text-[#14596a]">
                    {draft.title ||
                      ("Към тема: " +
                        (topics.find(t=>t.id===draft.topic_id)?.title ??
                         "Недостъпна тема"))}
                  </strong>

                  <p className="mt-1 text-xs text-[#60757b]">
                    {author?.username ??
                      "Недостъпен персонаж"}
                    {" | "}
                    Виртуален редакционен участник
                  </p>

                </div>

                <span className="text-sm font-bold text-[#14596a]">
                  {draft.published_at ? "Публикувана" : labels[draft.status] ??
                    draft.status}
                </span>

              </div>

              <p className="mt-4 whitespace-pre-wrap break-words text-sm">
                {draft.body}
              </p>

              <p className="mt-3 text-xs text-[#60757b]">
                {draft.ai_generated
                  ? "AI генерирана чернова"
                  : "Ръчно създадена чернова"}
              </p>

              {editable && (
                <details className="mt-4 border-t border-[#d9e7e9] pt-3">

                  <summary className="cursor-pointer text-sm font-bold text-[#14596a]">
                    Редактирай черновата
                  </summary>

                  <DraftForm
                    key={`${draft.id}-${draft.status}`}
                    draft={draft}
                    personas={personas}
                    categories={categories}
                    topics={topics}
                  />

                </details>
              )}

              {!draft.published_at &&
               draft.status === "draft" && (
                <ReviewForm draftId={draft.id} />
              )}


              {!draft.published_at && draft.status === "approved" && (

                <div className="mt-4 space-y-3 rounded-xl bg-[#f2f8f8] p-4">

                  {draft.scheduled_at && (
                    <p className="font-bold text-[#177f98]">
                      Планирано: {
                        new Date(draft.scheduled_at).toLocaleString(
                          "bg-BG",
                          {timeZone:"Europe/Sofia"}
                        )
                      }
                    </p>
                  )}

                  {draft.last_error && (
                    <p className="text-sm text-red-700">
                      Последна грешка: {draft.last_error}
                    </p>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">

                    <RuntimeForm
                      operation="publish"
                      id={draft.id}
                      label="Публикувай сега"
                      confirmation
                      disabled={!enabled || !author?.enabled}
                    />

                    <RuntimeForm
                      operation="schedule"
                      id={draft.id}
                      label="Запази график"
                      schedule
                      confirmation
                      disabled={
                        !enabled ||
                        !automationEnabled ||
                        !author?.enabled ||
                        author?.operation_mode==="manual"
                      }
                    />

                  </div>

                  {!enabled && (
                    <p className="text-sm text-amber-800">
                      Публикуването е спряно. Разреши го от „График“.
                    </p>
                  )}

                  {!automationEnabled && (
                    <p className="text-sm text-amber-800">
                      Автоматизацията е изключена. Включи я от „График“.
                    </p>
                  )}

                  {!author?.enabled && (
                    <p className="text-sm text-amber-800">
                      Персонажът не е активен.
                    </p>
                  )}

                  {author?.operation_mode==="manual" && (
                    <p className="text-sm text-amber-800">
                      Персонажът е в ръчен режим.
                      Избери полуавтоматичен режим от „Персонажи“.
                    </p>
                  )}

                  {draft.scheduled_at && (
                    <RuntimeForm
                      operation="cancel_schedule"
                      id={draft.id}
                      label="Отмени графика"
                    />
                  )}

                </div>

              )}

              {!draft.published_at && (
                <DeleteDraftForm id={draft.id}/>
              )}

            </article>
          );
        })}

        {!visible.length && (
          <p className="text-sm text-[#60757b]">
            Няма чернови в избрания раздел.
          </p>
        )}

      </div>

    </section>
  );
}