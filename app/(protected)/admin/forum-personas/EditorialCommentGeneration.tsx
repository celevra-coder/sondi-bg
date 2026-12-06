"use client";

import { useState, useRef } from "react";
import { generateEditorialComment } from "./comment-generation-actions";
import { previewEditorialComment } from "./comment-preview-actions";

type Persona = {
  id: string;
  username: string;
};

type Topic = {
  id: string;
  title: string;
};

type Post = {
  id: string;
  body: string;
  own: boolean;
  editorial: boolean;
};

type Props = {
  personas: Persona[];
  topics: Topic[];
  dailyBudget: number;
};

const inputClass =
  "mt-2 w-full rounded-xl border border-[#d9e7e9] p-3 text-slate-900";

export default function EditorialCommentGeneration({
  personas,
  topics,
  dailyBudget
}: Props) {

  const [personaId, setPersonaId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [loadedTopicId, setLoadedTopicId] = useState("");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const [posts, setPosts] = useState<Post[]>([]);
  const [replyId, setReplyId] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [history, setHistory] = useState("");

  const [direction, setDirection] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const generationLock = useRef(false);
  const [generationMessage, setGenerationMessage] = useState("");
  const [generationOk, setGenerationOk] = useState(false);
  const [message, setMessage] = useState("");

  function resetPreview() {
    setGenerationMessage("");
    setGenerationOk(false);
    setLoadedTopicId("");
    setTitle("");
    setBody("");
    setPosts([]);
    setReplyId("");
    setReplyBody("");
    setHistory("");
    setConfirmed(false);
    setMessage("");
  }

  async function loadPreview() {

    if (!topicId || !personaId || loading || generationLock.current) return;

    resetPreview();
    setLoading(true);

    try {

      const result =
        await previewEditorialComment(topicId,personaId);

      if (
        !result.ok ||
        result.topicId !== topicId
      ) {
        setMessage(result.message);
        return;
      }

      setLoadedTopicId(result.topicId);
      setTitle(result.title ?? "");
      setBody(result.body ?? "");
      setPosts(result.posts ?? []);
      setHistory(result.history ?? "");
      setMessage(result.message);

    } catch {
      setMessage(
        "Контекстът не може да бъде зареден."
      );
    } finally {
      setLoading(false);
    }
  }

  const previewReady =
    Boolean(loadedTopicId) &&
    loadedTopicId === topicId;

  const canGenerate =
    previewReady &&
    Boolean(personaId) &&
    confirmed &&
    dailyBudget > 0 &&
    !loading &&
    !generating &&
    Boolean(title.trim() || body.trim()) &&
    (!replyId || Boolean(replyBody.trim()));

  async function handleGenerate() {

    if (!canGenerate || generationLock.current) {
      return;
    }

    generationLock.current = true;
    setGenerating(true);
    setGenerationMessage("");
    setGenerationOk(false);

    try {

      const result =
        await generateEditorialComment({
          personaId,
          topicId,
          replyToPostId: replyId,
          title,
          body,
          replyBody,
          history,
          direction,
          privacyConfirmed: confirmed
        });

      setGenerationOk(result.ok);
      setGenerationMessage(result.message);

      if (result.ok) {
        setConfirmed(false);
      }

    } catch {

      setGenerationMessage(
        "Генерирането не приключи успешно."
      );

    } finally {

      generationLock.current = false;
      setGenerating(false);
    }
  }

  return (
    <section
      id="editorial-comment-generation"
      className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-6"
    >

      <h2 className="text-xl font-bold text-[#14596a]">
        AI предложения за редакционни коментари
      </h2>

      <p className="mt-2 text-sm text-[#60757b]">
        Подготви контекст за коментар от обозначен
        виртуален редакционен участник.
        Прегледът не изпраща информация към AI.
      </p>

      <fieldset disabled={generating} className="mt-5 space-y-4">

        <label className="block text-sm font-bold">
          Редакционен персонаж

          <select
            value={personaId}
            disabled={loading}
            onChange={event => {
              setPersonaId(event.target.value);
              resetPreview();
            }}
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
          Публична дискусия

          <select
            value={topicId}
            disabled={loading}
            onChange={event => {
              setTopicId(event.target.value);
              resetPreview();
            }}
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

        <button
          type="button"
          disabled={!topicId || !personaId || loading}
          onClick={loadPreview}
          className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
        >
          {loading
            ? "Зареждане..."
            : "Преглед на контекста"}
        </button>

        {message && (
          <p role="status" className="text-sm text-[#14596a]">
            {message}
          </p>
        )}

        {previewReady && (
          <div className="space-y-4 rounded-xl border border-[#d9e7e9] bg-[#f7fbfb] p-5">

            <h3 className="font-bold text-[#14596a]">
              Контекст за административен преглед
            </h3>

            <label className="block text-sm font-bold">
              Заглавие на темата

              <input
                value={title}
                maxLength={180}
                onChange={event => {
                  setTitle(event.target.value);
                  setConfirmed(false);
                }}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-bold">
              Съдържание на темата

              <textarea
                value={body}
                rows={7}
                maxLength={4000}
                onChange={event => {
                  setBody(event.target.value);
                  setConfirmed(false);
                }}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-bold">
              Към кого е насочен коментарът?

              <select
                value={replyId}
                onChange={event => {

                  const id = event.target.value;

                  setReplyId(id);

                  setReplyBody(
                    posts.find(post => post.id === id)
                      ?.body ?? ""
                  );

                  setConfirmed(false);
                }}
                className={inputClass}
              >
                <option value="">
                  Общ коментар към темата
                </option>

                {posts.map((post, index) => (
                  <option
                    key={post.id}
                    value={post.id}
                  >
                    {post.own
                      ? "Собствена реплика: "
                      : `Коментар ${index + 1}: `}
                    {post.body.slice(0, 100)}
                  </option>
                ))}
              </select>
            </label>

            {replyId && (
              <label className="block text-sm font-bold">
                Съдържание на избрания коментар

                <textarea
                  value={replyBody}
                  rows={5}
                  maxLength={2500}
                  onChange={event => {
                    setReplyBody(event.target.value);
                    setConfirmed(false);
                  }}
                  className={inputClass}
                />
              </label>
            )}

            <details className="rounded-xl border bg-white p-3" open>
              <summary className="cursor-pointer font-bold text-[#14596a]">
                История на дискусията
              </summary>

              <p className="my-2 text-xs text-slate-500">
                Прегледай предишните реплики, включително
                собствените коментари на персонажа.
                Премахни личните и ненужните подробности.
                Историята е ограничена до 5000 знака.
              </p>

              <textarea
                value={history}
                rows={7}
                maxLength={5000}
                onChange={event=>{
                  setHistory(event.target.value);
                  setConfirmed(false);
                }}
                className={inputClass}
              />
            </details>

            <label className="block text-sm font-bold">
              Насоченост на редакционния отговор

              <textarea
                value={direction}
                rows={4}
                maxLength={2000}
                onChange={event => {
                  setDirection(event.target.value);
                  setConfirmed(false);
                }}
                placeholder="Например: предложи практически въпрос или конструктивно допълнение към дискусията."
                className={inputClass}
              />
            </label>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">

              Автоматичното филтриране може да пропусне
              имена и други идентифициращи подробности.
              Премахни ги преди генериране.

            </div>

            <label className="flex items-start gap-3 text-sm">

              <input
                type="checkbox"
                checked={confirmed}
                onChange={event =>
                  setConfirmed(event.target.checked)
                }
                className="mt-1"
              />

              <span>
                Прегледах контекста и премахнах
                личните и идентифициращите данни.
              </span>

            </label>

            <button
              type="button"
              disabled={!canGenerate}
              onClick={handleGenerate}
              className="rounded-xl bg-[#177f98] px-6 py-3 font-bold text-white disabled:opacity-50"
            >
              {generating
                ? "Генериране..."
                : "Генерирай редакционен коментар"}
            </button>

            {generationMessage && (
              <p
                role="status"
                className={
                  "text-sm font-bold " +
                  (generationOk
                    ? "text-green-700"
                    : "text-red-700")
                }
              >
                {generationMessage}
              </p>
            )}

            <p className="text-xs text-[#60757b]">
              Резултатът се записва в редакционните
              чернови за преглед и одобряване.
              Няма директно публикуване.
            </p>

          </div>
        )}

        {dailyBudget <= 0 && (
          <p className="text-sm text-amber-700">
            Дневният AI бюджет е 0 EUR.
            Прегледът на контекста остава достъпен.
          </p>
        )}

      </fieldset>

    </section>
  );
}