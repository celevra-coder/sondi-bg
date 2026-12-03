"use client";

import Link from "next/link";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Mail, Search, MessageCircle } from "lucide-react";
import ForumAvatar from "../ForumAvatar";

type PublicPerson = {
  user_id: string;
  username: string;
  has_avatar: boolean;
  updated_at: string;
};

export default function EmailSearch() {

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [opened, setOpened] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const [person, setPerson] =
    useState<PublicPerson | null>(null);

  async function find() {

    if (busy) return;

    const value = email.trim();

    setError("");
    setPerson(null);
    setSearched(false);

    if (
      value.length > 254 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
    ) {

      setError("Въведи пълен имейл адрес.");
      return;

    }

    setBusy(true);

    // Keep the search value out of URLs and local storage.
    setEmail("");

    try {

      const result = await supabase.rpc(
        "forum_find_user_by_email",
        {
          p_email: value
        }
      );

      if (result.error) {

        setError(
          "Търсенето временно не е достъпно."
        );

        return;
      }

      if (result.data?.ok !== true) {

        const code = result.data?.error;

        setError(
          code === "RATE_LIMIT"
            ? "Достигна лимита за търсене. Опитай по-късно."
            : code === "CONFIRMED_PROFILE_REQUIRED"
              ? "Необходим е публичен профил и потвърден имейл."
              : "Търсенето не може да бъде изпълнено."
        );

        return;
      }

      setSearched(true);

      if (
        result.data.found === true &&
        typeof result.data.profile?.user_id === "string" &&
        typeof result.data.profile?.username === "string"
      ) {

        setPerson(
          result.data.profile as PublicPerson
        );

      }

    } catch {

      setError(
        "Връзката е прекъсната. Опитай отново."
      );

    } finally {

      setBusy(false);

    }
  }

  return (

    <section
      className="mt-5 border-t border-[#d9e7e9] pt-4"
      data-clarity-mask="true"
    >

      <button
        type="button"
        aria-expanded={opened}
        disabled={busy}
        onClick={() => {

          setOpened(!opened);
          setEmail("");
          setError("");
          setPerson(null);
          setSearched(false);

        }}
        className="flex items-center gap-2 rounded-xl bg-[#edf5f6] px-4 py-3 text-sm font-bold text-[#177f98] active:scale-95"
      >

        <Mail size={20} />
        Търси по имейл

      </button>

      {opened && (

        <div className="mt-4">

          <p className="text-sm leading-relaxed text-[#60757b]">
            Въведи точния имейл на човека.
            Ще го намериш само ако е разрешил
            откриване по имейл.
          </p>

          <form
            method="post"
            autoComplete="off"
            className="mt-3 flex items-center gap-2"
            onSubmit={event => {
              event.preventDefault();
              void find();
            }}
          >

            <input
              type="email"
              value={email}
              onChange={event =>
                setEmail(event.target.value)
              }
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              required
              disabled={busy}
              data-clarity-mask="true"
              placeholder="Точен имейл адрес"
              aria-label="Имейл на потребителя"
              className="min-w-0 flex-1 rounded-xl border border-[#cbdedf] p-3 text-base outline-none focus:border-[#177f98]"
            />

            <button
              type="submit"
              disabled={busy || !email.trim()}
              aria-label="Намери по имейл"
              className="rounded-xl bg-[#177f98] p-3.5 text-white disabled:opacity-40 active:scale-95"
            >
              <Search size={22} />
            </button>

          </form>

          {busy && (
            <p role="status" className="mt-3 text-sm text-[#60757b]">
              Търсене...
            </p>
          )}

          {error && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {searched && !person && (
            <p role="status" className="mt-3 rounded-xl bg-[#f5fafa] p-3 text-sm text-[#60757b]">
              Няма достъпен профил за този имейл.
            </p>
          )}

          {person && (

            <article className="mt-4 flex items-center gap-3 rounded-xl border border-[#d9e7e9] p-3">

              <Link
                href={"/forum/user/" + person.user_id}
                className="flex min-w-0 flex-1 items-center gap-3"
              >

                <ForumAvatar
                  userId={person.user_id}
                  username={person.username}
                  hasAvatar={person.has_avatar}
                  version={person.updated_at}
                />

                <span className="min-w-0">

                  <strong className="block truncate text-[#14596a]">
                    {person.username}
                  </strong>

                  <span className="text-xs text-[#60757b]">
                    Виж профила
                  </span>

                </span>

              </Link>

              <Link
                href={
                  "/forum/messages?to=" +
                  encodeURIComponent(person.user_id)
                }
                className="flex shrink-0 items-center gap-2 rounded-xl bg-[#177f98] px-3 py-3 text-sm font-bold text-white"
              >
                <MessageCircle size={19} />
                Пиши
              </Link>

            </article>

          )}

        </div>

      )}

    </section>

  );
}