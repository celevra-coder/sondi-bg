import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  GOOGLE_PLAY_PRODUCTS
} from "@/lib/sondi-google-play-products";

export type GooglePlaySubscription = {
  provider: "google_play";
  plan: "monthly" | "yearly";
  status: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  auto_renew: boolean;
};

export type GooglePlayEntitlements = {
  unlimited: boolean;
  expiresAt: string | null;
  subscription: GooglePlaySubscription | null;
};

type GooglePlaySubscriptionRow = {
  plan: unknown;
  product_id: unknown;
  base_plan_id: unknown;
  status: unknown;
  current_period_start: unknown;
  current_period_end: unknown;
  auto_renew: unknown;
};

function isSubscriptionRow(
  value: unknown
): value is GooglePlaySubscriptionRow {

  return (
    typeof value === "object" &&
    value !== null &&
    "plan" in value &&
    "product_id" in value &&
    "base_plan_id" in value &&
    "status" in value &&
    "current_period_start" in value &&
    "current_period_end" in value &&
    "auto_renew" in value
  );
}

export async function getGooglePlayEntitlements(
  userId: string
): Promise<GooglePlayEntitlements> {

  const empty: GooglePlayEntitlements = {
    unlimited: false,
    expiresAt: null,
    subscription: null
  };

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(userId)
  ) {
    throw new Error("INVALID_USER_ID");
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  const { data, error } = await admin

    .from("expert_google_play_purchases")

    .select("plan,product_id,base_plan_id,status,current_period_start,current_period_end,auto_renew")

    .eq("user_id", userId)

    .in("plan", ["monthly", "yearly"])

    .in("status", [
      "active",
      "grace_period",
      "cancelled"
    ])

    .eq("test_purchase", false)

    .not("verified_at", "is", null)

    .not("fulfilled_at", "is", null)

    .is("revoked_at", null)

    .lte("current_period_start", now)

    .gt("current_period_end", now)

    .order("current_period_end", {
      ascending: false
    });

  if (error) {
    throw new Error(
      "GOOGLE_PLAY_ENTITLEMENTS_LOAD_FAILED"
    );
  }

  const rows: unknown = data;

  if (!Array.isArray(rows)) {
    throw new Error(
      "INVALID_GOOGLE_PLAY_ENTITLEMENTS_RESPONSE"
    );
  }

  for (const rawRow of rows) {

    const candidate: unknown = rawRow;

    if (!isSubscriptionRow(candidate)) {
      throw new Error(
        "INVALID_GOOGLE_PLAY_SUBSCRIPTION_ROW"
      );
    }

    const row = candidate;
    const plan = row.plan;

    if (
      plan !== "monthly" &&
      plan !== "yearly"
    ) {
      continue;
    }

    const product = GOOGLE_PLAY_PRODUCTS[plan];

    if (
      row.product_id !== product.productId ||
      row.base_plan_id !== product.basePlanId
    ) {
      continue;
    }

    const status = row.status;

    if (
      status !== "active" &&
      status !== "grace_period" &&
      status !== "cancelled"
    ) {
      continue;
    }

    if (
      typeof row.current_period_start !== "string" ||
      typeof row.current_period_end !== "string" ||
      typeof row.auto_renew !== "boolean"
    ) {
      continue;
    }

    const startsAt =
      Date.parse(row.current_period_start);

    const expiresAt =
      Date.parse(row.current_period_end);

    const currentTime = Date.now();

    if (
      !Number.isFinite(startsAt) ||
      !Number.isFinite(expiresAt) ||
      startsAt > currentTime ||
      expiresAt <= currentTime
    ) {
      continue;
    }

    const subscription: GooglePlaySubscription = {

      provider: "google_play",

      plan,

      status,

      current_period_start:
        row.current_period_start,

      current_period_end:
        row.current_period_end,

      cancel_at_period_end:
        status === "cancelled" ||
        row.auto_renew !== true,

      auto_renew:
        status !== "cancelled" &&
        row.auto_renew === true

    };

    return {
      unlimited: true,
      expiresAt: subscription.current_period_end,
      subscription
    };

  }

  return empty;
}

export function mergeExpertAccessExpiry(
  existingExpiry: string | null | undefined,
  googlePlayExpiry: string | null | undefined
): string | null {

  const valid = [
    existingExpiry,
    googlePlayExpiry
  ].filter(
    (value): value is string =>
      typeof value === "string" &&
      Number.isFinite(Date.parse(value)) &&
      Date.parse(value) > Date.now()
  );

  valid.sort(
    (a, b) => Date.parse(b) - Date.parse(a)
  );

  return valid[0] || null;
}