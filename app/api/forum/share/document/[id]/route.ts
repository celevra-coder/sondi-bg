import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SHARE_BUCKET = "forum-shared-documents";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const storagePattern =
  /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.pdf$/i;

function unavailable(status = 404) {

  return new NextResponse(
    status === 503
      ? "Документът временно не е достъпен."
      : "Споделеният документ не е достъпен.",
    {
      status,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {

  const { id } = await context.params;

  if (!uuidPattern.test(id)) {
    return unavailable();
  }

  const admin = createAdminClient();

  // Only deliberately published PDF copies.

  const { data: share, error: shareError } =
    await admin
      .from("forum_shared_content")
      .select(
        "id,author_id,topic_id,post_id,document_storage_path,status"
      )
      .eq("id", id)
      .eq("content_type", "pdf")
      .eq("status", "published")
      .maybeSingle();

  if (shareError) return unavailable(503);

  if (
    !share ||
    !share.author_id ||
    !share.document_storage_path ||
    !storagePattern.test(
      share.document_storage_path
    ) ||
    !share.document_storage_path.startsWith(
      share.author_id + "/"
    )
  ) {
    return unavailable();
  }

  if (
    Boolean(share.topic_id) ===
    Boolean(share.post_id)
  ) {
    return unavailable();
  }

  let topicId = share.topic_id;

  // Verify visibility of the parent comment.

  if (share.post_id) {

    const post = await admin
      .from("forum_posts")
      .select("id,topic_id,author_id")
      .eq("id", share.post_id)
      .eq("status", "published")
      .maybeSingle();

    if (post.error) return unavailable(503);

    if (
      !post.data ||
      post.data.author_id !== share.author_id
    ) {
      return unavailable();
    }

    topicId = post.data.topic_id;
  }

  if (!topicId) return unavailable();

  // Verify visibility of the discussion.

  const topic = await admin
    .from("forum_topics")
    .select("id,category_id,author_id")
    .eq("id", topicId)
    .eq("status", "published")
    .maybeSingle();

  if (topic.error) return unavailable(503);

  if (!topic.data) return unavailable();

  if (
    share.topic_id &&
    topic.data.author_id !== share.author_id
  ) {
    return unavailable();
  }

  // Verify category and parent category.

  const category = await admin
    .from("forum_categories")
    .select("id,parent_id")
    .eq("id", topic.data.category_id)
    .eq("is_active", true)
    .maybeSingle();

  if (category.error) return unavailable(503);

  if (!category.data) return unavailable();

  if (category.data.parent_id) {

    const parent = await admin
      .from("forum_categories")
      .select("id")
      .eq("id", category.data.parent_id)
      .eq("is_active", true)
      .maybeSingle();

    if (parent.error) return unavailable(503);

    if (!parent.data) return unavailable();
  }

  // Recheck the current publication before issuing access.

  const current = await admin
    .from("forum_shared_content")
    .select("id")
    .eq("id", share.id)
    .eq("status", "published")
    .eq(
      "document_storage_path",
      share.document_storage_path
    )
    .maybeSingle();

  if (current.error) return unavailable(503);

  if (!current.data) return unavailable();

  // Short-lived access to the shared copy only.
  // Never access the original expert-pdfs bucket here.

  const signed = await admin.storage
    .from(SHARE_BUCKET)
    .createSignedUrl(
      share.document_storage_path,
      60
    );

  if (
    signed.error ||
    !signed.data?.signedUrl
  ) {
    return unavailable(503);
  }

  let target: URL;

  try {

    target = new URL(signed.data.signedUrl);

    if (target.protocol !== "https:") {
      return unavailable(503);
    }

  } catch {
    return unavailable(503);
  }

  return NextResponse.redirect(
    target,
    {
      status: 302,
      headers: {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}