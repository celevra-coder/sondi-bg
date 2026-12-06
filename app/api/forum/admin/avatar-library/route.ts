import { randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

import { getAvatarAdmin } from
  "@/lib/sondi-forum-avatar-admin";

import {
  AVATAR_CATEGORIES,
  processAvatarSheet,
  avatarFingerprint,
  fingerprintDistance
} from "@/lib/sondi-forum-avatar-processing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BUCKET = "forum-avatar-library";

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export async function GET(request: Request) {

  const db = await getAvatarAdmin();

  if (!db) return reply({ ok: false }, 403);

  const id = new URL(request.url)
    .searchParams.get("id") ?? "";

  if (!UUID.test(id)) {
    return reply({ ok: false }, 400);
  }

  const row = await db
    .from("forum_avatar_library")
    .select("id,category,storage_path,status")
    .eq("id", id)
    .eq("status", "pending_review")
    .maybeSingle();

  if (
    row.error ||
    !row.data ||
    !/^(water|funny|animals|professions)$/
      .test(row.data.category) ||
    row.data.storage_path !==
      row.data.category + "/" + id + ".webp"
  ) {
    return reply({ ok: false }, 404);
  }

  const image = await db.storage
    .from(BUCKET)
    .download(row.data.storage_path);

  if (
    image.error ||
    !image.data ||
    image.data.size < 12 ||
    image.data.size > 524288
  ) {
    return reply({ ok: false }, 404);
  }

  return new NextResponse(
    await image.data.arrayBuffer(),
    {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin"
      }
    }
  );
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

  const type = request.headers
    .get("content-type") ?? "";

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 4200000
  ) {
    return reply({
      ok: false,
      error: "Файлът е прекалено голям."
    }, 413);
  }

  if (type.startsWith("application/json")) {

    if (length > 4096) {
      return reply({ ok: false }, 413);
    }

    let body;

    try {
      const raw = await request.text();

      if (Buffer.byteLength(raw, "utf8") > 4096) {
        return reply({ ok: false }, 413);
      }

      body = JSON.parse(raw);

    } catch {
      return reply({ ok: false }, 400);
    }

    if (
      !body ||
      typeof body.id !== "string" ||
      !UUID.test(body.id) ||
      !["approve", "reject"].includes(body.action)
    ) {
      return reply({ ok: false }, 400);
    }

    const current = await db
      .from("forum_avatar_library")
      .select("id,category,storage_path")
      .eq("id", body.id)
      .eq("status", "pending_review")
      .maybeSingle();

    if (current.error || !current.data) {
      return reply({ ok: false }, 409);
    }

    if (body.action === "approve") {

      const row = current.data;

      if (
        !row.storage_path ||
        row.storage_path !==
          row.category + "/" + row.id + ".webp"
      ) {
        return reply({ ok: false }, 409);
      }

      const image = await db.storage
        .from(BUCKET)
        .download(row.storage_path);

      if (
        image.error ||
        !image.data ||
        image.data.size < 12 ||
        image.data.size > 524288
      ) {
        return reply({
          ok: false,
          error: "Изображението липсва или е невалидно."
        }, 409);
      }
    }

    const saved = await db
      .from("forum_avatar_library")
      .update({
        status: body.action === "approve"
          ? "available" : "rejected",
        reviewed_at: new Date().toISOString()
      })
      .eq("id", body.id)
      .eq("status", "pending_review")
      .select("id")
      .maybeSingle();

    if (saved.error || !saved.data) {
      return reply({ ok: false }, 409);
    }

    return reply({ ok: true });
  }

  if (!type.startsWith("multipart/form-data")) {
    return reply({ ok: false }, 415);
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return reply({ ok: false }, 400);
  }

  const category = String(
    form.get("category") ?? ""
  );

  const file = form.get("sheet");

  if (
    !AVATAR_CATEGORIES.some(c => c === category) ||
    !(file instanceof File) ||
    form.getAll("sheet").length !== 1 ||
    !["image/png", "image/jpeg", "image/webp"]
      .includes(file.type) ||
    file.size < 1 ||
    file.size > 4000000
  ) {
    return reply({
      ok: false,
      error: "Избери валиден лист с аватари."
    }, 400);
  }

  let images;

  try {
    images = await processAvatarSheet(
      Buffer.from(await file.arrayBuffer())
    );
  } catch {
    return reply({
      ok: false,
      error:
        "Необходим е квадратен лист 4×4, " +
        "с размер поне 1024×1024 пиксела."
    }, 400);
  }

  const fingerprints: string[] = [];
  const hashes = new Set<string>();

  try {

    for (let offset = 0; ; offset += 500) {

      const existing = await db
        .from("forum_avatar_library")
        .select("id,image_url,source,content_sha256,visual_fingerprint")
        .order("id")
        .range(offset, offset + 499);

      if (existing.error) {
        throw new Error("LIBRARY_LOAD_FAILED");
      }

      const rows = existing.data ?? [];

      for (const row of rows) {

        if (row.content_sha256) {
          hashes.add(row.content_sha256);
        }

        if (
          typeof row.visual_fingerprint === "string" &&
          /^[01]{64}$/.test(row.visual_fingerprint)
        ) {
          fingerprints.push(row.visual_fingerprint);

        } else if (row.source === "legacy") {

          if (
            !/^\/forum-avatars\/(water|funny|animals|professions)\/(0[1-9]|1[0-2])\.webp$/
              .test(row.image_url)
          ) {
            throw new Error("INVALID_LEGACY_PATH");
          }

          const original = await readFile(
            path.join(
              process.cwd(),
              "public",
              row.image_url.slice(1)
            )
          );

          fingerprints.push(
            await avatarFingerprint(original)
          );

          hashes.add(
            createHash("sha256")
              .update(original)
              .digest("hex")
          );

        } else {
          throw new Error(
            "MISSING_LIBRARY_FINGERPRINT"
          );
        }
      }

      if (rows.length < 500) break;
    }

  } catch {
    return reply({
      ok: false,
      error:
        "Библиотеката не може да бъде " +
        "проверена за дублирания."
    }, 503);
  }

  let imported = 0;
  let duplicates = 0;
  let failed = 0;

  for (const image of images) {

    if (
      image.duplicateCandidate ||
      hashes.has(image.sha256) ||
      fingerprints.some(fp =>
        fingerprintDistance(
          fp, image.fingerprint
        ) <= 5
      )
    ) {
      duplicates++;
      continue;
    }

    const id = randomUUID();

    const storagePath =
      category + "/" + id + ".webp";

    const uploaded = await db.storage
      .from(BUCKET)
      .upload(storagePath, image.buffer, {
        contentType: "image/webp",
        cacheControl: "300",
        upsert: false
      });

    if (uploaded.error) {
      failed++;
      continue;
    }

    const saved = await db
      .from("forum_avatar_library")
      .insert({
        id,
        category,
        image_url:
          "/api/forum/avatar-library/" + id,
        storage_path: storagePath,
        content_sha256: image.sha256,
        visual_fingerprint: image.fingerprint,
        source: "manual",
        status: "pending_review"
      });

    if (saved.error) {

      const check = await db
        .from("forum_avatar_library")
        .select("id")
        .eq("id", id)
        .maybeSingle();

      if (!check.error && !check.data) {

        await db.storage
          .from(BUCKET)
          .remove([storagePath]);
      }

      if (check.error || !check.data) {
        failed++;
        continue;
      }
    }

    hashes.add(image.sha256);
    fingerprints.push(image.fingerprint);
    imported++;
  }

  return reply({
    ok: true,
    imported,
    duplicates,
    failed,
    paid_ai_requests: 0
  });
}