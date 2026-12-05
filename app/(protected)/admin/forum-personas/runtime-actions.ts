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

const messages: Record<string, string> = {
  ADMIN_REQUIRED:
    "Няма административен достъп.",

  EDITORIAL_PUBLICATION_DISABLED:
    "Редакционното публикуване е изключено.",

  EDITORIAL_AUTOMATION_DISABLED:
    "Автоматизацията е изключена.",

  EDITORIAL_PERSONA_DISABLED:
    "Редакционният персонаж не е активен.",

  APPROVED_DRAFT_REQUIRED:
    "Черновата трябва да бъде предварително одобрена.",

  DRAFT_ALREADY_PUBLISHED:
    "Черновата вече е публикувана.",

  GLOBAL_DAILY_LIMIT_REACHED:
    "Достигнат е общият дневен лимит.",

  PERSONA_DAILY_LIMIT_REACHED:
    "Достигнат е индивидуалният дневен лимит.",

  TARGET_TOPIC_UNAVAILABLE:
    "Темата е заключена или недостъпна.",

  INVALID_REPLY_TARGET:
    "Коментарът за отговор вече е недостъпен.",

  INVALID_SCHEDULE:
    "Избери валидна бъдеща дата и час.",

  DRAFT_NOT_FOUND:
    "Черновата не е намерена.",

  PERSONA_MANUAL_MODE:
    "Персонажът е в ръчен режим.",

  PUBLICATION_DISABLED:
    "Първо разреши редакционното публикуване."
};

function sofiaSchedule(value: string): string | null {

  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return null;
  }

  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  const candidates: string[] = [];

  for (const offset of ["+02:00", "+03:00"]) {

    const date = new Date(value + ":00" + offset);

    if (Number.isNaN(date.getTime())) continue;

    const local =
      formatter.format(date).replace(" ", "T");

    if (local === value) {
      candidates.push(date.toISOString());
    }
  }

  return candidates.length === 1
    ? candidates[0]
    : null;
}

export async function editorialRuntimeAction(
  previous: Result,
  form: FormData
): Promise<Result> {

  try {

    const supabase = await createClient();

    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        message: "Необходим е вход."
      };
    }

    const db = createAdminClient();

    const admin = await db
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (admin.error || !admin.data) {
      throw new Error("ADMIN_REQUIRED");
    }

    const operation =
      String(form.get("operation") ?? "");

    const id =
      String(form.get("id") ?? "");

    const confirmed =
      form.get("confirmed") === "1";

    if (
      operation !== "stop" &&
      operation !== "automation_off" &&
      operation !== "persona_off" &&
      operation !== "cancel_schedule" &&
      !confirmed
    ) {
      return {
        ok: false,
        message: "Необходимо е потвърждение."
      };
    }

    let response: {
      data: unknown;
      error: { message: string } | null;
    };

    let success = "";

    switch (operation) {

      case "stop":

        response = await db.rpc(
          "forum_editorial_set_runtime",
          {
            p_enabled: false,
            p_automation: false,
            p_admin_id: user.id
          }
        );

        success =
          "Публикуването и автоматизацията са спрени.";

        break;

      case "enable":

        response = await db.rpc(
          "forum_editorial_set_runtime",
          {
            p_enabled: true,
            p_automation: false,
            p_admin_id: user.id
          }
        );

        success =
          "Ръчното редакционно публикуване е разрешено.";

        break;

      case "automation_on":
      case "automation_off": {

        response = await db.rpc(
          "forum_editorial_set_automation",
          {
            p_enabled: operation === "automation_on",
            p_admin_id: user.id
          }
        );

        success = operation === "automation_on"
          ? "Разрешено е планираното публикуване."
          : "Автоматизацията е спряна.";

        break;
      }

      case "persona_on":
      case "persona_off":

        if (!UUID.test(id)) {
          throw new Error("INVALID_PERSONA");
        }

        response = await db.rpc(
          "forum_editorial_set_persona_enabled",
          {
            p_persona_id: id,
            p_enabled: operation === "persona_on",
            p_admin_id: user.id
          }
        );

        success = operation === "persona_on"
          ? "Редакционният персонаж е активиран."
          : "Редакционният персонаж е деактивиран.";

        break;

      case "publish":

        if (!UUID.test(id)) {
          throw new Error("INVALID_DRAFT");
        }

        response = await db.rpc(
          "forum_editorial_publish_draft",
          {
            p_draft_id: id,
            p_mode: "manual",
            p_admin_id: user.id
          }
        );

        success = "Черновата е публикувана.";

        break;

      case "schedule":
      case "cancel_schedule": {

        if (!UUID.test(id)) {
          throw new Error("INVALID_DRAFT");
        }

        const scheduledAt =
          operation === "cancel_schedule"
            ? null
            : sofiaSchedule(
                String(form.get("scheduled_at") ?? "")
              );

        if (
          operation === "schedule" &&
          (
            !scheduledAt ||
            new Date(scheduledAt).getTime() <= Date.now()
          )
        ) {
          throw new Error("INVALID_SCHEDULE");
        }

        response = await db.rpc(
          "forum_editorial_schedule_draft",
          {
            p_draft_id: id,
            p_scheduled_at: scheduledAt,
            p_admin_id: user.id
          }
        );

        success = operation === "schedule"
          ? "Графикът е записан."
          : "Графикът е отменен.";

        break;
      }

      default:
        throw new Error("INVALID_OPERATION");
    }

    if (response.error) {
      throw new Error(response.error.message);
    }

    if (
      response.data === false ||
      response.data === null
    ) {
      throw new Error("ACTION_NOT_COMPLETED");
    }

    revalidatePath(PAGE);
    revalidatePath("/forum");
    revalidatePath("/forum/topic/[id]", "page");
    revalidatePath("/forum/category/[slug]", "page");

    return {
      ok: true,
      message: success
    };

  } catch (error) {

    const code = error instanceof Error
      ? error.message
      : "";

    return {
      ok: false,
      message: messages[code] ??
        "Действието не може да бъде изпълнено."
    };
  }
}