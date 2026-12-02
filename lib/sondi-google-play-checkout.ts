import "server-only";

import {
  createHmac,
  timingSafeEqual
} from "node:crypto";

import {
  createAdminClient
} from "@/lib/supabase-admin";

import {
  isGooglePlayPlan,
  type GooglePlayPlan
} from "@/lib/sondi-google-play-products";

import {
  isGooglePlayEnabled
} from "@/lib/sondi-google-play-server";

import {
  googlePlayAccountId
} from "@/lib/sondi-google-play-verification";

type JsonRecord = Record<string, unknown>;

type CheckoutInput = {
  userId: string;
  plan: GooglePlayPlan;
  requestKey: string;
  latitude?: number | null;
  longitude?: number | null;
  primaryGwb?: string | null;
  groundwaterBodies?: string[];
  queryParams?: JsonRecord;
  target: "pro" | "driller" | "depth-structure" | "account";
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateUuid(value: string) {

  if (
    typeof value !== "string" ||
    !UUID_PATTERN.test(value)
  ) {
    throw new Error("INVALID_IDENTIFIER");
  }
}

function ensureEnabled() {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }
}

function record(value: unknown): JsonRecord {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_CHECKOUT_RESPONSE");
  }

  return value as JsonRecord;
}

async function paymentRpc(
  name: string,
  params: JsonRecord
): Promise<JsonRecord> {

  ensureEnabled();

  const admin = createAdminClient();

  const { data, error } =
    await admin.rpc(name, params);

  if (error) {

    const message = error.message || "";

    if (/^[A-Z][A-Z0-9_]{2,100}$/.test(message)) {
      throw new Error(message);
    }

    throw new Error("GOOGLE_PLAY_DATABASE_OPERATION_FAILED");
  }

  return record(data);
}

/**
 * SONDI_GOOGLE_PLAY_REQUEST_BINDING_V1
 *
 * Separate account and checkout identifiers.
 * Never expose the HMAC signing secret.
 */

export function googlePlayCheckoutBinding(
  userId: string,
  requestId: string
): string {

  validateUuid(userId);
  validateUuid(requestId);

  const secret =
    process.env.GOOGLE_PLAY_ACCOUNT_BINDING_SECRET || "";

  if (secret.length < 32) {
    throw new Error("ACCOUNT_BINDING_SECRET_MISSING");
  }

  return createHmac("sha256", secret)
    .update(
      "sondi-google-play-checkout-v1:" +
      userId.toLowerCase() +
      ":" +
      requestId.toLowerCase()
    )
    .digest("hex");
}

export function verifyGooglePlayCheckoutBinding(
  actual: unknown,
  userId: string,
  requestId: string
): void {

  const expected =
    googlePlayCheckoutBinding(
      userId,
      requestId
    );

  if (
    typeof actual !== "string" ||
    !/^[0-9a-f]{64}$/.test(actual)
  ) {
    throw new Error("CHECKOUT_BINDING_MISSING");
  }

  if (
    !timingSafeEqual(
      Buffer.from(actual, "hex"),
      Buffer.from(expected, "hex")
    )
  ) {
    throw new Error("CHECKOUT_BINDING_MISMATCH");
  }
}

export function createGooglePlayAnalysisKey(
  latitude: number,
  longitude: number
): string {

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("INVALID_COORDINATES");
  }

  return (
    latitude.toFixed(6) +
    "," +
    longitude.toFixed(6)
  );
}

export async function createGooglePlayCheckout(
  input: CheckoutInput
) {

  ensureEnabled();
  validateUuid(input.userId);

  if (!isGooglePlayPlan(input.plan)) {
    throw new Error("INVALID_GOOGLE_PLAY_PLAN");
  }

  if (
    typeof input.requestKey !== "string" ||
    input.requestKey.length < 1 ||
    input.requestKey.length > 200 ||
    input.requestKey.trim() !== input.requestKey
  ) {
    throw new Error("INVALID_REQUEST_KEY");
  }

  const latitude = input.latitude ?? null;
  const longitude = input.longitude ?? null;

  if (
    (latitude === null) !==
    (longitude === null)
  ) {
    throw new Error("INVALID_COORDINATE_PAIR");
  }

  let analysisKey: string | null = null;

  if (
    latitude !== null &&
    longitude !== null
  ) {
    analysisKey =
      createGooglePlayAnalysisKey(
        latitude,
        longitude
      );
  }

  if (
    input.plan === "single" &&
    (
      analysisKey === null ||
      input.target === "account"
    )
  ) {
    throw new Error("SINGLE_PURCHASE_LOCATION_REQUIRED");
  }

  return paymentRpc(
    "create_google_play_checkout_request",
    {
      p_user_id: input.userId,
      p_plan: input.plan,
      p_request_key: input.requestKey,
      p_analysis_key: analysisKey,
      p_latitude: latitude,
      p_longitude: longitude,
      p_primary_gwb: input.primaryGwb ?? null,
      p_groundwater_bodies: input.groundwaterBodies ?? [],
      p_query_params: input.queryParams ?? {},
      p_target: input.target
    }
  );
}

export async function launchGooglePlayCheckout(
  userId: string,
  requestId: string
) {

  validateUuid(userId);
  validateUuid(requestId);

  // Validate configuration before claiming the request.

  const accountId =
    googlePlayAccountId(userId);

  const checkoutBinding =
    googlePlayCheckoutBinding(
      userId,
      requestId
    );

  const result = await paymentRpc(
    "launch_google_play_checkout_request",
    {
      p_user_id: userId,
      p_request_id: requestId
    }
  );

  if (result.payment_launch_allowed !== true) {

    return {
      requestId,
      status: result.status,
      paymentLaunchAllowed: false
    };
  }

  return {
    requestId,
    plan: result.plan,
    productId: result.product_id,
    basePlanId: result.base_plan_id,
    status: result.status,
    paymentLaunchAllowed: true,
    obfuscatedAccountId: accountId,
    obfuscatedProfileId: checkoutBinding
  };
}

export async function finalizeGooglePlayCheckout(
  userId: string,
  requestId: string
) {

  validateUuid(userId);
  validateUuid(requestId);

  return paymentRpc(
    "finalize_google_play_checkout",
    {
      p_user_id: userId,
      p_request_id: requestId
    }
  );
}

export async function getGooglePlayCheckout(
  userId: string,
  requestId: string
) {

  ensureEnabled();

  validateUuid(userId);
  validateUuid(requestId);

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("expert_google_play_checkout_requests")
    .select("id,user_id,plan,product_id,base_plan_id,status,purchase_id,analysis_key,latitude,longitude,target,created_at,completed_at")
    .eq("id", requestId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("CHECKOUT_LOAD_FAILED");
  }

  if (!data) {
    throw new Error("GOOGLE_PLAY_CHECKOUT_NOT_FOUND");
  }

  return data;
}
