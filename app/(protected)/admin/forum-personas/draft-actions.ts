"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

type Result = {
  ok: boolean;
  message: string;
};

const PAGE = "/admin/forum-personas";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getAuthorizedEditor() {
  const auth = await createClient();

  const { data: { user }, error } =
    await auth.auth.getUser();

  if (error || !user) {
    throw new Error("AUTH_REQUIRED");
  }

  const db = createAdminClient();

  const verified = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) {
    throw new Error("ADMIN_REQUIRED");
  }

  return { db, userId: user.id };
}

function read(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string"
    ? value.trim()
    : "";
}

function fail(message: string): Result {
  return { ok: false, message };
}

function errorMessage(code: string) {
  const messages: Record<string, string> = {
    ADMIN_REQUIRED:
      "Няма административен достъп.",
    INVALID_PERSONA:
      "Невалиден редакционен персонаж.",
    PERSONA_REQUIRED:
      "Избери редакционен персонаж.",
    INVALID_TOPIC_TARGET:
      "Избери валидна категория.",
    INVALID_COMMENT_TARGET:
      "Избери валидна тема.",
    TARGET_TOPIC_UNAVAILABLE:
      "Темата е заключена или недостъпна.",
    INVALID_REPLY_TARGET:
      "Избраният коментар е недостъпен.",
    INVALID_TOPIC_DRAFT:
      "Темата няма необходимото съдържание.",
    INVALID_COMMENT_DRAFT:
      "Коментарът няма необходимото съдържание.",
    DRAFT_NOT_FOUND:
      "Черновата не е намерена.",
    DRAFT_NOT_EDITABLE:
      "Черновата не може да бъде редактирана.",
    DRAFT_NOT_PENDING:
      "Черновата вече е обработена.",
    DRAFT_IDENTITY_IMMUTABLE:
      "Авторът и типът не могат да бъдат променяни.",
    DRAFT_ALREADY_PUBLISHED:
      "Черновата вече е публикувана."
  };

  return messages[code] ??
    "Редакционното действие не е изпълнено.";
}

export async function saveEditorialDraft(
  previous: Result,
  form: FormData
): Promise<Result> {

  try {
    const { db, userId } =
      await getAuthorizedEditor();

    const draftId = read(form, "draft_id");
    const personaId = read(form, "persona_id");
    const contentType = read(form, "content_type");
    const categoryId = read(form, "category_id");
    const topicId = read(form, "topic_id");
    const replyId = read(form, "reply_to_post_id");

    const title = read(form, "title");
    const body = read(form, "body");
    const notes = read(form, "editorial_notes");

    if (!UUID.test(personaId)) {
      return fail("Избери редакционен персонаж.");
    }

    if (draftId && !UUID.test(draftId)) {
      return fail("Невалидна чернова.");
    }

    if (!["topic", "comment"].includes(contentType)) {
      return fail("Невалиден тип съдържание.");
    }

    if (
      body.length > 20000 ||
      title.length > 180 ||
      notes.length > 4000
    ) {
      return fail("Превишена дължина на съдържанието.");
    }

    if (contentType === "topic") {
      if (!UUID.test(categoryId)) {
        return fail("Избери категория.");
      }
    }

    if (contentType === "comment") {
      if (!UUID.test(topicId)) {
        return fail("Избери тема.");
      }

      if (body.length > 12000) {
        return fail("Коментарът е прекалено дълъг.");
      }

      if (replyId && !UUID.test(replyId)) {
        return fail("Невалиден коментар за отговор.");
      }
    }

    const { data, error } = await db.rpc(
      "forum_editorial_save_draft",
      {
        p_draft_id: draftId || null,
        p_persona_id: personaId,
        p_content_type: contentType,

        p_category_id:
          contentType === "topic"
            ? categoryId
            : null,

        p_topic_id:
          contentType === "comment"
            ? topicId
            : null,

        p_reply_to_post_id:
          contentType === "comment"
            ? replyId || null
            : null,

        p_title:
          contentType === "topic"
            ? title
            : null,

        p_body: body,
        p_editorial_notes: notes,
        p_editor_id: userId,
        p_request_id: null
      }
    );

    if (error || !data) {
      return fail(errorMessage(error?.message ?? ""));
    }

    revalidatePath(PAGE);

    return {
      ok: true,
      message: draftId
        ? "Черновата е обновена и чака одобряване."
        : "Черновата е създадена успешно."
    };

  } catch {
    return fail("Действието не може да бъде изпълнено.");
  }
}

export async function reviewEditorialDraft(
  previous: Result,
  form: FormData
): Promise<Result> {

  try {
    const { db, userId } =
      await getAuthorizedEditor();

    const draftId = read(form, "draft_id");
    const decision = read(form, "decision");

    if (!UUID.test(draftId)) {
      return fail("Невалидна чернова.");
    }

    if (!["approved", "rejected"].includes(decision)) {
      return fail("Невалидно действие.");
    }

    const { data, error } = await db.rpc(
      "forum_editorial_review_draft",
      {
        p_draft_id: draftId,
        p_decision: decision,
        p_reviewer_id: userId
      }
    );

    if (error || data !== true) {
      return fail(errorMessage(error?.message ?? ""));
    }

    revalidatePath(PAGE);

    return {
      ok: true,
      message: decision === "approved"
        ? "Черновата е одобрена."
        : "Черновата е отхвърлена."
    };

  } catch {
    return fail("Действието не може да бъде изпълнено.");
  }
}

export async function deleteEditorialDraft(
  previous: Result,
  form: FormData
): Promise<Result> {

  try {

    const {db} = await getAuthorizedEditor();

    const id = read(form,"draft_id");

    if (!UUID.test(id)) {
      return fail("Невалидна чернова.");
    }

    if (form.get("confirmed") !== "1") {
      return fail("Потвърди изтриването.");
    }

    const result = await db
      .from("forum_editorial_drafts")
      .delete()
      .eq("id",id)
      .is("published_at",null)
      .is("published_topic_id",null)
      .is("published_post_id",null)
      .select("id")
      .maybeSingle();

    if (result.error || !result.data) {
      return fail(
        "Черновата не може да бъде изтрита или вече е публикувана."
      );
    }

    revalidatePath(PAGE);

    return {
      ok:true,
      message:"Черновата е изтрита."
    };

  } catch {
    return fail("Изтриването не бе изпълнено.");
  }
}