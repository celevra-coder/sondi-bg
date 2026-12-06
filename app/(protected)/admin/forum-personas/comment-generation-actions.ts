"use server";

import { revalidatePath } from "next/cache";
import { generateEditorialDraft } from "@/lib/sondi-forum-draft-generator";

type CommentRequest = {
  personaId: string;
  topicId: string;
  replyToPostId: string;
  title: string;
  body: string;
  replyBody: string;
  history: string;
  direction: string;
  privacyConfirmed: boolean;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateEditorialComment(
  request: CommentRequest
): Promise<{
  ok: boolean;
  message: string;
}> {

  if (
    !request ||
    typeof request !== "object"
  ) {
    return {
      ok: false,
      message: "Невалидна заявка."
    };
  }

  if (
    typeof request.personaId !== "string" ||
    typeof request.topicId !== "string" ||
    typeof request.replyToPostId !== "string" ||
    !UUID.test(request.personaId) ||
    !UUID.test(request.topicId) ||
    (
      request.replyToPostId &&
      !UUID.test(request.replyToPostId)
    )
  ) {
    return {
      ok: false,
      message: "Избери валиден персонаж и тема."
    };
  }

  if (request.privacyConfirmed !== true) {
    return {
      ok: false,
      message: "Необходим е преглед на личните данни."
    };
  }

  if (
    typeof request.title !== "string" ||
    typeof request.body !== "string" ||
    typeof request.replyBody !== "string" ||
    typeof request.direction !== "string" ||
    typeof request.history !== "string" ||
    request.history.length > 5000 ||
    request.title.length > 180 ||
    request.body.length > 4000 ||
    request.replyBody.length > 2500 ||
    request.direction.length > 2000
  ) {
    return {
      ok: false,
      message: "Невалиден контекст."
    };
  }

  if (
    !request.title.trim() &&
    !request.body.trim()
  ) {
    return {
      ok: false,
      message: "Контекстът е празен."
    };
  }

  if (
    request.replyToPostId &&
    !request.replyBody.trim()
  ) {
    return {
      ok: false,
      message: "Липсва контекст на избрания коментар."
    };
  }

  try {

    const result = await generateEditorialDraft({
      personaId: request.personaId,
      topicId: request.topicId,

      replyToPostId:
        request.replyToPostId || undefined,

      contentType: "comment",
      direction: request.direction,

      reviewedContext: {
        topicId: request.topicId,

        replyToPostId:
          request.replyToPostId || undefined,

        title: request.title,
        body: request.body,

        replyBody: request.replyToPostId
          ? request.replyBody
          : "",

        history: request.history,
        privacyConfirmed: true
      }
    });

    revalidatePath("/admin/forum-personas");

    return {
      ok: true,

      message:
        "Редакционният коментар е записан като чернова. " +
        "Прогнозен AI разход: " +
        result.estimatedCostEur.toFixed(6) +
        " EUR." +
        (
          result.accountingWarning
            ? " Проверете регистъра за AI потребление."
            : ""
        )
    };

  } catch (error) {

    const code = error instanceof Error
      ? error.message
      : "";

    const messages: Record<string, string> = {
      AUTH_REQUIRED:
        "Необходима е регистрация.",

      ADMIN_REQUIRED:
        "Няма административен достъп.",

      INVALID_PERSONA:
        "Невалиден редакционен персонаж.",

      EDITORIAL_BUDGET_DISABLED:
        "Дневният AI бюджет е 0 EUR.",

      EDITORIAL_BUDGET_LIMIT:
        "Няма достатъчен свободен бюджет.",

      TARGET_TOPIC_UNAVAILABLE:
        "Темата е заключена или недостъпна.",

      INVALID_REPLY_TARGET:
        "Избраният коментар вече е недостъпен.",

      REVIEWED_CONTEXT_REQUIRED:
        "Необходим е потвърден контекст.",

      EMPTY_REVIEWED_CONTEXT:
        "Контекстът е празен след филтриране.",

      EMPTY_REVIEWED_REPLY:
        "Коментарът е празен след филтриране.",

      GENERATED_DRAFT_SAVE_FAILED:
        "Генерираната чернова не е записана."
    };

    return {
      ok: false,
      message: messages[code] ??
        "Генерирането не приключи успешно."
    };
  }
}