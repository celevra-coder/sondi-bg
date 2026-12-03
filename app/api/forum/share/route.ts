import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const draftFields = [
  "id",
  "destination_type",
  "destination_topic_id",
  "category_id",
  "source_type",
  "source_analysis_id",
  "title",
  "body",
  "latitude",
  "longitude",
  "location_label",
  "include_coordinates",
  "selected_pdf_kind",
  "prepared_snapshot",
  "prepared_display_title",
  "prepared_at",
  "status",
  "created_at",
  "updated_at",
  "expires_at",
].join(",");

function json(
  payload: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

function reject(message: string, status = 400) {
  return json({ ok: false, error: message }, status);
}

function validId(value: unknown): value is string {
  return typeof value === "string" &&
    uuidPattern.test(value);
}

function validVersion(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= 64 &&
    Number.isFinite(Date.parse(value));
}

function errorMessage(message = "") {

  if (message.includes("RATE_LIMIT")) {
    return "Изчакайте малко преди следващата публикация.";
  }

  if (message.includes("DRAFT_CHANGED")) {
    return "Черновата е променена. Заредете я отново.";
  }

  if (message.includes("TOPIC_UNAVAILABLE")) {
    return "Дискусията е заключена или вече не е достъпна.";
  }

  if (message.includes("CATEGORY_UNAVAILABLE")) {
    return "Категорията вече не е достъпна.";
  }

  if (message.includes("CONSENT_REQUIRED")) {
    return "Необходимо е потвърждение за публично споделяне.";
  }

  if (message.includes("PROFILE_REQUIRED")) {
    return "Първо създайте профил в На лафче.";
  }

  if (message.includes("CONTENT_INVALID")) {
    return "Проверете заглавието и текста.";
  }

  if (message.includes("SNAPSHOT_NOT_IMPLEMENTED")) {
    return "Този вид анализ все още не може да бъде споделен.";
  }

  return "Операцията не може да бъде изпълнена.";
}

export async function GET(request: Request) {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return reject("Необходима е регистрация.", 401);
  }

  const id = new URL(request.url)
    .searchParams.get("id");

  if (!validId(id)) {
    return reject("Невалидна чернова.");
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("forum_share_drafts")
    .select(draftFields)
    .eq("id", id)
    .eq("user_id", user.id)
    .in("status", ["draft", "ready"])
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    return reject(
      "Черновата временно не може да бъде заредена.",
      503
    );
  }

  if (!data) {
    return reject(
      "Черновата не е достъпна или е изтекла.",
      404
    );
  }

  return json({
    ok: true,
    draft: data,
  });
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return reject("Невалиден източник на заявката.", 403);
  }

  if (
    !request.headers.get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return reject("Невалиден формат.", 415);
  }

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 262144
  ) {
    return reject("Невалиден размер на заявката.", 413);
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

    if (Buffer.byteLength(raw, "utf8") > 262144) {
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

  const action = body.action;

  const admin = createAdminClient();

  // CREATE A PRIVATE SHARING CONTEXT

  if (action === "create") {

    const destination = body.destination_type;

    if (
      destination !== "new_topic" &&
      destination !== "existing_topic"
    ) {
      return reject("Невалидна цел за споделяне.");
    }

    const existing = destination === "existing_topic";

    if (
      existing &&
      !validId(body.destination_topic_id)
    ) {
      return reject("Невалидна дискусия.");
    }

    const title = body.title ?? "";
    const text = body.body ?? "";

    if (
      typeof title !== "string" ||
      title.length > 180 ||
      typeof text !== "string" ||
      text.length > (existing ? 12000 : 20000)
    ) {
      return reject("Невалидно съдържание.");
    }

    const { data: profile, error: profileError } =
      await supabase
        .from("forum_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (profileError) {
      return reject(
        "Профилът не може да бъде проверен.",
        503
      );
    }

    if (!profile) {
      return json({
        ok: false,
        code: "FORUM_PROFILE_REQUIRED",
        error: "Първо създайте профил в На лафче.",
      }, 409);
    }

    // Preliminary per-user draft limit.

    const usage = await admin
      .from("forum_share_drafts")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("user_id", user.id)
      .in("status", ["draft", "ready"])
      .gt("expires_at", new Date().toISOString());

    if (usage.error || usage.count === null) {
      return reject(
        "Черновите не могат да бъдат проверени.",
        503
      );
    }

    if (usage.count >= 10) {
      return reject(
        "Имате 10 активни чернови. Завършете или отменете някоя от тях.",
        429
      );
    }

    const { data, error } = await admin
      .from("forum_share_drafts")
      .insert({
        user_id: user.id,
        destination_type: destination,
        destination_topic_id: existing
          ? body.destination_topic_id
          : null,
        source_type: "pending",
        title,
        body: text,
        status: "draft",
        include_coordinates: false,
      })
      .select(draftFields)
      .single();

    if (error || !data) {
      return reject(errorMessage(error?.message), 409);
    }

    return json({
      ok: true,
      draft: data,
    });
  }


  // WITHDRAW ALREADY PUBLISHED CONTENT

  if (action === "withdraw") {

    if (!validId(body.share_id)) {
      return reject("Невалидно споделено съдържание.");
    }

    const { data, error } = await supabase.rpc(
      "forum_withdraw_share",
      {
        p_share_id: body.share_id,
      }
    );

    if (error || data !== true) {
      return reject(
        "Съдържанието не може да бъде оттеглено.",
        409
      );
    }

    return json({ ok: true });
  }


  if (!validId(body.draft_id)) {
    return reject("Невалидна чернова.");
  }

  const draftId = body.draft_id;


  // CANCEL DRAFT

  if (action === "cancel") {

    const { data, error } = await supabase.rpc(
      "forum_cancel_share_draft",
      {
        p_draft_id: draftId,
      }
    );

    if (error || data !== true) {
      return reject(
        "Черновата не може да бъде отменена.",
        409
      );
    }

    return json({ ok: true });
  }


  // FINAL PUBLICATION

  if (action === "publish") {

    if (
      body.confirm_public !== true ||
      !validVersion(body.expected_updated_at)
    ) {
      return reject(
        "Потвърдете публичното споделяне."
      );
    }

    const { data, error } = await supabase.rpc(
      "forum_publish_share",
      {
        p_draft_id: draftId,
        p_expected_updated_at:
          body.expected_updated_at,
        p_confirm_public: true,
      }
    );

    if (error || !data) {
      return reject(errorMessage(error?.message), 409);
    }

    const published = Array.isArray(data)
      ? data[0]
      : data;

    if (!validId(published?.published_topic_id)) {
      return reject(
        "Публикацията не може да бъде потвърдена.",
        503
      );
    }

    return json({
      ok: true,
      published,
      return_path:
        "/forum/topic/" +
        published.published_topic_id,
    });
  }


  if (
    !["update", "attach_point", "attach_analysis"].includes(String(action))
  ) {
    return reject("Невалидно действие.");
  }

  if (!validVersion(body.expected_updated_at)) {
    return reject("Липсва версия на черновата.");
  }


  // READ CURRENT PRIVATE DRAFT

  const { data: draft, error: draftError } =
    await admin
      .from("forum_share_drafts")
      .select(
        "id,destination_type,source_type,status,latitude,longitude,include_coordinates,updated_at,prepared_at,prepared_snapshot,prepared_document_path,document_public_consent"
      )
      .eq("id", draftId)
      .eq("user_id", user.id)
      .in("status", ["draft", "ready"])
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

  if (draftError || !draft) {
    return reject(
      "Черновата не е достъпна.",
      404
    );
  }


  // SONDI_ANALYSIS_ATTACHMENT_V1

  if (action === "attach_analysis") {

    if (draft.prepared_document_path) {
      return reject(
        "Първо премахни прикачения PDF документ.",
        409
      );
    }

    const kind = body.kind;
    const reportText = body.report_text;
    const lat = body.latitude;
    const lng = body.longitude;

    if (
      kind !== "groundwater" &&
      kind !== "mineral_water" &&
      kind !== "lithology"
    ) {
      return reject("Невалиден вид анализ.");
    }

    if (
      typeof reportText !== "string" ||
      reportText.trim().length < 20 ||
      reportText.length > 50000 ||
      Buffer.byteLength(reportText, "utf8") > 180000
    ) {
      return reject("Невалидно съдържание на анализа.");
    }

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 40 ||
      lat > 45 ||
      lng < 20 ||
      lng > 30
    ) {
      return reject("Невалидни координати.");
    }

    let analysisId: string | null = null;

    if (body.analysis_id) {

      if (!validId(body.analysis_id)) {
        return reject("Невалиден идентификатор на анализа.");
      }

      const { data: analysis, error: analysisError } =
        await admin
          .from("expert_analyses")
          .select("id,latitude,longitude")
          .eq("id", body.analysis_id)
          .eq("user_id", user.id)
          .maybeSingle();

      if (analysisError || !analysis) {
        return reject("Анализът не принадлежи на този профил.", 403);
      }

      if (
        Math.abs(Number(analysis.latitude) - lat) > 0.00001 ||
        Math.abs(Number(analysis.longitude) - lng) > 0.00001
      ) {
        return reject("Координатите на анализа не съвпадат.");
      }

      analysisId = analysis.id;
    }

    const names = {
      groundwater: "Анализ за подземни води",
      mineral_water: "Анализ за минерални води",
      lithology: "Литоложки анализ",
    };

    const { data: saved, error: saveError } =
      await admin
        .from("forum_share_drafts")
        .update({
          source_type: kind,
          source_analysis_id: analysisId,
          latitude: lat,
          longitude: lng,
          location_label: null,
          include_coordinates: false,
          selected_pdf_kind: null,
          prepared_document_path: null,
          document_public_consent: false,
          prepared_display_title: names[kind],
          prepared_snapshot: {
            schema_version: 1,
            kind,
            report_text: reportText.trim(),
          },
          prepared_at: new Date().toISOString(),
          consent_confirmed_at: null,
          status: "ready",
        })
        .eq("id", draftId)
        .eq("user_id", user.id)
        .eq("updated_at", body.expected_updated_at)
        .in("status", ["draft", "ready"])
        .gt("expires_at", new Date().toISOString())
        .select(draftFields)
        .maybeSingle();

    if (saveError || !saved) {
      return reject(
        "Анализът не може да бъде прикачен. Проверете черновата.",
        409
      );
    }

    return json({
      ok: true,
      draft: saved,
    });
  }

  if (
    action === "attach_point" &&
    draft.prepared_document_path
  ) {
    return reject(
      "Първо премахни прикачения PDF документ.",
      409
    );
  }

  // UPDATE ONLY EXPLICITLY ALLOWED FIELDS

  const changes: Record<string, unknown> = {
    status: "draft",
    consent_confirmed_at: null,
  };

  let sourceType = draft.source_type;

  let coordinateConsent =
    draft.include_coordinates === true;

  let latitude = draft.latitude;
  let longitude = draft.longitude;

  if (body.title !== undefined) {

    if (
      typeof body.title !== "string" ||
      body.title.length > 180
    ) {
      return reject("Невалидно заглавие.");
    }

    changes.title = body.title;
  }

  if (body.body !== undefined) {

    const maximum =
      draft.destination_type === "existing_topic"
        ? 12000
        : 20000;

    if (
      typeof body.body !== "string" ||
      body.body.length > maximum
    ) {
      return reject("Невалиден текст.");
    }

    changes.body = body.body;
  }

  if (body.category_id !== undefined) {

    if (
      draft.destination_type !== "new_topic" ||
      !validId(body.category_id)
    ) {
      return reject("Невалидна категория.");
    }

    changes.category_id = body.category_id;
  }


  // ATTACH A MAP POINT WITHOUT PUBLISHING IT

  if (action === "attach_point") {

    const lat = body.latitude;
    const lng = body.longitude;

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 40 ||
      lat > 45 ||
      lng < 20 ||
      lng > 30
    ) {
      return reject("Невалидна точка от картата.");
    }

    sourceType = "map_point";

    latitude = lat;
    longitude = lng;

    coordinateConsent = false;

    changes.source_type = sourceType;
    changes.latitude = latitude;
    changes.longitude = longitude;

    changes.location_label = null;
    changes.source_analysis_id = null;
    changes.selected_pdf_kind = null;

    changes.prepared_snapshot = {};
    changes.prepared_display_title = null;
    changes.prepared_document_path = null;
    changes.prepared_at = null;
    changes.document_public_consent = false;
  }

  if (body.location_label !== undefined) {

    if (
      typeof body.location_label !== "string" ||
      body.location_label.length > 200
    ) {
      return reject("Невалидно име на местоположение.");
    }

    changes.location_label =
      body.location_label.trim();
  }

  if (body.include_coordinates !== undefined) {

    if (typeof body.include_coordinates !== "boolean") {
      return reject("Невалидно потвърждение.");
    }

    coordinateConsent =
      body.include_coordinates;
  }

  changes.include_coordinates =
    coordinateConsent;

  if (
    sourceType === "map_point" &&
    coordinateConsent &&
    latitude !== null &&
    longitude !== null
  ) {
    changes.status = "ready";
  }


  if (
    action === "update" &&
    ["groundwater", "mineral_water", "lithology"].includes(sourceType) &&
    draft.prepared_at &&
    typeof draft.prepared_snapshot?.report_text === "string"
  ) {
    changes.status = "ready";
  }

  if (
    action === "update" &&
    sourceType === "pdf" &&
    draft.prepared_document_path &&
    draft.document_public_consent === true &&
    draft.prepared_at
  ) {
    changes.status = "ready";
  }

  // OPTIMISTIC CONCURRENCY CHECK

  const { data: updated, error: updateError } =
    await admin
      .from("forum_share_drafts")
      .update(changes)
      .eq("id", draftId)
      .eq("user_id", user.id)
      .eq(
        "updated_at",
        body.expected_updated_at
      )
      .in("status", ["draft", "ready"])
      .gt("expires_at", new Date().toISOString())
      .select(draftFields)
      .maybeSingle();

  if (updateError) {
    return reject(
      errorMessage(updateError.message),
      409
    );
  }

  if (!updated) {
    return reject(
      "Черновата е променена или е изтекла. Заредете я отново.",
      409
    );
  }

  return json({
    ok: true,
    draft: updated,
  });
}