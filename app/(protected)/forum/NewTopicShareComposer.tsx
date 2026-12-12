"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  type ForumShareDraft,
  readForumShareContext,
  loadForumShareDraft,
  updateForumShareDraft,
  publishForumShare,
  cancelForumShare,
} from "@/lib/sondi-forum-share-client";

import ComposerToolbar, {
  useComposerPhotos,
} from "./ComposerToolbar";

type Category = {
  id: string;
  name: string;
  parent_id: string | null;
};

export default function NewTopicShareComposer({
  categories,
  children,
}: {
  categories: Category[];
  children: ReactNode;
}) {

  const [context, setContext] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [draft, setDraft] =
    useState<ForumShareDraft | null>(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const editor = useRef<HTMLTextAreaElement>(null);

  const media = useComposerPhotos(6);

  const [publishedId, setPublishedId] =
    useState("");
  const [categoryId, setCategoryId] = useState("");
  const [coordinates, setCoordinates] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  useEffect(() => {

    let active = true;

    async function restore() {

      const id = readForumShareContext(
        window.location.href
      );

      try {

        if (!id) return;

        if (active) setContext(id);

        const loaded =
          await loadForumShareDraft(id);

        if (
          loaded.destination_type !== "new_topic"
        ) {
          throw new Error(
            "Тази чернова принадлежи на съществуваща дискусия."
          );
        }

        if (!active) return;

        setDraft(loaded);
        setTitle(loaded.title);
        setBody(loaded.body);
        setCategoryId(loaded.category_id ?? "");
        setCoordinates(loaded.include_coordinates);
        setConfirmed(false);

      } catch (e) {

        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : "Черновата не може да бъде заредена."
          );
        }

      } finally {

        if (active) setLoading(false);

      }
    }

    void restore();

    return () => {
      active = false;
    };

  }, []);

  const report =
    draft?.prepared_snapshot?.report_text;

  const graphical =
    report === "SONDI_GRAPHICAL_REPORT_SNAPSHOT_V2";

  const mapPoint =
    draft?.source_type === "map_point";

  const validMapPoint =
    mapPoint &&
    typeof draft?.latitude === "number" &&
    typeof draft?.longitude === "number" &&
    Number.isFinite(draft.latitude) &&
    Number.isFinite(draft.longitude) &&
    draft.latitude >= 40 &&
    draft.latitude <= 45 &&
    draft.longitude >= 20 &&
    draft.longitude <= 30;

  const supported = !!draft && (
    validMapPoint ||
    (
      ["groundwater", "mineral_water", "lithology"]
        .includes(draft.source_type) &&
      !!report
    )
  );

  const names: Record<string, string> = {
    map_point: "Точка от картата",
    groundwater: "Анализ за подземни води",
    mineral_water: "Анализ за минерални води",
    lithology: "Литоложки анализ",
  };

  const publishBlocker =
    !supported
      ? mapPoint
        ? "Избери валидна точка от картата."
        : "Прикаченото съдържание не е готово."
      : !categories.some(item => item.id === categoryId)
        ? "Избери категория."
        : title.trim().length < 5
          ? "Въведи заглавие от поне 5 знака."
          : body.trim().length < 10
            ? "Напиши текст от поне 10 знака."
            : mapPoint && !coordinates
              ? "Разреши публикуването на точните координати."
              : !confirmed
                ? "Потвърди публичното споделяне."
                : "";

  function resetConsent() {
    setConfirmed(false);
  }

  async function publish() {

    if (publishedId) {

      if (lock.current) return;

      lock.current = true;
      setBusy(true);
      setError("");

      try {

        await media.uploadAll(
          "topic",
          publishedId
        );

        window.location.assign(
          "/forum/topic/" + publishedId
        );

      } catch (e) {

        setError(
          e instanceof Error
            ? e.message
            : "Снимките не могат да бъдат качени."
        );

      } finally {

        lock.current = false;
        setBusy(false);

      }

      return;

    }

    if (
      !draft ||
      !confirmed ||
      !supported ||
      lock.current
    ) return;

    if (
      !categories.some((item) => item.id === categoryId) ||
      title.trim().length < 5 ||
      body.trim().length < 10
    ) {
      setError(
        "Избери категория и попълни заглавие и текст."
      );
      return;
    }

    if (mapPoint && !coordinates) {
      setError(
        "Споделянето на точката изисква съгласие за координатите."
      );
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");

    try {

      const prepared = await media.prepareAll();

      const updated =
        await updateForumShareDraft(
          draft,
          {
            category_id: categoryId,
            title,
            body,
            include_coordinates: coordinates,
          }
        );

      setDraft(updated);

      if (updated.status !== "ready") {
        throw new Error(
          "Прикаченото съдържание не е готово за публикуване."
        );
      }

      const result =
        await publishForumShare(updated, true);

      const id =
        result.published?.published_topic_id;

      if (
        typeof id !== "string" ||
        !/^[0-9a-f-]{36}$/i.test(id)
      ) {
        throw new Error(
          "Публикацията не може да бъде потвърдена."
        );
      }

      setPublishedId(id);

      await media.uploadAll(
        "topic",
        id,
        prepared
      );

      window.location.assign(
        "/forum/topic/" + id
      );

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Темата не може да бъде публикувана."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }
  }

  async function cancel() {

    if (publishedId) return;

    if (!draft || lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {

      await cancelForumShare(draft.id);

      const url = new URL(
        window.location.href
      );

      url.searchParams.delete("forum_share");

      window.history.replaceState(
        window.history.state,
        "",
        url.pathname + url.search
      );

      setDraft(null);
      setContext(null);
      setConfirmed(false);

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Черновата не може да бъде отменена."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }
  }

  if (loading) {
    return (
      <p className="p-4 text-sm text-[#60757b]">
        Зареждане на формата...
      </p>
    );
  }

  if (!context) return <>{children}</>;

  if (!draft) {
    return (
      <div className="rounded-xl border bg-white p-5">
        <p role="alert" className="text-sm text-red-700">
          {error || "Черновата не е достъпна."}
        </p>

        <a
          href="/forum/new"
          className="mt-4 inline-block font-bold text-[#177f98]"
        >
          Създай обикновена тема
        </a>
      </div>
    );
  }

  return (
    <section className="grid gap-4 rounded-2xl border border-[#d9e7e9] bg-white p-5">

      <div className="rounded-xl bg-[#e5f2f4] p-4">

        <p className="text-xs font-bold uppercase text-[#177f98]">
          Сподели в общността
        </p>

        <h2 className="mt-2 text-lg font-bold text-[#14596a]">
          Нова тема с прикачено съдържание
        </h2>

      </div>

      <label className="grid gap-2 text-sm font-bold text-[#14596a]">

        Категория

        <select
          value={categoryId}
          disabled={busy || !!publishedId}
          onChange={(event) => {
            setCategoryId(event.target.value);
            resetConsent();
          }}
          className="rounded-xl border border-[#cbdedf] bg-white p-3"
        >
          <option value="">
            Избери категория
          </option>

          {categories
            .filter((item) => !item.parent_id)
            .map((item) => (
              <optgroup
                key={item.id}
                label={item.name}
              >
                <option value={item.id}>
                  {item.name}
                </option>

                {categories
                  .filter((child) =>
                    child.parent_id === item.id
                  )
                  .map((child) => (
                    <option
                      key={child.id}
                      value={child.id}
                    >
                      {child.name}
                    </option>
                  ))}
              </optgroup>
            ))}
        </select>

      </label>

      <label className="grid gap-2 text-sm font-bold text-[#14596a]">

        Заглавие

        <input
          value={title}
          disabled={busy || !!publishedId}
          maxLength={180}
          onChange={(event) => {
            setTitle(event.target.value);
            resetConsent();
          }}
          placeholder="Заглавие на темата"
          className="rounded-xl border border-[#cbdedf] p-3"
        />

      </label>

      <label className="grid gap-2 text-sm font-bold text-[#14596a]">

        Какво искаш да споделиш?

        <textarea
          ref={editor}
          value={body}
          disabled={busy || !!publishedId}
          rows={6}
          maxLength={20000}
          onChange={(event) => {
            setBody(event.target.value);
            resetConsent();
          }}
          placeholder="Напиши своя текст..."
          className="rounded-xl border border-[#cbdedf] p-3 font-normal !text-[16px] !leading-[1.65]"
        />

      </label>

      <ComposerToolbar
        editor={editor}
        value={body}
        onChange={(value) => {
          setBody(value);
          resetConsent();
        }}
        media={media}
        disabled={busy}
        textDisabled={!!publishedId}
      />

      <div className="rounded-xl border border-[#b8d5dc] bg-[#f5fafa] p-4">

        <p className="text-xs font-bold uppercase text-[#177f98]">
          Прикачено съдържание
        </p>

        <h3 className="mt-2 font-bold text-[#14596a]">
          {names[draft.source_type] || "Няма прикачен анализ"}
        </h3>

        {graphical && (

          <a
            href={
              "/api/forum/share/report/" +
              encodeURIComponent(draft.id) +
              "?preview=1"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 block rounded-xl bg-[#177f98] px-4 py-3 text-center text-sm font-bold text-white"
          >
            Отвори целия анализ ↗
          </a>

        )}

        {report && !graphical && (

          <details className="mt-3 rounded-lg border bg-white p-3">

            <summary className="cursor-pointer text-sm font-bold">
              Прегледай текста на анализа
            </summary>

            <div className="mt-3 max-h-[450px] overflow-auto whitespace-pre-wrap break-words text-sm text-[#344f55]">
              {report}
            </div>

            <p className="mt-3 text-xs text-[#60757b]">
              Потребителско копие на анализа.
              Текстът може да съдържа координати,
              дори когато те не се показват отделно.
            </p>

          </details>

        )}

        {draft.latitude !== null &&
          draft.longitude !== null && (

            <>

              <p className="mt-3 text-sm text-[#60757b]">
                {draft.latitude.toFixed(7)},
                {" "}
                {draft.longitude.toFixed(7)}
              </p>

              <label className="mt-3 flex items-start gap-2 text-sm">

                <input
                  type="checkbox"
                  checked={coordinates}
                  disabled={busy || !!publishedId || graphical}
                  onChange={(event) => {
                    setCoordinates(event.target.checked);
                    resetConsent();
                  }}
                />

                {graphical
                  ? "Пълното копие включва координатите."
                  : "Публикувай точните координати в информационната карта."}

              </label>

            </>

          )}

      </div>

      <label className="flex items-start gap-2 text-sm">

        <input
          type="checkbox"
          checked={confirmed}
          disabled={busy || !!publishedId}
          onChange={(event) =>
            setConfirmed(event.target.checked)
          }
        />

        Прегледах съдържанието и потвърждавам,
        че може да бъде публично.

      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {!publishedId && publishBlocker && (
        <p
          role="status"
          className="rounded-lg bg-[#edf6f7] p-3 text-sm text-[#365d66]"
        >
          {publishBlocker}
        </p>
      )}

      <button
        type="button"
        disabled={
          busy ||
          (!publishedId && (
          !!publishBlocker
          ))
        }
        onClick={() => void publish()}
        className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-40"
      >
        {busy
          ? "Публикува се..."
          : publishedId
            ? (error ? "Опитай отново" : "Публикува се...")
            : "Публикувай темата"}
      </button>

      {publishedId && !busy && (

        <a
          href={"/forum/topic/" + publishedId}
          className="text-sm font-bold text-[#177f98]"
        >
          Отвори публикуваната тема
        </a>

      )}

      <details className="text-sm">

        <summary className="cursor-pointer font-semibold text-red-700">
          Откажи споделянето
        </summary>

        <p className="mt-2 text-[#60757b]">
          Черновата и прикаченият анализ няма да бъдат публикувани.
        </p>

        <button
          type="button"
          disabled={busy || !!publishedId}
          onClick={() => void cancel()}
          className="mt-3 rounded-lg bg-red-700 px-4 py-2 font-bold text-white"
        >
          Потвърди отказа
        </button>

      </details>

    </section>
  );
}