import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

const BUCKET = "forum-shared-documents";

const storagePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i;

export async function processForumDocumentCleanup(
  limit = 10
) {

  const admin = createAdminClient();

  const stats = {
    expiredDrafts: 0,
    orphanDocumentsQueued: 0,
    inspected: 0,
    removed: 0,
    retained: 0,
    failed: 0,
  };

  const started = Date.now();

  // Expire drafts transactionally before inspecting files.

  const expired = await admin.rpc(
    "forum_expire_share_drafts",
    {
      p_limit: 100,
    }
  );

  if (expired.error) {
    throw new Error("FORUM_DRAFT_EXPIRATION_FAILED");
  }

  stats.expiredDrafts = Number(expired.data ?? 0);

  // SONDI_ORPHAN_SWEEP_INTEGRATION_V1

  const orphanSweep = await admin.rpc(
    "forum_queue_orphan_documents",
    {
      p_limit: 100,
    }
  );

  if (orphanSweep.error) {
    stats.failed++;
  } else {

    stats.orphanDocumentsQueued =
      Number(orphanSweep.data ?? 0);

  }

  const maximum = Math.max(
    1,
    Math.min(
      20,
      Math.trunc(limit) || 10
    )
  );

  const queue = await admin
    .from("forum_document_cleanup_queue")
    .select("id,storage_path,attempts")
    .lte(
      "next_attempt_at",
      new Date().toISOString()
    )
    .order("next_attempt_at")
    .order("id")
    .limit(maximum);

  if (queue.error) {
    throw new Error("FORUM_DOCUMENT_QUEUE_FAILED");
  }

  for (const job of queue.data ?? []) {

    if (Date.now() - started > 20000) {
      break;
    }

    stats.inspected++;

    const path = job.storage_path;

    try {

      if (
        typeof path !== "string" ||
        !storagePattern.test(path)
      ) {
        throw new Error("INVALID_STORAGE_PATH");
      }

      // Never delete files still used by a visible
      // or temporarily hidden publication.

      const [shares, drafts] = await Promise.all([

        admin
          .from("forum_shared_content")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("document_storage_path", path)
          .in("status", ["published", "hidden"]),

        admin
          .from("forum_share_drafts")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("prepared_document_path", path)
          .in("status", ["draft", "ready"]),

      ]);

      if (
        shares.error ||
        drafts.error ||
        shares.count === null ||
        drafts.count === null
      ) {
        throw new Error("REFERENCE_CHECK_FAILED");
      }

      if (shares.count > 0 || drafts.count > 0) {

        const deferred = await admin
          .from("forum_document_cleanup_queue")
          .update({
            next_attempt_at:
              new Date(
                Date.now() + 3600000
              ).toISOString(),
          })
          .eq("id", job.id);

        if (deferred.error) {
          throw new Error("QUEUE_DEFER_FAILED");
        }

        stats.retained++;

        continue;
      }

      // Only remove independent community copies.
      // The original expert-pdfs bucket is never accessed.

      const removed = await admin.storage
        .from(BUCKET)
        .remove([path]);

      if (removed.error) {
        throw new Error("STORAGE_REMOVE_FAILED");
      }

      // Release the quota after physical removal.

      const finalized = await admin.rpc(
        "forum_finalize_document_cleanup",
        {
          p_storage_path: path,
        }
      );

      if (
        finalized.error ||
        finalized.data !== true
      ) {
        throw new Error("FINALIZATION_FAILED");
      }

      stats.removed++;

    } catch (error) {

      stats.failed++;

      const attempts =
        Number(job.attempts ?? 0) + 1;

      const delayMinutes = Math.min(
        1440,
        Math.pow(2, Math.min(attempts, 11))
      );

      await admin
        .from("forum_document_cleanup_queue")
        .update({
          attempts,
          last_error:
            error instanceof Error
              ? error.message.slice(0, 200)
              : "DOCUMENT_CLEANUP_FAILED",
          next_attempt_at:
            new Date(
              Date.now() + delayMinutes * 60000
            ).toISOString(),
        })
        .eq("id", job.id);

    }
  }

  return stats;
}