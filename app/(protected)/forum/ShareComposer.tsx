"use client";

import { useEffect, useRef, useState } from "react";


import { publishForumComposition } from "./actions";
import ComposerToolbar, {
  useComposerPhotos,
} from "./ComposerToolbar";
import SavedAnalysisPicker from "./SavedAnalysisPicker";

import {
  type ForumShareDraft,
  createForumShareDraft,
  loadForumShareDraft,
  updateForumShareDraft,
  publishForumShare,
  cancelForumShare,
  readForumShareContext,
  withForumShareContext,
} from "@/lib/sondi-forum-share-client";

export default function ShareComposer({
  topicId,
}: {
  topicId: string;
}) {

  const [body, setBody] = useState("");

  const editor = useRef<HTMLTextAreaElement>(null);

  const media = useComposerPhotos(4);

  const [publishedPostId, setPublishedPostId] =
    useState("");
  const [draft, setDraft] =
    useState<ForumShareDraft | null>(null);

  const [coordinates, setCoordinates] =
    useState(false);

  const [confirmed, setConfirmed] =
    useState(false);

  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const lock = useRef(false);

  const [pickerOpen, setPickerOpen] =
    useState(false);

  useEffect(() => {

    let active = true;

    async function restore() {

      const id = readForumShareContext(
        window.location.href
      );

      try {

        if (!id) return;

        const restored =
          await loadForumShareDraft(id);

        if (
          restored.destination_type !==
            "existing_topic" ||
          restored.destination_topic_id !== topicId
        ) {
          throw new Error(
            "Черновата принадлежи на друга дискусия."
          );
        }

        if (!active) return;

        setDraft(restored);
        setBody(restored.body);

        setCoordinates(
          restored.include_coordinates
        );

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

  }, [topicId]);

  function message(e: unknown) {
    return e instanceof Error
      ? e.message
      : "Операцията не може да бъде изпълнена.";
  }

  function begin() {

    if (lock.current) return false;

    lock.current = true;
    setBusy(true);
    setError("");

    return true;
  }

  function finish() {

    lock.current = false;
    setBusy(false);

  }

  async function saveContext() {

    if (draft) {

      const updated =
        await updateForumShareDraft(
          draft,
          {
            body,
            include_coordinates: false,
          }
        );

      setDraft(updated);

      return updated;
    }

    const created =
      await createForumShareDraft({
        destination_type: "existing_topic",
        destination_topic_id: topicId,
        body,
      });

    setDraft(created);

    return created;
  }

  async function openSavedAnalyses() {

    if (publishedPostId) return;

    if (!begin()) return;

    try {

      const context = await saveContext();

      window.history.replaceState(
        window.history.state,
        "",
        withForumShareContext(
          "/forum/topic/" + topicId,
          context.id
        ) + "#forum-share-composer"
      );

      setPickerOpen(true);

    } catch (e) {

      setError(message(e));

    } finally {

      finish();

    }
  }

  async function openMap() {

    setPickerOpen(false);

    if (publishedPostId) return;

    if (media.photos.length) {

      setError(
        "Първо избери точката от картата, след това добави снимките."
      );

      return;

    }

    if (!begin()) return;

    try {

      const context = await saveContext();

      window.history.replaceState(
        window.history.state,
        "",
        withForumShareContext(
          "/forum/topic/" + topicId,
          context.id
        ) + "#forum-share-composer"
      );

      window.location.assign(
        withForumShareContext(
          "/map",
          context.id
        )
      );

    } catch (e) {

      setError(message(e));

    } finally {

      finish();

    }
  }

  async function publishOrdinaryComment() {

    if (attached || !begin()) return;

    let id = publishedPostId;

    try {

      if (draft?.source_type === "pending") {

        await cancelForumShare(draft.id);

        setDraft(null);
        setPickerOpen(false);

        const url = new URL(window.location.href);

        url.searchParams.delete("forum_share");

        window.history.replaceState(
          window.history.state,
          "",
          url.pathname + url.search + url.hash
        );

      }

    } catch (e) {

      setError(message(e));
      finish();
      return;

    }

    try {

      const prepared = await media.prepareAll();

      if (!id) {

        const form = new FormData();

        form.set("kind", "post");
        form.set("topic_id", topicId);
        form.set("body", body);

        const result =
          await publishForumComposition(form);

        if (!result.ok || !result.id) {

          throw new Error(
            result.error ||
            "Коментарът не може да бъде публикуван."
          );

        }

        id = result.id;
        setPublishedPostId(id);

      }

      await media.uploadAll("post", id, prepared);

      window.location.assign(
        "/forum/topic/" + topicId
      );

    } catch (e) {

      setError(
        (id ? "Коментарът е публикуван. " : "") +
        message(e)
      );

    } finally {

      finish();

    }

  }

  async function publishSharedComment() {

    if (!draft) return;

    if (!publishedPostId && sharedPublishBlocker) {
      setError(sharedPublishBlocker);
      return;
    }

    if (!publishedPostId && pickerOpen) return;

    if (!begin()) return;

    let postId = publishedPostId;

    try {

      const prepared = await media.prepareAll();

      if (postId) {

        await media.uploadAll("post", postId, prepared);

        window.location.assign(
          "/forum/topic/" + topicId
        );

        return;

      }

      if (!body.trim()) {
        throw new Error(
          "Напиши коментар към споделеното съдържание."
        );
      }

      if (!confirmed) {
        throw new Error(
          "Потвърди публичното споделяне."
        );
      }

      if (
        draft.source_type === "map_point" &&
        !coordinates
      ) {
        throw new Error(
          "Споделянето на точка изисква съгласие за координатите."
        );
      }

      const updated =
        await updateForumShareDraft(
          draft,
          {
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

      const published =
        await publishForumShare(updated, true);

      if (
        published.published?.published_topic_id !==
        topicId
      ) {
        throw new Error(
          "Публикацията не може да бъде потвърдена."
        );
      }

      const savedId =
        published.published?.published_post_id;

      if (
        typeof savedId !== "string" ||
        !/^[0-9a-f-]{36}$/i.test(savedId)
      ) {

        setError(
          "Коментарът е публикуван, но снимките не могат да бъдат свързани. Отвори дискусията."
        );

        setPublishedPostId("published");
        return;

      }

      postId = savedId;
      setPublishedPostId(savedId);

      await media.uploadAll(
        "post",
        savedId,
        prepared
      );

      window.location.assign(
        "/forum/topic/" + topicId
      );

    } catch (e) {

      setError(
        (postId ? "Коментарът е публикуван. " : "") +
        message(e)
      );

    } finally {

      finish();

    }
  }

  async function removeAttachment() {

    if (publishedPostId) return;

    if (!draft || !begin()) return;

    try {

      await cancelForumShare(draft.id);

      setDraft(null);
      setPickerOpen(false);
      setCoordinates(false);
      setConfirmed(false);

      const url = new URL(
        window.location.href
      );

      url.searchParams.delete("forum_share");

      window.history.replaceState(
        window.history.state,
        "",
        url.pathname +
        url.search +
        url.hash
      );

      // Keep the comment text in the composer.

    } catch (e) {

      setError(message(e));

    } finally {

      finish();

    }
  }

  const attached =
    !!draft &&
    draft.source_type !== "pending";

  const sourceNames: Record<string, string> = {
    map_point: "Точка от картата",
    groundwater: "Анализ за подземни води",
    mineral_water: "Анализ за минерални води",
    lithology: "Литоложки анализ",
    pdf: "PDF доклад",
  };

  // SONDI_MAP_POINT_PUBLICATION_FIX_V1

  const isMapPoint =
    draft?.source_type === "map_point";

  const mapPointReady =
    isMapPoint &&
    typeof draft?.latitude === "number" &&
    typeof draft?.longitude === "number" &&
    Number.isFinite(draft.latitude) &&
    Number.isFinite(draft.longitude) &&
    draft.latitude >= 40 &&
    draft.latitude <= 45 &&
    draft.longitude >= 20 &&
    draft.longitude <= 30;

  const attachmentReady =
    !!draft && (
      draft.status === "ready" ||
      (
        draft.status === "draft" &&
        mapPointReady &&
        coordinates
      )
    );

  const sharedPublishBlocker =
    !attachmentReady
      ? isMapPoint
        ? !mapPointReady
          ? "Избери валидна точка от картата."
          : !coordinates
            ? "Разреши публикуването на точните координати."
            : "Точката не е готова за публикуване."
        : "Прикаченото съдържание още не е готово."
      : !body.trim()
        ? "Напиши коментар към прикаченото съдържание."
        : isMapPoint && !mapPointReady
          ? "Избери валидна точка от картата."
          : isMapPoint && !coordinates
            ? "Разреши публикуването на точните координати."
            : !confirmed
              ? "Потвърди публичното споделяне."
              : "";

  if (loading) {
    return (
      <p className="mt-4 text-sm text-[#60757b]">
        Зареждане на коментара...
      </p>
    );
  }

  return (
    <section
      id="forum-share-composer"
      className="mt-4 scroll-mt-24 rounded-2xl border border-[#d9e7e9] bg-white p-4 md:p-5"
    >

      <h3 className="mb-3 text-lg font-bold text-[#14596a]">
        Добави коментар
      </h3>

      <form
        className="grid gap-3"
        onSubmit={(event) => {

          event.preventDefault();

          if (!busy && !attached) {
            void publishOrdinaryComment();
          }

        }}
      >

        <input
          type="hidden"
          name="topic_id"
          value={topicId}
        />

        <textarea
          ref={editor}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              if (attached) return;

              event.preventDefault();

              if (
                !busy &&

                !publishedPostId &&
                body.trim()
              ) {
                event.currentTarget.form?.requestSubmit();
              }
            }
          }}
          name="body"
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            setConfirmed(false);
          }}
          disabled={busy || !!publishedPostId}
          required
          maxLength={12000}
          rows={5}
          placeholder="Напиши своя коментар..."
          aria-label="Текст на коментара"
          className="w-full rounded-xl border border-[#cbdedf] p-3 text-[#173f48] !text-[16px] !leading-[1.65]"
        />

        <ComposerToolbar
          editor={editor}
          value={body}
          onChange={(value) => {
            setBody(value);
            setConfirmed(false);
          }}
          media={media}
          disabled={busy || !!publishedPostId || publishedPostId === "published"}
          textDisabled={!!publishedPostId}
        />

        {draft && attached && (

          <div className="rounded-xl border border-[#b8d5dc] bg-[#f5fafa] p-4">

            <p className="text-xs font-bold uppercase tracking-wide text-[#177f98]">
              {attached
                ? "Прикачено съдържание"
                : "Запазена чернова"}
            </p>

            <h4 className="mt-2 font-bold text-[#14596a]">
              {attached
                ? sourceNames[draft.source_type]
                : "Избери точка от картата"}
            </h4>

            {draft.location_label && (
              <p className="mt-1 text-sm text-[#60757b]">
                {draft.location_label}
              </p>
            )}

            {draft.source_type === "pdf" && (

              <div className="mt-3 rounded-lg border bg-white p-3">

                <p className="font-bold text-[#14596a]">
                  📄 {draft.prepared_display_title || "Запазен PDF доклад"}
                </p>

                <p className="mt-2 text-xs text-[#60757b]">
                  Прикачено е отделно копие на прегледания документ.
                  След публикуването целият PDF ще бъде достъпен
                  за читателите на дискусията.
                </p>

              </div>

            )}

            {draft.prepared_snapshot?.report_text && (

              <details className="mt-3 rounded-lg border border-[#d9e7e9] bg-white p-3">

                <summary className="cursor-pointer font-semibold text-[#14596a]">
                  Прегледай прикачения анализ
                </summary>

                <div className="mt-3 max-h-[360px] overflow-auto whitespace-pre-wrap break-words text-sm text-[#344f55]">
                  {draft.prepared_snapshot.report_text}
                </div>

                <p className="mt-3 text-xs text-[#60757b]">
                  Текстово копие, подготвено от потребителя.
                  Координати в самия текст може да останат видими.
                </p>

                <label className="mt-3 flex items-start gap-2 text-sm">

                  <input
                    type="checkbox"
                    checked={coordinates}
                    disabled={busy}
                    onChange={(event) => {
                      setCoordinates(event.target.checked);
                      setConfirmed(false);
                    }}
                  />

                  Покажи точните координати и в информационната карта.

                </label>

              </details>

            )}

            {mapPointReady && (
              <>
                <p className="mt-2 text-sm text-[#344f55]">
                  {Number(draft.latitude).toFixed(6)},
                  {" "}
                  {Number(draft.longitude).toFixed(6)}
                </p>

                <label className="mt-3 flex items-start gap-2 text-sm text-[#344f55]">

                  <input
                    type="checkbox"
                    checked={coordinates}
                    disabled={busy}
                    onChange={(event) => {
                      setCoordinates(event.target.checked);
                      setConfirmed(false);
                    }}
                  />

                  Съгласен съм точните координати
                  да бъдат публични.

                </label>
              </>
            )}

            {attached && (
              <label className="mt-3 flex items-start gap-2 text-sm text-[#344f55]">

                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={busy}
                  onChange={(event) =>
                    setConfirmed(event.target.checked)
                  }
                />

                Потвърждавам публикуването на това
                съдържание в текущата дискусия.

              </label>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => void removeAttachment()}
              className="mt-3 text-sm font-semibold text-red-700 disabled:opacity-50"
            >
              Премахни прикаченото съдържание
            </button>

          </div>

        )}

        {pickerOpen && draft && (

          <SavedAnalysisPicker
            draft={draft}
            onClose={() => setPickerOpen(false)}
            onPrepared={(prepared) => {
              setDraft(prepared);
              setCoordinates(false);
              setConfirmed(false);
            }}
            onAttached={(updated) => {
              setDraft(updated);
              setCoordinates(false);
              setConfirmed(false);
              setPickerOpen(false);
              setError("");
            }}
          />

        )}

        <div className="grid gap-2 sm:grid-cols-2">

          <button
            type="button"
            disabled={
              busy ||
              !!publishedPostId || (pickerOpen && attached) ||
              (
                draft?.source_type === "pdf" &&
                draft.status === "ready"
              )
            }
            onClick={() => {
              if (draft?.source_type === "pdf") {
                setPickerOpen(true);
              } else {
                void openSavedAnalyses();
              }
            }}
            className="rounded-xl border border-[#b8d5dc] bg-[#f5fafa] p-4 text-left disabled:opacity-50"
          >
            <strong className="block text-[#14596a]">
              📄 Прикачи запазен анализ
            </strong>

            <span className="mt-1 block text-xs text-[#60757b]">
              Избери PDF доклад от профила си.
            </span>
          </button>

          <button
            type="button"
            disabled={
              busy ||
              !!publishedPostId || (pickerOpen && attached) ||
              draft?.source_type === "pdf"
            }
            onClick={() => void openMap()}
            className="rounded-xl border border-[#b8d5dc] bg-[#f5fafa] p-4 text-left disabled:opacity-50"
          >
            <strong className="block text-[#14596a]">
              📍 Избери от картата
            </strong>

            <span className="mt-1 block text-xs text-[#60757b]">
              {draft
                ? "Промени избраната точка."
                : "Коментарът ще бъде запазен."}
            </span>
          </button>

        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {draft && attached && !publishedPostId &&
          sharedPublishBlocker && (
          <p
            role="status"
            className="rounded-lg bg-[#edf6f7] p-3 text-sm text-[#365d66]"
          >
            {sharedPublishBlocker}
          </p>
        )}

        {publishedPostId && draft && attached ? (

          <button
            type="button"
            disabled={busy || publishedPostId === "published"}
            onClick={() => void publishSharedComment()}
            className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {error ? "Опитай отново" : "Публикува се..."}
          </button>

        ) : draft && attached ? (

          <button
            type="button"
            disabled={
              busy ||
              !!publishedPostId || (pickerOpen && attached) ||
              !attachmentReady ||
              !attached ||
              !confirmed ||
              !body.trim() ||
              (isMapPoint && (!mapPointReady || !coordinates)) ||
              !["map_point", "groundwater", "mineral_water", "lithology", "pdf"].includes(
                draft.source_type
              )
            }
            onClick={() => void publishSharedComment()}
            className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {busy
              ? "Обработва се..."
              : "Публикувай коментар"}
          </button>

        ) : (

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-50"
          >
            {busy
              ? "Публикува се..."
              : publishedPostId
                ? (error ? "Опитай отново" : "Публикува се...")
                : "Публикувай коментар"}
          </button>

        )}

        {publishedPostId && !busy && (

          <a
            href={"/forum/topic/" + topicId}
            className="text-center text-sm font-bold text-[#177f98]"
          >
            Отвори дискусията
          </a>

        )}

      </form>

    </section>
  );
}