"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { saveForumProfile } from "../actions";
import { prepareImage } from "../MediaUpload";
import ForumAvatar from "../ForumAvatar";
import MediaRemove from "../MediaRemove";
import AvatarGallery from "./AvatarGallery";

type Props = {
  userId: string;
  initialUsername: string;
  initialBio: string;
  hasAvatar: boolean;
  version?: string;
  existing: boolean;
  destination: string;
};

export default function IdentityForm({
  userId,
  initialUsername,
  initialBio,
  hasAvatar,
  version,
  existing,
  destination,
}: Props) {

  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  const [username, setUsername] =
    useState(initialUsername);

  const [bio, setBio] =
    useState(initialBio);

  const [selected, setSelected] =
    useState<File | null>(null);

  const [libraryAvatarId, setLibraryAvatarId] =
    useState<string | null>(null);

  const [preview, setPreview] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [progress, setProgress] =
    useState("");

  const [profileSaved, setProfileSaved] =
    useState(existing);

  useEffect(() => {

    if (!selected) {

      setPreview("");
      return;

    }

    const url = URL.createObjectURL(selected);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [selected]);

  function choosePhoto(file?: File, avatarId?: string) {

    if (!file) return;

    setError("");

    if (
      !["image/jpeg", "image/png", "image/webp"]
        .includes(file.type)
    ) {

      setError("Избери подходяща снимка.");
      return;

    }

    if (
      file.size < 1 ||
      file.size > 20 * 1024 * 1024
    ) {

      setError("Снимката е прекалено голяма.");
      return;

    }

    setSelected(file);
    setLibraryAvatarId(avatarId ?? null);

  }

  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {

      let image: File | null = null;

      if (selected && !libraryAvatarId) {

        setProgress("Подготвяме снимката...");

        image = await prepareImage(selected, true);

      }

      setProgress("Запазваме твоята визия...");

      const form = new FormData();

      form.set("username", username);
      form.set("bio", bio);

      const saved = await saveForumProfile(form);

      if (!saved.ok) {

        throw new Error(
          saved.error || "Промените не могат да бъдат запазени."
        );

      }

      setProfileSaved(true);

      if (selected && libraryAvatarId) {

        setProgress("Запазваме уникалния аватар...");

        const response = await fetch(
          "/api/forum/avatars",
          {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              avatar_id: libraryAvatarId
            })
          }
        );

        const result = await response.json()
          .catch(() => null);

        if (!response.ok || !result?.ok) {
          throw new Error(
            result?.error ||
            "Аватарът не може да бъде запазен."
          );
        }

      } else if (image) {

        setProgress("Добавяме профилната снимка...");

        const upload = new FormData();

        upload.set("kind", "avatar");
        upload.set("file", image);

        const response = await fetch(
          "/api/forum/media/upload",
          {
            method: "POST",
            body: upload,
            credentials: "same-origin",
          }
        );

        const result = await response
          .json()
          .catch(() => null);

        if (!response.ok || !result?.ok) {

          throw new Error(
            "Псевдонимът и описанието са запазени, " +
            "но снимката не е качена. Опитай отново " +
            "или продължи без снимка."
          );

        }

      }

      window.location.assign(destination);

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Възникна грешка. Опитай отново."
      );

    } finally {

      setBusy(false);
      busyRef.current = false;
      setProgress("");

    }

  }

  return (

    <>

      <form
        onSubmit={submit}
        className="mt-7 grid gap-5"
      >

        <div className="flex flex-col items-center gap-3">

          {preview ? (

            <img
              src={preview}
              alt="Избраната профилна снимка"
              className="h-28 w-28 rounded-full border-4 border-[#e5f2f4] object-cover"
            />

          ) : (

            <ForumAvatar
              userId={userId}
              username={username || "?"}
              hasAvatar={hasAvatar}
              version={version}
              size="large"
            />

          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={busy}
            onChange={(event) => {

              choosePhoto(event.target.files?.[0]);

              event.target.value = "";

            }}
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="rounded-xl border border-[#cbdedf] bg-[#f2f8f8] px-4 py-3 text-sm font-bold text-[#177f98] disabled:opacity-50"
          >

            {hasAvatar || selected
              ? "📷 Смени профилната снимка"
              : "📷 Добави профилна снимка"}

          </button>

          <AvatarGallery
            disabled={busy}
            onSelect={choosePhoto}
          />

          {selected ? (

            <button
              type="button"
              disabled={busy}
              onClick={() => { setSelected(null); setLibraryAvatarId(null); }}
              className="text-sm text-[#60757b] underline"
            >
              Отмени избора
            </button>

          ) : (

            <span className="text-xs text-[#60757b]">
              По желание
            </span>

          )}

        </div>

        <label className="grid gap-2 font-semibold text-[#14596a]">

          Твоят псевдоним

          <input
            name="username"
            value={username}
            onChange={(event) =>
              setUsername(event.target.value)
            }
            placeholder="Как да те наричаме?"
            minLength={3}
            maxLength={40}
            required
            disabled={busy}
            autoComplete="nickname"
            className="rounded-xl border border-[#cbdedf] p-3 text-[#123c48]"
          />

        </label>

        <label className="grid gap-2 font-semibold text-[#14596a]">

          Нещо за теб

          <textarea
            name="bio"
            value={bio}
            onChange={(event) =>
              setBio(event.target.value)
            }
            placeholder="Разкажи ни за себе си, ако желаеш..."
            maxLength={1000}
            rows={5}
            disabled={busy}
            className="rounded-xl border border-[#cbdedf] p-3 text-[#123c48]"
          />

        </label>

        <p className="text-xs text-[#60757b]">
          Твоят имейл остава скрит.
        </p>

        {error && (

          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>

        )}

        {progress && (

          <p
            role="status"
            className="text-sm font-semibold text-[#177f98]"
          >
            {progress}
          </p>

        )}

        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-[#177f98] p-3 font-bold text-white disabled:opacity-50"
        >

          {busy
            ? "Запазваме..."
            : existing
              ? "Запази промените"
              : "Готово, да си лафим!"}

        </button>

        {profileSaved && selected && error && (

          <button
            type="button"
            disabled={busy}
            onClick={() => { setSelected(null); setLibraryAvatarId(null); }}
            className="text-sm font-semibold text-[#177f98]"
          >
            Продължи без новата снимка
          </button>

        )}

      </form>

      {existing && hasAvatar && !selected && !busy && (

        <MediaRemove kind="avatar" />

      )}

    </>

  );

}