import "server-only";

import {
  createHmac,
  timingSafeEqual
} from "node:crypto";

import {
  GOOGLE_PLAY_PRODUCTS,
  getGooglePlayPlanByProductId
} from "@/lib/sondi-google-play-products";

import {
  fetchGooglePlaySinglePurchase,
  fetchGooglePlaySubscription
} from "@/lib/sondi-google-play-server";

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_GOOGLE_RESPONSE");
  }

  return value as RecordValue;
}

function requiredString(
  value: unknown,
  error: string
): string {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(error);
  }

  return value;
}

function optionalString(
  value: unknown
): string | null {
  return typeof value === "string" && value.trim()
    ? value
    : null;
}

function singleItem(value: unknown): RecordValue {
  if (
    !Array.isArray(value) ||
    value.length !== 1
  ) {
    throw new Error("INVALID_PRODUCT_QUANTITY");
  }

  return record(value[0]);
}

function timestamp(
  value: unknown,
  error: string
): string {
  const raw = requiredString(value, error);
  const time = Date.parse(raw);

  if (!Number.isFinite(time)) {
    throw new Error(error);
  }

  return new Date(time).toISOString();
}

export function googlePlayAccountId(
  userId: string
): string {

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(userId)
  ) {
    throw new Error("INVALID_USER_ID");
  }

  const secret =
    process.env.GOOGLE_PLAY_ACCOUNT_BINDING_SECRET || "";

  if (secret.length < 32) {
    throw new Error("ACCOUNT_BINDING_SECRET_MISSING");
  }

  return createHmac("sha256", secret)
    .update("sondi-google-play-v1:" + userId.toLowerCase())
    .digest("hex");
}

function verifyOwner(
  actual: unknown,
  userId: string
) {
  const expected = googlePlayAccountId(userId);

  if (
    typeof actual !== "string" ||
    !/^[0-9a-f]{64}$/.test(actual)
  ) {
    throw new Error("PURCHASE_OWNER_NOT_VERIFIED");
  }

  if (
    !timingSafeEqual(
      Buffer.from(actual, "hex"),
      Buffer.from(expected, "hex")
    )
  ) {
    throw new Error("PURCHASE_OWNER_MISMATCH");
  }
}

function acknowledgement(value: unknown): boolean {

  if (value === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED") {
    return true;
  }

  if (value === "ACKNOWLEDGEMENT_STATE_PENDING") {
    return false;
  }

  throw new Error("UNKNOWN_ACKNOWLEDGEMENT_STATE");
}

export function validateGooglePlaySingleSnapshot(
  raw: unknown,
  userId: string
) {

  const data = record(raw);

  if (data.testPurchaseContext != null) {
    throw new Error("TEST_PURCHASE_NOT_ALLOWED");
  }

  verifyOwner(
    data.obfuscatedExternalAccountId,
    userId
  );

  const state = record(
    data.purchaseStateContext
  );

  if (state.purchaseState !== "PURCHASED") {
    throw new Error("PURCHASE_NOT_COMPLETED");
  }

  const item = singleItem(
    data.productLineItem
  );

  if (
    item.productId !==
      GOOGLE_PLAY_PRODUCTS.single.productId
  ) {
    throw new Error("INVALID_SINGLE_PRODUCT");
  }

  const offer = record(
    item.productOfferDetails
  );

  if (
    offer.quantity !== 1 ||
    offer.refundableQuantity !== 1
  ) {
    throw new Error("INVALID_OR_REFUNDED_QUANTITY");
  }

  const consumption = offer.consumptionState;

  if (
    consumption !== "CONSUMPTION_STATE_YET_TO_BE_CONSUMED" &&
    consumption !== "CONSUMPTION_STATE_CONSUMED"
  ) {
    throw new Error("UNKNOWN_CONSUMPTION_STATE");
  }

  const consumed =
    consumption === "CONSUMPTION_STATE_CONSUMED";

  return {
    plan: "single" as const,

    productId:
      GOOGLE_PLAY_PRODUCTS.single.productId,

    orderId:
      requiredString(
        data.orderId,
        "ORDER_ID_MISSING"
      ),

    purchasedAt:
      timestamp(
        data.purchaseCompletionTime,
        "INVALID_PURCHASE_TIME"
      ),

    acknowledged:
      acknowledgement(
        data.acknowledgementState
      ),

    consumed,

    eligibleForInitialFulfillment:
      !consumed,

    testPurchase: false as const
  };
}

export function validateGooglePlaySubscriptionSnapshot(
  raw: unknown,
  userId: string
) {

  const data = record(raw);

  if (data.testPurchase != null) {
    throw new Error("TEST_SUBSCRIPTION_NOT_ALLOWED");
  }

  const owner = record(
    data.externalAccountIdentifiers
  );

  verifyOwner(
    owner.obfuscatedExternalAccountId,
    userId
  );

  const item = singleItem(data.lineItems);

  const productId = requiredString(
    item.productId,
    "SUBSCRIPTION_PRODUCT_MISSING"
  );

  const plan =
    getGooglePlayPlanByProductId(productId);

  if (plan !== "monthly" && plan !== "yearly") {
    throw new Error("INVALID_SUBSCRIPTION_PRODUCT");
  }

  const offer = record(item.offerDetails);

  if (
    offer.basePlanId !==
      GOOGLE_PLAY_PRODUCTS[plan].basePlanId
  ) {
    throw new Error("BASE_PLAN_MISMATCH");
  }

  if (
    offer.offerId != null ||
    item.prepaidPlan != null
  ) {
    throw new Error("UNSUPPORTED_SUBSCRIPTION_OFFER");
  }

  const renewal = record(item.autoRenewingPlan);

  if (typeof renewal.autoRenewEnabled !== "boolean") {
    throw new Error("INVALID_RENEWAL_STATE");
  }

  const states: Record<string, string> = {
    SUBSCRIPTION_STATE_PENDING: "pending",
    SUBSCRIPTION_STATE_ACTIVE: "active",
    SUBSCRIPTION_STATE_IN_GRACE_PERIOD: "grace_period",
    SUBSCRIPTION_STATE_ON_HOLD: "on_hold",
    SUBSCRIPTION_STATE_PAUSED: "paused",
    SUBSCRIPTION_STATE_CANCELED: "cancelled",
    SUBSCRIPTION_STATE_EXPIRED: "expired",
    SUBSCRIPTION_STATE_PENDING_PURCHASE_CANCELED: "expired"
  };

  const googleState = requiredString(
    data.subscriptionState,
    "SUBSCRIPTION_STATE_MISSING"
  );

  if (
    !Object.prototype.hasOwnProperty.call(
      states,
      googleState
    )
  ) {
    throw new Error("UNKNOWN_SUBSCRIPTION_STATE");
  }

  const status = states[googleState];

  const startsAt =
    data.startTime == null
      ? null
      : timestamp(
          data.startTime,
          "INVALID_SUBSCRIPTION_START"
        );

  const expiresAt =
    item.expiryTime == null
      ? null
      : timestamp(
          item.expiryTime,
          "INVALID_SUBSCRIPTION_EXPIRY"
        );

  if (
    startsAt &&
    expiresAt &&
    Date.parse(expiresAt) <= Date.parse(startsAt)
  ) {
    throw new Error("INVALID_SUBSCRIPTION_PERIOD");
  }

  const now = Date.now();

  const eligible =
    (
      status === "active" ||
      status === "grace_period" ||
      status === "cancelled"
    ) &&
    startsAt !== null &&
    expiresAt !== null &&
    Date.parse(startsAt) <= now &&
    Date.parse(expiresAt) > now;

  return {
    plan,
    productId,
    basePlanId:
      GOOGLE_PLAY_PRODUCTS[plan].basePlanId,

    status,

    orderId:
      optionalString(
        item.latestSuccessfulOrderId
      ),

    linkedPurchaseToken:
      optionalString(
        data.linkedPurchaseToken
      ),

    startsAt,
    expiresAt,

    autoRenew:
      renewal.autoRenewEnabled,

    acknowledged:
      acknowledgement(
        data.acknowledgementState
      ),

    eligibleForAccess:
      eligible,

    testPurchase: false as const
  };
}

export async function verifyGooglePlaySinglePurchase(
  purchaseToken: string,
  userId: string
) {

  const snapshot =
    await fetchGooglePlaySinglePurchase(
      purchaseToken
    );

  return validateGooglePlaySingleSnapshot(
    snapshot,
    userId
  );
}

export async function verifyGooglePlaySubscription(
  purchaseToken: string,
  userId: string
) {

  const snapshot =
    await fetchGooglePlaySubscription(
      purchaseToken
    );

  return validateGooglePlaySubscriptionSnapshot(
    snapshot,
    userId
  );
}