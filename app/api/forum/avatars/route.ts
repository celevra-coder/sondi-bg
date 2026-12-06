import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import {
  forumUuidPattern,
  processForumImage
} from "@/lib/sondi-forum-media";
import {
  discardForumMedia,
  processForumMediaCleanup
} from "@/lib/sondi-forum-media-cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const categories = [
  "water", "funny", "animals", "professions"
];

function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export async function GET(request: Request) {
  const auth = await createClient();
  const { data: { user }, error } =
    await auth.auth.getUser();

  if (error || !user) {
    return reply({ ok: false }, 401);
  }

  const params = new URL(request.url).searchParams;

  if (params.get("mode") === "pages") {

    const rawPage = Number(params.get("page") ?? "1");

    if (
      !Number.isSafeInteger(rawPage) ||
      rawPage < 1 ||
      rawPage > 10000
    ) {
      return reply({ ok: false }, 400);
    }

    const db = createAdminClient();

    const countResult = await db
      .from("forum_avatar_library")
      .select("id", { count: "exact", head: true })
      .eq("status", "available");

    if (countResult.error) {
      return reply({ ok: false }, 503);
    }

    const total = countResult.count ?? 0;
    const pages = Math.max(1, Math.ceil(total / 12));
    const page = Math.min(rawPage, pages);

    const result = await db
      .from("forum_avatar_library")
      .select("id,image_url,category")
      .eq("status", "available")
      .order("id")
      .range((page - 1) * 12, page * 12 - 1);

    if (result.error) {
      return reply({ ok: false }, 503);
    }

    return reply({
      ok: true,
      avatars: result.data ?? [],
      page,
      pages,
      total
    });
  }

  const category = params.get("category") ?? "";

  if (!categories.includes(category)) {
    return reply({ ok: false }, 400);
  }

  const result = await auth.rpc(
    "forum_avatar_available",
    { p_category: category }
  );

  if (result.error) {
    return reply({ ok: false }, 503);
  }

  return reply({
    ok: true,
    avatars: result.data ?? []
  });
}

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return reply({ ok: false }, 403);
  }

  const auth = await createClient();
  const { data: { user }, error } =
    await auth.auth.getUser();

  if (error || !user) {
    return reply({ ok: false }, 401);
  }

  let avatarId: string;

  try {
    const raw = await request.text();

    if (Buffer.byteLength(raw, "utf8") > 2048) {
      return reply({ ok: false }, 413);
    }

    const body = JSON.parse(raw);
    avatarId = body.avatar_id;

    if (
      typeof avatarId !== "string" ||
      !forumUuidPattern.test(avatarId)
    ) {
      return reply({ ok: false }, 400);
    }
  } catch {
    return reply({ ok: false }, 400);
  }

  const db = createAdminClient();

  const profile = await db
    .from("forum_profiles")
    .select("user_id,avatar_storage_path")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile.error || !profile.data) {
    return reply({
      ok: false,
      error: "Необходим е форумен профил."
    }, 403);
  }

  const avatar = await db
    .from("forum_avatar_library")
    .select("id,image_url,status,source,storage_path")
    .eq("id", avatarId)
    .maybeSingle();

  if (
    avatar.error ||
    !avatar.data ||
    avatar.data.status !== "available"
  ) {
    return reply({
      ok: false,
      error: "Аватарът вече не е свободен. Избери друг."
    }, 409);
  }

  const reservation = await db.rpc(
    "forum_reserve_media_upload",
    { p_user_id: user.id }
  );

  if (reservation.error) {
    return reply({ ok: false }, 503);
  }

  if (reservation.data !== true) {
    return reply({
      ok: false,
      error: "Достигнат е лимитът за качване."
    }, 429);
  }

  let buffer: Buffer;

  try {
    const row = avatar.data;

    if (row.source === "legacy") {
      if (
        !/^\/forum-avatars\/(water|funny|animals|professions)\/(0[1-9]|1[0-2])\.webp$/
          .test(row.image_url)
      ) {
        throw new Error("INVALID_LEGACY_PATH");
      }

      buffer = await readFile(
        path.join(
          process.cwd(),
          "public",
          row.image_url.slice(1)
        )
      );
    } else {
      if (
        typeof row.storage_path !== "string" ||
        !/^(water|funny|animals|professions)\/[0-9a-f-]{36}\.webp$/
          .test(row.storage_path)
      ) {
        throw new Error("INVALID_LIBRARY_PATH");
      }

      const image = await db.storage
        .from("forum-avatar-library")
        .download(row.storage_path);

      if (image.error || !image.data) {
        throw new Error("IMAGE_UNAVAILABLE");
      }

      buffer = Buffer.from(
        await image.data.arrayBuffer()
      );
    }
  } catch {
    return reply({
      ok: false,
      error: "Изображението не е достъпно."
    }, 503);
  }

  let processed;

  try {
    processed = await processForumImage(
      new File(
        [new Uint8Array(buffer)],
        "avatar.webp",
        { type: "image/webp" }
      ),
      true
    );
  } catch {
    return reply({ ok: false }, 400);
  }

  const storagePath =
    user.id + "/" + randomUUID() + ".webp";

  const upload = await db.storage
    .from("forum-avatars")
    .upload(storagePath, processed.buffer, {
      contentType: "image/webp",
      cacheControl: "0",
      upsert: false
    });

  if (upload.error) {
    await discardForumMedia(
      "forum-avatars", storagePath
    ).catch(() => null);

    return reply({ ok: false }, 503);
  }

  const saved = await db.rpc(
    "forum_avatar_save_user",
    {
      p_user_id: user.id,
      p_avatar_id: avatarId,
      p_storage_path: storagePath,
      p_expected_old_path:
        profile.data.avatar_storage_path ?? null
    }
  );

  if (saved.error || saved.data?.ok !== true) {
    await discardForumMedia(
      "forum-avatars", storagePath
    ).catch(() => null);

    return reply({
      ok: false,
      error:
        "Аватарът не може да бъде запазен. " +
        "Обнови галерията и опитай отново."
    }, 409);
  }

  await processForumMediaCleanup(3)
    .catch(() => null);

  return reply({ ok: true });
}