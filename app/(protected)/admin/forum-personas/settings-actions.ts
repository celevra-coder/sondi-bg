"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

type Result = {
  ok: boolean;
  message: string;
};

export async function saveEditorialSettings(
  previous: Result,
  form: FormData
): Promise<Result> {
  const fail = (message: string): Result =>
    ({ ok: false, message });

  try {
    const supabase = await createClient();
    const { data: { user }, error } =
      await supabase.auth.getUser();

    if (error || !user) return fail("Няма достъп.");

    const db = createAdminClient();

    const verified = await db
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (verified.error || !verified.data) {
      return fail("Няма административен достъп.");
    }

    const readNumber = (key: string) => {
      const value = form.get(key);
      if (typeof value !== "string" || !value.trim()) {
        return NaN;
      }
      return Number(value);
    };

    const topics = readNumber("daily_topic_limit");
    const comments = readNumber("daily_comment_limit");
    const budget = readNumber("daily_ai_budget_eur");

    if (!Number.isInteger(topics) ||
        topics < 0 || topics > 100) {
      return fail("Невалиден лимит за теми.");
    }

    if (!Number.isInteger(comments) ||
        comments < 0 || comments > 500) {
      return fail("Невалиден лимит за коментари.");
    }

    if (!Number.isFinite(budget) ||
        budget < 0 || budget > 1000) {
      return fail("Невалиден дневен бюджет.");
    }

    const { data, error: updateError } = await db
      .from("forum_editorial_settings")
      .update({
        daily_topic_limit: topics,
        daily_comment_limit: comments,
        daily_ai_budget_eur: budget,
        updated_at: new Date().toISOString()
      })
      .eq("id", 1)
      .select("id")
      .single();

    if (updateError || !data) {
      return fail("Настройките не са записани.");
    }

    revalidatePath("/admin/forum-personas");

    return {
      ok: true,
      message: "Настройките са записани успешно."
    };
  } catch {
    return fail("Възникна техническа грешка.");
  }
}