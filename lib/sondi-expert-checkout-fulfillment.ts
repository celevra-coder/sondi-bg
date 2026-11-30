import "server-only";

import Stripe from "stripe";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  EXPERT_PAYMENT_PLANS,
  isExpertPaymentPlan,
} from "@/lib/sondi-expert-payment-plans";

import {
  fulfillExpertSingleCheckout,
} from "@/lib/sondi-expert-single-fulfillment";

import {
  syncExpertSubscription,
} from "@/lib/sondi-expert-subscription-sync";

function objectId(
  value: string | { id: string } | null | undefined
): string | null {
  return typeof value === "string"
    ? value
    : value?.id || null;
}

export async function fulfillExpertCheckout(
  stripe: Stripe,
  sessionId: string,
  expectedUserId?: string
) {

  if (!sessionId.startsWith("cs_live_")) {
    throw new Error("LIVE_CHECKOUT_REQUIRED");
  }

  const session =
    await stripe.checkout.sessions.retrieve(sessionId);

  if (
    !session.livemode ||
    session.metadata?.sondi_purchase_type !==
      "expert_payment_v2"
  ) {
    throw new Error("INVALID_EXPERT_CHECKOUT");
  }

  const planName =
    session.metadata?.sondi_plan;

  const userId =
    session.metadata?.sondi_user_id;

  const requestId =
    session.metadata?.sondi_request_id;

  if (
    !isExpertPaymentPlan(planName) ||
    !userId ||
    !requestId ||
    session.client_reference_id !== userId
  ) {
    throw new Error("INVALID_CHECKOUT_METADATA");
  }

  if (
    expectedUserId &&
    expectedUserId !== userId
  ) {
    throw new Error("CHECKOUT_OWNER_MISMATCH");
  }

  const plan = EXPERT_PAYMENT_PLANS[planName];

  if (
    session.status !== "complete" ||
    session.payment_status !== "paid"
  ) {
    return {
      success: false as const,
      processing: true as const,
    };
  }

  if (
    session.mode !== plan.mode ||
    session.currency !== plan.currency ||
    session.amount_total !== plan.amountCents
  ) {
    throw new Error("CHECKOUT_PAYMENT_MISMATCH");
  }

  if (planName === "single") {

    const result =
      await fulfillExpertSingleCheckout(
        stripe,
        session.id,
        userId
      );

    return {
      ...result,
      success: true as const,
    };
  }

  const admin = createAdminClient();

  const request = await admin
    .from("expert_checkout_requests")
    .select("*")
    .eq("id", requestId)
    .eq("user_id", userId)
    .single();

  if (request.error) throw request.error;

  if (
    request.data.plan !== planName ||
    request.data.stripe_checkout_session_id !== session.id ||
    request.data.stripe_customer_id !== objectId(session.customer) ||
    !["open", "completed"].includes(request.data.status)
  ) {
    throw new Error("CHECKOUT_REGISTRY_MISMATCH");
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
    throw new Error("SUBSCRIPTION_CHECKOUT_PRICE_MISMATCH");
  }

  const subscriptionId =
    objectId(session.subscription);

  if (!subscriptionId) {
    throw new Error("SUBSCRIPTION_ID_REQUIRED");
  }

  const subscription =
    await syncExpertSubscription(
      stripe,
      subscriptionId,
      userId
    );

  if (subscription.ignored) {
    throw new Error("SUBSCRIPTION_NOT_RECOGNIZED");
  }

  if (
    subscription.requestId !== requestId ||
    subscription.plan !== planName
  ) {
    throw new Error("SUBSCRIPTION_REQUEST_MISMATCH");
  }

  if (!subscription.accessGranted) {
    return {
      success: false as const,
      processing: true as const,
    };
  }

  const completed = await admin
    .from("expert_checkout_requests")
    .update({
      status: "completed",
      updated_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("user_id", userId)
    .eq("stripe_checkout_session_id", session.id)
    .in("status", ["open", "completed"])
    .select("id")
    .single();

  if (completed.error) throw completed.error;

  return {
    success: true as const,
    plan: planName,
    userId,
    analysisId: request.data.analysis_id || null,
    target: request.data.target,
    queryParams: request.data.query_params || {},
    subscriptionId,
    periodEnd: subscription.periodEnd,
  };
}