"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

type Result = {
  ok: boolean;
  message: string;
};

export async function createEditorialPersona(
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

    const read = (key: string) => {
      const value = form.get(key);
      return typeof value === "string"
        ? value.trim()
        : "";
    };

    const username = read("username");
    const avatar = read("avatar_url");
    const bio = read("bio");
    const personality = read("personality");
    const style = read("writing_style");
    const interests = read("interests")
      .split(",")
      .map(value => value.trim())
      .filter(Boolean);

    const knowledge = read("knowledge_level");

    if (
      username.length < 3 ||
      username.length > 40 ||
      /[\x00-\x1f\x7f]/.test(username)
    ) {
      return fail("Невалидно потребителско име.");
    }

    if (
      bio.length > 1000 ||
      personality.length > 2000 ||
      style.length > 2000 ||
      interests.length > 20 ||
      interests.some(value => value.length > 100)
    ) {
      return fail("Невалидна дължина на полетата.");
    }

    if (
      avatar &&
      !/^(?:\/forum-avatars\/(?:water|funny|animals|professions)\/(?:0[1-9]|1[0-2])\.webp|\/api\/forum\/avatar-library\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(avatar)
    ) {
      return fail("Невалиден аватар.");
    }

    if (!["beginner", "general", "advanced"].includes(knowledge)) {
      return fail("Невалидно ниво на познания.");
    }

    const { error: insertError } = await db
      .from("forum_editorial_personas")
      .insert({
        username,
        avatar_url: avatar || null,
        bio,
        personality,
        writing_style: style,
        interests,
        knowledge_level: knowledge,
        public_identity: "virtual_editorial",
        operation_mode: "manual",
        generation_source: "manual",
        enabled: false
      });

    if (insertError?.code === "23505") {
      return fail("Това име вече се използва.");
    }

    if (insertError) {
      return fail("Персонажът не е записан.");
    }

    revalidatePath("/admin/forum-personas");

    return {
      ok: true,
      message: "Редакционният персонаж е създаден."
    };

  } catch {
    return fail("Възникна техническа грешка.");
  }
}

export async function updateEditorialPersona(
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

    const read = (key: string) => {
      const value = form.get(key);
      return typeof value === "string"
        ? value.trim()
        : "";
    };

    const id = read("persona_id");
    const mode = read("operation_mode");
    const rawTopics = read("daily_topic_limit");
    const rawComments = read("daily_comment_limit");

    const topics = Number(rawTopics);
    const comments = Number(rawComments);

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return fail("Невалиден персонаж.");
    }

    if (!["manual", "semi_automatic", "automatic"].includes(mode)) {
      return fail("Невалиден режим.");
    }

    if (!rawTopics || !Number.isInteger(topics) ||
        topics < 0 || topics > 20) {
      return fail("Невалиден лимит за теми.");
    }

    if (!rawComments || !Number.isInteger(comments) ||
        comments < 0 || comments > 100) {
      return fail("Невалиден лимит за коментари.");
    }

    const { data, error: updateError } = await db
      .from("forum_editorial_personas")
      .update({
        operation_mode: mode,
        daily_topic_limit: topics,
        daily_comment_limit: comments,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("public_identity", "virtual_editorial")
      .select("id")
      .maybeSingle();

    if (updateError || !data) {
      return fail("Настройките не са записани.");
    }

    revalidatePath("/admin/forum-personas");

    return {
      ok: true,
      message: "Настройките са записани."
    };

  } catch {
    return fail("Възникна техническа грешка.");
  }
}

export async function editEditorialPersona(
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

    const read = (key: string) => {
      const value = form.get(key);
      return typeof value === "string"
        ? value.trim()
        : "";
    };

    const id = read("persona_id");
    const username = read("username");
    const bio = read("bio");
    const personality = read("personality");
    const style = read("writing_style");
    const knowledge = read("knowledge_level");
    const avatar = read("avatar_url");

    const interests = Array.from(new Set(
      read("interests")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean)
    ));

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return fail("Невалиден персонаж.");
    }

    if (
      username.length < 3 ||
      username.length > 40 ||
      /[\x00-\x1f\x7f]/.test(username)
    ) {
      return fail("Невалидно име.");
    }

    if (
      bio.length > 1000 ||
      personality.length > 2000 ||
      style.length > 2000 ||
      interests.length > 20 ||
      interests.some(value => value.length > 100)
    ) {
      return fail("Невалидна дължина на полетата.");
    }

    if (!["beginner", "general", "advanced"].includes(knowledge)) {
      return fail("Невалидно ниво на познания.");
    }

    if (
      avatar &&
      !/^(?:\/forum-avatars\/(?:water|funny|animals|professions)\/(?:0[1-9]|1[0-2])\.webp|\/api\/forum\/avatar-library\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(avatar)
    ) {
      return fail("Невалиден аватар.");
    }

    const { data, error: updateError } = await db
      .from("forum_editorial_personas")
      .update({
        username,
        bio,
        personality,
        writing_style: style,
        knowledge_level: knowledge,
        interests,
        avatar_url: avatar || null,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("public_identity", "virtual_editorial")
      .select("id")
      .maybeSingle();

    if (updateError?.code === "23505") {
      return fail("Името вече се използва.");
    }

    if (updateError || !data) {
      return fail("Промените не са записани.");
    }

    revalidatePath("/admin/forum-personas");

    return {
      ok: true,
      message: "Характеристиките са обновени."
    };

  } catch {
    return fail("Възникна техническа грешка.");
  }
}