"use server";

import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import {
  generateEditorialMessageDraft
} from "@/lib/sondi-forum-editorial-message-generator";

import { createAdminClient } from "@/lib/supabase-admin";

const PAGE = "/admin/forum-personas/inbox";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function editorialInboxAction(
  form: FormData
) {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const db = createAdminClient();

  const admin = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (admin.error || !admin.data) {
    redirect("/forum");
  }

  const operation =
    String(form.get("operation") ?? "");

  const id = String(form.get("id") ?? "");

  const conversation =
    String(form.get("conversation_id") ?? "");

  const destination = UUID.test(conversation)
    ? PAGE + "?conversation=" + conversation
    : PAGE;

  const fail = (code: string): never => {

    const safe = /^[A-Z_]{1,80}$/.test(code)
      ? code
      : "ACTION_FAILED";

    redirect(
      destination +
      (destination.includes("?") ? "&" : "?") +
      "error=" + safe
    );
  };

  let response: {
    data: unknown;
    error: { message: string } | null;
  };

  switch (operation) {

    case "global_on":
    case "global_off":

      if (
        operation === "global_on" &&
        form.get("confirmed") !== "1"
      ) fail("CONFIRMATION_REQUIRED");

      response = await db.rpc(
        "forum_editorial_set_messages_enabled",
        {
          p_enabled: operation === "global_on",
          p_admin_id: user.id
        }
      );

      break;

    case "persona_on":
    case "persona_off":

      if (!UUID.test(id)) fail("INVALID_ID");

      if (
        operation === "persona_on" &&
        form.get("confirmed") !== "1"
      ) fail("CONFIRMATION_REQUIRED");

      response = await db.rpc(
        "forum_editorial_set_persona_messages",
        {
          p_persona_id: id,
          p_enabled: operation === "persona_on",
          p_admin_id: user.id
        }
      );

      break;

    case "save": {

      if (!UUID.test(conversation)) {
        fail("INVALID_CONVERSATION");
      }

      const reply =
        String(form.get("reply_to_message_id") ?? "");

      const body =
        String(form.get("body") ?? "").trim();

      if (
        !UUID.test(reply) ||
        !body ||
        body.length > 12000 ||
        (id && !UUID.test(id))
      ) fail("INVALID_DRAFT");

      let requestId: string | null = null;

      if (id) {

        const draft = await db
          .from("forum_editorial_message_drafts")
          .select("request_id")
          .eq("id", id)
          .eq("conversation_id", conversation)
          .maybeSingle();

        if (draft.error || !draft.data) {
          fail("DRAFT_NOT_FOUND");
        }

        requestId = draft.data?.request_id ?? null;
      }

      response = await db.rpc(
        "forum_editorial_save_message_draft",
        {
          p_draft_id: id || null,
          p_conversation_id: conversation,
          p_reply_to_message_id: reply,
          p_body: body,
          p_admin_id: user.id,
          p_request_id: requestId
        }
      );

      break;
    }

    case "generate_ai": {

      const messageId =
        String(form.get("reply_to_message_id") ?? "");

      const reviewedContext =
        String(form.get("reviewed_context") ?? "");

      if (
        !UUID.test(conversation) ||
        !UUID.test(messageId) ||
        form.get("privacy_confirmed") !== "1" ||
        !reviewedContext.trim() ||
        reviewedContext.length > 3000
      ) {
        fail("INVALID_MESSAGE_CONTEXT");
      }

      try {

        const generated =
          await generateEditorialMessageDraft({
            conversationId: conversation,
            messageId,
            reviewedContext,
            privacyConfirmed: true
          });

        if (generated.accountingWarning) {
          console.error(
            "EDITORIAL_MESSAGE_ACCOUNTING_WARNING"
          );
        }

        response = {
          data: generated.draftId,
          error: null
        };

      } catch (error) {

        return fail(
          error instanceof Error
            ? error.message
            : "AI_GENERATION_FAILED"
        );
      }

      break;
    }

    case "approve":
    case "reject":

      if (!UUID.test(id)) fail("INVALID_ID");

      response = await db.rpc(
        "forum_editorial_review_message_draft",
        {
          p_draft_id: id,
          p_decision: operation === "approve"
            ? "approved"
            : "rejected",
          p_admin_id: user.id
        }
      );

      break;

    case "send":

      if (!UUID.test(id)) fail("INVALID_ID");

      if (form.get("confirmed") !== "1") {
        fail("CONFIRMATION_REQUIRED");
      }

      const attachmentIds = form
        .getAll("attachment_id")
        .map(value => String(value));

      if (
        attachmentIds.length > 4 ||
        new Set(attachmentIds).size !== attachmentIds.length ||
        attachmentIds.some(value => !UUID.test(value))
      ) fail("INVALID_ATTACHMENT");

      const selectedDraft = await db
        .from("forum_editorial_message_drafts")
        .select("id,conversation_id,status")
        .eq("id", id)
        .eq("conversation_id", conversation)
        .maybeSingle();

      if (
        selectedDraft.error ||
        selectedDraft.data?.status !== "approved"
      ) fail("DRAFT_NOT_APPROVED");

      response = await db.rpc(
        "forum_editorial_send_approved_with_files",
        {
          p_draft_id: id,
          p_admin_id: user.id,
          p_attachment_ids: attachmentIds
        }
      );

      break;

    case "read":

      if (!UUID.test(id)) fail("INVALID_ID");

      response = await db.rpc(
        "forum_editorial_admin_mark_read",
        {
          p_conversation_id: id,
          p_admin_id: user.id
        }
      );

      break;

    case "close":
    case "block":

      if (!UUID.test(id)) fail("INVALID_ID");

      if (form.get("confirmed") !== "1") {
        fail("CONFIRMATION_REQUIRED");
      }

      response = await db.rpc(
        "forum_editorial_admin_close_conversation",
        {
          p_conversation_id: id,
          p_status: operation === "block"
            ? "blocked"
            : "closed",
          p_admin_id: user.id
        }
      );

      break;

    default:

      return fail("INVALID_OPERATION");
  }

  if (response.error) {
    fail(response.error.message);
  }

  if (
    response.data === false ||
    response.data === null
  ) fail("ACTION_FAILED");

  revalidatePath(PAGE);
  revalidatePath("/admin/forum-personas");
  revalidatePath("/forum/editorial-messages");
  revalidatePath("/forum/messages");

  redirect(destination);
}