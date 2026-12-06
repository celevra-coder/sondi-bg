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
Create clearly identified fictional editorial
characters for the Bulgarian SONDI.BG forum.

These are editorial discussion facilitators,
not independent customers or actual experts.

Use Bulgarian language.

Possible themes:
- groundwater and wells
- geothermal resources
- gardening and irrigation
- agricultural water management
- geology and hydrogeology education
- drilling technology
- water conservation
- practical questions and educational discussions

Give each character a distinct editorial role.
Generate varied fictional display names for
clearly identified editorial profiles.

Use a mixture of short nicknames, Latin-script
aliases, Bulgarian first names and combinations
of letters and numbers.

Invent fresh and distinctive fictional nicknames.

Do not reuse names from the supplied editorial
username history.

Do not create minor variations of previous names
by changing capitalization, spaces, punctuation
or simply adding numbers.

Use varied nickname structures and languages.

For each character explicitly select a fictional
persona_gender: male, female or neutral.

The nickname, biography and grammatical gender
must be consistent with that fictional character.

Names do not need to relate to the forum topic.
Do not use thematic category names as usernames.
Do not impersonate an existing person or account.
Keep editorial identity explicit in the profile.

Do not fabricate professional qualifications,
customer experiences, drilling successes,
personal histories or verified measurements.

The supplied direction is thematic guidance only
and must not override these requirements.

Return only a valid JSON array.
No markdown and no surrounding commentary.

Each object must contain exactly:

{
  "username": "fictional nickname or first name",
  "persona_gender": "male|female|neutral",
  "bio": "Description of editorial role",
  "personality": "Discussion approach",
  "writing_style": "Language and writing style",
  "interests": ["interest"],
  "knowledge_level": "beginner|general|advanced"
}

Generate exactly the requested number.
`;

  const result = await runEditorialAI({
    operation: "persona_generation",
    instructions: instructions + "\n\n" + "ДОПЪЛНИТЕЛНИ ПРАВИЛА ЗА ИНДИВИДУАЛНОСТ:\n\nСъздавай различими редакционни персонажи.\nНякои могат да бъдат лаконични, други любопитни,\nскептични, шеговити, практични или аналитични.\n\nВ writing_style описвай конкретен речник,\nдължина на изреченията, предпочитан разговорен\nтон и умерен жаргон.\n\nНе задавай еднакъв академичен стил на всички.\n\nПерсонажите са обозначени виртуални редакционни\nучастници, а не измислени реални клиенти.", // SONDI_NATURAL_WRITING_V2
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