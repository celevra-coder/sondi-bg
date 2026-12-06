"use server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { sanitizeEditorialContext } from "@/lib/sondi-forum-editorial-privacy";

type PreviewResult = {
  ok: boolean;
  message: string;
  topicId?: string;
  title?: string;
  body?: string;
  posts?: {
    id: string;
    body: string;
    own: boolean;
    editorial: boolean;
  }[];
  history?: string;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function previewEditorialComment(
  topicId: string,
  personaId: string
): Promise<PreviewResult> {

  try {

    const supabase = await createClient();

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        message: "Необходима е регистрация."
      };
    }

    const db = createAdminClient();

    const verified = await db
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (verified.error || !verified.data) {
      return {
        ok: false,
        message: "Няма административен достъп."
      };
    }

    if (
      typeof topicId !== "string" ||
      !UUID.test(topicId) ||
      typeof personaId !== "string" ||
      !UUID.test(personaId)
    ) {
      return {
        ok: false,
        message: "Невалидна тема."
      };
    }

    const visibility = await db.rpc(
      "forum_topic_is_public",
      {
        p_topic_id: topicId
      }
    );

    if (
      visibility.error ||
      visibility.data !== true
    ) {
      return {
        ok: false,
        message: "Темата не е публично достъпна."
      };
    }

    const topic = await supabase
      .from("forum_topics")
      .select("id,title,body")
      .eq("id", topicId)
      .eq("status", "published")
      .eq("is_locked", false)
      .single();

    if (topic.error || !topic.data) {
      return {
        ok: false,
        message: "Темата е заключена или недостъпна."
      };
    }

    const posts = await supabase
      .from("forum_posts")
      .select("id,body,editorial_persona_id,created_at")
      .eq("topic_id", topicId)
      .eq("status", "published")
      .order("created_at", {
        ascending: false
      })
      .limit(30);

    const ownPosts = await supabase
      .from("forum_posts")
      .select("id,body,editorial_persona_id,created_at")
      .eq("topic_id", topicId)
      .eq("status", "published")
      .eq("editorial_persona_id", personaId)
      .order("created_at", {ascending:false})
      .limit(10);

    if (posts.error || ownPosts.error) {
      return {
        ok: false,
        message: "Коментарите не могат да бъдат заредени."
      };
    }

    const recent = posts.data ?? [];
    const own = ownPosts.data ?? [];

    const merged = Array.from(
      new Map(
        [...recent,...own].map(post=>[post.id,post])
      ).values()
    ).sort(
      (a,b)=>a.created_at.localeCompare(b.created_at)
    );

    const history = merged.map(post=>{
      const label =
        post.editorial_persona_id === personaId
          ? "Собствена предишна реплика"
          : post.editorial_persona_id
            ? "Друг редакционен персонаж"
            : "Участник в дискусията";

      return label + ":\n" +
        sanitizeEditorialContext(post.body,300);
    }).join("\n\n");

    return {
      ok: true,
      message: "Контекстът е подготвен за преглед.",
      history: history.slice(-5000),
      topicId: topic.data.id,

      title: sanitizeEditorialContext(
        topic.data.title, 180
      ),

      body: sanitizeEditorialContext(
        topic.data.body, 4000
      ),

      posts: merged.map(post => ({
        id: post.id,
        own: post.editorial_persona_id === personaId,
        editorial: Boolean(post.editorial_persona_id),

        body: sanitizeEditorialContext(
          post.body, 2500
        )
      }))
    };

  } catch {

    return {
      ok: false,
      message:
        "Контекстът не може да бъде зареден."
    };
  }
}