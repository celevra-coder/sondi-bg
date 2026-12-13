import UserChatLink from "../../UserChatLink";
import EditorialAuthor from "../../EditorialAuthor";
import { loadEditorialPublicProfiles, loadEditorialPublicationModes } from "@/lib/sondi-forum-editorial-public";
import MessageBell from "@/app/(protected)/forum/MessageBell";
import NotificationBell from "@/app/(protected)/forum/NotificationBell";
import {
  forumMetadata,
  forumCanonical,
  forumDescription,
  forumPageNumber,
  loadPublicForumCategory,
  createPublicForumClient,
} from "@/lib/sondi-forum-seo";

import Link from "next/link";
import SondiAdSlot from "@/components/SondiAdSlot";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props) {

  const { slug } = await params;
  const query = await searchParams;

  const category =
    await loadPublicForumCategory(slug);

  if (!category) {
    return {
      title: "На лафче | SONDI.BG",
      robots: { index: false, follow: false },
    };
  }

  const page = forumPageNumber(query.page);

  const url = forumCanonical(
    "/forum/category/" + category.slug,
    page
  );

  const title =
    category.name +
    (page > 1 ? " – страница " + page : "") +
    " | На лафче – форум SONDI.BG";

  const client = createPublicForumClient();

  const topics = await client
    .from("forum_topics")
    .select("id", { count: "exact", head: true })
    .eq("category_id", category.id)
    .eq("status", "published");

  if (topics.error) {
    throw new Error("FORUM_CATEGORY_SEO_COUNT_FAILED");
  }

  return forumMetadata(
    title,
    forumDescription(
      category.description || category.name
    ),
    url,
    page === 1 ||
      (topics.count ?? 0) > (page - 1) * 30
  );

}

export default async function ForumCategoryPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const rawPage = Number(query.page || 1);
  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const supabase = await createClient();

  const { data: category, error } =
    await supabase
      .from("forum_categories")
      .select("id,name,slug,description")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

  if (error) throw new Error("FORUM_CATEGORY_LOAD_FAILED");
  if (
    !category ||
    !(await loadPublicForumCategory(slug))
  ) notFound();

  const [topics, children, auth] = await Promise.all([
    supabase
      .from("forum_topics")
      .select(
        "id,title,created_at,is_pinned,is_locked,editorial_persona_id,author:forum_profiles(username)",
        { count: "exact" }
      )
      .eq("category_id", category.id)
      .eq("status", "published")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range((page - 1) * 30, page * 30 - 1),

    supabase
      .from("forum_categories")
      .select("id,name,slug")
      .eq("parent_id", category.id)
      .eq("is_active", true)
      .order("sort_order"),

    supabase.auth.getUser(),
  ]);

  const user = auth.data.user;

  const [editorialModes, editorialProfiles] = await Promise.all([
    loadEditorialPublicationModes(
    (topics.data ?? [])
      .filter(topic => !!topic.editorial_persona_id)
      .map(topic => topic.id)
  ),
    loadEditorialPublicProfiles(
      (topics.data ?? []).map(
        topic => topic.editorial_persona_id
      )
    )
  ]);

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/forum" className="font-bold text-[#177f98]">
          ← Всички теми
        </Link>

        <header className="my-5 rounded-3xl bg-[#14596a] p-7 text-white">
          {user && (
            <div className="mb-4 flex flex-wrap items-center justify-end gap-2 text-[#14596a]">
              <MessageBell />
              <NotificationBell />
            </div>
          )}

          <h1 className="text-3xl font-bold">{category.name}</h1>
          <p className="mt-3 text-[#d9eef2]">
            {category.description}
          </p>

          <Link
            href={user
              ? "/forum/new?category=" + category.slug
              : "/login"}
            className="mt-5 inline-block rounded-xl bg-white px-5 py-3 font-bold text-[#14596a]"
          >
            + Нова тема
          </Link>
        </header>

        {!topics.error && !!topics.data?.length && (
          <SondiAdSlot
            placement="forum_category_top"
            category={category.slug}
          />
        )}

        {!!children.data?.length && (
          <section className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {children.data.map((child) => (
              <Link
                key={child.id}
                href={"/forum/category/" + child.slug}
                className="rounded-xl border border-[#d9e7e9] bg-white p-4 font-semibold text-[#14596a]"
              >
                {child.name}
              </Link>
            ))}
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#d9e7e9] bg-white">
          <h2 className="border-b border-[#e1eded] p-5 text-lg font-bold text-[#123c48]">
            Дискусии
          </h2>

          {topics.error || children.error ? (
            <p className="p-6 text-red-700">
              Информацията временно не може да бъде заредена.
            </p>
          ) : !topics.data?.length ? (
            <p className="p-8 text-[#60757b]">
              Все още няма дискусии. Бъдете първият,
              който ще започне разговор.
            </p>
          ) : (
            topics.data.map((topic) => {
              const author = Array.isArray(topic.author)
                ? topic.author[0]
                : topic.author;

              return (
                <div key={topic.id}
  className="border-b border-[#e1eded] last:border-0"
>
  <Link

                  href={"/forum/topic/" + topic.id}
                  className="block p-5 hover:bg-[#f5fafa]"
                >
  <div className="flex items-center gap-3 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-3 transition-colors hover:border-[#90c6ce] hover:bg-[#eaf5f6]">

    <span
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#dceff2] text-[#177f98]"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 3v-6a7.5 7.5 0 0 1 7.5-12h1A7.5 7.5 0 0 1 20 11.5Z" />
        <path d="M8 10h8M8 14h5" />
      </svg>
    </span>

    <div className="min-w-0 flex-1 break-words">

                  <h3 className="break-words font-bold text-[#14596a]">
                    {topic.is_pinned ? "📌 " : ""}
                    {topic.is_locked ? "🔒 " : ""}
                    {topic.title}
                  </h3>

                  <p className="mt-2 text-sm text-[#60757b]">
                    {topic.editorial_persona_id ? (
  <EditorialAuthor
    profile={editorialProfiles.get(topic.editorial_persona_id)} compactIdentity publicationMode={editorialModes.get(topic.id)}
    compact
    linkProfile={false}
  />
) : (
  author?.username ?? "Бивш потребител"
)}
                    {" · "}
                    {new Date(topic.created_at).toLocaleDateString("bg-BG")}
                  </p>

    </div>

    <span
      aria-hidden="true"
      className="shrink-0 text-[#177f98]"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m9 18 6-6-6-6" />
      </svg>
    </span>

  </div>
</Link>

  {topic.editorial_persona_id &&
    editorialProfiles.get(topic.editorial_persona_id)?.id && (
      <div className="flex justify-end px-5 pb-3">
        <UserChatLink
          userId={editorialProfiles.get(topic.editorial_persona_id)?.id}
          editorial
        />
      </div>
    )}
</div>
              );
            })
          )}
        </section>

        {!topics.error &&
          (topics.data?.length ?? 0) >= 5 && (

          <SondiAdSlot
            placement="forum_category_bottom"
            category={category.slug}
          />

        )}

        <nav className="mt-5 flex justify-between text-sm font-bold text-[#177f98]">
          {page > 1 ? (
            <Link href={"?page=" + (page - 1)}>
              ← Предишна
            </Link>
          ) : <span />}

          {(topics.count ?? 0) > page * 30 && page < 10000 && (
            <Link href={"?page=" + (page + 1)}>
              Следваща →
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}