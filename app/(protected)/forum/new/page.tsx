import Link from "next/link";
import { forumIdentityHref } from "@/lib/sondi-forum-profile-return";
import NewTopicShareGate from "../NewTopicShareGate";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import NewTopicForm from "../NewTopicForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Нова тема | SONDI.BG",
  robots: { index: false, follow: false },
};

export default async function NewForumTopicPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    forum_share?: string;
    error?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [profile, categories] = await Promise.all([
    supabase
      .from("forum_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),

    supabase
      .from("forum_categories")
      .select("id,name,slug,parent_id")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  if (profile.error || categories.error) {
    throw new Error("FORUM_TOPIC_FORM_LOAD_FAILED");
  }

  if (!profile.data) {

    const query = new URLSearchParams();

    if (typeof params.category === "string") {
      query.set("category", params.category);
    }

    if (typeof params.forum_share === "string") {
      query.set("forum_share", params.forum_share);
    }

    const destination =
      "/forum/new" +
      (query.size ? "?" + query.toString() : "");

    redirect(forumIdentityHref(destination));

  }

  const all = categories.data ?? [];

  const ordered = all
    .filter((category) => !category.parent_id)
    .flatMap((category) => [
      category,
      ...all.filter((child) => child.parent_id === category.id),
    ]);

  const selected = all.find(
    (category) => category.slug === params.category
  );

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/forum" className="font-bold text-[#177f98]">
          ← На лафче
        </Link>

        <section className="mt-5 rounded-3xl border border-[#d9e7e9] bg-white p-7">
          <h1 className="text-2xl font-bold text-[#123c48]">
            Нова тема
          </h1>

          {params.error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-red-700">
              {params.error}
            </p>
          )}

          <NewTopicShareGate>
<NewTopicForm
  categories={ordered}
  selectedId={selected?.id ?? ""}
/>
</NewTopicShareGate>
        </section>
      </div>
    </main>
  );
}