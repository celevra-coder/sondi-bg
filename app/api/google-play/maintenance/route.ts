import "server-only";

import { NextResponse } from "next/server";

import {
  createHash,
  timingSafeEqual
} from "node:crypto";

import {
  isGooglePlayEnabled
} from "@/lib/sondi-google-play-server";

import {
  processGooglePlayConfirmations
} from "@/lib/sondi-google-play-worker";

import {
  synchronizeGooglePlayBatch
} from "@/lib/sondi-google-play-lifecycle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function respond(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

function authorized(request: Request) {

  const secret =
    process.env.CRON_SECRET || "";

  if (secret.length < 32) {
    return false;
  }

  const supplied =
    request.headers.get("authorization") || "";

  const expected =
    `Bearer ${secret}`;

  return timingSafeEqual(
    createHash("sha256").update(supplied).digest(),
    createHash("sha256").update(expected).digest()
  );
}

/**
 * SONDI_GOOGLE_PLAY_MAINTENANCE_V1
 *
 * Internal scheduled maintenance.
 * Requires server-side secret.
 */

export async function GET(request: Request) {

  if (!authorized(request)) {
    return respond({
      ok: false,
      error: "UNAUTHORIZED"
    }, 401);
  }

  if (!isGooglePlayEnabled()) {
    return respond({
      ok: true,
      skipped: "GOOGLE_PLAY_DISABLED"
    });
  }

  const results = await Promise.allSettled([

    processGooglePlayConfirmations(3),

    synchronizeGooglePlayBatch(5)

  ]);

  const confirmations =
    results[0].status === "fulfilled"
      ? results[0].value
      : null;

  const synchronization =
    results[1].status === "fulfilled"
      ? results[1].value
      : null;

  const ok =
    confirmations !== null &&
    synchronization !== null &&
    confirmations.deferred === 0 &&
    synchronization.failed === 0;

  return respond({

    ok,

    confirmations,

    synchronization

  }, ok ? 200 : 503);
}