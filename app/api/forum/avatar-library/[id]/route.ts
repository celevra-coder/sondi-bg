import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";
import { forumUuidPattern } from "@/lib/sondi-forum-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function unavailable(status = 404) {
  return new NextResponse(null, {
    status,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}

export async function GET(
  request: Request,
  context: {
    params: Promise<{ id: string }>
  }
) {

  const { id } = await context.params;

  if (!forumUuidPattern.test(id)) {
    return unavailable();
  }

  const db = createAdminClient();

  const { data: avatar, error } = await db
    .from("forum_avatar_library")
    .select("id,category,image_url,storage_path,status,source")
    .eq("id", id)
    .maybeSingle();

  if (
    error ||
    !avatar ||
    !["available", "assigned", "reserved"].includes(
      avatar.status
    ) ||
    !["manual", "ai_generated"].includes(
      avatar.source
    )
  ) {
    return unavailable();
  }

  if (
    !["water", "funny", "animals", "professions"]
      .includes(avatar.category)
  ) {
    return unavailable();
  }

  if (
    avatar.image_url !==
      "/api/forum/avatar-library/" + id ||
    avatar.storage_path !==
      avatar.category + "/" + id + ".webp"
  ) {
    return unavailable();
  }

  const image = await db.storage
    .from("forum-avatar-library")
    .download(avatar.storage_path);

  if (image.error || !image.data) {
    return unavailable();
  }

  if (
    image.data.size < 12 ||
    image.data.size > 524288
  ) {
    return unavailable();
  }

  const bytes = Buffer.from(
    await image.data.arrayBuffer()
  );

  if (
    bytes.subarray(0, 4).toString("ascii") !== "RIFF" ||
    bytes.subarray(8, 12).toString("ascii") !== "WEBP"
  ) {
    return unavailable();
  }

  return new NextResponse(
    new Uint8Array(bytes),
    {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Disposition": "inline",
        "Content-Length": String(bytes.length),
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Cache-Control": "public, max-age=300"
      }
    }
  );
}