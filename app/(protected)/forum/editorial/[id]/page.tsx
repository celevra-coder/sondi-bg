import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

import EditorialAuthor from "../../EditorialAuthor";

import {
  createPublicForumClient
} from "@/lib/sondi-forum-seo";

import {
  loadEditorialPublicProfiles
} from "@/lib/sondi-forum-editorial-public";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Редакционен профил | SONDI.BG",
  robots: { index: false, follow: false }
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditorialProfilePage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {

  const { id } = await params;
  const query = await searchParams;

  if (!UUID.test(id)) notFound();

  // SONDI_ADMIN_ONLY_EDITORIAL_PROFILE
  const authClient = await createClient();

  const {
    data: { user },
    error: authError
  } = await authClient.auth.getUser();

  if (authError || !user) notFound();

  const membership = await authClient
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership.error || !membership.data) {
    notFound();
  }

  const profiles =
    await loadEditorialPublicProfiles([id]);

  const profile = profiles.get(id);

  if (!profile) notFound();

  const rawPage = Number(query.page || 1);

  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const client = createPublicForumClient();

  const [topics, comments] = await Promise.all([

    client.from("forum_topics")
      .select("id,title,created_at", { count: "exact" })
      .eq("editorial_persona_id", id)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range((page - 1) * 20, page * 20 - 1),

    client.from("forum_posts")
      .select("id,topic_id,body,created_at", { count: "exact" })
      .eq("editorial_persona_id", id)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range((page - 1) * 20, page * 20 - 1)

  ]);

  const total = Math.max(
    topics.count ?? 0,
    comments.count ?? 0
  );

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">

      <div className="mx-auto max-w-3xl">

        <Link href="/forum" className="font-bold text-[#177f98]">
          ← На лафче
        </Link>

        <section className="mt-5 rounded-3xl border border-[#d9e7e9] bg-white p-7">

          <EditorialAuthor
            profile={profile}
            linkProfile={false}
          />

          <p className="mt-4 whitespace-pre-wrap break-words text-[#344f55]">
            {profile.bio || "Редакционен участник на SONDI.BG."}
          </p>

          <p className="mt-4 text-sm text-[#60757b]">
            Това е виртуален редакционен профил,
            управляван от екипа на платформата.
            Съдържанието може да бъде подготвено с AI.
          </p>

          <Link
            href={"/forum/editorial-messages?persona=" + profile.id}
            className="mt-5 inline-block rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white"
          >
            Разговор с редакционния участник
          </Link>

          <div className="mt-5 grid grid-cols-2 gap-3">

            <div className="rounded-xl bg-[#f2f8f8] p-4 text-center">
              <strong className="block text-2xl text-[#177f98]">
                {topics.error ? "—" : topics.count ?? 0}
              </strong>
              Публикувани теми
            </div>

            <div className="rounded-xl bg-[#f2f8f8] p-4 text-center">
              <strong className="block text-2xl text-[#177f98]">
                {comments.error ? "—" : comments.count ?? 0}
              </strong>
              Коментари
            </div>

          </div>

        </section>

        <section className="mt-5 rounded-2xl bg-white p-6">

          <h2 className="font-bold text-[#14596a]">
            Редакционни теми
          </h2>

          {topics.error && (
            <p className="mt-3 text-red-700">
              Темите не могат да бъдат заредени.
            </p>
          )}

          {(topics.data ?? []).map(topic => (
            <Link
              key={topic.id}
              href={"/forum/topic/" + topic.id}
              className="mt-3 block rounded-xl border border-[#d9e7e9] p-4 text-[#14596a]"
            >
              {topic.title}
            </Link>
          ))}

          <h2 className="mt-6 font-bold text-[#14596a]">
            Редакционни коментари
          </h2>

          {comments.error && (
            <p className="mt-3 text-red-700">
              Коментарите не могат да бъдат заредени.
            </p>
          )}

          {(comments.data ?? []).map(post => (
            <Link
              key={post.id}
              href={"/forum/topic/" + post.topic_id}
              className="mt-3 block rounded-xl border border-[#d9e7e9] p-4"
            >
              <p className="break-words text-sm text-[#344f55]">
                {post.body.slice(0, 350)}
              </p>
            </Link>
          ))}

        </section>

        <nav className="mt-5 flex justify-between text-sm font-bold text-[#177f98]">
          {page > 1 ? (
            <Link href={"?page=" + (page - 1)}>
              ← Предишна
            </Link>
          ) : <span />}

          {total > page * 20 && page < 10000 && (
            <Link href={"?page=" + (page + 1)}>
              Следваща →
            </Link>
          )}
        </nav>

      </div>

    </main>
  );
}