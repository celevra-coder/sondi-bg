import "server-only";

import Stripe from "stripe";

import {
  isExpertChargeDisputeClear,
} from "@/lib/sondi-expert-charge-verification";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  EXPERT_PAYMENT_PLANS,
} from "@/lib/sondi-expert-payment-plans";

export function createExpertLiveStripe(): Stripe {

  const key =
    (process.env.STRIPE_SECRET_KEY || "").trim();

  if (!/^(sk_live_|rk_live_)/.test(key)) {
    throw new Error("LIVE_STRIPE_KEY_REQUIRED");
  }

  return new Stripe(key);
}

function objectId(
  value: string | { id: string } | null | undefined
): string | null {

  if (typeof value === "string") {
    return value;
  }

  return value?.id || null;
}

export async function fulfillExpertSingleCheckout(
  stripe: Stripe,
  sessionId: string,
  expectedUserId?: string
) {

  if (!sessionId.startsWith("cs_live_")) {
    throw new Error("LIVE_CHECKOUT_REQUIRED");
  }

  const session =
    await stripe.checkout.sessions.retrieve(sessionId);

  const plan = EXPERT_PAYMENT_PLANS.single;

  if (
    !session.livemode ||
    session.mode !== "payment" ||
    session.status !== "complete" ||
    session.payment_status !== "paid" ||
    session.currency !== plan.currency ||
    session.amount_total !== plan.amountCents
  ) {
    throw new Error("PAYMENT_NOT_VERIFIED");
  }

  if (
    session.metadata?.sondi_purchase_type !==
      "expert_payment_v2" ||
    session.metadata?.sondi_plan !== "single"
  ) {
    throw new Error("INVALID_PURCHASE_TYPE");
  }

  const requestId =
    session.metadata?.sondi_request_id;

  const userId =
    session.metadata?.sondi_user_id;

  if (
    !requestId ||
    !userId ||
    session.client_reference_id !== userId
  ) {
    throw new Error("INVALID_CHECKOUT_OWNER");
  }

  if (
    expectedUserId &&
    expectedUserId !== userId
  ) {
    throw new Error("CHECKOUT_OWNER_MISMATCH");
  }

  const admin = createAdminClient();

  const requestResult = await admin
    .from("expert_checkout_requests")
    .select("*")
    .eq("id", requestId)
    .eq("user_id", userId)
    .single();

  if (requestResult.error) {
    throw requestResult.error;
  }

  const paymentRequest = requestResult.data;

  if (
    paymentRequest.plan !== "single" ||
    paymentRequest.stripe_checkout_session_id !== session.id ||
    paymentRequest.stripe_customer_id !== objectId(session.customer) ||
    !paymentRequest.analysis_key ||
    paymentRequest.latitude === null ||
    paymentRequest.longitude === null
  ) {
    throw new Error("PAYMENT_REQUEST_MISMATCH");
  }

  if (
    !["open", "completed"].includes(
      paymentRequest.status
    )
  ) {
    throw new Error("INVALID_REQUEST_STATUS");
  }

  const mapping = await admin
    .from("expert_stripe_customers")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .single();

  if (mapping.error) throw mapping.error;

  if (
    mapping.data.stripe_customer_id !==
      objectId(session.customer)
  ) {
    throw new Error("CUSTOMER_MAPPING_MISMATCH");
  }

  const items =
    await stripe.checkout.sessions.listLineItems(
      session.id,
      { limit: 10 }
    );

  if (
    items.has_more ||
    items.data.length !== 1 ||
    items.data[0].price?.id !== plan.priceId ||
    items.data[0].quantity !== 1
  ) {
    throw new Error("CHECKOUT_PRICE_MISMATCH");
  }

  const paymentIntentId =
    objectId(session.payment_intent);

  if (!paymentIntentId) {
    throw new Error("PAYMENT_INTENT_REQUIRED");
  }

  const intent =
    await stripe.paymentIntents.retrieve(
      paymentIntentId
    );

  if (
    !intent.livemode ||
    intent.status !== "succeeded" ||
    intent.amount_received !== plan.amountCents ||
    intent.currency !== plan.currency ||
    objectId(intent.customer) !==
      objectId(session.customer) ||
    intent.metadata?.sondi_request_id !== requestId
  ) {
    throw new Error("PAYMENT_INTENT_NOT_VERIFIED");
  }

  const chargeId = objectId(intent.latest_charge);

  if (!chargeId) {
    throw new Error("CHARGE_REQUIRED");
  }

  const charge =
    await stripe.charges.retrieve(chargeId);

  if (
    !charge.livemode ||
    !charge.paid ||
    charge.status !== "succeeded" ||
    charge.amount !== plan.amountCents ||
    charge.currency !== plan.currency ||
    charge.refunded ||
    charge.amount_refunded > 0 ||
    !(await isExpertChargeDisputeClear(stripe, charge)) ||
    objectId(charge.payment_intent) !== intent.id
  ) {
    throw new Error("CHARGE_NOT_ELIGIBLE");
  }

  const latitude = Number(paymentRequest.latitude);
  const longitude = Number(paymentRequest.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    paymentRequest.analysis_key !==
      `${latitude.toFixed(6)},${longitude.toFixed(6)}`
  ) {
    throw new Error("ANALYSIS_COORDINATE_MISMATCH");
  }

  const fulfilled = await admin.rpc(
    "fulfill_expert_single_purchase",
    {
      p_user_id: userId,

      p_checkout_session_id: session.id,

      p_payment_intent_id: paymentIntentId,

      p_price_id: plan.priceId,

      p_amount_cents: plan.amountCents,

      p_currency: plan.currency,

      p_livemode: true,

      p_analysis_key: paymentRequest.analysis_key,

      p_latitude: latitude,

      p_longitude: longitude,

      p_primary_gwb:
        paymentRequest.primary_gwb || null,

      p_groundwater_bodies:
        paymentRequest.groundwater_bodies || [],

      p_query_params:
        paymentRequest.query_params || {},
    }
  );

  if (fulfilled.error) {
    throw fulfilled.error;
  }

  const analysisId = fulfilled.data;

  if (
    typeof analysisId !== "string" ||
    !analysisId
  ) {
    throw new Error("ANALYSIS_CREATION_FAILED");
  }

  const completed = await admin
    .from("expert_checkout_requests")
    .update({
      status: "completed",
      analysis_id: analysisId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("user_id", userId)
    .eq("stripe_checkout_session_id", session.id)
    .in("status", ["open", "completed"])
    .select("id")
    .single();

  if (completed.error) {
    throw completed.error;
  }

  return {
    success: true,
    plan: "single" as const,
    userId,
    analysisId,
    target: paymentRequest.target,
    queryParams: paymentRequest.query_params || {},
  };
}