import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

type Bucket = "forum-avatars" | "forum-images";

const pathPattern =
  /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i;

export async function queueForumMediaCleanup(
  bucket: Bucket,
  storagePath: string
) {
  if (!pathPattern.test(storagePath)) {
    throw new Error("FORUM_INVALID_STORAGE_PATH");
  }

  const admin = createAdminClient();

  const { error } = await admin
    .from("forum_media_cleanup_queue")
    .upsert(
      {
        bucket_id: bucket,
        storage_path: storagePath,
      },
      {
        onConflict: "bucket_id,storage_path",
        ignoreDuplicates: true,
      }
    );

  if (error) {
    throw new Error("FORUM_CLEANUP_QUEUE_FAILED");
  }
}

export async function processForumMediaCleanup(
  limit = 3
) {
  const admin = createAdminClient();

  const { data: jobs, error } = await admin
    .from("forum_media_cleanup_queue")
    .select(
      "id,bucket_id,storage_path,attempts"
    )
    .lte(
      "next_attempt_at",
      new Date().toISOString()
    )
    .order("created_at")
    .limit(Math.max(1, Math.min(20, limit)));

  if (error) {
    return { removed: 0, failed: 1 };
  }

  let removed = 0;
  let failed = 0;

  for (const job of jobs ?? []) {

    const bucket = job.bucket_id as Bucket;
    const storagePath = job.storage_path;

    try {

      if (
        !["forum-avatars", "forum-images"].includes(bucket) ||
        !pathPattern.test(storagePath)
      ) {
        throw new Error("INVALID_CLEANUP_TARGET");
      }

      const references = bucket === "forum-avatars"
        ? await admin
            .from("forum_profiles")
            .select("user_id", {
              count: "exact",
              head: true,
            })
            .eq("avatar_storage_path", storagePath)
        : await admin
            .from("forum_attachments")
            .select("id", {
              count: "exact",
              head: true,
            })
            .eq("storage_path", storagePath);

      if (references.error || references.count === null) {
        throw new Error("REFERENCE_CHECK_FAILED");
      }

      if (references.count > 0) {

        const result = await admin
          .from("forum_media_cleanup_queue")
          .delete()
          .eq("id", job.id);

        if (result.error) {
          throw new Error("QUEUE_UPDATE_FAILED");
        }

        continue;
      }

      const result = await admin.storage
        .from(bucket)
        .remove([storagePath]);

      if (result.error) {
        throw new Error("STORAGE_REMOVE_FAILED");
      }

      const deleted = await admin
        .from("forum_media_cleanup_queue")
        .delete()
        .eq("id", job.id);

      if (deleted.error) {
        throw new Error("QUEUE_UPDATE_FAILED");
      }

      removed++;

    } catch (e) {

      failed++;

      const attempts = Number(job.attempts ?? 0) + 1;

      const delayMinutes = Math.min(
        1440,
        2 ** Math.min(attempts, 10)
      );

      await admin
        .from("forum_media_cleanup_queue")
        .update({
          attempts,
          last_error:
            e instanceof Error
              ? e.message.slice(0, 200)
              : "CLEANUP_FAILED",
          next_attempt_at: new Date(
            Date.now() + delayMinutes * 60000
          ).toISOString(),
        })
        .eq("id", job.id);
    }
  }

  return { removed, failed };
}

export async function discardForumMedia(
  bucket: Bucket,
  storagePath: string
) {

  await queueForumMediaCleanup(
    bucket,
    storagePath
  );

  await processForumMediaCleanup(3);
}