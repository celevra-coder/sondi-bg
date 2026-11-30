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

export async function handleExpertRevocationEvent(
  stripe: Stripe,
  event: Stripe.Event
): Promise<boolean> {

  const supported = [
    "charge.refunded",
    "charge.dispute.created",
    "charge.dispute.closed",
  ];

  if (!supported.includes(event.type)) {
    return false;
  }

  if (!event.livemode) {
    return true;
  }

  const admin = createAdminClient();

  let chargeId: string | null = null;

  if (event.type === "charge.refunded") {

    const received =
      event.data.object as Stripe.Charge;

    chargeId = received.id;

  } else {

    const received =
      event.data.object as Stripe.Dispute;

    chargeId = objectId(received.charge);
  }

  if (!chargeId) {
    throw new Error("CHARGE_ID_REQUIRED");
  }

  const charge =
    await stripe.charges.retrieve(chargeId);

  if (!charge.livemode) {
    return true;
  }

  const intentId =
    objectId(charge.payment_intent);

  if (!intentId) {
    return true;
  }

  const purchase = await admin
    .from("expert_single_purchases")
    .select("id, user_id, status")
    .eq("stripe_payment_intent_id", intentId)
    .maybeSingle();

  if (purchase.error) {
    throw purchase.error;
  }

  const intent =
    await stripe.paymentIntents.retrieve(intentId);

  if (
    !intent.livemode ||
    objectId(charge.payment_intent) !== intent.id
  ) {
    throw new Error("INVALID_REVOCATION_PAYMENT_INTENT");
  }

  const isSingleExpertPayment =
    intent.metadata?.sondi_purchase_type ===
      "expert_payment_v2" &&
    intent.metadata?.sondi_plan === "single";

  if (purchase.data || isSingleExpertPayment) {

    if (
      !isSingleExpertPayment ||
      intent.currency !== "eur" ||
      intent.amount !== 200
    ) {
      throw new Error("SINGLE_PAYMENT_METADATA_MISMATCH");
    }

    const requestId =
      intent.metadata?.sondi_request_id;

    const userId =
      intent.metadata?.sondi_user_id;

    if (!requestId || !userId) {
      throw new Error("REVOCATION_OWNER_REQUIRED");
    }

    const registry = await admin
      .from("expert_checkout_requests")
      .select("id, user_id, plan, stripe_customer_id")
      .eq("id", requestId)
      .eq("user_id", userId)
      .single();

    if (registry.error) {
      throw registry.error;
    }

    if (
      registry.data.plan !== "single" ||
      registry.data.stripe_customer_id !== objectId(intent.customer) ||
      (purchase.data && purchase.data.user_id !== userId)
    ) {
      throw new Error("REVOCATION_REGISTRY_MISMATCH");
    }


    const versionResult = await admin.rpc(
      "begin_expert_payment_sync",
      {
        p_payment_intent_id: intentId,
      }
    );

    if (versionResult.error) {
      throw versionResult.error;
    }

    const syncVersion =
      Number(versionResult.data);

    if (
      !Number.isSafeInteger(syncVersion) ||
      syncVersion <= 0
    ) {
      throw new Error(
        "INVALID_PAYMENT_SYNC_VERSION"
      );
    }

    // Retrieve current charge state only after
    // reserving the synchronization version.

    const currentCharge =
      await stripe.charges.retrieve(charge.id);

    if (
      !currentCharge.livemode ||
      currentCharge.id !== charge.id ||
      objectId(currentCharge.payment_intent) !== intentId
    ) {
      throw new Error(
        "CURRENT_CHARGE_MISMATCH"
      );
    }

    let status: "paid" | "refunded" | "disputed";

    if (
      currentCharge.refunded ||
      currentCharge.amount_refunded > 0
    ) {

      status = "refunded";

    } else {

      const disputes =
        await stripe.disputes.list({
          charge: charge.id,
          limit: 100,
        });

      if (disputes.has_more) {
        throw new Error("DISPUTE_LIST_INCOMPLETE");
      }

      const unresolved = disputes.data.some(
        dispute =>
          !["won", "warning_closed"].includes(
            dispute.status
          )
      );

      status =
        unresolved ||
        (currentCharge.disputed && disputes.data.length === 0)
          ? "disputed"
          : "paid";
    }

    const updated = await admin.rpc(
      "update_expert_single_payment_status_versioned",
      {
        p_payment_intent_id: intentId,
        p_status: status,
        p_sync_version: syncVersion,
      }
    );

    if (updated.error) {
      throw updated.error;
    }

    // Only a fully refunded payment may release
    // an unfinished single-purchase checkout.

    if (
      status === "refunded" &&
      currentCharge.refunded === true &&
      currentCharge.amount_refunded === currentCharge.amount &&
      currentCharge.amount === 200 &&
      currentCharge.currency === "eur"
    ) {

      const revocation = await admin
        .from("expert_payment_revocations")
        .select("status")
        .eq("stripe_payment_intent_id", intentId)
        .maybeSingle();

      if (revocation.error) {
        throw revocation.error;
      }

      if (revocation.data?.status !== "refunded") {
        throw new Error(
          "REFUND_REVOCATION_NOT_CONFIRMED"
        );
      }

      const checkout = await admin
        .from("expert_checkout_requests")
        .select(
          "id, user_id, plan, status, stripe_checkout_session_id, stripe_customer_id"
        )
        .eq("id", requestId)
        .eq("user_id", userId)
        .single();

      if (checkout.error) {
        throw checkout.error;
      }

      if (
        checkout.data.plan !== "single" ||
        checkout.data.stripe_customer_id !==
          objectId(intent.customer)
      ) {
        throw new Error(
          "REFUND_CHECKOUT_OWNER_MISMATCH"
        );
      }

      if (
        ["pending", "open"].includes(
          checkout.data.status
        )
      ) {

        const sessionId =
          checkout.data.stripe_checkout_session_id;

        if (!sessionId) {
          throw new Error(
            "REFUND_CHECKOUT_SESSION_REQUIRED"
          );
        }

        const session =
          await stripe.checkout.sessions.retrieve(
            sessionId
          );

        if (
          !session.livemode ||
          session.mode !== "payment" ||
          session.status !== "complete" ||
          session.metadata?.sondi_purchase_type !==
            "expert_payment_v2" ||
          session.metadata?.sondi_plan !== "single" ||
          session.metadata?.sondi_request_id !== requestId ||
          session.metadata?.sondi_user_id !== userId ||
          session.client_reference_id !== userId ||
          objectId(session.customer) !==
            checkout.data.stripe_customer_id ||
          objectId(session.payment_intent) !== intentId
        ) {
          throw new Error(
            "REFUND_CHECKOUT_SESSION_MISMATCH"
          );
        }

        const released = await admin
          .from("expert_checkout_requests")
          .update({
            status: "failed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", requestId)
          .eq("user_id", userId)
          .eq("plan", "single")
          .eq("stripe_checkout_session_id", sessionId)
          .in("status", ["pending", "open"]);

        if (released.error) {
          throw released.error;
        }
      }
    }

  } else {

    // Find subscriptions connected to this invoice payment.
    const payments =
      await stripe.invoicePayments.list({
        payment: {
          type: "payment_intent",
          payment_intent: intentId,
        },
        limit: 100,
      });

    if (payments.has_more) {
      throw new Error("INVOICE_PAYMENT_LIST_INCOMPLETE");
    }

    const subscriptionIds = new Set<string>();

    for (const payment of payments.data) {

      const invoiceId =
        objectId(payment.invoice);

      if (!invoiceId) continue;

      const invoice =
        await stripe.invoices.retrieve(invoiceId);

      if (!invoice.livemode) continue;

      const subscriptionId = objectId(
        invoice.parent
          ?.subscription_details
          ?.subscription
      );

      if (subscriptionId) {
        subscriptionIds.add(subscriptionId);
      }
    }

    for (const subscriptionId of subscriptionIds) {

      await syncExpertSubscription(
        stripe,
        subscriptionId
      );
    }
  }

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