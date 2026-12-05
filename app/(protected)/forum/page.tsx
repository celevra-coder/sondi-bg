import UserChatLink from "@/app/(protected)/forum/UserChatLink";
import MessageBell from "@/app/(protected)/forum/MessageBell";
import type { Metadata } from "next";
import {
  forumMetadata,
  forumCanonical,
} from "@/lib/sondi-forum-seo";
import Link from "next/link";
import { forumIdentityHref } from "@/lib/sondi-forum-profile-return";
import { Fragment } from "react";
import SondiAdSlot from "@/components/SondiAdSlot";
import ForumAvatar from "./ForumAvatar";
import EditorialAuthor from "./EditorialAuthor";
import { loadEditorialPublicProfiles, loadEditorialPublicationModes } from "@/lib/sondi-forum-editorial-public";
import NotificationBell from "./NotificationBell";
import AdminLink from "./AdminLink";
import { createClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {

  const query = await searchParams;

  return forumMetadata(
    "На лафче – форум за подземни води и сондажи | SONDI.BG",
    "Българска общност за подземни и минерални води, сондажи, геология, напояване и споделяне на практически опит.",
    forumCanonical("/forum"),
    query.q === undefined
  );

}

type Category = {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
};

const icons: Record<string, string> = {
  droplets: "💧",
  thermometer: "♨️",
  drill: "⚙️",
  "map-pin": "📍",
  sprout: "🌱",
  settings: "🔧",
  briefcase: "🤝",
  "messages-square": "💬",
  coffee: "☕",
};

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;

  const search = (
    typeof params.q === "string" ? params.q : ""
  ).trim().slice(0, 100);
  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  const identity = user
    ? await supabase
        .from("forum_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle()
    : null;

  const hasIdentity = !!identity?.data;

  const newTopicHref =
    hasIdentity
      ? "/forum/new"
      : forumIdentityHref("/forum/new");

  const [categoryResult, topicResult, postResult] =
    await Promise.all([
      supabase
        .from("forum_categories")
        .select("id,parent_id,slug,name,description,icon,sort_order")
        .eq("is_active", true)
        .order("sort_order"),

      supabase
        .from("forum_topics")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),

      supabase
        .from("forum_posts")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
    ]);

  const searchTerms = search
    .replace(/[(),.%_*"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  let discussionsQuery = supabase
    .from("forum_topics")
    .select(
      "id,title,body,created_at,is_locked,is_pinned,editorial_persona_id,author:forum_profiles(user_id,username,has_avatar,updated_at),category:forum_categories!inner(name,slug,is_active)"
    )
    .eq("status", "published")
    .eq("category.is_active", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(searchTerms ? 50 : 15);

  if (searchTerms) {
    discussionsQuery = discussionsQuery.or(
      "title.ilike.%" + searchTerms +
      "%,body.ilike.%" + searchTerms + "%"
    );
  }

  const discussions = await discussionsQuery;

  const editorialModes = await loadEditorialPublicationModes(
    (discussions.data ?? [])
      .filter(topic => !!topic.editorial_persona_id)
      .map(topic => topic.id)
  );

  const editorialProfiles =
    await loadEditorialPublicProfiles(
      (discussions.data ?? []).map(
        topic => topic.editorial_persona_id
      )
    );

  const categories =
    (categoryResult.data ?? []) as Category[];

  const mainCategories = categories.filter(
    (category) => category.parent_id === null
  );

  const loadError =
    categoryResult.error ||
    topicResult.error ||
    postResult.error;

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">
      <div className="mx-auto max-w-6xl">

        {user && (
          <div className="mb-4 flex flex-wrap justify-end gap-2">
            <AdminLink />
            <div className="flex flex-wrap items-center justify-end gap-2">
  <>
<Link
  href="/forum/users"
  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cde5eb] bg-white px-3 py-2.5 text-sm font-bold text-[#177f98] active:bg-[#e5f5f8]"
>
  Потребители
</Link>
<MessageBell />
</>
  <NotificationBell />
</div>
          </div>
        )}

        <section className="rounded-3xl bg-gradient-to-br from-[#123c48] to-[#177f98] p-7 text-white shadow-xl md:p-12">

          <div className="mb-4 text-xs font-bold tracking-[0.25em] text-[#b8e4ed]">
            ОБЩНОСТТА НА SONDI.BG
          </div>

          <h1 className="text-3xl font-bold md:text-5xl">
            На лафче
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#e1f3f6]">
            За водата, сондажите и всичко между тях.
            Имаш въпрос, интересна история или опит,
            който искаш да споделиш? Тук е мястото!
          </p>

          <div className="mt-7 flex flex-wrap gap-3">

            {user && (
              <>
                <Link
                  href={newTopicHref}
                  className="rounded-xl bg-white px-5 py-3 font-bold text-[#14596a]"
                >
                  + Нова тема
                </Link>

                <Link
                  href="/forum/profile"
                  className="rounded-xl border border-white/40 px-5 py-3 font-bold text-white"
                >
                  {hasIdentity
                    ? "Моята визия"
                    : "Създай своята визия"}
                </Link>
              </>
            )}

            {!user && (
              <Link
                href="/register"
                className="rounded-xl bg-white px-5 py-3 font-bold text-[#14596a]"
              >
                Присъедини се
              </Link>
            )}

            {!user && (
              <Link
                href="/login"
                className="rounded-xl border border-white/40 px-5 py-3 font-bold text-white"
              >
                Вход
              </Link>
            )}

            <Link
              href="/map"
              className="rounded-xl border border-white/40 px-5 py-3 font-bold text-white"
            >
              Отвори картата
            </Link>

          </div>

        </section>

        {!search && (
          <SondiAdSlot placement="forum_home_top" />
        )}

        <section className="my-7 grid grid-cols-3 gap-3">

          {[
            {
              label: "Категории",
              value: loadError ? "—" : categories.length
            },
            {
              label: "Дискусии",
              value: topicResult.count ?? "—"
            },
            {
              label: "Коментари",
              value: postResult.count ?? "—"
            },
          ].map((item) => (

            <div
              key={item.label}
              className="rounded-2xl border border-[#d9e7e9] bg-white p-4 text-center shadow-sm"
            >
              <div className="text-2xl font-black text-[#177f98] md:text-3xl">
                {item.value}
              </div>

              <div className="mt-1 text-xs text-[#60757b] md:text-sm">
                {item.label}
              </div>
            </div>

          ))}

        </section>

        <form
          action="/forum"
          method="get"
          className="mb-7 flex flex-wrap gap-3 rounded-2xl border border-[#d9e7e9] bg-white p-4 shadow-sm"
        >
          <input
            name="q"
            type="search"
            aria-label="Намери интересни разговори"
            placeholder="Намери интересни разговори..."
            defaultValue={search}
            maxLength={100}
            className="min-w-[180px] flex-1 rounded-xl border border-[#cbdedf] px-4 py-3 text-[#123c48]"
          />

          <button
            type="submit"
            className="rounded-xl bg-[#177f98] px-6 py-3 font-bold text-white"
          >
            Търси
          </button>

          {search && (
            <Link
              href="/forum"
              className="self-center px-2 font-semibold text-[#14596a]"
            >
              Изчисти
            </Link>
          )}
        </form>

        <div className="lg:flex lg:items-start lg:gap-5">

        <section className="mb-7 min-w-0 flex-1 overflow-hidden rounded-3xl border border-[#d9e7e9] bg-white shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e1eded] px-6 py-5">

            <div>
              <h2 className="text-xl font-bold text-[#123c48]">
                {search ? "Резултати от търсенето" : "За какво си говорим"}
              </h2>

              {search && (
                <p className="mt-1 break-all text-sm text-[#60757b]">
                  Търсене за: {search}
                </p>
              )}
            </div>

            {user && (
              <Link
                href={newTopicHref}
                className="rounded-xl bg-[#177f98] px-4 py-2 text-sm font-bold text-white"
              >
                + Нова тема
              </Link>
            )}

          </div>

          {discussions.error ? (

            <p className="p-6 text-sm text-red-700">
              Дискусиите временно не могат да бъдат заредени.
            </p>

          ) : !discussions.data?.length ? (

            <div className="p-8 text-center">

              <div className="text-4xl">💬</div>

              <h3 className="mt-3 font-bold text-[#14596a]">
                {search
                  ? "Няма намерени дискусии"
                  : "Все още няма започнати разговори"}
              </h3>

              <p className="mt-2 text-sm text-[#60757b]">
                {search
                  ? "Опитайте с друга дума или населено място."
                  : "Бъди сред първите, които ще започнат разговор!"}
              </p>

              {!search && (
                <Link
                  href={user ? newTopicHref : "/register"}
                  className="mt-5 inline-block rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white"
                >
                  {user ? "Нова тема" : "Присъедини се"}
                </Link>
              )}

            </div>

          ) : (

            discussions.data.map((topic, index) => {

              const author = Array.isArray(topic.author)
                ? topic.author[0]
                : topic.author;

              const isEditorial =
                Boolean(topic.editorial_persona_id);

              const editorialProfile =
                topic.editorial_persona_id
                  ? editorialProfiles.get(
                      topic.editorial_persona_id
                    )
                  : undefined;

              const category = Array.isArray(topic.category)
                ? topic.category[0]
                : topic.category;

              return (

                <Fragment key={topic.id}>
                <article
                  className="border-b border-[#e6eeee] p-5 last:border-0 hover:bg-[#f8fbfb]"
                >

                  <div className="flex gap-4">

                    {isEditorial ? (
                      <div className="shrink-0">
                        {editorialProfile?.avatar_url ? (
                          <img
                            src={editorialProfile.avatar_url}
                            alt=""
                            className="h-12 w-12 rounded-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <ForumAvatar
                            username={editorialProfile?.username ?? "Р"}
                          />
                        )}
                      </div>
                    ) : author?.user_id ? (
      <Link
        href={"/forum/user/" + author.user_id}
        aria-label={"Профил на " + author.username}
        className="shrink-0 rounded-full"
      >
        <ForumAvatar
                      userId={author?.user_id}
                      username={author?.username}
                      hasAvatar={!!author?.has_avatar}
                      version={author?.updated_at}
                    />
      </Link>
    ) : (
      <ForumAvatar
                      userId={author?.user_id}
                      username={author?.username}
                      hasAvatar={!!author?.has_avatar}
                      version={author?.updated_at}
                    />
    )}

                    <div className="min-w-0 flex-1">

                      {category && (
                        <Link
                          href={"/forum/category/" + category.slug}
                          className="text-xs font-bold text-[#177f98] hover:underline"
                        >
                          {category.name}
                        </Link>
                      )}

                      <h3 className="mt-1 break-words text-base font-bold text-[#123c48]">

                        <Link href={"/forum/topic/" + topic.id}>

                          {topic.is_pinned ? "📌 " : ""}
                          {topic.is_locked ? "🔒 " : ""}
                          {topic.title}

                        </Link>

                      </h3>

                      <p className="mt-2 break-words text-sm leading-relaxed text-[#60757b]">
                        {topic.body.length > 180
                          ? topic.body.slice(0, 180) + "…"
                          : topic.body}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#789096]">

                        <span className="font-semibold">
                          {isEditorial ? (
                            <EditorialAuthor
                              profile={editorialProfile} compactIdentity publicationMode={editorialModes.get(topic.id)}
                              compact
                              showAvatar={false}
                            />
                          ) : (
                            <span className="inline-flex flex-wrap items-center gap-2">
                              {author?.user_id ? (
                                <Link
                                  href={"/forum/user/" + author.user_id}
                                  className="hover:underline"
                                >
                                  {author.username}
                                </Link>
                              ) : "Бивш потребител"}

                              <UserChatLink
                                userId={author?.user_id}
                                currentUserId={user?.id}
                              />
                            </span>
                          )}
                        </span>

                        <span>·</span>

                        <span>
                          {new Date(topic.created_at).toLocaleDateString("bg-BG", {
                            timeZone: "Europe/Sofia",
                          })}
                        </span>

                      </div>

                    </div>

                  </div>

                </article>

                {!search && index === 2 && (
                  <SondiAdSlot
                    placement="forum_home_infeed"
                    className="mx-4"
                  />
                )}

                </Fragment>

              );
            })

          )}

        </section>

        {!search && (
          <SondiAdSlot
            placement="forum_home_sidebar"
            className="hidden shrink-0 lg:mt-0 lg:block lg:w-[326px]"
          />
        )}

        </div>

        <section className="overflow-hidden rounded-3xl border border-[#d9e7e9] bg-white shadow-sm">

          <div className="border-b border-[#e1eded] px-6 py-5">

            <h2 className="text-xl font-bold text-[#123c48]">
              На каква тема?
            </h2>

            <p className="mt-1 text-sm text-[#60757b]">
              Избери тема, която ти е интересна.
            </p>

          </div>

          {loadError && (
            <p className="p-6 text-sm text-[#a14532]">
              Временно не можем да заредим цялата
              информация за форума.
            </p>
          )}

          {mainCategories.map((category) => {

            const children = categories.filter(
              (item) => item.parent_id === category.id
            );

            return (
              <div
                key={category.id}
                className="border-b border-[#e6eeee] p-5 last:border-0 md:p-7"
              >

                <div className="flex items-center gap-4">

                  <div
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e5f2f4] text-2xl"
                  >
                    {icons[category.icon] ?? "💬"}
                  </div>

                  <div className="min-w-0 flex-1">

                    <h3 className="text-lg font-bold text-[#14596a]">
                      <Link
                        href={"/forum/category/" + category.slug}
                        className="hover:underline"
                      >
                        {category.name}
                      </Link>
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-[#60757b]">
                      {category.description}
                    </p>

                    {children.length > 0 && (
                      <div className="mt-2 text-xs font-bold text-[#177f98]">
                        {children.length} регионални подраздела
                      </div>
                    )}

                  </div>

                </div>

                {children.length > 0 && (

                  <details className="mt-4 rounded-xl bg-[#f5fafa] p-4">

                    <summary className="cursor-pointer text-sm font-bold text-[#14596a]">
                      Всички области
                    </summary>

                    <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">

                      {children.map((region) => (

                        <Link
                          href={"/forum/category/" + region.slug}
                          key={region.id}
                          className="rounded-lg border border-[#d9e7e9] bg-white px-3 py-2 text-sm text-[#14596a]"
                        >
                          {region.name}
                        </Link>

                      ))}

                    </div>

                  </details>

                )}

              </div>
            );
          })}

        </section>

        <section className="mt-7 rounded-2xl border border-[#d9e7e9] bg-white p-6">

          <h2 className="text-lg font-bold text-[#123c48]">
            За На лафче
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#60757b]">
            SONDI.BG свързва хора с интерес към подземните
            води, геологията, сондажите и водоснабдяването.
            Потребителските мнения и споделеният практически
            опит се разграничават от официалните геоложки
            данни на портала.
            В дискусиите могат да участват и обозначени
            виртуални редакционни участници на SONDI.BG.
            Техните публикации могат да бъдат подготвени
            с помощта на изкуствен интелект и не представляват
            независими потребителски отзиви.
            {" "}
            <Link
              href="/forum/editorial-messages"
              className="font-semibold underline"
            >
              Редакционни разговори
            </Link>
          </p>

        </section>

      </div>
    </main>
  );
}