"use server";

import { createClient } from "@/lib/supabase-server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const PAGE = "/forum/editorial-messages";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function editorialUserMessageAction(
  form: FormData
) {

  const db = await createClient();

  const { data: { user }, error: authError } =
    await db.auth.getUser();

  if (authError || !user) redirect("/login");

  const operation =
    String(form.get("operation") ?? "");

  const id =
    String(form.get("id") ?? "");

  if (!UUID.test(id)) {
    redirect(PAGE + "?error=INVALID_ID");
  }

  let destination = PAGE;
  let errorCode = "";

  switch (operation) {

    case "open": {

      destination = PAGE + "?persona=" + id;

      if (form.get("disclosure") !== "1") {
        errorCode = "DISCLOSURE_ACCEPTANCE_REQUIRED";
        break;
      }

      const response = await db.rpc(
        "forum_editorial_open_conversation",
        {
          p_persona_id: id,
          p_disclosure_accepted: true
        }
      );

      if (response.error || !response.data) {
        errorCode = response.error?.message ??
          "CONVERSATION_UNAVAILABLE";
        break;
      }

      destination =
        "/forum/messages?to=" + encodeURIComponent(id);

      break;
    }

    case "send": {

      destination = PAGE + "?conversation=" + id;

      const body =
        String(form.get("body") ?? "").trim();

      if (!body || body.length > 12000) {
        errorCode = "INVALID_MESSAGE";
        break;
      }

      const response = await db.rpc(
        "forum_editorial_send_user_message",
        {
          p_conversation_id: id,
          p_body: body
        }
      );

      if (response.error || !response.data) {
        errorCode = response.error?.message ??
          "MESSAGE_FAILED";
      }

      break;
    }

    case "consent_on":
    case "consent_off": {

      destination = PAGE + "?conversation=" + id;

      if (
        operation === "consent_on" &&
        form.get("ai_consent") !== "1"
      ) {
        errorCode = "DISCLOSURE_ACCEPTANCE_REQUIRED";
        break;
      }

      const response = await db.rpc(
        "forum_editorial_set_ai_consent",
        {
          p_conversation_id: id,
          p_allowed: operation === "consent_on"
        }
      );

      if (response.error || response.data !== true) {
        errorCode = response.error?.message ??
          "ACTION_FAILED";
      }

      break;
    }

    case "read":
    case "close": {

      destination = PAGE + "?conversation=" + id;

      const response = await db.rpc(
        operation === "read"
          ? "forum_editorial_mark_messages_read"
          : "forum_editorial_close_conversation",
        { p_conversation_id: id }
      );

      if (response.error || response.data !== true) {
        errorCode = response.error?.message ??
          "ACTION_FAILED";
      }

      break;
    }

    default:
      errorCode = "INVALID_OPERATION";
  }

  revalidatePath(PAGE);
  revalidatePath("/forum/messages");

  if (errorCode) {
    const safeCode =
      /^[A-Z_]{1,80}$/.test(errorCode)
        ? errorCode
        : "ACTION_FAILED";

    redirect(
      destination +
      (destination.includes("?") ? "&" : "?") +
      "error=" + safeCode
    );
  }

  redirect(destination);
}