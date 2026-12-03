"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { forumIdentityHref } from "@/lib/sondi-forum-profile-return";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail(path: string, message: string): never {
  redirect(
    path +
    (path.includes("?") ? "&" : "?") +
    "error=" + encodeURIComponent(message)
  );
}

async function authenticatedClient() {
  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return { supabase, user };
}

export async function saveForumProfile(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {

    return {
      ok: false,
      error: "Влез отново в своя акаунт.",
    };

  }

  const username =
    String(formData.get("username") ?? "").trim();

  const bio =
    String(formData.get("bio") ?? "").trim();

  if (
    username.length < 3 ||
    username.length > 40 ||
    /[\u0000-\u001f\u007f]/.test(username) ||
    bio.length > 1000
  ) {

    return {
      ok: false,
      error: "Провери псевдонима и описанието си.",
    };

  }

  const { data: existing, error: readError } =
    await supabase
      .from("forum_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

  if (readError) {

    return {
      ok: false,
      error: "Твоята визия не може да бъде заредена.",
    };

  }

  const result = existing
    ? await supabase
        .from("forum_profiles")
        .update({ username, bio })
        .eq("user_id", user.id)
    : await supabase
        .from("forum_profiles")
        .insert({
          user_id: user.id,
          username,
          bio,
        });

  if (result.error) {

    return {
      ok: false,
      error:
        result.error.code === "23505"
          ? "Този псевдоним вече се използва. Избери друг."
          : "Промените не могат да бъдат запазени.",
    };

  }

  revalidatePath("/forum");
  revalidatePath("/forum/profile");

  return { ok: true };

}

export async function createForumTopic(formData: FormData) {
  const { supabase, user } = await authenticatedClient();

  const categoryId =
    String(formData.get("category_id") ?? "").trim();

  const title =
    String(formData.get("title") ?? "").trim();

  const body =
    String(formData.get("body") ?? "").trim();

  if (
    !uuidPattern.test(categoryId) ||
    title.length < 5 ||
    title.length > 180 ||
    body.length < 10 ||
    body.length > 20000
  ) {
    fail("/forum/new", "Проверете категорията, заглавието и съдържанието.");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("forum_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

  if (profileError) {
    fail("/forum/new", "Не можем да проверим форумния профил.");
  }

  if (!profile) {
    redirect(forumIdentityHref("/forum/new"));
  }

  const { data, error } = await supabase
    .from("forum_topics")
    .insert({
      category_id: categoryId,
      author_id: user.id,
      title,
      body,
    })
    .select("id")
    .single();

  if (error || !data) {
    fail(
      "/forum/new",
      error?.message.includes("RATE_LIMIT")
        ? "Изчакайте малко преди публикуване на нова тема."
        : "Темата не може да бъде публикувана."
    );
  }

  revalidatePath("/forum");
  redirect("/forum/topic/" + data.id);
}

export async function createForumPost(formData: FormData) {
  const { supabase, user } = await authenticatedClient();

  const topicId =
    String(formData.get("topic_id") ?? "").trim();

  const body =
    String(formData.get("body") ?? "").trim();

  if (!uuidPattern.test(topicId)) {
    redirect("/forum");
  }

  const path = "/forum/topic/" + topicId;

  if (body.length < 1 || body.length > 12000) {
    fail(path, "Проверете съдържанието на коментара.");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("forum_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

  if (profileError) {
    fail(path, "Не можем да проверим форумния профил.");
  }

  if (!profile) {
    redirect(forumIdentityHref(path));
  }

  const { error } = await supabase
    .from("forum_posts")
    .insert({
      topic_id: topicId,
      author_id: user.id,
      body,
    });

  if (error) {
    fail(
      path,
      error.message.includes("RATE_LIMIT")
        ? "Изчакайте малко преди следващия коментар."
        : "Коментарът не може да бъде публикуван."
    );
  }

  revalidatePath("/forum");
  revalidatePath(path);
  redirect(path);
}

// SONDI_LAFCHE_SOCIAL_ACTIONS_V1

export async function toggleForumLike(formData: FormData) {
  const { supabase, user } = await authenticatedClient();

  const topicId =
    String(formData.get("topic_id") ?? "");

  const targetId =
    String(formData.get("target_id") ?? "");

  const targetType =
    String(formData.get("target_type") ?? "");

  const shouldLike =
    String(formData.get("desired") ?? "") === "1";

  if (
    !uuidPattern.test(topicId) ||
    !uuidPattern.test(targetId) ||
    !["topic", "post"].includes(targetType)
  ) {
    redirect("/forum");
  }

  const path = "/forum/topic/" + topicId;

  const { data: topic, error: topicError } =
    await supabase
      .from("forum_topics")
      .select("id,category:forum_categories!inner(is_active)")
      .eq("id", topicId)
      .eq("status", "published")
      .eq("category.is_active", true)
      .maybeSingle();

  if (topicError || !topic) {
    fail(path, "Темата не е достъпна.");
  }

  if (targetType === "topic" && targetId !== topicId) {
    fail(path, "Невалидна реакция.");
  }

  if (targetType === "post") {
    const { data: post, error: postError } =
      await supabase
        .from("forum_posts")
        .select("id")
        .eq("id", targetId)
        .eq("topic_id", topicId)
        .eq("status", "published")
        .maybeSingle();

    if (postError || !post) {
      fail(path, "Коментарът не е достъпен.");
    }
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("forum_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

  if (profileError) {
    fail(path, "Профилът не може да бъде проверен.");
  }

  if (!profile) {
    redirect(forumIdentityHref(path));
  }

  const column =
    targetType === "topic" ? "topic_id" : "post_id";

  if (shouldLike) {

    const { data: existing, error: readError } =
      await supabase
        .from("forum_reactions")
        .select("id")
        .eq("user_id", user.id)
        .eq(column, targetId)
        .maybeSingle();

    if (readError) {
      fail(path, "Реакцията не може да бъде проверена.");
    }

    if (!existing) {
      const { error } = await supabase
        .from("forum_reactions")
        .insert({
          user_id: user.id,
          topic_id: targetType === "topic" ? targetId : null,
          post_id: targetType === "post" ? targetId : null,
          reaction_type: "like",
        });

      if (error && error.code !== "23505") {
        fail(
          path,
          error.message.includes("RATE_LIMIT")
            ? "Изчакайте малко преди следващото харесване."
            : "Харесването не може да бъде запазено."
        );
      }
    }

  } else {

    const { error } = await supabase
      .from("forum_reactions")
      .delete()
      .eq("user_id", user.id)
      .eq(column, targetId);

    if (error) {
      fail(path, "Харесването не може да бъде премахнато.");
    }
  }

  revalidatePath(path);
  revalidatePath("/forum");
  revalidatePath("/forum/notifications");
}

export async function markForumNotificationsRead(
  formData: FormData
) {
  const { supabase } = await authenticatedClient();

  const notificationId =
    String(formData.get("notification_id") ?? "");

  if (
    notificationId &&
    !uuidPattern.test(notificationId)
  ) {
    redirect("/forum/notifications");
  }

  const { error } = await supabase.rpc(
    "forum_mark_notifications_read",
    {
      p_notification_id: notificationId || null,
    }
  );

  if (error) {
    fail(
      "/forum/notifications",
      "Известията не могат да бъдат маркирани."
    );
  }

  revalidatePath("/forum");
  revalidatePath("/forum/notifications");
}

export async function openForumNotification(
  formData: FormData
) {
  const { supabase, user } = await authenticatedClient();

  const id =
    String(formData.get("notification_id") ?? "");

  if (!uuidPattern.test(id)) {
    redirect("/forum/notifications");
  }

  const { data: notification, error } =
    await supabase
      .from("forum_notifications")
      .select("id,topic_id,post_id")
      .eq("id", id)
      .eq("recipient_id", user.id)
      .maybeSingle();

  if (error || !notification) {
    fail(
      "/forum/notifications",
      "Известието не е достъпно."
    );
  }

  const result = await supabase.rpc(
    "forum_mark_notifications_read",
    { p_notification_id: id }
  );

  if (result.error) {
    fail(
      "/forum/notifications",
      "Известието не може да бъде маркирано."
    );
  }

  revalidatePath("/forum");
  revalidatePath("/forum/notifications");

  const path =
    "/forum/topic/" + notification.topic_id;

  if (notification.post_id) {

    const { data: post } = await supabase
      .from("forum_posts")
      .select("id,created_at")
      .eq("id", notification.post_id)
      .eq("topic_id", notification.topic_id)
      .eq("status", "published")
      .maybeSingle();

    if (post) {

      const { count, error: countError } = await supabase
        .from("forum_posts")
        .select("id", { count: "exact", head: true })
        .eq("topic_id", notification.topic_id)
        .eq("status", "published")
        .or(
          "created_at.lt." + post.created_at +
          ",and(created_at.eq." + post.created_at +
          ",id.lt." + post.id + ")"
        );

      if (!countError && count !== null) {
        const page = Math.floor(count / 50) + 1;

        redirect(
          path + "?page=" + page +
          "#post-" + post.id
        );
      }
    }
  }

  redirect(path);
}

// SONDI_LAFCHE_MODERATION_ACTIONS_V1

function readContentTarget(formData: FormData) {
  const topicId = String(formData.get("topic_id") ?? "");
  const targetId = String(formData.get("target_id") ?? "");
  const targetType = String(formData.get("target_type") ?? "");

  if (
    !uuidPattern.test(topicId) ||
    !uuidPattern.test(targetId) ||
    !["topic", "post"].includes(targetType) ||
    (targetType === "topic" && targetId !== topicId)
  ) {
    redirect("/forum");
  }

  return {
    topicId,
    targetId,
    targetType,
    path: "/forum/topic/" + topicId,
  };
}

export async function editForumContent(formData: FormData) {
  const { supabase, user } = await authenticatedClient();
  const target = readContentTarget(formData);

  const body =
    String(formData.get("body") ?? "").trim();

  const title =
    String(formData.get("title") ?? "").trim();

  const isTopic = target.targetType === "topic";

  if (
    body.length < (isTopic ? 10 : 1) ||
    body.length > (isTopic ? 20000 : 12000) ||
    (isTopic && (title.length < 5 || title.length > 180))
  ) {
    fail(target.path, "Проверете съдържанието на публикацията.");
  }

  const result = isTopic
    ? await supabase
        .from("forum_topics")
        .update({ title, body })
        .eq("id", target.targetId)
        .eq("author_id", user.id)
        .eq("status", "published")
        .select("id")
        .maybeSingle()
    : await supabase
        .from("forum_posts")
        .update({ body })
        .eq("id", target.targetId)
        .eq("topic_id", target.topicId)
        .eq("author_id", user.id)
        .eq("status", "published")
        .select("id")
        .maybeSingle();

  if (result.error || !result.data) {
    fail(
      target.path,
      "Публикацията не може да бъде редактирана."
    );
  }

  revalidatePath("/forum");
  revalidatePath(target.path);
  revalidatePath("/forum/admin");
}

export async function deleteForumContent(formData: FormData) {
  const { supabase } = await authenticatedClient();
  const target = readContentTarget(formData);

  const { data, error } = await supabase.rpc(
    "forum_delete_own_content",
    {
      p_target_type: target.targetType,
      p_target_id: target.targetId,
    }
  );

  if (error || data !== true) {
    fail(
      target.path,
      "Публикацията не може да бъде премахната."
    );
  }

  revalidatePath("/forum");
  revalidatePath(target.path);
  revalidatePath("/forum/admin");
  revalidatePath("/forum/notifications");

  if (target.targetType === "topic") {
    redirect("/forum");
  }
}

export async function reportForumContent(formData: FormData) {
  const { supabase, user } = await authenticatedClient();
  const target = readContentTarget(formData);

  const reason =
    String(formData.get("reason") ?? "").trim();

  if (reason.length < 5 || reason.length > 2000) {
    fail(target.path, "Опишете причината за сигнала.");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("forum_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

  if (profileError) {
    fail(target.path, "Профилът не може да бъде проверен.");
  }

  if (!profile) {
    redirect(forumIdentityHref(target.path));
  }

  const { error } = await supabase
    .from("forum_reports")
    .insert({
      reporter_id: user.id,
      topic_id:
        target.targetType === "topic"
          ? target.targetId : null,
      post_id:
        target.targetType === "post"
          ? target.targetId : null,
      reason,
    });

  if (error) {
    fail(
      target.path,
      error.code === "23505"
        ? "Вече сте подали сигнал за тази публикация."
        : error.message.includes("RATE_LIMIT")
          ? "Изчакайте преди подаване на следващ сигнал."
          : "Сигналът не може да бъде изпратен."
    );
  }

  revalidatePath("/forum/admin");

  redirect(target.path + "?reported=1");
}

export async function moderateForumContent(formData: FormData) {
  const { supabase } = await authenticatedClient();

  const admin = await supabase.rpc("forum_is_admin");

  if (admin.error || admin.data !== true) {
    redirect("/forum");
  }

  const targetType =
    String(formData.get("target_type") ?? "");

  const targetId =
    String(formData.get("target_id") ?? "");

  const action =
    String(formData.get("moderation_action") ?? "");

  const reason =
    String(formData.get("reason") ?? "").trim();

  const allowed: Record<string, string[]> = {
    topic: ["hide", "restore", "lock", "unlock", "pin", "unpin"],
    post: ["hide", "restore"],
    report: ["reviewed", "dismissed", "resolved"],
  };

  if (
    !uuidPattern.test(targetId) ||
    !Object.prototype.hasOwnProperty.call(allowed, targetType) ||
    !allowed[targetType].includes(action) ||
    reason.length > 2000
  ) {
    fail("/forum/admin", "Невалидно действие.");
  }

  const { data, error } = await supabase.rpc(
    "forum_moderate_content",
    {
      p_target_type: targetType,
      p_target_id: targetId,
      p_action: action,
      p_reason: reason,
    }
  );

  if (error || data !== true) {
    fail(
      "/forum/admin",
      "Действието не може да бъде изпълнено или вече е приложено."
    );
  }

  revalidatePath("/forum", "layout");
  redirect("/forum/admin?success=1");
}

export async function publishForumComposition(
  formData: FormData
): Promise<{
  ok: boolean;
  id?: string;
  error?: string;
}> {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {

    return {
      ok: false,
      error: "Влез отново в своя акаунт.",
    };

  }

  const kind =
    String(formData.get("kind") ?? "");

  const body =
    String(formData.get("body") ?? "").trim();

  const title =
    String(formData.get("title") ?? "").trim();

  const categoryId =
    String(formData.get("category_id") ?? "");

  const topicId =
    String(formData.get("topic_id") ?? "");

  const replyToPostId =
    String(formData.get("reply_to_post_id") ?? "");

  if (
    replyToPostId &&
    (
      kind !== "post" ||
      !uuidPattern.test(replyToPostId)
    )
  ) {

    return {
      ok: false,
      error: "Невалиден оригинален коментар.",
    };

  }

  if (
    !["topic", "post"].includes(kind) ||
    body.length < (kind === "topic" ? 10 : 1) ||
    body.length > (kind === "topic" ? 20000 : 12000) ||
    (
      kind === "topic" &&
      (
        !uuidPattern.test(categoryId) ||
        title.length < 5 ||
        title.length > 180
      )
    ) ||
    (
      kind === "post" &&
      !uuidPattern.test(topicId)
    )
  ) {

    return {
      ok: false,
      error: "Провери попълнените полета.",
    };

  }

  const profile = await supabase
    .from("forum_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile.error || !profile.data) {

    return {
      ok: false,
      error: "Първо създай своята визия.",
    };

  }

  const result = kind === "topic"

    ? await supabase
        .from("forum_topics")
        .insert({
          category_id: categoryId,
          author_id: user.id,
          title,
          body,
        })
        .select("id")
        .single()

    : await supabase
        .from("forum_posts")
        .insert({
          topic_id: topicId,
          author_id: user.id,
          body,
          reply_to_post_id: replyToPostId || null,
        })
        .select("id")
        .single();

  if (result.error || !result.data) {

    return {
      ok: false,
      error:
        result.error?.message.includes("RATE_LIMIT")
          ? "Изчакай малко и опитай отново."
          : "Публикацията не може да бъде запазена.",
    };

  }

  return {
    ok: true,
    id: result.data.id,
  };

}

export async function publishForumReply(
  topicId: string,
  parentId: string,
  body: string
): Promise<{
  ok: boolean;
  id?: string;
  parentId?: string;
  error?: string;
}> {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {

    return {
      ok: false,
      error: "Влез отново в своя акаунт.",
    };

  }

  if (
    typeof topicId !== "string" ||
    typeof parentId !== "string" ||
    typeof body !== "string" ||
    !uuidPattern.test(topicId) ||
    !uuidPattern.test(parentId)
  ) {

    return {
      ok: false,
      error: "Не е избран оригинален коментар.",
    };

  }

  const text = body.trim();

  if (text.length < 1 || text.length > 12000) {

    return {
      ok: false,
      error: "Провери текста на отговора.",
    };

  }

  const profile = await supabase
    .from("forum_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile.error || !profile.data) {

    return {
      ok: false,
      error: "Първо създай своята визия.",
    };

  }

  const parent = await supabase
    .from("forum_posts")
    .select("id")
    .eq("id", parentId)
    .eq("topic_id", topicId)
    .eq("status", "published")
    .maybeSingle();

  if (parent.error || !parent.data) {

    return {
      ok: false,
      error: "Оригиналният коментар не е достъпен.",
    };

  }

  const result = await supabase
    .from("forum_posts")
    .insert({
      topic_id: topicId,
      author_id: user.id,
      body: text,
      reply_to_post_id: parentId,
    })
    .select("id,reply_to_post_id")
    .single();

  if (result.error || !result.data) {

    return {
      ok: false,
      error:
        result.error?.message.includes("RATE_LIMIT")
          ? "Изчакай малко и опитай отново."
          : "Отговорът не може да бъде публикуван.",
    };

  }

  if (result.data.reply_to_post_id !== parentId) {

    console.error("FORUM_REPLY_RELATION_MISMATCH");

    return {
      ok: false,
      error: "Провери публикувания коментар, преди да опиташ отново.",
    };

  }

  revalidatePath("/forum");
  revalidatePath("/forum/topic/" + topicId);
  revalidatePath("/forum/notifications");

  return {
    ok: true,
    id: result.data.id,
    parentId: result.data.reply_to_post_id,
  };

}

export async function resolveForumContentReport(
  formData: FormData
) {

  const { supabase } = await authenticatedClient();

  const permission =
    await supabase.rpc("forum_is_admin");

  if (permission.error || permission.data !== true) {
    redirect("/forum");
  }

  const reportId =
    String(formData.get("report_id") ?? "");

  const decision =
    String(formData.get("decision") ?? "");

  const contentAction =
    String(formData.get("content_action") ?? "none");

  const note =
    String(formData.get("reason") ?? "").trim();

  if (
    !uuidPattern.test(reportId) ||
    !["valid", "invalid"].includes(decision) ||
    !["none", "hide", "lock", "unlock"].includes(contentAction) ||
    (decision === "invalid" && contentAction !== "none") ||
    note.length > 2000
  ) {
    fail(
      "/forum/admin?tab=reports",
      "Провери избраното решение и действие."
    );
  }

  const { data, error } = await supabase.rpc(
    "forum_resolve_content_report",
    {
      p_report_id: reportId,
      p_decision: decision,
      p_content_action: contentAction,
      p_note: note
    }
  );

  if (error || data !== true) {
    fail(
      "/forum/admin",
      "Решението не е запазено. Провери актуалното състояние на съдържанието."
    );
  }

  revalidatePath("/forum", "layout");

  redirect("/forum/admin?tab=reports&success=1");

}
