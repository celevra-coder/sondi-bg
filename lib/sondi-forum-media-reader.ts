import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

type Attachment = {
  id: string;
  topic_id: string | null;
  post_id: string | null;
  width: number;
  height: number;
  sort_order: number;
};

export async function loadForumAttachments(
  topicId: string,
  visiblePostIds: string[]
) {

  const admin = createAdminClient();

  const fields =
    "id,topic_id,post_id,width,height,sort_order";

  const [topicResult, postResult] =
    await Promise.all([

      admin
        .from("forum_attachments")
        .select(fields)
        .eq("topic_id", topicId)
        .order("sort_order"),

      visiblePostIds.length
        ? admin
            .from("forum_attachments")
            .select(fields)
            .in("post_id", visiblePostIds.slice(0, 50))
            .order("sort_order")
        : Promise.resolve({
            data: [],
            error: null,
          }),

    ]);

  const topicImages =
    (topicResult.data ?? []) as Attachment[];

  const postImages =
    new Map<string, Attachment[]>();

  for (const image of (postResult.data ?? []) as Attachment[]) {

    if (!image.post_id) continue;

    const list = postImages.get(image.post_id) ?? [];

    list.push(image);

    postImages.set(image.post_id, list);
  }

  return {
    topicImages,
    postImages,
    error: !!(
      topicResult.error ||
      postResult.error
    ),
  };
}