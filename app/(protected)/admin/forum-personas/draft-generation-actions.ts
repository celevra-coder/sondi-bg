"use server";

import { revalidatePath } from "next/cache";
import { generateEditorialDraft } from "@/lib/sondi-forum-draft-generator";

type Result = {
  ok: boolean;
  message: string;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateDraftAction(
  previous: Result,
  form: FormData
): Promise<Result> {

  const read = (key: string) => {
    const value = form.get(key);
    return typeof value === "string"
      ? value.trim()
      : "";
  };

  const personaId = read("persona_id");
  const categoryId = read("category_id");
  const direction = read("direction");

  if (!UUID.test(personaId)) {
    return {
      ok: false,
      message: "Избери редакционен персонаж."
    };
  }

  if (!UUID.test(categoryId)) {
    return {
      ok: false,
      message: "Избери категория."
    };
  }

  if (direction.length > 2000) {
    return {
      ok: false,
      message: "Тематичната насоченост е прекалено дълга."
    };
  }

  try {

    const result = await generateEditorialDraft({
      personaId,
      categoryId,
      contentType: "topic",
      direction
    });

    revalidatePath("/admin/forum-personas");

    return {
      ok: true,
      message:
        "Редакционната чернова е създадена. " +
        "Прогнозен разход: " +
        result.estimatedCostEur.toFixed(6) +
        " EUR." +
        (result.accountingWarning
          ? " Проверете регистъра за AI потребление."
          : "")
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
      EDITORIAL_BUDGET_DISABLED:
        "Дневният AI бюджет е 0 EUR.",
      EDITORIAL_BUDGET_LIMIT:
        "Няма достатъчен свободен бюджет.",
      INVALID_PERSONA:
        "Невалиден персонаж.",
      CATEGORY_UNAVAILABLE:
        "Категорията е недостъпна.",
      EDITORIAL_GENERATION_FAILED:
        "AI заявката не приключи успешно.",
      INVALID_GENERATED_JSON:
        "AI резултатът не е валиден.",
      GENERATED_DRAFT_SAVE_FAILED:
        "Черновата не е записана."
    };

    return {
      ok: false,
      message: messages[code] ??
        "Генерирането не бе завършено."
    };
  }
}