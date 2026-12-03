import {
  processForumPrivateImageCleanup,
} from "@/lib/sondi-forum-private-image-cleanup";

import { createAdminClient } from "@/lib/supabase-admin";

async function cleanupForumSecurityEvents() {

  const admin = createAdminClient();

  const result = await admin.rpc(
    "forum_cleanup_security_events",
    { p_limit: 10000 }
  );

  if (result.error) {
    throw new Error("FORUM_SECURITY_CLEANUP_FAILED");
  }

  return result.data;

}

import {
  cleanupAdEventReceipts,
} from "@/lib/sondi-ad-event-tracking";

import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import {
  processForumDocumentCleanup,
} from "@/lib/sondi-forum-document-cleanup";

import {
  maintainForumMedia,
  maintainAdvertisingBanners,
} from "@/lib/sondi-storage-maintenance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request) {

  const secret = process.env.CRON_SECRET;

  if (!secret) return false;

  const expected = Buffer.from(
    "Bearer " + secret,
    "utf8"
  );

  const actual = Buffer.from(
    request.headers.get("authorization") ?? "",
    "utf8"
  );

  return (
    expected.length === actual.length &&
    timingSafeEqual(expected, actual)
  );
}

export async function GET(request: Request) {

  const headers = {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
  };

  if (!authorized(request)) {

    return NextResponse.json(
      {
        ok: false,
        error: "unauthorized",
      },
      {
        status: 401,
        headers,
      }
    );
  }

  // Independent processing: one failed queue
  // must not prevent servicing the other.

  const [privateImages, documents, media, advertising, security, banners] = await Promise.allSettled([
      processForumPrivateImageCleanup(20),

      processForumDocumentCleanup(10),

      maintainForumMedia(),

      cleanupAdEventReceipts(),

      cleanupForumSecurityEvents(),

      maintainAdvertisingBanners(),

    ]);

  const ok =
    privateImages.status === "fulfilled" &&
    privateImages.value.failed === 0 &&
    privateImages.value.documents.failed === 0 &&
documents.status === "fulfilled" &&
    documents.value.failed === 0 &&
    media.status === "fulfilled" &&
    media.value.failed === 0 &&
    advertising.status === "fulfilled" &&
    security.status === "fulfilled" &&
    banners.status === "fulfilled" &&
    banners.value.failed === 0;

  return NextResponse.json(
    {
      ok,
      privateImages:
        privateImages.status === "fulfilled"
          ? privateImages.value
          : { error: "private_image_cleanup_failed" },
      documents:
        documents.status === "fulfilled"
          ? documents.value
          : { error: "document_maintenance_failed" },

      advertising:
        advertising.status === "fulfilled"
          ? {
              expiredReceiptsRemoved:
                advertising.value,
            }
          : {
              error: "ad_event_cleanup_failed",
            },

      media:
        media.status === "fulfilled"
          ? media.value
          : { error: "media_maintenance_failed" },

      banners:
        banners.status === "fulfilled"
          ? banners.value
          : { error: "banner_maintenance_failed" },

      security:
        security.status === "fulfilled"
          ? security.value
          : { error: "security_maintenance_failed" },

    },
    {
      status: ok ? 200 : 503,
      headers,
    }
  );
}