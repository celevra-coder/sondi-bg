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
  validateGooglePlaySubscriptionSnapshot
} from "@/lib/sondi-google-play-verification";

import {
  getGooglePlayCheckout,
  verifyGooglePlayCheckoutBinding,
  finalizeGooglePlayCheckout
} from "@/lib/sondi-google-play-checkout";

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
    throw new Error("INVALID_PAYMENT_RESPONSE");
  }

  return value as JsonRecord;
}

async function rpc(
  name: string,
  params: JsonRecord
): Promise<JsonRecord> {

  const admin = createAdminClient();

  const { data, error } =
    await admin.rpc(name, params);

  if (error) {

    const message = error.message || "";

    if (/^[A-Z][A-Z0-9_]{2,100}$/.test(message)) {
      throw new Error(message);
    }

    throw new Error(
      "GOOGLE_PLAY_DATABASE_OPERATION_FAILED"
    );
  }

  return record(data);
}

/**
 * SONDI_GOOGLE_PLAY_FULFILLMENT_V1
 *
 * Verify Google purchase ownership and checkout binding.
 * Persist fulfillment before acknowledging or consuming.
 */

export async function processGooglePlayPurchase(

  userId: string,

  requestId: string,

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

  const request = await getGooglePlayCheckout(
    userId,
    requestId
  );

  if (
    ![
      "open",
      "processing",
      "reconciliation_required",
      "completed"
    ].includes(request.status)
  ) {
    throw new Error("CHECKOUT_STATE_NOT_REGISTERABLE");
  }

  const packageName =
    (process.env.GOOGLE_PLAY_PACKAGE_NAME || "")
      .trim();

  if (!packageName) {
    throw new Error("GOOGLE_PLAY_CONFIGURATION_MISSING");
  }

  let verified: {
    plan: string;
    productId: string;
    basePlanId: string | null;
    orderId: string | null;
    linkedPurchaseToken: string | null;
    status: string;
    acknowledged: boolean;
    consumed: boolean;
    autoRenew: boolean;
    startsAt: string | null;
    expiresAt: string | null;
  };

  if (request.plan === "single") {

    const raw = await fetchGooglePlaySinglePurchase(
      purchaseToken
    );

    const snapshot = record(raw);

    verifyGooglePlayCheckoutBinding(
      snapshot.obfuscatedExternalProfileId,
      userId,
      requestId
    );

    const purchase =
      validateGooglePlaySingleSnapshot(
        snapshot,
        userId
      );

    if (
      purchase.consumed &&
      !request.purchase_id
    ) {
      throw new Error(
        "UNFULFILLED_CONSUMED_PURCHASE"
      );
    }

    verified = {
      plan: purchase.plan,
      productId: purchase.productId,
      basePlanId: null,
      orderId: purchase.orderId,
      linkedPurchaseToken: null,
      status: "verified",
      acknowledged: purchase.acknowledged,
      consumed: purchase.consumed,
      autoRenew: false,
      startsAt: null,
      expiresAt: null
    };

  } else {

    const raw = await fetchGooglePlaySubscription(
      purchaseToken
    );

    const snapshot = record(raw);

    const identifiers = record(
      snapshot.externalAccountIdentifiers
    );

    verifyGooglePlayCheckoutBinding(
      identifiers.obfuscatedExternalProfileId,
      userId,
      requestId
    );

    const purchase =
      validateGooglePlaySubscriptionSnapshot(
        snapshot,
        userId
      );

    if (!purchase.eligibleForAccess) {
      throw new Error(
        "SUBSCRIPTION_NOT_ELIGIBLE"
      );
    }

    if (purchase.linkedPurchaseToken) {
      throw new Error(
        "LINKED_SUBSCRIPTION_RECONCILIATION_REQUIRED"
      );
    }

    verified = {
      plan: purchase.plan,
      productId: purchase.productId,
      basePlanId: purchase.basePlanId,
      orderId: purchase.orderId,
      linkedPurchaseToken:
        purchase.linkedPurchaseToken,
      status: purchase.status,
      acknowledged: purchase.acknowledged,
      consumed: false,
      autoRenew: purchase.autoRenew,
      startsAt: purchase.startsAt,
      expiresAt: purchase.expiresAt
    };

  }

  if (
    verified.plan !== request.plan ||
    verified.productId !== request.product_id ||
    verified.basePlanId !== request.base_plan_id
  ) {
    throw new Error("PURCHASE_PRODUCT_MISMATCH");
  }

  // Verify financial information before fulfillment.

  if (!verified.orderId) {
    throw new Error("GOOGLE_PLAY_ORDER_REQUIRED");
  }

  const order = await verifyGooglePlayOrder({
    orderId: verified.orderId,
    purchaseToken,
    productId: verified.productId
  });

  if (
    order.orderState !== "PROCESSED" ||
    !order.financialDataAvailable ||
    order.refundRequiresReview
  ) {
    throw new Error(
      "GOOGLE_PLAY_ORDER_RECONCILIATION_REQUIRED"
    );
  }

  const registration = await rpc(
    "register_verified_google_play_purchase",
    {
      p_user_id: userId,
      p_request_id: requestId,
      p_purchase_token: purchaseToken,
      p_package_name: packageName,
      p_product_id: verified.productId,
      p_base_plan_id: verified.basePlanId,
      p_order_id: verified.orderId,
      p_linked_purchase_token:
        verified.linkedPurchaseToken,
      p_status: verified.status,
      p_acknowledged: verified.acknowledged,
      p_consumed: verified.consumed,
      p_test_purchase: false,
      p_auto_renew: verified.autoRenew,
      p_period_start: verified.startsAt,
      p_period_end: verified.expiresAt
    }
  );

  const purchaseId = registration.purchase_id;

  if (
    typeof purchaseId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(purchaseId)
  ) {
    throw new Error("INVALID_REGISTERED_PURCHASE");
  }

  await rpc(
    "record_verified_google_play_order",
    {
      p_purchase_id: purchaseId,
      p_package_name: packageName,
      p_purchase_token: purchaseToken,
      p_product_id: verified.productId,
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

  // Persist the purchased entitlement.

  const fulfillment =
    await finalizeGooglePlayCheckout(
      userId,
      requestId
    );

  if (fulfillment.status !== "completed") {
    throw new Error("CHECKOUT_FULFILLMENT_FAILED");
  }

  // Never perform an external fulfillment operation
  // before the database confirms durable access.

  // Confirmation is performed exclusively by the
  // durable queue worker after database fulfillment.

  const confirmationPending =
    verified.plan === "single"
      ? !verified.consumed
      : !verified.acknowledged;

  return {
    requestId,
    purchaseId,
    plan: verified.plan,
    status: "completed",
    analysisId:
      fulfillment.analysis_id ?? null,
    unlimited:
      fulfillment.unlimited === true,
    expiresAt:
      fulfillment.expires_at ?? null,
    alreadyFulfilled:
      fulfillment.already_fulfilled === true,
    confirmationPending
  };
}
