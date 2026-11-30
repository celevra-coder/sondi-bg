import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  createExpertLiveStripe,
} from "@/lib/sondi-expert-single-fulfillment";

export const runtime = "nodejs";

const PORTAL_CONFIGURATION =
  "bpc_1UhNgP9AwhFlQTYQjpSjtzi8";

const RETURN_URL =
  "https://www.sondi.bg/account";

function response(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {

    const origin =
      request.headers.get("origin");

    if (
      origin !== "https://www.sondi.bg" &&
      origin !== "https://sondi.bg"
    ) {
      return response(
        { error: "INVALID_ORIGIN" },
        403
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return response(
        {
          error: "AUTHENTICATION_REQUIRED",
        },
        401
      );
    }

    const admin = createAdminClient();

    const mapping = await admin
      .from("expert_stripe_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (mapping.error) {
      throw mapping.error;
    }

    const customerId =
      mapping.data?.stripe_customer_id;

    if (!customerId) {
      return response(
        {
          error: "NO_BILLING_ACCOUNT",
        },
        404
      );
    }

    if (!customerId.startsWith("cus_")) {
      throw new Error(
        "INVALID_STRIPE_CUSTOMER_ID"
      );
    }

    const stripe = createExpertLiveStripe();

    const customer =
      await stripe.customers.retrieve(
        customerId
      );

    if (
      customer.deleted ||
      !customer.livemode ||
      customer.metadata?.sondi_user_id !== user.id
    ) {
      return response(
        {
          error: "BILLING_ACCOUNT_MISMATCH",
        },
        403
      );
    }

    const config =
      await stripe.billingPortal.configurations.retrieve(
        PORTAL_CONFIGURATION
      );

    const features = config.features;

    if (
      !config.active ||
      !config.livemode ||
      !features.payment_method_update.enabled ||
      !features.invoice_history.enabled ||
      !features.subscription_cancel.enabled ||
      features.subscription_cancel.mode !==
        "at_period_end" ||
      features.subscription_cancel.proration_behavior !==
        "none" ||
      features.subscription_update.enabled ||
      config.login_page?.enabled
    ) {
      throw new Error(
        "PORTAL_CONFIGURATION_UNSAFE"
      );
    }

    const session =
      await stripe.billingPortal.sessions.create({
        customer: customerId,
        configuration: PORTAL_CONFIGURATION,
        return_url: RETURN_URL,
        locale: "auto",
      });

    if (
      !session.livemode ||
      session.customer !== customerId ||
      !session.url
    ) {
      throw new Error(
        "INVALID_PORTAL_SESSION"
      );
    }

    const portalUrl =
      new URL(session.url);

    if (
      portalUrl.protocol !== "https:" ||
      portalUrl.hostname !== "billing.stripe.com"
    ) {
      throw new Error(
        "INVALID_PORTAL_URL"
      );
    }

    return response({
      success: true,
      url: session.url,
    });

  } catch {

    return response(
      {
        error: "BILLING_PORTAL_UNAVAILABLE",
      },
      503
    );
  }
}