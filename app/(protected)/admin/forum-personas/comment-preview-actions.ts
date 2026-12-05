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
  }[];
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function previewEditorialComment(
  topicId: string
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
      !UUID.test(topicId)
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
      .select("id,body")
      .eq("topic_id", topicId)
      .eq("status", "published")
      .order("created_at", {
        ascending: false
      })
      .limit(30);

    if (posts.error) {
      return {
        ok: false,
        message: "Коментарите не могат да бъдат заредени."
      };
    }

    return {
      ok: true,
      message: "Контекстът е подготвен за преглед.",
      topicId: topic.data.id,

      title: sanitizeEditorialContext(
        topic.data.title, 180
      ),

      body: sanitizeEditorialContext(
        topic.data.body, 4000
      ),

      posts: (posts.data ?? []).map(post => ({
        id: post.id,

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