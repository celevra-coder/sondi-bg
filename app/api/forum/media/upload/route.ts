import { randomUUID } from "node:crypto";
import {
  discardForumMedia,
  processForumMediaCleanup,
} from "@/lib/sondi-forum-media-cleanup";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  processForumImage,
  forumUuidPattern,
  FORUM_MAX_UPLOAD_BYTES,
} from "@/lib/sondi-forum-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function reject(message: string, status = 400) {
  return NextResponse.json(
    { ok: false, error: message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin || origin !== new URL(request.url).origin) {
    return reject("Невалиден източник на заявката.", 403);
  }

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > FORUM_MAX_UPLOAD_BYTES + 65536
  ) {
    return reject("Файлът е прекалено голям.", 413);
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return reject("Необходима е регистрация.", 401);
  }

  const admin = createAdminClient();

  const { data: profile, error: profileError } =
    await admin
      .from("forum_profiles")
      .select("user_id,avatar_storage_path")
      .eq("user_id", user.id)
      .maybeSingle();

  if (profileError || !profile) {
    return reject("Необходим е профил в На лафче.", 403);
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return reject("Невалидна заявка за качване.");
  }

  const kind = String(form.get("kind") ?? "");
  const targetId = String(form.get("target_id") ?? "");
  const file = form.get("file");

  if (
    !["avatar", "topic", "post"].includes(kind) ||
    !(file instanceof File) ||
    form.getAll("file").length !== 1
  ) {
    return reject("Невалидно изображение.");
  }

  const avatar = kind === "avatar";

  if (!avatar && !forumUuidPattern.test(targetId)) {
    return reject("Невалидна публикация.");
  }

  let position = 0;

  if (!avatar) {

    const column =
      kind === "topic" ? "topic_id" : "post_id";

    const table =
      kind === "topic" ? "forum_topics" : "forum_posts";

    const { data: content, error: contentError } =
      await supabase
        .from(table)
        .select("id,author_id,status")
        .eq("id", targetId)
        .eq("author_id", user.id)
        .eq("status", "published")
        .maybeSingle();

    if (contentError || !content) {
      return reject("Публикацията не е достъпна.", 403);
    }

    const { data: existing, error: existingError } =
      await admin
        .from("forum_attachments")
        .select("sort_order")
        .eq(column, targetId);

    if (existingError) {
      return reject("Снимките не могат да бъдат проверени.", 503);
    }

    const maximum = kind === "topic" ? 6 : 4;

    const used = new Set(
      (existing ?? []).map((item) => item.sort_order)
    );

    while (used.has(position)) position++;

    if (position >= maximum) {
      return reject("Достигнат е максималният брой снимки.");
    }
  }

  const reservation = await admin.rpc(
    "forum_reserve_media_upload",
    { p_user_id: user.id }
  );

  if (reservation.error) {
    return reject(
      "Качването временно не е достъпно.",
      503
    );
  }

  if (reservation.data !== true) {
    return reject(
      "Достигнат е лимитът за качване на снимки. Опитайте по-късно.",
      429
    );
  }

  let processed;

  try {
    processed = await processForumImage(file, avatar);
  } catch {
    return reject(
      "Използвайте валидна JPG, PNG или WebP снимка до 3 MB."
    );
  }

  if (!avatar) {

    const usage = await supabase.rpc(
      "forum_my_media_usage"
    );

    const row = Array.isArray(usage.data)
      ? usage.data[0]
      : usage.data;

    if (usage.error || !row) {
      return reject(
        "Квотата за снимки не може да бъде проверена.",
        503
      );
    }

    const used = Number(row.used_bytes);
    const quota = Number(row.quota_bytes);
    const reserve = Number(row.avatar_reserved_bytes);

    if (
      !Number.isFinite(used) ||
      !Number.isFinite(quota) ||
      !Number.isFinite(reserve)
    ) {
      return reject("Невалидна квота.", 503);
    }

    if (
      used + reserve + processed.fileSize > quota
    ) {
      return reject(
        "Достигната е квотата за снимки. Премахнете ненужни изображения.",
        409
      );
    }
  }

  const bucket =
    avatar ? "forum-avatars" : "forum-images";

  const storagePath =
    user.id + "/" + randomUUID() + ".webp";

  const { error: uploadError } = await admin.storage
    .from(bucket)
    .upload(storagePath, processed.buffer, {
      contentType: processed.mimeType,
      cacheControl: "0",
      upsert: false,
    });

  if (uploadError) {

    try {
      await discardForumMedia(bucket, storagePath);
    } catch {
      console.error("FORUM_UPLOAD_CLEANUP_FAILED");
    }

    return reject("Снимката не може да бъде качена.", 503);
  }

  if (avatar) {

    let update = admin
      .from("forum_profiles")
      .update({
        avatar_storage_path: storagePath,
      })
      .eq("user_id", user.id);

    update = profile.avatar_storage_path
      ? update.eq(
          "avatar_storage_path",
          profile.avatar_storage_path
        )
      : update.is("avatar_storage_path", null);

    const { data: saved, error: saveError } =
      await update
        .select("user_id")
        .maybeSingle();

    if (saveError || !saved) {

      try {
        await discardForumMedia(bucket, storagePath);
      } catch {
        console.error("FORUM_AVATAR_CLEANUP_FAILED");
      }

      return reject(
        "Профилната снимка не може да бъде запазена.",
        409
      );
    }

    if (profile.avatar_storage_path) {

      await processForumMediaCleanup(3)
        .catch(() => null);

    }

    return NextResponse.json({
      ok: true,
      kind: "avatar",
    });

  }

  const { data: attachment, error: attachmentError } =
    await admin
      .from("forum_attachments")
      .insert({
        uploader_id: user.id,
        topic_id: kind === "topic" ? targetId : null,
        post_id: kind === "post" ? targetId : null,
        storage_path: storagePath,
        mime_type: processed.mimeType,
        file_size: processed.fileSize,
        width: processed.width,
        height: processed.height,
        sort_order: position,
      })
      .select("id")
      .single();

  if (attachmentError || !attachment) {

    try {
      await discardForumMedia(bucket, storagePath);
    } catch {
      console.error("FORUM_ATTACHMENT_CLEANUP_FAILED");
    }

    if (
      attachmentError?.message.includes(
        "FORUM_MEDIA_QUOTA_EXCEEDED"
      )
    ) {
      return reject(
        "Достигната е квотата за снимки.",
        409
      );
    }

    return reject(
      "Снимката не може да бъде добавена към публикацията.",
      409
    );
  }

  await processForumMediaCleanup(2)
    .catch(() => null);

  return NextResponse.json({
    ok: true,
    attachmentId: attachment.id,
    width: processed.width,
    height: processed.height,
  });
}