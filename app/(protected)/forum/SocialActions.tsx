"use client";

import Link from "next/link";
import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useFormStatus } from "react-dom";

import {
  publishForumComposition,
  publishForumReply,
  reportForumContent,
} from "./actions";

import ComposerToolbar, {
  useComposerPhotos,
} from "./ComposerToolbar";

type Props = {
  topicId: string;
  targetId: string;
  targetType: "topic" | "post";
  authenticated: boolean;
  hasIdentity: boolean;
  isOwner: boolean;
  locked: boolean;
  author: string;
  body: string;
  identityHref: string;
};

function ReportSubmit() {

  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-[#177f98] px-4 py-2 font-bold text-white disabled:opacity-50"
    >
      {pending ? "Изпраща се..." : "Изпрати"}
    </button>
  );

}

export default function SocialActions(props: Props) {

  const [replyOpen, setReplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [publishedId, setPublishedId] =
    useState("");

  const lock = useRef(false);

  const editor =
    useRef<HTMLTextAreaElement>(null);

  const reportDialog =
    useRef<HTMLDialogElement>(null);

  const media = useComposerPhotos(4);

  const actionClass =
    "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[#14596a] hover:bg-[#e5f2f4]";

  const loginHref = "/login";

  function openReply() {

    setReplyOpen((value) => !value);

  }

  function openReport() {

    setReportOpen(true);
    reportDialog.current?.showModal();

  }

  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");

    let id = publishedId;

    try {

      const prepared = await media.prepareAll();

      if (!id) {

        const form = new FormData();

        form.set("kind", "post");
        form.set("topic_id", props.topicId);
        form.set("body", body);

        const result =
          props.targetType === "post"
            ? await publishForumReply(
                props.topicId,
                props.targetId,
                body
              )
            : await publishForumComposition(form);

        if (!result.ok || !result.id) {

          throw new Error(
            result.error ||
            "Отговорът не може да бъде публикуван."
          );

        }

        id = result.id;
        setPublishedId(id);

      }

      await media.uploadAll(
        "post",
        id,
        prepared
      );

      setReplyOpen(false);
      setBody("");

      const current =
        new URL(window.location.href);

      current.searchParams.delete("error");
      current.searchParams.delete("reported");
      current.searchParams.delete("forum_share");

      current.hash = "post-" + id;

      window.location.assign(
        current.pathname +
        current.search +
        current.hash
      );

      window.location.reload();

    } catch (e) {

      setError(
        (id ? "Отговорът е публикуван. " : "") +
        (
          e instanceof Error
            ? e.message
            : "Възникна грешка."
        )
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }

  }

  const replyLabel = (
    <>
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m9 10-5 5 5 5" />
        <path d="M4 15h11a5 5 0 0 0 5-5V4" />
      </svg>
      Отговори
    </>
  );

  const reportLabel = (
    <>
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 21V4" />
        <path d="M5 5c5-5 9 5 15 0v11c-6 5-10-5-15 0" />
      </svg>
      Докладвай
    </>
  );

  return (

    <>

      <div className="flex flex-wrap items-center gap-1">

        {props.targetType === "post" && !props.locked && (

          !props.authenticated ? (

            <Link
              href={loginHref}
              className={actionClass}
            >
              {replyLabel}
            </Link>

          ) : !props.hasIdentity ? (

            <Link
              href={props.identityHref}
              className={actionClass}
            >
              {replyLabel}
            </Link>

          ) : (

            <button
              type="button"
              disabled={busy}
              aria-expanded={replyOpen}
              onClick={openReply}
              className={actionClass}
            >
              {replyLabel}
            </button>

          )

        )}

        {!props.isOwner && (

          !props.authenticated ? (

            <Link
              href={loginHref}
              className={actionClass}
            >
              {reportLabel}
            </Link>

          ) : !props.hasIdentity ? (

            <Link
              href={props.identityHref}
              className={actionClass}
            >
              {reportLabel}
            </Link>

          ) : (

            <button
              type="button"
              onClick={openReport}
              className={actionClass}
            >
              {reportLabel}
            </button>

          )

        )}

      </div>

      {replyOpen &&
        props.authenticated &&
        props.hasIdentity &&
        !props.locked && (

        <form
          onSubmit={submit}
          className="mt-4 basis-full grid gap-3 rounded-2xl border border-[#d9e7e9] bg-[#f7fbfb] p-3 sm:p-4"
        >

          <div className="flex items-center justify-between gap-2">

            <span className="text-sm font-bold text-[#14596a]">
              В отговор на {props.author}
            </span>

            <button
              type="button"
              disabled={busy}
              onClick={() => setReplyOpen(false)}
              aria-label="Затвори отговора"
              className="rounded-full px-3 py-1 text-[#60757b] hover:bg-[#e5f2f4]"
            >
              ✕
            </button>

          </div>

          <blockquote className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-r-lg border-l-4 border-[#177f98] bg-[#eaf4f5] p-3 text-sm text-[#344f55]">
            {props.body}
          </blockquote>

          <textarea
            ref={editor}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();

                if (
                  !busy &&
                  !publishedId &&
                  body.trim()
                ) {
                  event.currentTarget.form?.requestSubmit();
                }
              }
            }}
            value={body}
            onChange={(event) =>
              setBody(event.target.value)
            }
            disabled={busy || !!publishedId}
            required
            maxLength={12000}
            rows={4}
            placeholder="Напиши своя отговор..."
            aria-label="Текст на отговора"
            className="w-full rounded-xl border border-[#cbdedf] bg-white p-3 text-[#173f48] !text-[16px] !leading-[1.65]"
          />

          <ComposerToolbar
            editor={editor}
            value={body}
            onChange={setBody}
            media={media}
            disabled={busy || !!publishedId}
            textDisabled={!!publishedId}
          />

          {error && (

            <p
              role="alert"
              className="text-sm text-red-700"
            >
              {error}
            </p>

          )}

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#177f98] px-4 py-3 font-bold text-white disabled:opacity-50"
          >
            {busy
              ? "Публикува се..."
              : publishedId
                ? (error ? "Опитай отново" : "Публикува се...")
                : "Публикувай отговора"}
          </button>

        </form>

      )}

      <dialog
        ref={reportDialog}
        onClose={() => setReportOpen(false)}
        aria-label="Докладвай публикацията"
        className="fixed inset-0 m-auto w-[92vw] max-w-md rounded-3xl bg-white p-5 text-[#14596a] shadow-xl backdrop:bg-black/50"
      >

        {reportOpen && (

          <>

            <div className="mb-4 flex items-center justify-between">

              <h2 className="font-bold">
                Докладвай
              </h2>

              <button
                type="button"
                aria-label="Затвори"
                onClick={() =>
                  reportDialog.current?.close()
                }
              >
                ✕
              </button>

            </div>

            <form
              action={reportForumContent}
              className="grid gap-3"
            >

              <input
                type="hidden"
                name="topic_id"
                value={props.topicId}
              />

              <input
                type="hidden"
                name="target_id"
                value={props.targetId}
              />

              <input
                type="hidden"
                name="target_type"
                value={props.targetType}
              />

              <textarea
                name="reason"
                required
                minLength={5}
                maxLength={2000}
                rows={4}
                placeholder="Причина за сигнала"
                aria-label="Причина за сигнала"
                className="rounded-xl border border-[#cbdedf] p-3 !text-[16px] !leading-[1.65]"
              />

              <ReportSubmit />

            </form>

          </>

        )}

      </dialog>

    </>

  );

}