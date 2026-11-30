import "server-only";

import Stripe from "stripe";

import { createAdminClient } from "@/lib/supabase-admin";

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

export async function handleExpertSubscriptionEvent(
  stripe: Stripe,
  event: Stripe.Event
): Promise<boolean> {

  const supportedEvents = [
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.paid",
    "invoice.payment_failed",
    "checkout.session.expired",
  ];

  if (!supportedEvents.includes(event.type)) {
    return false;
  }

  if (!event.livemode) {
    return true;
  }

  const admin = createAdminClient();

  const existing = await admin
    .from("expert_stripe_events")
    .select("stripe_event_id")
    .eq("stripe_event_id", event.id)
    .maybeSingle();

  if (existing.error) throw existing.error;

  if (existing.data) {
    return true;
  }

  if (event.type === "checkout.session.expired") {

    const received =
      event.data.object as Stripe.Checkout.Session;

    if (
      received.metadata?.sondi_purchase_type !==
      "expert_payment_v2"
    ) {
      return true;
    }

    const session =
      await stripe.checkout.sessions.retrieve(
        received.id
      );

    if (
      !session.livemode ||
      session.status !== "expired" ||
      session.metadata?.sondi_purchase_type !==
        "expert_payment_v2"
    ) {
      throw new Error("INVALID_EXPIRED_SESSION");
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
      throw new Error("INVALID_EXPIRED_SESSION_OWNER");
    }

    const request = await admin
      .from("expert_checkout_requests")
      .select("*")
      .eq("id", requestId)
      .eq("user_id", userId)
      .single();

    if (request.error) throw request.error;

    if (
      request.data.stripe_checkout_session_id !== session.id ||
      request.data.stripe_customer_id !== objectId(session.customer) ||
      request.data.plan !== session.metadata?.sondi_plan
    ) {
      throw new Error("EXPIRED_SESSION_MISMATCH");
    }

    const expired = await admin
      .from("expert_checkout_requests")
      .update({
        status: "expired",
        updated_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .eq("user_id", userId)
      .eq("stripe_checkout_session_id", session.id)
      .in("status", ["pending", "open"]);

    if (expired.error) throw expired.error;

  } else {

    let subscriptionId: string | null = null;

    if (
      event.type === "invoice.paid" ||
      event.type === "invoice.payment_failed"
    ) {

      const received =
        event.data.object as Stripe.Invoice;

      const invoice =
        await stripe.invoices.retrieve(received.id!);

      if (!invoice.livemode) {
        return true;
      }

      subscriptionId = objectId(
        invoice.parent
          ?.subscription_details
          ?.subscription
      );

    } else {

      const subscription =
        event.data.object as Stripe.Subscription;

      subscriptionId = subscription.id;
    }

    if (!subscriptionId) {
      return true;
    }

    const result =
      await syncExpertSubscription(
        stripe,
        subscriptionId
      );

    if (result.ignored) {
      return true;
    }

    // Retry successful invoice events if the
    // current paid period is not yet verifiable.
    if (
      event.type === "invoice.paid" &&
      result.status === "active" &&
      !result.accessGranted &&
      new Date(result.periodEnd).getTime() > Date.now()
    ) {
      throw new Error("PAID_PERIOD_NOT_VERIFIED");
    }

    console.info(
      "[SONDI PAYMENT] Subscription synchronized",
      {
        eventType: event.type,
        plan: result.plan,
        status: result.status,
        accessGranted: result.accessGranted,
      }
    );
  }

  // Record the event only after successful processing.
  const recorded = await admin
    .from("expert_stripe_events")
    .insert({
      stripe_event_id: event.id,
      event_type: event.type,
    });

  if (
    recorded.error &&
    recorded.error.code !== "23505"
  ) {
    throw recorded.error;
  }

  return true;
}