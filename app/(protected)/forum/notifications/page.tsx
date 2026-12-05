import EditorialAuthor from "../EditorialAuthor";
import { loadEditorialPublicProfiles } from "@/lib/sondi-forum-editorial-public";
import MessageBell from "../MessageBell";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import {
  markForumNotificationsRead,
  openForumNotification,
} from "../actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Моите известия | На лафче – SONDI.BG",
  robots: { index: false, follow: false },
};

export default async function ForumNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; page?: string }>;
}) {
  const params = await searchParams;

  const rawPage = Number(params.page || 1);
  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data, error, count } = await supabase
    .from("forum_notifications")
    .select(
      "id,event_type,is_read,created_at,editorial_actor_id,actor:forum_profiles!forum_notifications_actor_id_fkey(username),topic:forum_topics(title)",
      { count: "exact" }
    )
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * 30, page * 30 - 1);

  const editorialProfiles =
    await loadEditorialPublicProfiles(
      (data ?? []).map(
        item => item.editorial_actor_id
      )
    );

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">
      <div className="mx-auto max-w-3xl">

        <Link href="/forum" className="font-bold text-[#177f98]">
          ← На лафче
        </Link>

        <section className="mt-5 overflow-hidden rounded-3xl border border-[#d9e7e9] bg-white">

          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e1eded] p-6">

            <h1 className="text-2xl font-bold text-[#123c48]">
              🔔 Моите известия
            </h1>
        <div className="mb-4 mt-4 flex justify-end">
          <MessageBell />
        </div>


            <form action={markForumNotificationsRead}>
              <button className="rounded-lg bg-[#e5f2f4] px-3 py-2 text-sm font-semibold text-[#14596a]">
                Маркирай всички като прочетени
              </button>
            </form>

          </header>

          {(error || params.error) && (
            <p role="alert" className="p-5 text-sm text-red-700">
              {params.error || "Известията не могат да бъдат заредени."}
            </p>
          )}

          {!error && !data?.length && (
            <div className="p-10 text-center">
              <div className="text-4xl">🔔</div>
              <p className="mt-4 font-bold text-[#14596a]">
                Все още нямаш известия.
              </p>
              <p className="mt-2 text-sm text-[#60757b]">
                Тук ще виждаш новите коментари, отговори и харесвания.
              </p>
            </div>
          )}

          {(data ?? []).map((item) => {

            const actor = Array.isArray(item.actor)
              ? item.actor[0]
              : item.actor;

            const topic = Array.isArray(item.topic)
              ? item.topic[0]
              : item.topic;

            const message =
              item.event_type === "new_reply"
                ? "отговори на твоя коментар."
                : item.event_type === "new_comment"
                ? "коментира твоята тема."
                : item.event_type === "topic_like"
                  ? "хареса твоята тема."
                  : "хареса твоя коментар.";

            return (
              <form
                key={item.id}
                action={openForumNotification}
                className="border-b border-[#e1eded] last:border-0"
              >
                <input
                  type="hidden"
                  name="notification_id"
                  value={item.id}
                />

                <button
                  type="submit"
                  className={
                    "flex w-full items-start gap-4 p-5 text-left hover:bg-[#f5fafa] " +
                    (!item.is_read ? "bg-[#edf7f9]" : "bg-white")
                  }
                >

                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#dceff2] text-xl">
                    {(item.event_type === "new_comment" || item.event_type === "new_reply") ? "💬" : "👍"}
                  </span>

                  <span className="min-w-0 flex-1">

                    <span className="block break-words text-sm text-[#344f55]">
                      {item.editorial_actor_id ? (
  <EditorialAuthor
    profile={editorialProfiles.get(item.editorial_actor_id)}
    compact
    showAvatar={false}
    linkProfile={false}
  />
) : (
  <strong>{actor?.username ?? "Потребител"}</strong>
)}
                      {" "}{message}
                    </span>

                    <span className="mt-1 block break-words font-bold text-[#14596a]">
                      {topic?.title ?? "Недостъпна тема"}
                    </span>

                    <span className="mt-2 block text-xs text-[#60757b]">
                      {new Date(item.created_at).toLocaleString("bg-BG", {
                        timeZone: "Europe/Sofia",
                      })}
                    </span>

                  </span>

                  {!item.is_read && (
                    <span
                      aria-label="Непрочетено"
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#177f98]"
                    />
                  )}

                </button>
              </form>
            );
          })}

        </section>

        <nav className="mt-5 flex justify-between text-sm font-bold text-[#177f98]">
          {page > 1 ? (
            <Link href={"?page=" + (page - 1)}>← Предишна</Link>
          ) : <span />}

          {(count ?? 0) > page * 30 && page < 10000 && (
            <Link href={"?page=" + (page + 1)}>Следваща →</Link>
          )}
        </nav>

      </div>
    </main>
  );
}