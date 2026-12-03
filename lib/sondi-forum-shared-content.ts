import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

export type PublicForumShare = {
  id: string;
  author_id: string | null;
  topic_id: string | null;
  post_id: string | null;
  content_type: string;
  display_title: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  public_snapshot: {
    schema_version?: number;
    source?: string;
    kind?: string;
    provenance?: string;
    report_text?: string;
    document_kind?: string;
  };
  created_at: string;
};

export async function loadPublicForumShares(
  topicId: string,
  visiblePostIds: string[]
) {

  const admin = createAdminClient();

  const empty = (
    error = false
  ) => ({
    topicShares: [] as PublicForumShare[],
    postShares: new Map<string, PublicForumShare[]>(),
    error,
  });

  // Independently verify public visibility.

  const topic = await admin
    .from("forum_topics")
    .select("id,category_id")
    .eq("id", topicId)
    .eq("status", "published")
    .maybeSingle();

  if (topic.error || !topic.data) {
    return empty(!!topic.error);
  }

  const category = await admin
    .from("forum_categories")
    .select("id,parent_id")
    .eq("id", topic.data.category_id)
    .eq("is_active", true)
    .maybeSingle();

  if (category.error || !category.data) {
    return empty(!!category.error);
  }

  if (category.data.parent_id) {

    const parent = await admin
      .from("forum_categories")
      .select("id")
      .eq("id", category.data.parent_id)
      .eq("is_active", true)
      .maybeSingle();

    if (parent.error || !parent.data) {
      return empty(!!parent.error);
    }

  }

  let postIds: string[] = [];

  if (visiblePostIds.length) {

    const posts = await admin
      .from("forum_posts")
      .select("id")
      .eq("topic_id", topicId)
      .eq("status", "published")
      .in("id", visiblePostIds.slice(0, 50));

    if (posts.error) return empty(true);

    postIds = (posts.data ?? [])
      .map((post) => post.id);
  }

  const fields = [
    "id",
    "author_id",
    "topic_id",
    "post_id",
    "content_type",
    "display_title",
    "location_label",
    "latitude",
    "longitude",
    "public_snapshot",
    "created_at",
  ].join(",");

  const [topicResult, postResult] =
    await Promise.all([

      admin
        .from("forum_shared_content")
        .select(fields)
        .eq("topic_id", topicId)
        .eq("status", "published")
        .order("created_at"),

      postIds.length
        ? admin
            .from("forum_shared_content")
            .select(fields)
            .in("post_id", postIds)
            .eq("status", "published")
            .order("created_at")
        : Promise.resolve({
            data: [],
            error: null,
          }),

    ]);

  if (topicResult.error || postResult.error) {
    return empty(true);
  }

  function sanitize(row: unknown): PublicForumShare {

    const item = row as PublicForumShare;

    return {
      ...item,
      public_snapshot: {
        schema_version: 1,
        source: "SONDI.BG",
        kind: item.content_type,
        document_kind:
          item.content_type === "pdf" &&
          ["expert", "driller", "lithology"].includes(
            item.public_snapshot?.document_kind ?? ""
          )
            ? item.public_snapshot.document_kind
            : undefined,

        provenance:
          item.content_type === "pdf"
            ? "user_shared_saved_document"
            : "user_shared_analysis_copy",
        report_text:
          typeof item.public_snapshot?.report_text === "string"
            ? item.public_snapshot.report_text
            : undefined,
      },
    };
  }

  const topicShares =
    (topicResult.data ?? [])
      .map(sanitize);

  const postShares =
    new Map<string, PublicForumShare[]>();

  for (const raw of postResult.data ?? []) {

    const item = sanitize(raw);

    if (!item.post_id) continue;

    const list =
      postShares.get(item.post_id) ?? [];

    list.push(item);

    postShares.set(item.post_id, list);

  }

  return {
    topicShares,
    postShares,
    error: false,
  };
}