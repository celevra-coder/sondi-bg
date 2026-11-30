import "server-only";

import Stripe from "stripe";

import {
  isExpertChargeDisputeClear,
} from "@/lib/sondi-expert-charge-verification";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  EXPERT_PAYMENT_PLANS,
  getExpertPlanByPriceId,
} from "@/lib/sondi-expert-payment-plans";

function objectId(
  value: string | { id: string } | null | undefined
): string | null {
  return typeof value === "string"
    ? value
    : value?.id || null;
}

function timestamp(value: number): string {
  if (
    !Number.isFinite(value) ||
    value <= 0
  ) {
    throw new Error("INVALID_PERIOD_TIMESTAMP");
  }

  return new Date(value * 1000).toISOString();
}

export async function syncExpertSubscription(
  stripe: Stripe,
  subscriptionId: string,
  expectedUserId?: string
) {

  if (!subscriptionId.startsWith("sub_")) {
    throw new Error("INVALID_SUBSCRIPTION_ID");
  }

  const versionAdmin = createAdminClient();

  const syncVersionResult = await versionAdmin.rpc(
    "begin_expert_subscription_sync",
    {
      p_subscription_id: subscriptionId,
    }
  );

  if (syncVersionResult.error) {
    throw syncVersionResult.error;
  }

  const syncVersion = Number(syncVersionResult.data);

  if (
    !Number.isSafeInteger(syncVersion) ||
    syncVersion <= 0
  ) {
    throw new Error("INVALID_SUBSCRIPTION_SYNC_VERSION");
  }

const subscription =
    await stripe.subscriptions.retrieve(
      subscriptionId
    );

  if (!subscription.livemode) {
    throw new Error("LIVE_SUBSCRIPTION_REQUIRED");
  }

  if (
    subscription.metadata?.sondi_purchase_type !==
      "expert_payment_v2"
  ) {
    return {
      ignored: true as const,
    };
  }

  const userId =
    subscription.metadata?.sondi_user_id;

  const requestId =
    subscription.metadata?.sondi_request_id;

  const customerId =
    objectId(subscription.customer);

  if (
    !userId ||
    !requestId ||
    !customerId
  ) {
    throw new Error("SUBSCRIPTION_METADATA_REQUIRED");
  }

  if (
    expectedUserId &&
    expectedUserId !== userId
  ) {
    throw new Error("SUBSCRIPTION_OWNER_MISMATCH");
  }

  const admin = createAdminClient();

  const mapping = await admin
    .from("expert_stripe_customers")
    .select("stripe_customer_id")
    .eq("user_id", userId)
    .single();

  if (mapping.error) throw mapping.error;

  if (
    mapping.data.stripe_customer_id !== customerId
  ) {
    throw new Error("CUSTOMER_MAPPING_MISMATCH");
  }

  const checkout = await admin
    .from("expert_checkout_requests")
    .select("*")
    .eq("id", requestId)
    .eq("user_id", userId)
    .single();

  if (checkout.error) throw checkout.error;

  if (
    checkout.data.stripe_customer_id !== customerId ||
    !["monthly", "yearly"].includes(
      checkout.data.plan
    )
  ) {
    throw new Error("SUBSCRIPTION_REQUEST_MISMATCH");
  }

  if (
    subscription.items.has_more ||
    subscription.items.data.length !== 1
  ) {
    throw new Error("INVALID_SUBSCRIPTION_ITEMS");
  }

  const item = subscription.items.data[0];

  const priceId = item.price.id;

  const planName =
    getExpertPlanByPriceId(priceId);

  if (
    planName !== "monthly" &&
    planName !== "yearly"
  ) {
    throw new Error("UNKNOWN_SUBSCRIPTION_PRICE");
  }

  if (
    planName !== checkout.data.plan ||
    planName !== subscription.metadata.sondi_plan
  ) {
    throw new Error("SUBSCRIPTION_PLAN_MISMATCH");
  }

  const plan =
    EXPERT_PAYMENT_PLANS[planName];

  if (
    item.quantity !== 1 ||
    !item.price.livemode ||
    item.price.currency !== plan.currency ||
    item.price.unit_amount !== plan.amountCents ||
    item.price.recurring?.interval !== plan.interval ||
    item.price.recurring?.interval_count !== 1
  ) {
    throw new Error("SUBSCRIPTION_PRICE_MISMATCH");
  }

  const periodStart =
    item.current_period_start;

  const periodEnd =
    item.current_period_end;

  const periodStartIso =
    timestamp(periodStart);

  const periodEndIso =
    timestamp(periodEnd);

  if (periodEnd <= periodStart) {
    throw new Error("INVALID_SUBSCRIPTION_PERIOD");
  }

  let paidPeriodVerified = false;

  if (
    subscription.status === "active" &&
    periodEnd > Date.now() / 1000
  ) {

    const invoiceId =
      objectId(subscription.latest_invoice);

    if (invoiceId) {

      const invoice =
        await stripe.invoices.retrieve(invoiceId);

      if (
        invoice.livemode &&
        invoice.status === "paid" &&
        invoice.currency === plan.currency &&
        invoice.amount_paid === plan.amountCents &&
        objectId(invoice.customer) === customerId &&
        objectId(
          invoice.parent?.subscription_details?.subscription
        ) === subscription.id &&
        invoice.amount_remaining === 0 &&
        [
          "subscription_create",
          "subscription_cycle",
        ].includes(invoice.billing_reason || "")
      ) {

        const lines =
          await stripe.invoices.listLineItems(
            invoice.id!,
            { limit: 100 }
          );

        const matchingLine = lines.data.some(
          line =>
            line.parent?.subscription_item_details
              ?.subscription_item === item.id &&
            line.parent?.subscription_item_details
              ?.proration === false &&
            line.pricing?.price_details?.price === priceId &&
            line.quantity === 1 &&
            line.amount === plan.amountCents &&
            line.period.start === periodStart &&
            line.period.end === periodEnd
        );

        if (
          !lines.has_more &&
          lines.data.length === 1 &&
          matchingLine
        ) {

          const payments =
            await stripe.invoicePayments.list({
              invoice: invoice.id!,
              limit: 100,
            });

          if (payments.has_more) {
            throw new Error(
              "INVOICE_PAYMENT_LIST_INCOMPLETE"
            );
          }

          let verifiedCents = 0;

          const verifiedPaymentIntents =
            new Set<string>();

          for (const payment of payments.data) {

            if (
              payment.status !== "paid" ||
              !payment.livemode ||
              payment.currency !== plan.currency ||
              payment.payment.type !== "payment_intent"
            ) {
              continue;
            }

            const intentId =
              objectId(
                payment.payment.payment_intent
              );

            if (!intentId) continue;

            if (verifiedPaymentIntents.has(intentId)) {
              throw new Error(
                "DUPLICATE_INVOICE_PAYMENT_INTENT"
              );
            }

            verifiedPaymentIntents.add(intentId);

            const intent =
              await stripe.paymentIntents.retrieve(
                intentId
              );

            if (
              !intent.livemode ||
              intent.status !== "succeeded" ||
              intent.currency !== plan.currency ||
              objectId(intent.customer) !== customerId
            ) {
              continue;
            }

            const chargeId =
              objectId(intent.latest_charge);

            if (!chargeId) continue;

            const charge =
              await stripe.charges.retrieve(chargeId);

            if (
              !charge.livemode ||
              !charge.paid ||
              charge.status !== "succeeded" ||
              charge.currency !== plan.currency ||
              charge.refunded ||
              charge.amount_refunded > 0 ||
              !(await isExpertChargeDisputeClear(stripe, charge)) ||
              objectId(charge.payment_intent) !== intent.id
            ) {
              continue;
            }

            verifiedCents += Math.min(
              payment.amount_paid || 0,
              intent.amount_received,
              charge.amount
            );
          }

          paidPeriodVerified =
            verifiedCents === plan.amountCents;
        }
      }
    }
  }

  const result = await admin.rpc(
    "sync_expert_subscription_versioned",
    {
      p_sync_version: syncVersion,
      p_user_id: userId,

      p_subscription_id: subscription.id,

      p_customer_id: customerId,

      p_price_id: priceId,

      p_status: subscription.status,

      p_period_start: periodStartIso,

      p_period_end: periodEndIso,

      p_cancel_at_period_end:
        subscription.cancel_at_period_end,

      p_livemode: true,

      p_paid_period_verified:
        paidPeriodVerified,
    }
  );

  if (result.error) {
    throw result.error;
  }

  return {
    ignored: false as const,
    userId,
    requestId,
    subscriptionId: subscription.id,
    plan: planName,
    status: subscription.status,
    paidPeriodVerified,
    accessGranted: result.data === true,
    periodStart: periodStartIso,
    periodEnd: periodEndIso,
    cancelAtPeriodEnd:
      subscription.cancel_at_period_end,
    target: checkout.data.target,
    queryParams:
      checkout.data.query_params || {},
  };
}