import "server-only";

import {
  createAdminClient
} from "@/lib/supabase-admin";

import {
  isGooglePlayEnabled,
  fetchGooglePlaySinglePurchase,
  fetchGooglePlaySubscription
} from "@/lib/sondi-google-play-server";

import {
  validateGooglePlaySingleSnapshot,
  validateGooglePlaySubscriptionSnapshot,
  googlePlayAccountId
} from "@/lib/sondi-google-play-verification";

import {
  verifyGooglePlayOrder
} from "@/lib/sondi-google-play-orders";

type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_LIFECYCLE_RESPONSE");
  }

  return value as JsonRecord;
}

async function rpc(
  name: string,
  params: JsonRecord
): Promise<unknown> {

  const admin = createAdminClient();

  const { data, error } =
    await admin.rpc(name, params);

  if (error) {
    throw new Error("LIFECYCLE_DATABASE_OPERATION_FAILED");
  }

  return data;
}

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * SONDI_GOOGLE_PLAY_LIFECYCLE_V1
 *
 * Refresh an existing purchase using provider data.
 * Never creates or fulfills a new purchase.
 */

export async function synchronizeGooglePlayPurchase(
  purchaseId: string
) {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  if (!UUID.test(purchaseId)) {
    throw new Error("INVALID_PURCHASE_ID");
  }

  const admin = createAdminClient();

  const { data: purchase, error } =
    await admin
      .from("expert_google_play_purchases")
      .select("id,user_id,package_name,product_id,base_plan_id,purchase_token,plan,status,order_id,acknowledged,consumed,auto_renew,current_period_start,current_period_end,test_purchase,revoked_at")
      .eq("id", purchaseId)
      .maybeSingle();

  if (error || !purchase) {
    throw new Error("PURCHASE_LOAD_FAILED");
  }

  if (
    purchase.test_purchase ||
    purchase.revoked_at !== null
  ) {
    return {
      updated: false,
      reason: "PURCHASE_SYNC_NOT_REQUIRED"
    };
  }

  const packageName =
    (process.env.GOOGLE_PLAY_PACKAGE_NAME || "")
      .trim();

  if (
    !packageName ||
    purchase.package_name !== packageName
  ) {
    throw new Error("PACKAGE_NAME_MISMATCH");
  }

  const version = Number(
    await rpc(
      "begin_google_play_purchase_sync",
      {
        p_purchase_id: purchaseId
      }
    )
  );

  if (
    !Number.isSafeInteger(version) ||
    version < 1
  ) {
    throw new Error("INVALID_SYNC_VERSION");
  }

  let state: {
    status: string;
    orderId: string | null;
    acknowledged: boolean;
    consumed: boolean;
    autoRenew: boolean;
    startsAt: string | null;
    expiresAt: string | null;
  };

  if (purchase.plan === "single") {

    const raw = record(
      await fetchGooglePlaySinglePurchase(
        purchase.purchase_token
      )
    );

    const context = record(
      raw.purchaseStateContext
    );

    if (
      context.purchaseState === "CANCELLED"
    ) {

      if (
        raw.obfuscatedExternalAccountId !==
          googlePlayAccountId(purchase.user_id) ||
        raw.orderId !== purchase.order_id ||
        raw.testPurchaseContext != null ||
        !Array.isArray(raw.productLineItem) ||
        raw.productLineItem.length !== 1 ||
        record(raw.productLineItem[0]).productId !==
          purchase.product_id
      ) {
        throw new Error("CANCELLED_PURCHASE_IDENTITY_MISMATCH");
      }

      state = {
        status: "revoked",
        orderId: purchase.order_id,
        acknowledged: purchase.acknowledged,
        consumed: purchase.consumed,
        autoRenew: false,
        startsAt: null,
        expiresAt: null
      };

    } else {

      const verified =
        validateGooglePlaySingleSnapshot(
          raw,
          purchase.user_id
        );

      if (
        verified.productId !== purchase.product_id ||
        verified.orderId !== purchase.order_id
      ) {
        throw new Error("PURCHASE_IDENTITY_MISMATCH");
      }

      state = {
        status: "verified",
        orderId: verified.orderId,
        acknowledged: verified.acknowledged,
        consumed: verified.consumed,
        autoRenew: false,
        startsAt: null,
        expiresAt: null
      };

    }

  } else {

    const verified =
      validateGooglePlaySubscriptionSnapshot(
        await fetchGooglePlaySubscription(
          purchase.purchase_token
        ),
        purchase.user_id
      );

    if (
      verified.plan !== purchase.plan ||
      verified.productId !== purchase.product_id ||
      verified.basePlanId !== purchase.base_plan_id
    ) {
      throw new Error("SUBSCRIPTION_IDENTITY_MISMATCH");
    }

    state = {
      status: verified.status,
      orderId: verified.orderId,
      acknowledged: verified.acknowledged,
      consumed: false,
      autoRenew: verified.autoRenew,
      startsAt: verified.startsAt,
      expiresAt: verified.expiresAt
    };

  }

  // Access lifecycle is independent from financial reporting.

  const result = record(await rpc(
    "sync_verified_google_play_purchase",
    {
      p_purchase_id: purchaseId,
      p_sync_version: version,
      p_package_name: purchase.package_name,
      p_purchase_token: purchase.purchase_token,
      p_product_id: purchase.product_id,
      p_status: state.status,
      p_order_id: state.orderId,
      p_acknowledged: state.acknowledged,
      p_consumed: state.consumed,
      p_auto_renew: state.autoRenew,
      p_period_start: state.startsAt,
      p_period_end: state.expiresAt
    }
  ));

  if (result.updated !== true) {

    return {
      updated: false,
      reason: result.reason ?? "SYNC_NOT_APPLIED"
    };

  }

  let financialSyncPending = false;

  if (state.orderId) {

    try {

      const order = await verifyGooglePlayOrder({
        orderId: state.orderId,
        purchaseToken: purchase.purchase_token,
        productId: purchase.product_id
      });

      await rpc(
        "record_verified_google_play_order",
        {
          p_purchase_id: purchaseId,
          p_package_name: purchase.package_name,
          p_purchase_token: purchase.purchase_token,
          p_product_id: purchase.product_id,
          p_order_id: order.orderId,
          p_order_state: order.orderState,
          p_currency: order.currency,
          p_total_amount: order.totalAmount,
          p_tax_amount: order.taxAmount,
          p_developer_revenue:
            order.developerRevenue,
          p_refunded_amount: order.refundedAmount,
          p_order_created_at:
            order.orderCreatedAt,
          p_provider_updated_at:
            order.providerUpdatedAt
        }
      );

      financialSyncPending =
        !order.financialDataAvailable ||
        order.refundRequiresReview;

    } catch {

      financialSyncPending = true;

    }

  } else {

    financialSyncPending = true;

  }

  return {
    updated: true,
    purchaseId,
    status: state.status,
    financialSyncPending,
    expiresAt: state.expiresAt
  };
}

/**
 * Resolve an existing provider token.
 * Caller must authenticate incoming provider notifications.
 */

export async function synchronizeGooglePlayToken(
  purchaseToken: string
) {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  if (
    typeof purchaseToken !== "string" ||
    purchaseToken.length < 1 ||
    purchaseToken.length > 8192 ||
    /[\x00-\x20\x7f]/.test(purchaseToken)
  ) {
    throw new Error("INVALID_PURCHASE_TOKEN");
  }

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("expert_google_play_purchases")
    .select("id")
    .eq("purchase_token", purchaseToken)
    .maybeSingle();

  if (error) {
    throw new Error("PURCHASE_LOOKUP_FAILED");
  }

  if (!data) {
    return {
      updated: false,
      reason: "UNKNOWN_PURCHASE_TOKEN"
    };
  }

  return synchronizeGooglePlayPurchase(data.id);
}

/**
 * Periodic refresh of existing purchases.
 * Uses least recently updated records first.
 */

export async function synchronizeGooglePlayBatch(
  limit = 5
) {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 10
  ) {
    throw new Error("INVALID_SYNC_BATCH_LIMIT");
  }

  const admin = createAdminClient();

  const cutoff =
    new Date(
      Date.now() - 15 * 60 * 1000
    ).toISOString();

  const { data, error } = await admin
    .from("expert_google_play_purchases")
    .select("id")
    .eq("test_purchase", false)
    .is("revoked_at", null)
    .not("fulfilled_at", "is", null)
    .in("status", [
      "verified",
      "active",
      "grace_period",
      "on_hold",
      "paused",
      "cancelled",
      "expired",
      "pending"
    ])
    .lt("updated_at", cutoff)
    .order("updated_at", {
      ascending: true
    })
    .limit(limit);

  if (error || !data) {
    throw new Error("SYNC_BATCH_LOAD_FAILED");
  }

  const result = {
    selected: data.length,
    updated: 0,
    skipped: 0,
    failed: 0,
    financialSyncPending: 0
  };

  await Promise.all(data.map(async item => {

    try {

      const sync =
        await synchronizeGooglePlayPurchase(item.id);

      if (sync.updated) {

        result.updated++;

        if (
          "financialSyncPending" in sync &&
          sync.financialSyncPending
        ) {
          result.financialSyncPending++;
        }

      } else {

        result.skipped++;

      }

    } catch {

      result.failed++;

    }

  }));

  return result;
}
