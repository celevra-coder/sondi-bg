import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

const BUCKET = "forum-private-images";

const pathPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;

async function processPrivateDocuments(
  limit = 20,
  budgetMs = 10000
) {

  const admin = createAdminClient();

  const started = Date.now();

  const stats = {
    orphanDocumentsQueued: 0,
    inspected: 0,
    removed: 0,
    retained: 0,
    failed: 0
  };

  const documentPathPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.bin$/i;

  try {

    const orphanSweep = await admin.rpc(
      "forum_queue_orphan_private_documents",
      { p_limit: 100 }
    );

    if (orphanSweep.error) {

      stats.failed++;

    } else {

      stats.orphanDocumentsQueued =
        Number(orphanSweep.data ?? 0);

    }

    const jobs = await admin
      .from("forum_private_document_cleanup")
      .select("storage_path,attempts,next_attempt_at")
      .lte(
        "next_attempt_at",
        new Date().toISOString()
      )
      .order("created_at", { ascending: true })
      .limit(
        Math.max(1, Math.min(20, limit))
      );

    if (jobs.error) {

      stats.failed++;
      return stats;

    }

    for (const job of jobs.data ?? []) {

      if (Date.now() - started > budgetMs) {
        break;
      }

      stats.inspected++;

      const storagePath = job.storage_path;

      try {

        if (
          typeof storagePath !== "string" ||
          !documentPathPattern.test(storagePath)
        ) {

          throw new Error(
            "INVALID_PRIVATE_DOCUMENT_PATH"
          );

        }

        // Never delete a referenced document.

        const references = await admin
          .from("forum_private_attachments")
          .select("id", {
            count: "exact",
            head: true
          })
          .eq("storage_path", storagePath);

        if (
          references.error ||
          references.count === null
        ) {

          throw new Error(
            "DOCUMENT_REFERENCE_CHECK_FAILED"
          );

        }

        if (references.count > 0) {

          const retained = await admin
            .from("forum_private_document_cleanup")
            .delete()
            .eq("storage_path", storagePath);

          if (retained.error) {

            throw new Error(
              "DOCUMENT_QUEUE_UPDATE_FAILED"
            );

          }

          stats.retained++;
          continue;

        }

        const removed = await admin.storage
          .from("forum-private-documents")
          .remove([storagePath]);

        if (removed.error) {

          throw new Error(
            "DOCUMENT_STORAGE_REMOVE_FAILED"
          );

        }

        const completed = await admin
          .from("forum_private_document_cleanup")
          .delete()
          .eq("storage_path", storagePath);

        if (completed.error) {

          throw new Error(
            "DOCUMENT_QUEUE_UPDATE_FAILED"
          );

        }

        stats.removed++;

      } catch {

        stats.failed++;

        const attempts =
          Number(job.attempts ?? 0) + 1;

        const delayMinutes = Math.min(
          1440,
          2 ** Math.min(attempts, 10)
        );

        const retry = await admin
          .from("forum_private_document_cleanup")
          .update({
            attempts,
            last_error: "DOCUMENT_CLEANUP_FAILED",
            next_attempt_at: new Date(
              Date.now() + delayMinutes * 60000
            ).toISOString()
          })
          .eq("storage_path", storagePath)
          .eq("attempts", job.attempts);

        if (retry.error) {

          console.error(
            "FORUM_DOCUMENT_CLEANUP_RETRY_FAILED"
          );

        }

      }

    }

  } catch {

    stats.failed++;

  }

  return stats;

}

async function processEditorialAttachmentCleanup() {

  const admin = createAdminClient();
  const started = Date.now();

  try {

    const expired = await admin.rpc(
      "forum_expire_editorial_attachments",
      { p_limit: 100 }
    );

    if (expired.error) {
      console.error("EDITORIAL_ATTACHMENT_EXPIRATION_FAILED");
      return;
    }

    const jobs = await admin
      .from("forum_editorial_attachment_cleanup")
      .select("bucket_id,storage_path,attempts")
      .lte("next_attempt_at", new Date().toISOString())
      .lte(
        "created_at",
        new Date(Date.now() - 3 * 3600000).toISOString()
      )
      .order("created_at")
      .limit(20);

    if (jobs.error) return;

    for (const job of jobs.data ?? []) {

      if (Date.now() - started > 8000) break;

      try {

        if (![
          "forum-editorial-images",
          "forum-editorial-documents"
        ].includes(job.bucket_id)) {
          throw new Error("INVALID_BUCKET");
        }

        if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|bin)$/i
          .test(job.storage_path)) {
          throw new Error("INVALID_PATH");
        }

        const reference = await admin
          .from("forum_editorial_attachments")
          .select("id", { count: "exact", head: true })
          .eq("storage_path", job.storage_path);

        if (
          reference.error ||
          reference.count === null
        ) throw new Error("REFERENCE_CHECK_FAILED");

        if (reference.count > 0) continue;

        const removed = await admin.storage
          .from(job.bucket_id)
          .remove([job.storage_path]);

        if (removed.error) {
          throw new Error("STORAGE_REMOVE_FAILED");
        }

        const completed = await admin
          .from("forum_editorial_attachment_cleanup")
          .delete()
          .eq("bucket_id", job.bucket_id)
          .eq("storage_path", job.storage_path);

        if (completed.error) {
          throw new Error("QUEUE_UPDATE_FAILED");
        }

      } catch {

        await admin
          .from("forum_editorial_attachment_cleanup")
          .update({
            attempts: Number(job.attempts ?? 0) + 1,
            next_attempt_at:
              new Date(Date.now() + 3600000).toISOString()
          })
          .eq("bucket_id", job.bucket_id)
          .eq("storage_path", job.storage_path);
      }
    }

  } catch {
    console.error("EDITORIAL_ATTACHMENT_CLEANUP_FAILED");
  }
}

export async function processForumPrivateImageCleanup(
  limit = 20
) {

  const admin = createAdminClient();

  const stats = {
    expiredReservations: 0,
    expiredSendReceipts: 0,
    orphanImagesQueued: 0,
    documents: {
      orphanDocumentsQueued: 0,
      inspected: 0,
      removed: 0,
      retained: 0,
      failed: 0
    },
    inspected: 0,
    removed: 0,
    retained: 0,
    failed: 0
  };

  const started = Date.now();

  await processEditorialAttachmentCleanup();

  // Expire technical send receipts older than seven days.
  // Original messages and images remain untouched.

  try {

    const receipts = await admin.rpc(
      "forum_cleanup_private_send_requests",
      { p_limit: 10000 }
    );

    if (receipts.error) {

      stats.failed++;

    } else {

      stats.expiredSendReceipts =
        Number(receipts.data ?? 0);

    }

  } catch {

    stats.failed++;

  }

  // Expire only pending, unpublished attachments.

  const expired = await admin.rpc(
    "forum_expire_private_images",
    { p_limit: 100 }
  );

  if (expired.error) {

    stats.failed++;

  } else {

    stats.expiredReservations =
      Number(expired.data ?? 0);

  }

  // Queue old storage objects without database references.
  // The cleanup worker rechecks references before deletion.

  stats.documents = await processPrivateDocuments(
    limit,
    10000
  );

  const orphanSweep = await admin.rpc(
    "forum_queue_orphan_private_images",
    { p_limit: 100 }
  );

  if (orphanSweep.error) {

    stats.failed++;

  } else {

    stats.orphanImagesQueued =
      Number(orphanSweep.data ?? 0);

  }

  const { data: jobs, error } = await admin
    .from("forum_private_image_cleanup")
    .select(
      "storage_path,attempts,next_attempt_at"
    )
    .lte(
      "next_attempt_at",
      new Date().toISOString()
    )
    .order("created_at", { ascending: true })
    .limit(
      Math.max(1, Math.min(50, limit))
    );

  if (error) {

    stats.failed++;
    return stats;

  }

  for (const job of jobs ?? []) {

    // Leave time for the rest of forum maintenance.

    if (Date.now() - started > 20000) {
      break;
    }

    stats.inspected++;

    const storagePath = job.storage_path;

    try {

      if (
        typeof storagePath !== "string" ||
        !pathPattern.test(storagePath)
      ) {

        throw new Error(
          "INVALID_PRIVATE_IMAGE_PATH"
        );

      }

      // Never delete a file still referenced by an
      // attachment, whether pending or published.

      const references = await admin
        .from("forum_private_attachments")
        .select("id", {
          count: "exact",
          head: true
        })
        .eq("storage_path", storagePath);

      if (
        references.error ||
        references.count === null
      ) {

        throw new Error(
          "PRIVATE_REFERENCE_CHECK_FAILED"
        );

      }

      if (references.count > 0) {

        const retained = await admin
          .from("forum_private_image_cleanup")
          .delete()
          .eq("storage_path", storagePath);

        if (retained.error) {

          throw new Error(
            "PRIVATE_QUEUE_UPDATE_FAILED"
          );

        }

        stats.retained++;
        continue;

      }

      // Use the supported Storage API.
      // Never delete storage.objects directly.

      const removed = await admin.storage
        .from(BUCKET)
        .remove([storagePath]);

      if (removed.error) {

        throw new Error(
          "PRIVATE_STORAGE_REMOVE_FAILED"
        );

      }

      const completed = await admin
        .from("forum_private_image_cleanup")
        .delete()
        .eq("storage_path", storagePath);

      if (completed.error) {

        throw new Error(
          "PRIVATE_QUEUE_UPDATE_FAILED"
        );

      }

      stats.removed++;

    } catch {

      stats.failed++;

      const attempts =
        Number(job.attempts ?? 0) + 1;

      const delayMinutes = Math.min(
        1440,
        2 ** Math.min(attempts, 10)
      );

      const retry = await admin
        .from("forum_private_image_cleanup")
        .update({
          attempts,
          next_attempt_at: new Date(
            Date.now() + delayMinutes * 60000
          ).toISOString()
        })
        .eq("storage_path", storagePath)
        .eq("attempts", job.attempts);

      if (retry.error) {

        console.error(
          "FORUM_PRIVATE_CLEANUP_RETRY_FAILED"
        );

      }

    }

  }

  return stats;

}