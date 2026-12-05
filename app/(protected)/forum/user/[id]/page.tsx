import ForumAvatar from "../../ForumAvatar";
import MessageBell from "../../MessageBell";
import UserChatLink from "@/app/(protected)/forum/UserChatLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";


type PrivateForumProfile = {
  user_id: string;
  username: string;
  bio: string;
  has_avatar: boolean | null;
  created_at: string;
  updated_at: string;
};

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Потребителски профил | На лафче",
  robots: {
    index: false,
    follow: false
  }
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_SIZE = 20;

function dateLabel(value: string) {

  return new Intl.DateTimeFormat("bg-BG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Sofia"
  }).format(new Date(value));

}

function DiscussionIcon() {

  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-5 2 1.5-5A8.5 8.5 0 1 1 21 11.5Z"/>
      <path d="M8 9h8M8 13h5"/>
    </svg>
  );

}

export default async function PublicForumProfile({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    page?: string;
  }>;
}) {

  const { id } = await params;
  const query = await searchParams;

  if (!uuidPattern.test(id)) notFound();

  const tab =
    query.tab === "comments"
      ? "comments"
      : "topics";

  const rawPage = Number(query.page ?? "1");

  const page =
    Number.isSafeInteger(rawPage) &&
    rawPage > 0 &&
    rawPage <= 10000
      ? rawPage
      : 1;

  const start = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  // SONDI_PROFILE_PRIVACY_V1
  if (!user) notFound();

  { // SONDI_ADMIN_ONLY_REAL_PROFILE
    const membership = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (membership.error || !membership.data) {
      notFound();
    }
  }

  const profileResult = await supabase
    .rpc("forum_get_private_profile", { p_user_id: id })
    .maybeSingle<PrivateForumProfile>();

  if (profileResult.error) {
    throw new Error("FORUM_PROFILE_LOAD_FAILED");
  }

  if (!profileResult.data) notFound();

  const profile = profileResult.data;

  const isOwner = user?.id === id;

  const [
    topicCount,
    commentCount,
    topicsResult,
    commentsResult
  ] = await Promise.all([

    supabase
      .from("forum_topics")
      .select("id", {
        count: "exact",
        head: true
      })
      .eq("author_id", id)
      .eq("status", "published"),

    supabase
      .from("forum_posts")
      .select("id", {
        count: "exact",
        head: true
      })
      .eq("author_id", id)
      .eq("status", "published"),

    tab === "topics"
      ? supabase
          .from("forum_topics")
          .select("id,title,created_at")
          .eq("author_id", id)
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(start, start + PAGE_SIZE - 1)
      : Promise.resolve({
          data: [],
          error: null
        }),

    tab === "comments"
      ? supabase
          .from("forum_posts")
          .select("id,topic_id,body,created_at")
          .eq("author_id", id)
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(start, start + PAGE_SIZE - 1)
      : Promise.resolve({
          data: [],
          error: null
        })

  ]);

  const total =
    tab === "topics"
      ? topicCount.count ?? 0
      : commentCount.count ?? 0;

  const loadError =
    topicsResult.error ||
    commentsResult.error;

  const profileUrl = "/forum/user/" + id;

  return (

    <main className="min-h-screen bg-[#eff7f7] px-3 py-8 sm:px-6">

      <div className="mx-auto max-w-3xl">

        <Link
          href="/forum"
          className="text-sm font-bold text-[#177f98]"
        >
          ← На лафче
        </Link>

        {user && (
          <div className="mt-4 flex justify-end">
            <MessageBell />
          </div>
        )}

        <section className="mt-5 overflow-hidden rounded-2xl border border-[#d9e7e9] bg-white shadow-sm">

          <div className="h-24 bg-[#14596a] sm:h-32" />

          <div className="px-5 pb-6 sm:px-7">

            <div className="-mt-10 flex flex-wrap items-end gap-4">

              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#dceff2] text-3xl font-bold text-[#177f98] shadow-sm">

                <ForumAvatar
                  userId={profile.user_id}
                  username={profile.username}
                  hasAvatar={!!profile.has_avatar}
                  version={profile.updated_at}
                  size="large"
                />

              </div>

              <div className="min-w-0 flex-1 pt-12">

                <h1 className="break-words text-2xl font-bold text-[#14596a]">
                  {profile.username}
                </h1>

                <p className="mt-1 text-sm text-[#60757b]">
                  Член на общността от{" "}
                  {dateLabel(profile.created_at)}
                </p>

              </div>

            </div>


    {!isOwner && (
      <div className="mt-5">
        <UserChatLink
          userId={profile.user_id}
          currentUserId={user?.id}
          expanded
        />
      </div>
    )}

    {isOwner && (


              <Link
                href="/forum/profile"
                className="mt-5 block rounded-xl border border-[#b8d5dc] bg-[#f5fafa] px-4 py-3 text-center font-bold text-[#14596a]"
              >
                Редактирай моята визия
              </Link>

            )}

            <div className="mt-6">

              <h2 className="font-bold text-[#14596a]">
                За мен
              </h2>

              <p className="mt-2 whitespace-pre-wrap break-words text-base leading-relaxed text-[#344f55]">
                {profile.bio?.trim() ||
                  "Потребителят все още не е добавил информация за себе си."}
              </p>

            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">

              <div className="rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-4 text-center">

                <strong className="block text-2xl text-[#177f98]">
                  {topicCount.error
                    ? "—"
                    : topicCount.count ?? 0}
                </strong>

                <span className="text-sm text-[#60757b]">
                  Създадени теми
                </span>

              </div>

              <div className="rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-4 text-center">

                <strong className="block text-2xl text-[#177f98]">
                  {commentCount.error
                    ? "—"
                    : commentCount.count ?? 0}
                </strong>

                <span className="text-sm text-[#60757b]">
                  Коментари
                </span>

              </div>

            </div>

          </div>

        </section>

        <section className="mt-5 rounded-2xl border border-[#d9e7e9] bg-white p-4 sm:p-5">

          <nav className="grid grid-cols-2 gap-3 border-b border-[#d9e7e9]">

            {[
              {
                value: "topics",
                label: "Създадени теми"
              },
              {
                value: "comments",
                label: "Коментари"
              }
            ].map(item => (

              <Link
                key={item.value}
                href={profileUrl + "?tab=" + item.value}
                aria-current={
                  tab === item.value ? "page" : undefined
                }
                className={
                  "border-b-[3px] px-2 py-3 text-center text-sm font-bold " +
                  (tab === item.value
                    ? "border-[#177f98] text-[#177f98]"
                    : "border-transparent text-[#60757b]")
                }
              >
                {item.label}
              </Link>

            ))}

          </nav>

          <div className="mt-4 grid gap-3">

            {loadError ? (

              <p className="text-sm text-[#60757b]">
                Съдържанието временно не е достъпно.
              </p>

            ) : tab === "topics" ? (

              (topicsResult.data ?? []).length ? (

                (topicsResult.data ?? []).map(topic => (

                  <Link
                    key={topic.id}
                    href={"/forum/topic/" + topic.id}
                    className="flex items-center gap-3 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-3 hover:bg-[#eaf5f6]"
                  >

                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#dceff2] text-[#177f98]">
                      <DiscussionIcon />
                    </span>

                    <div className="min-w-0 flex-1">

                      <strong className="break-words text-[#14596a]">
                        {topic.title}
                      </strong>

                      <p className="mt-1 text-xs text-[#60757b]">
                        {dateLabel(topic.created_at)}
                      </p>

                    </div>

                    <span
                      aria-hidden="true"
                      className="text-xl text-[#177f98]"
                    >
                      ›
                    </span>

                  </Link>

                ))

              ) : (

                <p className="p-3 text-sm text-[#60757b]">
                  Все още няма публикувани теми.
                </p>

              )

            ) : (

              (commentsResult.data ?? []).length ? (

                (commentsResult.data ?? []).map(post => (

                  <Link
                    key={post.id}
                    href={
                      "/forum/topic/" +
                      post.topic_id
                    }
                    className="flex items-start gap-3 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-3 hover:bg-[#eaf5f6]"
                  >

                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#dceff2] text-[#177f98]">
                      <DiscussionIcon />
                    </span>

                    <div className="min-w-0 flex-1">

                      <p className="line-clamp-3 whitespace-pre-wrap break-words text-base text-[#344f55]">
                        {post.body.slice(0, 350)}
                      </p>

                      <p className="mt-2 text-xs text-[#60757b]">
                        {dateLabel(post.created_at)}
                      </p>

                    </div>

                    <span
                      aria-hidden="true"
                      className="text-xl text-[#177f98]"
                    >
                      ›
                    </span>

                  </Link>

                ))

              ) : (

                <p className="p-3 text-sm text-[#60757b]">
                  Все още няма публикувани коментари.
                </p>

              )

            )}

          </div>

          {(page > 1 || total > page * PAGE_SIZE) && (

            <nav className="mt-5 flex justify-between text-sm font-bold text-[#177f98]">

              {page > 1 ? (

                <Link
                  href={
                    profileUrl +
                    "?tab=" + tab +
                    "&page=" + (page - 1)
                  }
                >
                  ← Предишна
                </Link>

              ) : <span />}

              {total > page * PAGE_SIZE && page < 10000 && (

                <Link
                  href={
                    profileUrl +
                    "?tab=" + tab +
                    "&page=" + (page + 1)
                  }
                >
                  Следваща →
                </Link>

              )}

            </nav>

          )}

        </section>

      </div>

    </main>

  );

}