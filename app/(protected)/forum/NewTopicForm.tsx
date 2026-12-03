"use client";

import {
  useState,
  useRef,
  type FormEvent,
} from "react";

import { publishForumComposition } from "./actions";

import ComposerToolbar, {
  useComposerPhotos,
} from "./ComposerToolbar";

type Category = {
  id: string;
  name: string;
  parent_id: string | null;
};

export default function NewTopicForm({
  categories,
  selectedId,
}: {
  categories: Category[];
  selectedId: string;
}) {

  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState(selectedId);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [publishedId, setPublishedId] =
    useState("");

  const lock = useRef(false);

  const editor = useRef<HTMLTextAreaElement>(null);

  const media = useComposerPhotos(6);

  async function publish(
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

        form.set("kind", "topic");
        form.set("category_id", category);
        form.set("title", title);
        form.set("body", body);

        const result =
          await publishForumComposition(form);

        if (!result.ok || !result.id) {

          throw new Error(
            result.error ||
            "Темата не може да бъде публикувана."
          );

        }

        id = result.id;
        setPublishedId(id);

      }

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
        (id
          ? "Темата е публикувана. "
          : "") +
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

  return (

    <form
      onSubmit={publish}
      className="mt-6 grid gap-5"
    >

      <label className="grid gap-2 font-semibold text-[#14596a]">

        Категория

        <select
          value={category}
          onChange={(event) =>
            setCategory(event.target.value)
          }
          disabled={busy || !!publishedId}
          required
          className="rounded-xl border border-[#cbdedf] p-3"
        >

          <option value="" disabled>
            Избери категория
          </option>

          {categories.map((item) => (

            <option key={item.id} value={item.id}>
              {item.parent_id ? "— " : ""}
              {item.name}
            </option>

          ))}

        </select>

      </label>

      <label className="grid gap-2 font-semibold text-[#14596a]">

        Заглавие

        <input
          value={title}
          onChange={(event) =>
            setTitle(event.target.value)
          }
          disabled={busy || !!publishedId}
          minLength={5}
          maxLength={180}
          required
          placeholder="За какво ще си говорим?"
          className="rounded-xl border border-[#cbdedf] p-3"
        />

      </label>

      <label className="grid gap-2 font-semibold text-[#14596a]">

        Съдържание

        <textarea
          ref={editor}
          value={body}
          onChange={(event) =>
            setBody(event.target.value)
          }
          disabled={busy || !!publishedId}
          minLength={10}
          maxLength={20000}
          rows={10}
          required
          placeholder="Сподели какво ти е на ума..."
          className="rounded-xl border border-[#cbdedf] p-3 font-normal !text-[16px] !leading-[1.65]"
        />

      </label>

      <ComposerToolbar
        editor={editor}
        value={body}
        onChange={setBody}
        media={media}
        disabled={busy}
        textDisabled={!!publishedId}
      />

      {error && (

        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>

      )}

      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#177f98] p-3 font-bold text-white disabled:opacity-50"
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
          className="text-center text-sm font-bold text-[#177f98]"
        >
          Отвори публикуваната тема
        </a>

      )}

    </form>

  );

}