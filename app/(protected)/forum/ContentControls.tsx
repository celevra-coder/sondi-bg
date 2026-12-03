"use client";

import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";

import { useFormStatus } from "react-dom";

import {
  editForumContent,
  deleteForumContent,
  moderateForumContent,
} from "./actions";

import MediaRemove from "./MediaRemove";
import MediaUpload from "./MediaUpload";
import type { GalleryImage } from "./MediaGallery";

type Props = {
  topicId: string;
  targetId: string;
  targetType: "topic" | "post";
  authenticated: boolean;
  isOwner: boolean;
  isAdmin?: boolean;
  locked: boolean;
  pinned?: boolean;
  title?: string;
  body: string;
  images?: GalleryImage[];
  mediaError?: boolean;
};

type Panel =
  | "edit"

  | "delete"

  | "hide"
  | "lock"
  | "unlock"
  | "pin"
  | "unpin";

function SubmitButton({
  label,
  danger = false,
}: {
  label: string;
  danger?: boolean;
}) {

  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={
        "rounded-xl px-4 py-3 text-sm font-bold text-white disabled:opacity-50 " +
        (danger ? "bg-red-700" : "bg-[#177f98]")
      }
    >
      {pending ? "Обработва се..." : label}
    </button>
  );

}

function MenuItem({
  children,
  symbol,
  danger = false,
  onClick,
}: {
  children: ReactNode;
  symbol: string;
  danger?: boolean;
  onClick: () => void;
}) {

  return (

    <button
      type="button"
      onClick={onClick}
      className={
        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-[#edf5f6] " +
        (danger ? "text-red-700" : "text-[#14596a]")
      }
    >

      <span
        aria-hidden="true"
        className="w-5 text-center text-base"
      >
        {symbol}
      </span>

      {children}

    </button>

  );

}

export default function ContentControls(props: Props) {

  const [open, setOpen] = useState(false);

  const [emojiOpen, setEmojiOpen] = useState(false);
  const [editBody, setEditBody] = useState(props.body);
  const editRef = useRef<HTMLTextAreaElement>(null);

  function insertEmoji(emoji: string) {

    const field = editRef.current;

    const start = field?.selectionStart ?? editBody.length;
    const end = field?.selectionEnd ?? start;

    const next =
      editBody.slice(0, start) +
      emoji +
      editBody.slice(end);

    const maximum =
      props.targetType === "topic" ? 20000 : 12000;

    if (next.length > maximum) return;

    setEditBody(next);
    setEmojiOpen(false);

    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(
        start + emoji.length,
        start + emoji.length
      );
    });

  }

  const [panel, setPanel] =
    useState<Panel | null>(null);

  const containerRef =
    useRef<HTMLDivElement>(null);

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const images = props.images ?? [];

  const canEdit =
    props.isOwner && !props.locked;

  const canManagePhotos =
    props.isOwner &&
    !props.mediaError &&
    images.length > 0;

  useEffect(() => {

    if (!open) return;

    function outside(event: PointerEvent) {

      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }

    }

    function keyboard(event: KeyboardEvent) {

      if (event.key === "Escape") {
        setOpen(false);
      }

    }

    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", keyboard);

    return () => {

      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", keyboard);

    };

  }, [open]);

  useEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) return;

    if (panel && !dialog.open) {
      dialog.showModal();
    }

    if (!panel && dialog.open) {
      dialog.close();
    }

  }, [panel]);

  if (!props.authenticated || (!props.isOwner && !props.isAdmin)) return null;

  function choose(value: Panel) {

    if (value === "edit") {
      setEditBody(props.body);
      setEmojiOpen(false);
    }

    setOpen(false);
    setPanel(value);

  }

  const fields = (

    <>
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
    </>

  );

  const labels: Record<Panel, string> = {
    edit: "Редактирай",

    delete: "Изтрий",

    hide: "Скрий публикацията",
    lock: "Заключи темата",
    unlock: "Отключи темата",
    pin: "Закачи темата",
    unpin: "Откачи темата",
  };

  const moderation =
    panel === "hide" ||
    panel === "lock" ||
    panel === "unlock" ||
    panel === "pin" ||
    panel === "unpin";

  return (

    <div
      ref={containerRef}
      className="relative ml-auto shrink-0"
    >

      <button
        type="button"
        aria-label="Действия за публикацията"
        aria-expanded={open}
        title="Още действия"
        onClick={() => setOpen(!open)}
        className="flex h-10 w-10 items-center justify-center rounded-full text-[#14596a] transition hover:bg-[#e5f2f4]"
      >

        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>

      </button>

      {open && (

        <div className="absolute right-0 top-full z-40 mt-1 w-56 rounded-2xl border border-[#d9e7e9] bg-white p-2 shadow-xl">

          {canEdit && (

            <MenuItem
              symbol="✎"
              onClick={() => choose("edit")}
            >
              Редактирай
            </MenuItem>

          )}



          {props.isOwner && (

            <MenuItem
              symbol="⌫"
              danger
              onClick={() => choose("delete")}
            >
              Изтрий
            </MenuItem>

          )}

          {props.isAdmin && (

            <>

              <div className="my-1 border-t border-[#e1eded]" />

              <MenuItem
                symbol="⊘"
                danger
                onClick={() => choose("hide")}
              >
                Скрий публикацията
              </MenuItem>

              {props.targetType === "topic" && (

                <>

                  <MenuItem
                    symbol={props.locked ? "🔓" : "🔒"}
                    onClick={() =>
                      choose(props.locked ? "unlock" : "lock")
                    }
                  >
                    {props.locked
                      ? "Отключи темата"
                      : "Заключи темата"}
                  </MenuItem>

                  <MenuItem
                    symbol="📌"
                    onClick={() =>
                      choose(props.pinned ? "unpin" : "pin")
                    }
                  >
                    {props.pinned
                      ? "Откачи темата"
                      : "Закачи темата"}
                  </MenuItem>

                </>

              )}

            </>

          )}

        </div>

      )}

      <dialog
        ref={dialogRef}
        onClose={() => setPanel(null)}
        aria-labelledby={"content-menu-title-" + props.targetId}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[92vw] max-w-lg overflow-auto rounded-3xl border-0 bg-white p-5 text-[#14596a] shadow-xl backdrop:bg-black/50"
      >

        {panel && (

          <>

            <div className="mb-5 flex items-center justify-between gap-3">

              <h2
                id={"content-menu-title-" + props.targetId}
                className="text-lg font-bold"
              >
                {labels[panel]}
              </h2>

              <button
                type="button"
                aria-label="Затвори"
                onClick={() => setPanel(null)}
                className="rounded-full bg-[#edf5f6] px-3 py-2 font-bold"
              >
                ✕
              </button>

            </div>

            {panel === "edit" && canEdit && (

              <form
                action={editForumContent}
                className="grid gap-3"
              >

                {fields}

                {props.targetType === "topic" && (

                  <input
                    name="title"
                    defaultValue={props.title}
                    minLength={5}
                    maxLength={180}
                    required
                    aria-label="Заглавие"
                    className="rounded-xl border border-[#cbdedf] p-3"
                  />

                )}

                <textarea
                  name="body"
                  ref={editRef}
                  value={editBody}
                  onChange={(event) =>
                    setEditBody(event.target.value)
                  }
                  minLength={props.targetType === "topic" ? 10 : 1}
                  maxLength={props.targetType === "topic" ? 20000 : 12000}
                  required
                  rows={7}
                  aria-label="Съдържание"
                  className="rounded-xl border border-[#cbdedf] p-3 !text-[16px] !leading-[1.65]"
                />

                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    aria-label="Емотиконки"
                    title="Емотиконки"
                    aria-expanded={emojiOpen}
                    onClick={() => setEmojiOpen(!emojiOpen)}
                    className="rounded-xl bg-[#edf5f6] p-3 text-xl"
                  >
                    😊
                  </button>

                </div>

                {emojiOpen && (
                  <div className="grid grid-cols-8 gap-1 rounded-xl border border-[#d9e7e9] p-2">

                    {[
                      "😀","😃","😄","😁","😂","🤣","🙂","😉",
                      "😊","😍","🥰","😘","😎","🤔","🙄","😅",
                      "😇","😴","😢","😭","😡","😱","🤩","🤗",
                      "👍","👎","👏","🙌","🤝","🙏","💪","👌",
                      "❤️","💙","💚","🔥","✨","🎉","💯","✅",
                      "💧","🌊","🌍","🌱","🌳","☀️","🌧️","☕",
                      "📍","🏡","🚜","🔧","⛏️","📷","💬","👋",
                      "🐟","🐶","🐱","🍀","🌻","🍺","🎂","😋"
                    ].map((emoji) => (

                      <button
                        key={emoji}
                        type="button"
                        onMouseDown={(event) =>
                          event.preventDefault()
                        }
                        onClick={() => insertEmoji(emoji)}
                        className="rounded-lg p-1 text-xl hover:bg-[#e5f2f4]"
                      >
                        {emoji}
                      </button>

                    ))}

                  </div>
                )}

                <SubmitButton label="Запази промените" />

              </form>

            )}

            {panel === "edit" && canManagePhotos && (

              <div className="grid grid-cols-2 gap-4">

                {images.map((image) => (

                  <div
                    key={image.id}
                    className="min-w-0"
                  >

                    <img
                      src={"/api/forum/media/" + image.id}
                      alt="Снимка към публикацията"
                      className="aspect-square w-full rounded-xl object-cover"
                    />

                    <MediaRemove
                      kind="attachment"
                      id={image.id}
                    />

                  </div>

                ))}

              </div>

            )}

            {panel === "edit" &&
              canEdit &&
              !props.mediaError &&
              images.length < (props.targetType === "topic" ? 6 : 4) && (

                <div className="mt-4">

                  <MediaUpload
                    kind={props.targetType}
                    targetId={props.targetId}
                    existingCount={images.length}
                  />

                </div>

            )}

            {panel === "delete" && props.isOwner && (

              <form
                action={deleteForumContent}
                className="grid gap-4"
              >

                {fields}

                <p className="text-sm">
                  {props.targetType === "topic"
                    ? "Да изтрием ли темата и разговорите под нея?"
                    : "Да изтрием ли коментара?"}
                </p>

                <SubmitButton label="Изтрий" danger />

              </form>

            )}

            {moderation && props.isAdmin && (

              <form
                action={moderateForumContent}
                className="grid gap-4"
              >

                <input
                  type="hidden"
                  name="target_type"
                  value={props.targetType}
                />

                <input
                  type="hidden"
                  name="target_id"
                  value={props.targetId}
                />

                <input
                  type="hidden"
                  name="moderation_action"
                  value={panel}
                />

                <textarea
                  name="reason"
                  maxLength={2000}
                  rows={3}
                  placeholder="Причина (по желание)"
                  aria-label="Причина за модериране"
                  className="rounded-xl border border-[#cbdedf] p-3 !text-[16px] !leading-[1.65]"
                />

                <SubmitButton
                  label={labels[panel]}
                  danger={panel === "hide"}
                />

              </form>

            )}

          </>

        )}

      </dialog>

    </div>

  );

}