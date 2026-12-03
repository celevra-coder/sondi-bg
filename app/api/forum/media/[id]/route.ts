import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  forumUuidPattern,
} from "@/lib/sondi-forum-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unavailable() {
  return new NextResponse(null, {
    status: 404,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  const { id } = await context.params;

  if (!forumUuidPattern.test(id)) {
    return unavailable();
  }

  const kind = new URL(request.url)
    .searchParams.get("kind");

  const admin = createAdminClient();

  let bucket: string;
  let storagePath: string | null = null;

  if (kind === "avatar") {

    const { data: profile, error } =
      await admin
        .from("forum_profiles")
        .select("avatar_storage_path")
        .eq("user_id", id)
        .maybeSingle();

    if (error || !profile?.avatar_storage_path) {
      return unavailable();
    }

    bucket = "forum-avatars";
    storagePath = profile.avatar_storage_path;

    if (!storagePath || !storagePath.startsWith(id + "/")) {
      return unavailable();
    }

  } else {

    const { data: attachment, error } =
      await admin
        .from("forum_attachments")
        .select("storage_path,topic_id,post_id")
        .eq("id", id)
        .maybeSingle();

    if (error || !attachment) {
      return unavailable();
    }

    let topicId = attachment.topic_id;

    if (attachment.post_id) {

      const { data: post, error: postError } =
        await admin
          .from("forum_posts")
          .select("topic_id")
          .eq("id", attachment.post_id)
          .eq("status", "published")
          .maybeSingle();

      if (postError || !post) {
        return unavailable();
      }

      topicId = post.topic_id;

    }

    if (!topicId) return unavailable();

    const { data: topic, error: topicError } =
      await admin
        .from("forum_topics")
        .select("category_id")
        .eq("id", topicId)
        .eq("status", "published")
        .maybeSingle();

    if (topicError || !topic) {
      return unavailable();
    }

    const { data: category, error: categoryError } =
      await admin
        .from("forum_categories")
        .select("id,parent_id")
        .eq("id", topic.category_id)
        .eq("is_active", true)
        .maybeSingle();

    if (categoryError || !category) {
      return unavailable();
    }

    if (category.parent_id) {

      const { data: parent, error: parentError } =
        await admin
          .from("forum_categories")
          .select("id")
          .eq("id", category.parent_id)
          .eq("is_active", true)
          .maybeSingle();

      if (parentError || !parent) {
        return unavailable();
      }

    }

    bucket = "forum-images";
    storagePath = attachment.storage_path;
  }

  if (
    !storagePath ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i.test(storagePath)
  ) {
    return unavailable();
  }

  const { data: image, error: imageError } =
    await admin.storage
      .from(bucket)
      .download(storagePath);

  if (imageError || !image) {
    return unavailable();
  }

  return new NextResponse(
    await image.arrayBuffer(),
    {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    }
  );
}