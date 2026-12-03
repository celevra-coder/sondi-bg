import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  sanitizeForumReport
} from "@/lib/sondi-forum-report-sanitizer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_REQUEST = 4 * 1024 * 1024;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validId(value: unknown): value is string {
  return typeof value === "string" &&
    uuidPattern.test(value);
}

function result(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

function reject(message: string, status = 400) {
  return result({ ok: false, error: message }, status);
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return reject("Невалиден източник.", 403);
  }

  if (
    !request.headers.get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return reject("Невалиден формат.", 415);
  }

  const size = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > MAX_REQUEST
  ) {
    return reject("Графичното копие е прекалено голямо.", 413);
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return reject("Необходима е регистрация.", 401);
  }

  let body: Record<string, unknown>;

  try {

    const raw = await request.text();

    if (Buffer.byteLength(raw, "utf8") > MAX_REQUEST) {
      return reject("Заявката е прекалено голяма.", 413);
    }

    body = JSON.parse(raw);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      throw new Error("INVALID_BODY");
    }

  } catch {
    return reject("Невалидна заявка.");
  }

  if (
    !validId(body.draft_id) ||
    typeof body.expected_updated_at !== "string" ||
    body.expected_updated_at.length > 64 ||
    !Number.isFinite(Date.parse(body.expected_updated_at))
  ) {
    return reject("Невалидна чернова.");
  }

  const kind = body.kind;

  if (
    kind !== "groundwater" &&
    kind !== "mineral_water" &&
    kind !== "lithology"
  ) {
    return reject("Невалиден вид анализ.");
  }

  const latitude = body.latitude;
  const longitude = body.longitude;

  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < 40 ||
    latitude > 45 ||
    longitude < 20 ||
    longitude > 30
  ) {
    return reject("Невалидни координати.");
  }

  if (body.include_coordinates !== true) {

    return reject(
      "Пълното графично копие изисква съгласие за публикуване на координатите."
    );

  }

  let analysisId: string | null = null;

  if (
    body.analysis_id !== undefined &&
    body.analysis_id !== null
  ) {

    if (!validId(body.analysis_id)) {
      return reject("Невалиден идентификатор на анализа.");
    }

    analysisId = body.analysis_id;

  }

  const admin = createAdminClient();

  const draft = await admin
    .from("forum_share_drafts")
    .select("id,updated_at,prepared_document_path")
    .eq("id", body.draft_id)
    .eq("user_id", user.id)
    .eq("updated_at", body.expected_updated_at)
    .in("status", ["draft", "ready"])
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (draft.error || !draft.data) {
    return reject("Черновата не е достъпна или е променена.", 409);
  }

  if (draft.data.prepared_document_path) {
    return reject("Първо премахни прикачения документ.", 409);
  }

  if (analysisId) {

    const owned = await admin
      .from("expert_analyses")
      .select("id,latitude,longitude")
      .eq("id", analysisId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (
      owned.error ||
      !owned.data ||
      owned.data.latitude === null ||
      owned.data.longitude === null ||
      Math.abs(Number(owned.data.latitude) - latitude) > 0.00001 ||
      Math.abs(Number(owned.data.longitude) - longitude) > 0.00001
    ) {
      return reject("Анализът не принадлежи на този профил.", 403);
    }

  }

  let clean: ReturnType<typeof sanitizeForumReport>;

  try {

    clean = sanitizeForumReport(body.html);

  } catch {

    return reject(
      "Графичното копие не може да бъде обработено.",
      422
    );

  }

  // Only fixed metadata enters the public card.
  // Never publish arbitrary client-supplied metadata.

  const summary = {
    format: "graphical",
    source: "SONDI.BG",
    schema_version: 1
  };

  const prepared = await admin.rpc(
    "forum_prepare_graphical_report",
    {
      p_user_id: user.id,
      p_draft_id: body.draft_id,
      p_expected_updated_at: body.expected_updated_at,
      p_analysis_id: analysisId,
      p_kind: kind,
      p_latitude: latitude,
      p_longitude: longitude,
      p_include_coordinates: true,
      p_html: clean.html,
      p_summary: summary
    }
  );

  if (prepared.error || prepared.data?.ok !== true) {

    const message = prepared.error?.message ?? "";

    if (message.includes("STORAGE_QUOTA")) {
      return reject("Достигната е квотата за споделени анализи.", 409);
    }

    if (message.includes("DRAFT_CHANGED")) {
      return reject("Черновата е променена. Зареди я отново.", 409);
    }

    return reject("Графичното копие не може да бъде запазено.", 409);

  }

  return result({
    ok: true,
    report_id: prepared.data.report_id,
    draft_id: body.draft_id,
    updated_at: prepared.data.updated_at,
    bytes: clean.bytes,
    preview_path:
      "/api/forum/share/report/" +
      body.draft_id +
      "?preview=1"
  });

}