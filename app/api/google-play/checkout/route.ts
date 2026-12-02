import { isSondiFreeAccessEnabled } from "@/lib/sondi-free-access";
import "server-only";

import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase-server";

import {
  isGooglePlayEnabled
} from "@/lib/sondi-google-play-server";

import {
  isGooglePlayPlan
} from "@/lib/sondi-google-play-products";

import {
  createGooglePlayCheckout,
  launchGooglePlayCheckout,
  getGooglePlayCheckout
} from "@/lib/sondi-google-play-checkout";

import {
  processGooglePlayPurchase
} from "@/lib/sondi-google-play-fulfillment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type JsonRecord = Record<string, unknown>;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TARGETS = [
  "pro",
  "driller",
  "depth-structure",
  "account"
] as const;

type Target = typeof TARGETS[number];

function response(
  body: JsonRecord,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

function failure(
  error: string,
  status: number
) {
  return response({
    ok: false,
    error
  }, status);
}

function asRecord(value: unknown): JsonRecord {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_REQUEST");
  }

  return value as JsonRecord;
}

function requestId(value: unknown): string {

  if (
    typeof value !== "string" ||
    !UUID.test(value)
  ) {
    throw new Error("INVALID_REQUEST_ID");
  }

  return value;
}

function coordinate(
  value: unknown,
  min: number,
  max: number
): number | null {

  if (value == null) {
    return null;
  }

  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  ) {
    throw new Error("INVALID_COORDINATES");
  }

  return value;
}

async function authenticatedUser() {

  const supabase = await createClient();

  const { data, error } =
    await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return data.user;
}

function handleError(error: unknown) {

  const message =
    error instanceof Error
      ? error.message
      : "";

  const invalid = new Set([
    "INVALID_REQUEST",
    "INVALID_REQUEST_ID",
    "INVALID_REQUEST_KEY",
    "INVALID_COORDINATES",
    "INVALID_COORDINATE_PAIR",
    "INVALID_GOOGLE_PLAY_PLAN",
    "INVALID_CHECKOUT_TARGET",
    "INVALID_QUERY_PARAMS",
    "INVALID_GROUNDWATER_BODY_LIST",
    "INVALID_PURCHASE_TOKEN",
    "ANALYSIS_LOCATION_REQUIRED",
    "SINGLE_PURCHASE_LOCATION_REQUIRED"
  ]);

  const conflicts = new Set([
    "UNLIMITED_ACCESS_ALREADY_ACTIVE",
    "ANALYSIS_ALREADY_PURCHASED",
    "EXISTING_SUBSCRIPTION",
    "OTHER_CHECKOUT_ALREADY_OPEN",
    "STRIPE_CHECKOUT_ALREADY_OPEN",
    "GOOGLE_PLAY_CHECKOUT_ALREADY_OPEN",
    "CHECKOUT_STATE_NOT_REGISTERABLE",
    "CHECKOUT_NOT_READY_FOR_FULFILLMENT",
    "PURCHASE_NOT_COMPLETED",
    "SUBSCRIPTION_NOT_ELIGIBLE",
    "GOOGLE_PLAY_ORDER_RECONCILIATION_REQUIRED",
    "DUPLICATE_PURCHASE_RECONCILIATION_REQUIRED",
    "STRIPE_CHECKOUT_RECONCILIATION_REQUIRED",
    "STRIPE_SUBSCRIPTION_RECONCILIATION_REQUIRED",
    "LINKED_SUBSCRIPTION_RECONCILIATION_REQUIRED",
    "GOOGLE_PLAY_SUBSCRIPTION_RECONCILIATION_REQUIRED"
  ]);

  if (invalid.has(message)) {
    return failure(message, 400);
  }

  if (conflicts.has(message)) {
    return failure(message, 409);
  }

  if (
    message === "PURCHASE_OWNER_MISMATCH" ||
    message === "PURCHASE_OWNER_NOT_VERIFIED" ||
    message === "CHECKOUT_BINDING_MISMATCH" ||
    message === "CHECKOUT_BINDING_MISSING" ||
    message === "ADMIN_BILLING_EXCLUDED"
  ) {
    return failure("PURCHASE_NOT_AUTHORIZED", 403);
  }

  if (
    message === "GOOGLE_PLAY_CHECKOUT_NOT_FOUND"
  ) {
    return failure(message, 404);
  }

  if (message === "GOOGLE_PLAY_DISABLED") {
    return failure(message, 503);
  }

  // Never return raw database or provider errors.

  return failure(
    "GOOGLE_PLAY_OPERATION_FAILED",
    500
  );
}

function safeCheckout(
  value: unknown
): JsonRecord {

  const data = asRecord(value);

  return {
    requestId: data.id ?? data.request_id,
    plan: data.plan,
    productId: data.product_id,
    basePlanId: data.base_plan_id ?? null,
    status: data.status,
    target: data.target ?? null,
    reused: data.reused === true,
    paymentLaunchAllowed: false,
    completedAt: data.completed_at ?? null
  };
}

/**
 * SONDI_GOOGLE_PLAY_CHECKOUT_ROUTE_V1
 *
 * GET: checkout status
 * POST: create, launch or verify
 *
 * Authenticated, feature-flagged and server verified.
 */

export async function GET(request: Request) {

  if (!isGooglePlayEnabled()) {
    return failure("GOOGLE_PLAY_DISABLED", 503);
  }

  try {

    const user = await authenticatedUser();

    if (!user) {
      return failure("AUTH_REQUIRED", 401);
    }

    const url = new URL(request.url);

    const id = requestId(
      url.searchParams.get("requestId")
    );

    const checkout = await getGooglePlayCheckout(
      user.id,
      id
    );

    return response({
      ok: true,
      checkout: safeCheckout(checkout)
    });

  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {

  if (!isGooglePlayEnabled()) {
    return failure("GOOGLE_PLAY_DISABLED", 503);
  }

  try {

    const user = await authenticatedUser();

    if (!user) {
      return failure("AUTH_REQUIRED", 401);
    }

    const origin = request.headers.get("origin");

    if (
      origin &&
      origin !== new URL(request.url).origin
    ) {
      return failure("INVALID_ORIGIN", 403);
    }

    if (
      !request.headers.get("content-type")
        ?.toLowerCase()
        .includes("application/json")
    ) {
      return failure("INVALID_CONTENT_TYPE", 415);
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return failure("INVALID_REQUEST", 400);
    }

    const chunks: Uint8Array[] = [];
    let size = 0;

    while (true) {

      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > 65536) {
        await reader.cancel();
        return failure("REQUEST_TOO_LARGE", 413);
      }

      chunks.push(value);
    }

    let body: JsonRecord;

    try {

      body = asRecord(
        JSON.parse(
          Buffer.concat(chunks).toString("utf8")
        )
      );

    } catch {
      return failure("INVALID_REQUEST", 400);
    }

    // SONDI_FREE_ACCESS_GOOGLE_PLAY_GUARD_V1
    if (body.action === "create" || body.action === "launch") {
      try {
        if (await isSondiFreeAccessEnabled()) {
          return failure("PUBLIC_FREE_ACCESS_ACTIVE", 409);
        }
      } catch {
        return failure("ACCESS_SETTINGS_UNAVAILABLE", 503);
      }
    }
    if (body.action === "create") {

      if (!isGooglePlayPlan(body.plan)) {
        return failure(
          "INVALID_GOOGLE_PLAY_PLAN",
          400
        );
      }

      if (
        typeof body.requestKey !== "string" ||
        !UUID.test(body.requestKey)
      ) {
        return failure("INVALID_REQUEST_KEY", 400);
      }

      if (
        typeof body.target !== "string" ||
        !(TARGETS as readonly string[])
          .includes(body.target)
      ) {
        return failure(
          "INVALID_CHECKOUT_TARGET",
          400
        );
      }

      const latitude = coordinate(
        body.latitude, -90, 90
      );

      const longitude = coordinate(
        body.longitude, -180, 180
      );

      const primaryGwb =
        body.primaryGwb ?? null;

      if (
        primaryGwb !== null &&
        (
          typeof primaryGwb !== "string" ||
          primaryGwb.length > 200
        )
      ) {
        return failure(
          "INVALID_GROUNDWATER_BODY_LIST",
          400
        );
      }

      const groundwaterBodies =
        body.groundwaterBodies ?? [];

      if (
        !Array.isArray(groundwaterBodies) ||
        groundwaterBodies.length > 100 ||
        !groundwaterBodies.every(
          item =>
            typeof item === "string" &&
            item.length <= 200
        )
      ) {
        return failure(
          "INVALID_GROUNDWATER_BODY_LIST",
          400
        );
      }

      const queryParams =
        body.queryParams == null
          ? {}
          : asRecord(body.queryParams);

      const checkout =
        await createGooglePlayCheckout({
          userId: user.id,
          plan: body.plan,
          requestKey: body.requestKey,
          latitude,
          longitude,
          primaryGwb,
          groundwaterBodies,
          queryParams,
          target: body.target as Target
        });

      return response({
        ok: true,
        checkout: safeCheckout(checkout)
      });
    }

    if (body.action === "launch") {

      const checkout =
        await launchGooglePlayCheckout(
          user.id,
          requestId(body.requestId)
        );

      return response({
        ok: true,
        checkout
      });
    }

    if (body.action === "verify") {

      const id = requestId(body.requestId);

      if (
        typeof body.purchaseToken !== "string" ||
        body.purchaseToken.length < 1 ||
        body.purchaseToken.length > 8192 ||
        /[\x00-\x20\x7f]/.test(
          body.purchaseToken
        )
      ) {
        return failure(
          "INVALID_PURCHASE_TOKEN",
          400
        );
      }

      const fulfillment =
        await processGooglePlayPurchase(
          user.id,
          id,
          body.purchaseToken
        );

      return response({
        ok: true,
        fulfillment
      });
    }

    return failure("INVALID_ACTION", 400);

  } catch (error) {
    return handleError(error);
  }
}