import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  processForumMediaCleanup,
} from "@/lib/sondi-forum-media-cleanup";

const bannerPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;

export async function maintainForumMedia() {

  const admin = createAdminClient();

  const sweep = await admin.rpc(
    "forum_queue_orphan_media",
    { p_limit: 100 }
  );

  const cleanup = await processForumMediaCleanup(10);

  return {
    ...cleanup,
    orphanMediaQueued:
      sweep.error ? 0 : Number(sweep.data ?? 0),
    failed:
      cleanup.failed + (sweep.error ? 1 : 0),
  };

}

export async function maintainAdvertisingBanners() {

  const admin = createAdminClient();

  const started = Date.now();

  const stats = {
    inspected: 0,
    removed: 0,
    retained: 0,
    failed: 0,
  };

  const candidates = await admin.rpc(
    "sondi_list_orphan_ad_banners",
    { p_limit: 20 }
  );

  if (candidates.error) {
    throw new Error("AD_BANNER_ORPHAN_SCAN_FAILED");
  }

  const rows = (
    candidates.data ?? []
  ) as Array<{ storage_path: string }>;

  for (const row of rows) {

    if (Date.now() - started > 20000) {
      break;
    }

    stats.inspected++;

    const path = row.storage_path;

    try {

      if (
        typeof path !== "string" ||
        !bannerPattern.test(path)
      ) {
        throw new Error("INVALID_BANNER_PATH");
      }

      // Never remove a registered creative,
      // including disabled and archived campaigns.

      const references = await admin
        .from("sondi_ad_creatives")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("storage_path", path);

      if (
        references.error ||
        references.count === null
      ) {
        throw new Error("BANNER_REFERENCE_CHECK_FAILED");
      }

      if (references.count > 0) {

        stats.retained++;
        continue;

      }

      const removed = await admin.storage
        .from("sondi-ad-banners")
        .remove([path]);

      if (removed.error) {
        throw new Error("BANNER_STORAGE_REMOVE_FAILED");
      }

      stats.removed++;

    } catch {

      stats.failed++;

    }

  }

  return stats;

}