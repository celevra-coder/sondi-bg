import { NextResponse } from "next/server";
import { getAvatarAdmin } from
  "@/lib/sondi-forum-avatar-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const genders = [
  "male",
  "female",
  "neutral",
  "unknown"
];

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function reply(body: object, status = 200) {

  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

export async function GET(request: Request) {

  const db = await getAvatarAdmin();

  if (!db) return reply({ ok: false }, 403);

  const params = new URL(request.url).searchParams;

  const filter = params.get("gender") ?? "unknown";

  if (
    filter !== "all" &&
    !genders.includes(filter)
  ) {
    return reply({ ok: false }, 400);
  }

  const category = params.get("category") ?? "all";

  if (
    !["all", "water", "funny", "animals", "professions"]
      .includes(category)
  ) {
    return reply({ ok: false }, 400);
  }

  const page = Number(params.get("page") ?? "1");

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 10000
  ) {
    return reply({ ok: false }, 400);
  }

  let query = db
    .from("forum_avatar_library")
    .select(
      "id,image_url,category,avatar_gender,status",
      { count: "exact" }
    )
    .in("status", ["available", "assigned"]);

  if (filter !== "all") {
    query = query.eq("avatar_gender", filter);
  }

  if (category !== "all") {
    query = query.eq("category", category);
  }

  const result = await query
    .order("category")
    .order("id")
    .range((page - 1) * 32, page * 32 - 1);

  if (result.error) {
    return reply({ ok: false }, 503);
  }

  return reply({
    ok: true,
    avatars: result.data ?? [],
    total: result.count ?? 0,
    page,
    pages: Math.max(
      1, Math.ceil((result.count ?? 0) / 32)
    )
  });
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
      new URL(request.url).origin
  ) {
    return reply({ ok: false }, 403);
  }

  const db = await getAvatarAdmin();

  if (!db) return reply({ ok: false }, 403);

  let body;

  try {

    const raw = await request.text();

    if (Buffer.byteLength(raw, "utf8") > 16384) {
      return reply({ ok: false }, 413);
    }

    body = JSON.parse(raw);

  } catch {
    return reply({ ok: false }, 400);
  }

  if (
    !Array.isArray(body?.changes) ||
    body.changes.length < 1 ||
    body.changes.length > 64
  ) {
    return reply({ ok: false }, 400);
  }

  const ids = new Set<string>();

  for (const item of body.changes) {

    if (
      !item ||
      typeof item.id !== "string" ||
      !UUID.test(item.id) ||
      !genders.includes(item.gender) ||
      ids.has(item.id)
    ) {
      return reply({ ok: false }, 400);
    }

    ids.add(item.id);
  }

  const savedIds: string[] = [];
  let failed = 0;

  for (const item of body.changes) {

    const result = await db
      .from("forum_avatar_library")
      .update({
        avatar_gender: item.gender
      })
      .eq("id", item.id)
      .in("status", ["available", "assigned"])
      .select("id")
      .maybeSingle();

    if (result.error || !result.data) {
      failed++;
    } else {
      savedIds.push(item.id);
    }
  }

  return reply({
    ok: failed === 0,
    saved: savedIds.length,
    savedIds,
    failed
  });
}