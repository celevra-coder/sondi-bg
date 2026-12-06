import "server-only";

import { randomInt } from "node:crypto";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { runEditorialAI } from "@/lib/sondi-forum-editorial-ai";

const avatarCategories = [
  "water",
  "funny",
  "animals",
  "professions"
];

type Proposal = {
  username: string;
  persona_gender: "male" | "female" | "neutral";
  bio: string;
  personality: string;
  writing_style: string;
  interests: string[];
  knowledge_level: string;
  avatar_url: string | null;
};



function cleanText(
  value: unknown,
  maximum: number
): string {
  if (typeof value !== "string") {
    throw new Error("INVALID_GENERATED_FIELD");
  }

  return value.trim().slice(0, maximum);
}

function parseProposal(value: unknown): Proposal {
  if (!value || typeof value !== "object" ||
      Array.isArray(value)) {
    throw new Error("INVALID_GENERATED_PERSONA");
  }

  const item = value as Record<string, unknown>;

  const username = cleanText(item.username, 40);

  if (
    username.length < 3 ||
    /[\x00-\x1f\x7f]/.test(username) ||
    !/^[\p{L}\p{N}][\p{L}\p{N} _.-]{2,39}$/u.test(username)
  ) {
    throw new Error("INVALID_GENERATED_USERNAME");
  }

  const knowledge = cleanText(
    item.knowledge_level, 30
  );

  if (!["beginner", "general", "advanced"].includes(knowledge)) {
    throw new Error("INVALID_KNOWLEDGE_LEVEL");
  }

  if (!Array.isArray(item.interests)) {
    throw new Error("INVALID_GENERATED_INTERESTS");
  }

  const interests = Array.from(new Set(
    item.interests
      .map(value => cleanText(value, 100))
      .filter(Boolean)
  )).slice(0, 20);

  const gender = item.persona_gender;

  if (
    gender !== "male" &&
    gender !== "female" &&
    gender !== "neutral"
  ) {
    throw new Error("INVALID_PERSONA_GENDER");
  }

  const bio = cleanText(item.bio, 900);

  return {
    username,
    persona_gender: gender,
    bio: "Виртуален редакционен персонаж. " + bio,
    personality: cleanText(item.personality, 2000),
    writing_style: cleanText(item.writing_style, 2000),
    interests,
    knowledge_level: knowledge,
    avatar_url: null
  };
}

export async function generateEditorialPersonas(
  count: number,
  direction: string
) {
  const auth = await createClient();

  const { data: { user }, error: authError } =
    await auth.auth.getUser();

  if (authError || !user) {
    throw new Error("EDITORIAL_AUTH_REQUIRED");
  }

  const db = createAdminClient();

  const verified = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) {
    throw new Error("EDITORIAL_ADMIN_REQUIRED");
  }

  const { data: cfg, error: settingsError } = await db
    .from("forum_editorial_settings")
    .select("ai_batch_size,daily_ai_budget_eur")
    .eq("id", 1)
    .single();

  if (settingsError || !cfg) {
    throw new Error("EDITORIAL_SETTINGS_UNAVAILABLE");
  }

  const batchSize = Number(cfg.ai_batch_size);

  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > batchSize ||
    count > 50
  ) {
    throw new Error("INVALID_BATCH_SIZE");
  }

  if (Number(cfg.daily_ai_budget_eur) <= 0) {
    throw new Error("EDITORIAL_BUDGET_DISABLED");
  }

  if (
    typeof direction !== "string" ||
    direction.length > 2000
  ) {
    throw new Error("INVALID_GENERATION_DIRECTION");
  }

  function nameKey(value: string) {
    return value
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/[\s_.-]+/g, "");
  }

  async function loadNames(
    table:
      | "forum_editorial_personas"
      | "forum_editorial_persona_proposals"
      | "forum_profiles"
  ): Promise<string[]> {

    const names: string[] = [];

    for (let offset = 0; ; offset += 500) {

      const result = await db
        .from(table)
        .select("username")
        .order(table === "forum_profiles" ? "user_id" : "id")
        .range(offset, offset + 499);

      if (result.error) {
        throw new Error("USERNAME_HISTORY_UNAVAILABLE");
      }

      const rows = result.data ?? [];

      for (const row of rows) {
        if (typeof row.username === "string") {
          names.push(row.username);
        }
      }

      if (rows.length < 500) break;
    }

    return names;
  }

  const [
    existingNames,
    historicalNames,
    realUserNames
  ] = await Promise.all([
    loadNames("forum_editorial_personas"),
    loadNames("forum_editorial_persona_proposals"),
    loadNames("forum_profiles")
  ]);

  const editorialHistory = Array.from(
    new Set([...existingNames, ...historicalNames])
  );

  const forbiddenNames = new Set(
    [
      ...editorialHistory,
      ...realUserNames
    ].map(nameKey)
  );

  // Only editorial names may be included in AI context.
  // Real user names remain local.

  const promptHistory =
    editorialHistory.slice(-200);

  const instructions = `
SONDI_PERSONA_GENERATOR_V3

Създай обозначени виртуални редакционни персонажи
за българския форум SONDI.BG.

Всеки персонаж трябва да има ясно различими
интереси, темперамент и начин на изразяване.

ТЕМАТИЧНО РАЗНООБРАЗИЕ

Интересите могат да включват:
- ежедневие и битови въпроси;
- технологии, автомобили и електроника;
- риболов, къмпинг и спорт;
- пътувания и туризъм;
- мода, красота и социални мрежи;
- животни, природа и градинарство;
- ремонти, строителство и селски имоти;
- земеделие и техника;
- водоснабдяване, сондажи и геология;
- минерални извори и геотермална енергия;
- цени, пазаруване и потребителски въпроси;
- други подходящи хобита и интереси.

Не обвързвай задължително всеки персонаж
с подземни води, екология или напояване.

Не превръщай всички в преподаватели,
консултанти или технически специалисти.

ХАРАКТЕР

Създавай разнообразни темпераменти:
спокойни, енергични, лаконични, любопитни,
практични, шеговити, критични, аналитични,
скептични, общителни и иронични.

Не използвай един и същ характер за всички.
Не създавай персонажи за тормоз, лични нападки
или инсценирана независима подкрепа.

СТИЛ НА ПИСАНЕ

Описвай конкретно:
- предпочитана дължина на репликите;
- разговорен или технически речник;
- чувство за хумор;
- употреба на жаргон и емоджита;
- директност;
- склонност към кратки или подробни отговори.

Не изисквай всеки текст да завършва с въпрос,
съвет, заключение или образователно обяснение.

Не задавай универсален корпоративен,
академичен или административен стил.

ИМЕНА

Създавай разнообразни измислени имена.
Допускат се кирилица, латиница, числа,
кратки прякори и комбинации от думи.

Не повтаряй имена от предоставената история.
Не създавай дребни вариации на стари имена.
Не използвай имена на реални личности
или съществуващи потребителски профили.

Избери persona_gender:
male, female или neutral.

Името, граматическият род и описанието
трябва да бъдат съгласувани.

РЕДАКЦИОННА ИДЕНТИЧНОСТ

Персонажите са измислени и публично обозначени
редакционни участници.

Не създавай фалшиви биографии, квалификации,
реални житейски истории, клиентски отзиви
или измислени преживявания като факти.

Биографията описва редакционния характер
и интересите, а не измислена лична история.

Насочеността от администратора определя
тематиката, но не отменя тези правила.

Върни само валиден JSON масив.
Всеки обект съдържа точно:

{
  "username": "име",
  "persona_gender": "male|female|neutral",
  "bio": "Кратко описание на персонажа",
  "personality": "Индивидуален темперамент",
  "writing_style": "Конкретен начин на изразяване",
  "interests": ["интерес"],
  "knowledge_level": "beginner|general|advanced"
}

Създай точно заявения брой персонажи.
`;

  const result = await runEditorialAI({
    operation: "persona_generation",
    instructions, // SONDI_PERSONA_GENERATOR_V3
    input: JSON.stringify({
      requested_count: count,
      thematic_direction: direction,
      excluded_editorial_usernames: promptHistory
    })
  });

  let parsed: unknown;

  try {
    parsed = JSON.parse(result.text);
  } catch {
    throw new Error("INVALID_GENERATED_JSON");
  }

  if (!Array.isArray(parsed) || parsed.length !== count) {
    throw new Error("INVALID_GENERATED_BATCH");
  }

  const proposals = parsed.map(parseProposal);

  // Validate usernames against all previous
  // proposals, existing personas and real users.

  for (const proposal of proposals) {

    const key = nameKey(proposal.username);

    if (!key || forbiddenNames.has(key)) {
      throw new Error("DUPLICATE_GENERATED_NAMES");
    }

    forbiddenNames.add(key);
  }

  const [available, pending] = await Promise.all([

    db
      .from("forum_avatar_library")
      .select("id,image_url,category,avatar_gender")
      .eq("status", "available")
      .in("category", avatarCategories)
      .in("avatar_gender", ["male", "female", "neutral"])
      .limit(1000),

    db
      .from("forum_editorial_persona_proposals")
      .select("avatar_url")
      .eq("status", "pending")
      .limit(1000)

  ]);

  if (available.error || pending.error) {
    throw new Error("AVATAR_LIBRARY_UNAVAILABLE");
  }

  const proposedUrls = new Set(
    (pending.data ?? [])
      .map(row => row.avatar_url)
      .filter(Boolean)
  );

  const pool = (available.data ?? []).filter(
    avatar => !proposedUrls.has(avatar.image_url)
  );

  // Neutral characters have fewer possible choices.
  // Give them priority over male/female characters.

  const selectionOrder = [...proposals].sort(
    (a, b) =>
      Number(b.persona_gender === "neutral") -
      Number(a.persona_gender === "neutral")
  );

  for (const proposal of selectionOrder) {

    let candidates = pool.filter(
      avatar =>
        avatar.avatar_gender === proposal.persona_gender
    );

    if (!candidates.length) {
      candidates = pool.filter(
        avatar => avatar.avatar_gender === "neutral"
      );
    }

    if (!candidates.length) {
      throw new Error("MATCHING_AVATARS_EXHAUSTED");
    }

    const avatar =
      candidates[randomInt(candidates.length)];

    proposal.avatar_url = avatar.image_url;

    const index = pool.findIndex(
      item => item.id === avatar.id
    );

    pool.splice(index, 1);
  }


  const rows = proposals.map(item => ({
    ...item,
    request_id: result.requestId,
    public_identity: "virtual_editorial",
    status: "pending"
  }));

  const { data: saved, error: saveError } = await db
    .from("forum_editorial_persona_proposals")
    .insert(rows)
    .select("id");

  if (saveError || !saved) {
    throw new Error("PROPOSALS_SAVE_FAILED");
  }

  const { error: usageError } = await db
    .from("forum_editorial_ai_usage")
    .update({
      generated_items: saved.length
    })
    .eq("request_id", result.requestId)
    .eq("status", "completed");

  return {
    requestId: result.requestId,
    generated: saved.length,
    model: result.model,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    estimatedCostEur: result.estimatedCostEur,
    accountingWarning: Boolean(usageError)
  };
}