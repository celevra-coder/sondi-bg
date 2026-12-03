import "server-only";

import {
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { createAdminClient } from "@/lib/supabase-admin";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_AGE_MS = 30 * 60 * 1000;

type Exposure = {
  v: 1;
  exposure_id: string;
  creative_id: string;
  placement_id: string;
  category_slug: string | null;
  issued_at: number;
};

function signingKey() {

  const secret =
    process.env.SONDI_AD_EVENT_SECRET ||
    process.env.CRON_SECRET;

  if (!secret || secret.length < 32) {
    return null;
  }

  return createHmac("sha256", secret)
    .update("SONDI_DIRECT_AD_EVENTS_V1")
    .digest();
}

export function createAdExposureToken(
  creativeId: string,
  placementId: string,
  category?: string | null
): string | null {

  const key = signingKey();

  if (
    !key ||
    !UUID.test(creativeId) ||
    !UUID.test(placementId) ||
    (
      category &&
      !/^[a-z0-9-]{1,100}$/.test(category)
    )
  ) return null;

  const payload: Exposure = {
    v: 1,
    exposure_id: randomUUID(),
    creative_id: creativeId,
    placement_id: placementId,
    category_slug: category ?? null,
    issued_at: Date.now(),
  };

  const encoded = Buffer
    .from(JSON.stringify(payload))
    .toString("base64url");

  const signature = createHmac("sha256", key)
    .update(encoded)
    .digest("base64url");

  return encoded + "." + signature;
}

export function verifyAdExposureToken(
  token: unknown
): Exposure | null {

  if (
    typeof token !== "string" ||
    token.length > 2048
  ) return null;

  const key = signingKey();

  if (!key) return null;

  const parts = token.split(".");

  if (
    parts.length !== 2 ||
    !/^[A-Za-z0-9_-]+$/.test(parts[0]) ||
    !/^[A-Za-z0-9_-]{43}$/.test(parts[1])
  ) return null;

  const [encoded, signature] = parts;

  try {

    const expected = createHmac("sha256", key)
      .update(encoded)
      .digest();

    const received = Buffer.from(
      signature,
      "base64url"
    );

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) return null;

    const value = JSON.parse(
      Buffer.from(encoded, "base64url")
        .toString("utf8")
    ) as Exposure;

    const age = Date.now() - value.issued_at;

    if (
      value.v !== 1 ||
      !UUID.test(value.exposure_id) ||
      !UUID.test(value.creative_id) ||
      !UUID.test(value.placement_id) ||
      !Number.isSafeInteger(value.issued_at) ||
      age < -30000 ||
      age > MAX_AGE_MS ||
      (
        value.category_slug !== null &&
        (
          typeof value.category_slug !== "string" ||
          !/^[a-z0-9-]{1,100}$/.test(
            value.category_slug
          )
        )
      )
    ) return null;

    return value;

  } catch {

    return null;

  }
}

export async function recordDirectAdEvent(
  token: unknown,
  event: unknown
) {

  if (
    event !== "impression" &&
    event !== "click"
  ) return false;

  const exposure =
    verifyAdExposureToken(token);

  if (!exposure) return false;

  // An impression cannot be accepted immediately
  // after the server issues its identifier.

  if (
    event === "impression" &&
    Date.now() - exposure.issued_at < 1000
  ) return false;

  const admin = createAdminClient();

  const result = await admin.rpc(
    "sondi_record_verified_ad_event",
    {
      p_exposure_id: exposure.exposure_id,
      p_creative_id: exposure.creative_id,
      p_placement_id: exposure.placement_id,
      p_event_type: event,
      p_category_slug: exposure.category_slug,
      p_issued_at:
        new Date(exposure.issued_at).toISOString(),
    }
  );

  if (result.error) {
    throw new Error("AD_EVENT_ACCOUNTING_FAILED");
  }

  return result.data === true;
}

export async function cleanupAdEventReceipts() {

  const admin = createAdminClient();

  const result = await admin.rpc(
    "sondi_cleanup_ad_event_receipts",
    {
      p_limit: 10000,
    }
  );

  if (result.error) {
    throw new Error("AD_EVENT_CLEANUP_FAILED");
  }

  return Number(result.data ?? 0);
}