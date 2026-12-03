import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import ForumAvatar from "../ForumAvatar";
import EmailSearch from "./EmailSearch";
import { forumIdentityHref } from "@/lib/sondi-forum-profile-return";
import { Search, Users, MessageCircle, UserRound } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Потребители | На лафче",
  robots: {
    index: false,
    follow: false
  }
};

const PAGE_SIZE = 30;

export default async function ForumUsersPage({
  searchParams
}: {
  searchParams: Promise<{
    q?: string;
    page?: string;
  }>;
}) {

  const params = await searchParams;

  const q = typeof params.q === "string"
    ? params.q.trim().slice(0, 40)
    : "";

  const parsedPage = Number(params.page || "1");

  const page = Number.isSafeInteger(parsedPage)
    ? Math.max(1, Math.min(1000, parsedPage))
    : 1;

  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="mx-auto max-w-xl p-5">
        <h1 className="text-2xl font-bold text-[#14596a]">
          Потребители
        </h1>
        <p className="mt-4 text-sm">
          Влез в профила си, за да намериш хора
          и да започнеш личен разговор.
        </p>
        <Link
          href="/login?next=%2Fforum%2Fusers"
          className="mt-5 inline-block rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
        >
          Вход
        </Link>
      </main>
    );
  }

  const ownProfile = await supabase
    .from("forum_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  let profilesQuery = supabase
    .from("forum_profiles")
    .select("user_id,username,has_avatar,updated_at")
    .neq("user_id", user.id);

  if (q) {

    const literal = q.replace(
      /[\\%_*]/g,
      character => "\\" + character
    );

    profilesQuery = profilesQuery.ilike(
      "username",
      "%" + literal + "%"
    );
  }

  const offset = (page - 1) * PAGE_SIZE;

  const { data, error } = await profilesQuery
    .order("username", { ascending: true })
    .order("user_id", { ascending: true })
    .range(offset, offset + PAGE_SIZE);

  const rows = data || [];

  const people = rows.slice(0, PAGE_SIZE);

  function pageHref(number: number) {

    const next = new URLSearchParams();

    if (q) next.set("q", q);

    next.set("page", String(number));

    return "/forum/users?" + next.toString();
  }

  return (
    <main className="min-h-screen bg-[#eff7f7] px-3 py-5 sm:px-6 sm:py-8">

      <div className="mx-auto max-w-4xl">

        <nav className="mb-5 flex flex-wrap gap-2 text-sm font-bold">

          <Link
            href="/forum"
            className="rounded-xl border border-[#cde5eb] bg-white px-3 py-3 text-[#14596a]"
          >
            Дискусии
          </Link>

          <Link
            href="/forum/messages"
            className="rounded-xl border border-[#cde5eb] bg-white px-3 py-3 text-[#14596a]"
          >
            Съобщения
          </Link>

          <Link
            href="/forum/users"
            aria-current="page"
            className="rounded-xl bg-[#177f98] px-3 py-3 text-white"
          >
            Потребители
          </Link>

        </nav>

        <div className="rounded-2xl border border-[#cde5eb] bg-white p-4 sm:p-6">

          <h1 className="flex items-center gap-3 text-2xl font-bold text-[#14596a]">
            <Users size={27} />
            Потребители
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-[#60757b]">
            Намери човек и започни личен разговор,
            без да публикуваш във форума.
          </p>

          <form
            action="/forum/users"
            method="get"
            className="mt-5 flex items-center gap-2"
          >

            <input
              type="search"
              name="q"
              defaultValue={q}
              maxLength={40}
              placeholder="Потребителско име..."
              aria-label="Търси потребител"
              className="min-w-0 flex-1 rounded-xl border border-[#cbdedf] p-3 text-base outline-none focus:border-[#177f98]"
            />

            <button
              type="submit"
              aria-label="Търси"
              className="rounded-xl bg-[#177f98] p-3.5 text-white active:scale-95"
            >
              <Search size={22} />
            </button>

          </form>

          {q && (
            <Link
              href="/forum/users"
              className="mt-3 inline-block text-sm font-bold text-[#177f98]"
            >
              Изчисти търсенето
            </Link>
          )}

          {!ownProfile.error && ownProfile.data && (
            <EmailSearch key={user.id} />
          )}

          {!ownProfile.error && !ownProfile.data && (
            <div className="mt-4 rounded-xl bg-[#e5f5f8] p-4 text-sm">

              <p className="font-bold text-[#14596a]">
                Създай своя публичен профил
              </p>

              <p className="mt-2 text-[#60757b]">
                Избери име, с което другите да те
                намират. Не е необходимо да публикуваш тема.
              </p>

              <Link
                href={forumIdentityHref("/forum/users")}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#177f98] px-4 py-3 font-bold text-white"
              >
                <UserRound size={19} />
                Създай своята визия
              </Link>

            </div>
          )}

        </div>

        <div className="mt-4 space-y-3">

          {(error || ownProfile.error) ? (

            <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              Потребителите временно не могат
              да бъдат заредени.
            </p>

          ) : !people.length ? (

            <p className="rounded-xl bg-white p-5 text-sm text-[#60757b]">
              {q
                ? "Няма намерени потребители."
                : "Все още няма други публични профили."}
            </p>

          ) : people.map(person => (

            <article
              key={person.user_id}
              className="flex items-center gap-3 rounded-2xl border border-[#cde5eb] bg-white p-3 sm:p-4"
            >

              <Link
                href={"/forum/user/" + person.user_id}
                className="flex min-w-0 flex-1 items-center gap-3"
              >

                <ForumAvatar
                  userId={person.user_id}
                  username={person.username}
                  hasAvatar={!!person.has_avatar}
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
                className="flex shrink-0 items-center gap-2 rounded-xl bg-[#177f98] px-3 py-3 text-sm font-bold text-white active:scale-95"
              >
                <MessageCircle size={19} />
                Пиши
              </Link>

            </article>

          ))}

        </div>

        {!error && (
          <div className="mt-5 flex items-center justify-between gap-3">

            {page > 1 && (
              <Link
                href={pageHref(page - 1)}
                className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#177f98]"
              >
                Предишна
              </Link>
            )}

            <span className="text-sm text-[#60757b]">
              Страница {page}
            </span>

            {rows.length > PAGE_SIZE && page < 1000 && (
              <Link
                href={pageHref(page + 1)}
                className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white"
              >
                Следваща
              </Link>
            )}

          </div>
        )}

      </div>

    </main>
  );
}