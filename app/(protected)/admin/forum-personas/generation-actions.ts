"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { generateEditorialPersonas } from "@/lib/sondi-forum-persona-generator";

type Result = {
  ok: boolean;
  message: string;
};

const PAGE = "/admin/forum-personas";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getAuthorizedDb() {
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

  return db;
}

export async function generatePersonaProposals(
  previous: Result,
  form: FormData
): Promise<Result> {

  try {
    await getAuthorizedDb();

    const rawCount = form.get("count");
    const direction = form.get("direction");

    if (
      typeof rawCount !== "string" ||
      !rawCount.trim()
    ) {
      return {
        ok: false,
        message: "Въведи брой персонажи."
      };
    }

    const count = Number(rawCount);

    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 50
    ) {
      return {
        ok: false,
        message: "Невалиден брой персонажи."
      };
    }

    if (
      typeof direction !== "string" ||
      direction.length > 2000
    ) {
      return {
        ok: false,
        message: "Невалидна тематична насоченост."
      };
    }

    const generated = await generateEditorialPersonas(
      count,
      direction.trim()
    );

    revalidatePath(PAGE);

    const cost =
      generated.estimatedCostEur.toFixed(6);

    return {
      ok: true,
      message:
        `Генерирани предложения: ${generated.generated}. ` +
        `Прогнозен разход: ${cost} EUR.` +
        (generated.accountingWarning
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
        "Няма достатъчен свободен AI бюджет.",

      INVALID_BATCH_SIZE:
        "Броят надвишава размера на разрешената партида.",

      EDITORIAL_SETTINGS_UNAVAILABLE:
        "Настройките не са достъпни.",

      EDITORIAL_API_KEY_MISSING:
        "AI интеграцията не е конфигурирана.",

      DUPLICATE_GENERATED_NAMES:
        "AI предложи вече използвано име. Партидата не е записана.",

      INVALID_PERSONA_GENDER:
        "AI резултатът съдържа невалидна характеристика на персонажа.",

      USERNAME_HISTORY_UNAVAILABLE:
        "Историята на използваните имена не е достъпна.",

      MATCHING_AVATARS_EXHAUSTED:
        "Няма достатъчно подходящи свободни аватари.",

      AVATAR_LIBRARY_UNAVAILABLE:
        "Библиотеката с аватари не е достъпна.",

      INVALID_GENERATED_JSON:
        "Полученият AI резултат не е валиден.",

      INVALID_GENERATED_BATCH:
        "AI резултатът не съдържа очаквания брой предложения.",

      PROPOSALS_SAVE_FAILED:
        "Предложенията не са записани.",

      EDITORIAL_GENERATION_FAILED:
        "AI заявката не приключи успешно."
    };

    return {
      ok: false,
      message: messages[code] ??
        "Генерирането не бе завършено."
    };
  }
}

export async function reviewPersonaProposals(
  previous: Result,
  form: FormData
): Promise<Result> {

  try {
    const db = await getAuthorizedDb();

    const decision = form.get("decision");

    if (
      decision !== "approved" &&
      decision !== "rejected"
    ) {
      return {
        ok: false,
        message: "Невалидно действие."
      };
    }

    const rawIds = form.getAll("proposal_id");

    if (
      rawIds.length < 1 ||
      rawIds.length > 50 ||
      rawIds.some(
        value =>
          typeof value !== "string" ||
          !UUID.test(value)
      )
    ) {
      return {
        ok: false,
        message: "Невалиден избор на предложения."
      };
    }

    const ids = Array.from(
      new Set(rawIds.map(String))
    );

    let successful = 0;
    let failed = 0;

    for (const id of ids) {

      const { error } = await db.rpc(
        "forum_editorial_review_proposal",
        {
          p_proposal_id: id,
          p_decision: decision
        }
      );

      if (error) {
        failed++;
      } else {
        successful++;
      }
    }

    revalidatePath(PAGE);

    const label = decision === "approved"
      ? "Одобрени"
      : "Отхвърлени";

    return {
      ok: successful > 0 && failed === 0,
      message:
        `${label}: ${successful}. ` +
        `Неуспешни: ${failed}.`
    };

  } catch {

    return {
      ok: false,
      message:
        "Действието не може да бъде изпълнено."
    };
  }
}