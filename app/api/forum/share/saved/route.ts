import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const SOURCE_BUCKET = "expert-pdfs";
const SHARE_BUCKET = "forum-shared-documents";

const MAX_PDF_SIZE = 20 * 1024 * 1024;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pdfFields = {
  expert: "pdf_storage_path",
  driller: "driller_pdf_storage_path",
  lithology: "lithology_pdf_storage_path",
} as const;

const pdfNames = {
  expert: "Анализ за подземни води",
  driller: "Сондажен доклад",
  lithology: "Литоложки анализ",
} as const;

type PdfKind = keyof typeof pdfFields;

function validId(value: unknown): value is string {
  return typeof value === "string" &&
    uuidPattern.test(value);
}

function validKind(value: unknown): value is PdfKind {
  return value === "expert" ||
    value === "driller" ||
    value === "lithology";
}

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

export async function GET(request: Request) {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return reject("Необходима е регистрация.", 401);
  }

  const params = new URL(request.url).searchParams;

  if (params.get("preview")) {

    const draftId = params.get("preview");

    if (!validId(draftId)) {
      return reject("Невалидна чернова.");
    }

    const admin = createAdminClient();

    const prepared = await admin
      .from("forum_share_drafts")
      .select("prepared_document_path,prepared_at")
      .eq("id", draftId)
      .eq("user_id", user.id)
      .eq("source_type", "pdf")
      .in("status", ["draft", "ready"])
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    const path = prepared.data?.prepared_document_path;

    if (
      prepared.error ||
      !prepared.data?.prepared_at ||
      typeof path !== "string" ||
      !path.startsWith(user.id + "/")
    ) {
      return reject("PDF копието не е достъпно.", 404);
    }

    const signed = await admin.storage
      .from(SHARE_BUCKET)
      .createSignedUrl(path, 300);

    if (signed.error || !signed.data?.signedUrl) {
      return reject("Прегледът не е достъпен.", 503);
    }

    return json({
      ok: true,
      url: signed.data.signedUrl,
    });
  }

  const page = Math.max(
    1,
    Math.min(
      1000,
      Math.trunc(Number(params.get("page")) || 1)
    )
  );

  const admin = createAdminClient();

  const result = await admin
    .from("expert_analyses")
    .select(
      [
        "id",
        "location_label",
        "latitude",
        "longitude",
        "created_at",
        "pdf_storage_path",
        "driller_pdf_storage_path",
        "lithology_pdf_storage_path",
      ].join(","),
      { count: "exact" }
    )
    .eq("user_id", user.id)
    .or(
      "pdf_storage_path.not.is.null,driller_pdf_storage_path.not.is.null,lithology_pdf_storage_path.not.is.null"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * 20, page * 20 - 1);

  if (result.error) {
    return reject("Документите не могат да бъдат заредени.", 503);
  }

  type AnalysisRow = {
    id: string;
    location_label: string | null;
    latitude: number;
    longitude: number;
    created_at: string;
    pdf_storage_path: string | null;
    driller_pdf_storage_path: string | null;
    lithology_pdf_storage_path: string | null;
  };

  const rows =
    (result.data ?? []) as unknown as AnalysisRow[];

  const items = rows.flatMap((item) => {

    const documents = (
      Object.keys(pdfFields) as PdfKind[]
    )
      .filter((kind) =>
        Boolean(item[pdfFields[kind]])
      )
      .map((kind) => ({
        kind,
        name: pdfNames[kind],
      }));

    return [{
      id: item.id,
      location_label: item.location_label,
      latitude: item.latitude,
      longitude: item.longitude,
      created_at: item.created_at,
      documents,
    }];
  });

  // Private storage paths are never returned.

  return json({
    ok: true,
    items,
    page,
    has_more:
      (result.count ?? 0) > page * 20,
  });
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

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 4096
  ) {
    return reject("Невалиден размер.", 413);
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

    if (Buffer.byteLength(raw, "utf8") > 4096) {
      return reject("Прекалено голяма заявка.", 413);
    }

    body = JSON.parse(raw);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("INVALID_BODY");
    }

  } catch {
    return reject("Невалидна заявка.");
  }

  // SONDI_EXACT_PDF_APPROVAL_V1

  if (body.action === "approve") {

    if (
      !validId(body.draft_id) ||
      body.document_public_consent !== true ||
      typeof body.expected_updated_at !== "string" ||
      body.expected_updated_at.length > 64 ||
      !Number.isFinite(Date.parse(body.expected_updated_at))
    ) {
      return reject("Липсва потвърдено съгласие.");
    }

    const admin = createAdminClient();

    const prepared = await admin
      .from("forum_share_drafts")
      .select("id,prepared_document_path,prepared_at")
      .eq("id", body.draft_id)
      .eq("user_id", user.id)
      .eq("updated_at", body.expected_updated_at)
      .eq("source_type", "pdf")
      .eq("status", "draft")
      .eq("document_public_consent", false)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (
      prepared.error ||
      !prepared.data?.prepared_at ||
      !prepared.data.prepared_document_path ||
      !prepared.data.prepared_document_path.startsWith(
        user.id + "/"
      )
    ) {
      return reject("PDF копието не е достъпно.", 409);
    }

    const approved = await admin
      .from("forum_share_drafts")
      .update({
        document_public_consent: true,
        status: "ready",
      })
      .eq("id", body.draft_id)
      .eq("user_id", user.id)
      .eq("updated_at", body.expected_updated_at)
      .eq(
        "prepared_document_path",
        prepared.data.prepared_document_path
      )
      .eq("status", "draft")
      .eq("document_public_consent", false)
      .gt("expires_at", new Date().toISOString())
      .select(
        "id,destination_type,destination_topic_id,category_id,source_type,source_analysis_id,title,body,latitude,longitude,location_label,include_coordinates,selected_pdf_kind,prepared_display_title,prepared_snapshot,prepared_at,status,updated_at,expires_at"
      )
      .maybeSingle();

    if (approved.error || !approved.data) {
      return reject("Черновата е променена.", 409);
    }

    return json({
      ok: true,
      draft: approved.data,
    });
  }

  if (
    body.action !== "prepare" ||
    !validId(body.draft_id) ||
    !validId(body.analysis_id) ||
    !validKind(body.kind) ||
    typeof body.expected_updated_at !== "string" ||
    body.expected_updated_at.length > 64 ||
    !Number.isFinite(Date.parse(body.expected_updated_at))
  ) {
    return reject("Провери документа и съгласието за споделяне.");
  }

  const kind = body.kind;
  const admin = createAdminClient();

  // Verify ownership and current draft version.

  const { data: draft, error: draftError } =
    await admin
      .from("forum_share_drafts")
      .select("id,updated_at,source_type,prepared_document_path")
      .eq("id", body.draft_id)
      .eq("user_id", user.id)
      .eq("updated_at", body.expected_updated_at)
      .in("status", ["draft", "ready"])
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

  if (draftError || !draft) {
    return reject("Черновата е променена или е изтекла.", 409);
  }

  if (draft.prepared_document_path) {
    return reject(
      "Първо премахни вече прикачения документ.",
      409
    );
  }

  const { data: analysis, error: analysisError } =
    await admin
      .from("expert_analyses")
      .select(
        "id,latitude,longitude,pdf_storage_path,driller_pdf_storage_path,lithology_pdf_storage_path"
      )
      .eq("id", body.analysis_id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (analysisError || !analysis) {
    return reject("Документът не е достъпен.", 404);
  }

  const sourcePath = analysis[pdfFields[kind]];

  if (
    typeof sourcePath !== "string" ||
    !sourcePath.startsWith(user.id + "/") ||
    sourcePath.includes("..") ||
    !sourcePath.toLowerCase().endsWith(".pdf")
  ) {
    return reject("Невалиден или липсващ PDF документ.");
  }

  // SONDI_PRE_COPY_RESERVATION_V1

  const targetPath =
    user.id + "/" + randomUUID() + ".pdf";

  const reserved = await admin.rpc(
    "forum_reserve_document_copy",
    {
      p_user_id: user.id,
      p_draft_id: draft.id,
      p_expected_updated_at: draft.updated_at,
      p_analysis_id: analysis.id,
      p_document_kind: kind,
      p_storage_path: targetPath,
    }
  );

  if (
    reserved.error ||
    reserved.data?.ok !== true ||
    typeof reserved.data.updated_at !== "string" ||
    reserved.data.storage_path !== targetPath ||
    typeof reserved.data.source_path !== "string"
  ) {
    return reject(
      "Не може да бъде резервирано място за документа. Провери квотата и черновата.",
      409
    );
  }

  const reservationVersion =
    String(reserved.data.updated_at);

  async function releaseReservation() {

    await admin.rpc(
      "forum_release_document_reservation",
      {
        p_user_id: user!.id,
        p_draft_id: draft!.id,
        p_storage_path: targetPath,
        p_expected_updated_at: reservationVersion,
      }
    );

  }

  try {

    const original = await admin.storage
      .from(SOURCE_BUCKET)
      .download(reserved.data.source_path);

    if (original.error || !original.data) {

      await releaseReservation();

      return reject(
        "Запазеният PDF не може да бъде зареден.",
        404
      );
    }

    if (
      original.data.size < 5 ||
      original.data.size > MAX_PDF_SIZE
    ) {

      await releaseReservation();

      return reject("Невалиден размер на PDF документа.");
    }

    const bytes = Buffer.from(
      await original.data.arrayBuffer()
    );

    if (
      bytes.subarray(0, 5).toString("ascii") !== "%PDF-"
    ) {

      await releaseReservation();

      return reject("Невалиден PDF документ.");
    }

    const uploaded = await admin.storage
      .from(SHARE_BUCKET)
      .upload(targetPath, bytes, {
        contentType: "application/pdf",
        upsert: false,
        cacheControl: "0",
      });

    if (uploaded.error) {

      await releaseReservation();

      return reject(
        "PDF копието не може да бъде създадено.",
        503
      );
    }

  } catch {

    await releaseReservation();

    return reject(
      "Възникна грешка при подготовката на PDF.",
      503
    );
  }

  const latitude = Number(analysis.latitude);
  const longitude = Number(analysis.longitude);

  const validCoordinates =
    analysis.latitude !== null &&
    analysis.longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= 40 &&
    latitude <= 45 &&
    longitude >= 20 &&
    longitude <= 30;

  const fields = [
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
    "prepared_display_title",
    "prepared_snapshot",
    "prepared_at",
    "status",
    "updated_at",
    "expires_at",
  ].join(",");

  const saved = await admin
    .from("forum_share_drafts")
    .update({
      source_type: "pdf",
      source_analysis_id: analysis.id,
      selected_pdf_kind: kind,
      prepared_document_path: targetPath,
      document_public_consent: false,
      include_coordinates: false,
      latitude: validCoordinates ? latitude : null,
      longitude: validCoordinates ? longitude : null,
      location_label: null,
      prepared_display_title: pdfNames[kind],
      prepared_snapshot: {
        schema_version: 1,
        kind: "pdf",
        document_kind: kind,
      },
      prepared_at: new Date().toISOString(),
      consent_confirmed_at: null,
      status: "draft",
    })
    .eq("id", draft.id)
    .eq("user_id", user.id)
    .eq("updated_at", reservationVersion)
    .eq("prepared_document_path", targetPath)
    .in("status", ["draft", "ready"])
    .gt("expires_at", new Date().toISOString())
    .select(fields)
    .maybeSingle();

  if (saved.error || !saved.data) {

    await releaseReservation();

    return reject(
      "Документът не може да бъде прикачен. Зареди черновата отново.",
      409
    );
  }

  return json({
    ok: true,
    draft: saved.data,
  });
}