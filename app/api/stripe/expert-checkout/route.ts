import { isSondiFreeAccessEnabled } from "@/lib/sondi-free-access";
import { NextResponse } from "next/server";
import Stripe from "stripe";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  getGooglePlayEntitlements
} from "@/lib/sondi-google-play-entitlements";

import {
  EXPERT_PAYMENT_PLANS,
} from "@/lib/sondi-expert-payment-plans";

import {
  parseExpertCheckoutRequest,
} from "@/lib/sondi-expert-checkout-request";

export const runtime = "nodejs";

const ORIGIN = "https://www.sondi.bg";

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  // SONDI_FREE_ACCESS_CHECKOUT_GUARD_V1
  try {
    if (await isSondiFreeAccessEnabled()) {
      return Response.json(
        {
          error: "PUBLIC_FREE_ACCESS_ACTIVE",
          message: "Геоложките анализи са безплатни."
        },
        { status: 409 }
      );
    }
  } catch {
    return Response.json(
      { error: "ACCESS_SETTINGS_UNAVAILABLE" },
      { status: 503 }
    );
  }

  try {

    // Keep disabled until fulfillment is ready.
    if (process.env.SONDI_PAYMENT_V2_ENABLED !== "1") {
      return failure("PAYMENT_V2_NOT_ENABLED", 503);
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return failure("AUTHENTICATION_REQUIRED", 401);
    }

    const admin = createAdminClient();

    const adminResult = await admin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminResult.error) throw adminResult.error;

    if (adminResult.data) {
      return failure("ADMIN_BILLING_EXCLUDED", 403);
    }

    let input;

    try {
      input = parseExpertCheckoutRequest(
        await request.json()
      );
    } catch {
      return failure("INVALID_CHECKOUT_REQUEST", 400);
    }

    const plan = EXPERT_PAYMENT_PLANS[input.plan];

    const secret =
      (process.env.STRIPE_SECRET_KEY || "").trim();

    if (!/^(sk_live_|rk_live_)/.test(secret)) {
      throw new Error("LIVE_STRIPE_KEY_REQUIRED");
    }

    const stripe = new Stripe(secret);

    const now = new Date().toISOString();

    const accessResult = await admin
      .from("expert_time_access")
      .select("id")
      .eq("user_id", user.id)
      .lte("starts_at", now)
      .gt("expires_at", now)
      .limit(1)
      .maybeSingle();

    if (accessResult.error) throw accessResult.error;

    if (accessResult.data) {
      return failure("UNLIMITED_ACCESS_ALREADY_ACTIVE", 409);
    }

    // SONDI_GOOGLE_PLAY_CHECKOUT_GUARD_V1

    const googlePlayAccess =
      await getGooglePlayEntitlements(user.id);

    if (googlePlayAccess.unlimited) {
      return failure(
        "UNLIMITED_ACCESS_ALREADY_ACTIVE",
        409
      );
    }

    if (input.plan === "single") {

      const existing = await admin
        .from("expert_single_purchases")
        .select("analysis_id")
        .eq("user_id", user.id)
        .eq("analysis_key", input.analysisKey!)
        .eq("status", "paid")
        .not("analysis_id", "is", null)
        .limit(1)
        .maybeSingle();

      if (existing.error) throw existing.error;

      if (existing.data?.analysis_id) {
        return NextResponse.json({
          already_purchased: true,
          analysis_id: existing.data.analysis_id,
        });
      }

      const googlePlayPurchase = await admin

        .from("expert_google_play_purchases")

        .select("analysis_id")

        .eq("user_id", user.id)

        .eq("analysis_key", input.analysisKey!)

        .eq("plan", "single")

        .eq("product_id", "sondi_expert_single")

        .eq("status", "verified")

        .eq("test_purchase", false)

        .not("analysis_id", "is", null)

        .not("verified_at", "is", null)

        .not("fulfilled_at", "is", null)

        .is("revoked_at", null)

        .limit(1)

        .maybeSingle();

      if (googlePlayPurchase.error) {
        throw googlePlayPurchase.error;
      }

      if (googlePlayPurchase.data?.analysis_id) {

        const paymentCheck = await admin.rpc(
          "expert_analysis_payment_allowed",
          {
            p_analysis_id:
              googlePlayPurchase.data.analysis_id,
            p_user_id: user.id,
          }
        );

        if (paymentCheck.error) {
          throw paymentCheck.error;
        }

        if (paymentCheck.data !== true) {
          return failure(
            "PURCHASE_STATE_CHANGED",
            409
          );
        }

        return NextResponse.json({
          already_purchased: true,
          analysis_id:
            googlePlayPurchase.data.analysis_id,
        });
      }
    }

    const mapping = await admin
      .from("expert_stripe_customers")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (mapping.error) throw mapping.error;

    let customerId =
      mapping.data?.stripe_customer_id;

    if (!customerId) {

      const customer = await stripe.customers.create(
        {
          email: user.email || undefined,
          metadata: {
            sondi_user_id: user.id,
          },
        },
        {
          idempotencyKey:
            `sondi-expert-customer-v2:${user.id}`,
        }
      );

      const saved = await admin
        .from("expert_stripe_customers")
        .insert({
          user_id: user.id,
          stripe_customer_id: customer.id,
        });

      if (saved.error && saved.error.code !== "23505") {
        throw saved.error;
      }

      const verified = await admin
        .from("expert_stripe_customers")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .single();

      if (verified.error) throw verified.error;

      customerId = verified.data.stripe_customer_id;
    }

    if (!customerId) {
      throw new Error("CUSTOMER_MAPPING_REQUIRED");
    }

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 100,
    });

    const blockingStatuses = new Set([
      "active",
      "trialing",
      "past_due",
      "unpaid",
      "incomplete",
      "paused",
    ]);

    if (
      subscriptions.has_more ||
      subscriptions.data.some(
        item => blockingStatuses.has(item.status)
      )
    ) {
      return failure("EXISTING_SUBSCRIPTION", 409);
    }

    let lookup = await admin
      .from("expert_checkout_requests")
      .select("*")
      .eq("user_id", user.id)
      .in("status", ["pending", "open"])
      .maybeSingle();

    if (lookup.error) throw lookup.error;

    if (
      lookup.data?.stripe_checkout_session_id
    ) {

      const previous =
        await stripe.checkout.sessions.retrieve(
          lookup.data.stripe_checkout_session_id
        );

      if (
        !previous.livemode ||
        previous.metadata?.sondi_request_id !==
          lookup.data.id
      ) {
        throw new Error("CHECKOUT_SESSION_MISMATCH");
      }

      if (previous.status === "complete") {
        return NextResponse.json({
          processing: true,
          session_id: previous.id,
        });
      }

      if (
        previous.status === "open" &&
        previous.url
      ) {

        if (
          lookup.data.plan !== input.plan ||
          lookup.data.request_key !== input.requestKey
        ) {
          return failure("OTHER_CHECKOUT_ALREADY_OPEN", 409);
        }

        return NextResponse.json({
          url: previous.url,
          reused: true,
        });
      }

      if (previous.status === "expired") {

        const expired = await admin
          .from("expert_checkout_requests")
          .update({
            status: "expired",
            updated_at: now,
          })
          .eq("id", lookup.data.id)
          .in("status", ["pending", "open"]);

        if (expired.error) throw expired.error;

        lookup = { ...lookup, data: null };
      } else {
        return failure("CHECKOUT_STATE_UNRESOLVED", 409);
      }
    }

    let paymentRequest = lookup.data;

    if (!paymentRequest) {

      const created = await admin
        .from("expert_checkout_requests")
        .insert({
          user_id: user.id,
          plan: input.plan,
          request_key: input.requestKey,
          stripe_customer_id: customerId,
          analysis_key: input.analysisKey,
          latitude: input.latitude,
          longitude: input.longitude,
          primary_gwb: input.primaryGwb,
          groundwater_bodies: input.groundwaterBodies,
          query_params: input.queryParams,
          target: input.target,
          status: "pending",
        })
        .select("*")
        .single();

      if (
        created.error &&
        created.error.code !== "23505"
      ) {

        if (
          created.error.message ===
          "ANALYSIS_ALREADY_PURCHASED"
        ) {

          const purchased = await admin
            .from("expert_single_purchases")
            .select("analysis_id")
            .eq("user_id", user.id)
            .eq("analysis_key", input.analysisKey!)
            .eq("status", "paid")
            .not("analysis_id", "is", null)
            .limit(1)
            .maybeSingle();

          if (purchased.error) {
            throw purchased.error;
          }

          if (purchased.data?.analysis_id) {
            return NextResponse.json({
              already_purchased: true,
              analysis_id: purchased.data.analysis_id,
            });
          }

          return failure(
            "PURCHASE_STATE_CHANGED",
            409
          );
        }

        if (
          created.error.message ===
          "UNLIMITED_ACCESS_ALREADY_ACTIVE"
        ) {
          return failure(
            "UNLIMITED_ACCESS_ALREADY_ACTIVE",
            409
          );
        }

        if (
          created.error.message ===
          "ADMIN_BILLING_EXCLUDED"
        ) {
          return failure(
            "ADMIN_BILLING_EXCLUDED",
            403
          );
        }

        throw created.error;
      }

      if (created.error?.code === "23505") {

        const concurrent = await admin
          .from("expert_checkout_requests")
          .select("*")
          .eq("user_id", user.id)
          .in("status", ["pending", "open"])
          .maybeSingle();

        if (concurrent.error) throw concurrent.error;

        paymentRequest = concurrent.data;

      } else {
        paymentRequest = created.data;
      }
    }

    if (!paymentRequest) {
      return failure("CHECKOUT_REQUEST_CONFLICT", 409);
    }

    if (
      paymentRequest.plan !== input.plan ||
      paymentRequest.request_key !== input.requestKey ||
      paymentRequest.stripe_customer_id !== customerId
    ) {
      return failure("OTHER_CHECKOUT_ALREADY_OPEN", 409);
    }

    // Stripe idempotency keys have a limited retention period.
    // Do not automatically replay an old unresolved request.
    const requestAge =
      Date.now() -
      new Date(paymentRequest.created_at).getTime();

    if (
      !Number.isFinite(requestAge) ||
      requestAge > 23 * 60 * 60 * 1000
    ) {
      return failure("CHECKOUT_RECONCILIATION_REQUIRED", 409);
    }

    const metadata = {
      sondi_user_id: user.id,
      sondi_purchase_type: "expert_payment_v2",
      sondi_plan: input.plan,
      sondi_request_id: paymentRequest.id,
    };

    const params: Stripe.Checkout.SessionCreateParams = {
      mode: plan.mode,

      customer: customerId,

      client_reference_id: user.id,

      payment_method_types: ["card"],

      line_items: [
        {
          price: plan.priceId,
          quantity: 1,
        },
      ],

      metadata,

      allow_promotion_codes: false,

      consent_collection: {
        terms_of_service: "required",
      },

      success_url:
        `${ORIGIN}/expert-payment-return?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${ORIGIN}/expert-payment-return?cancelled=1&request_id=${paymentRequest.id}`,
    };

    if (input.plan === "single") {
      params.payment_intent_data = {
        metadata,
      };
    } else {
      params.subscription_data = {
        metadata,
      };
    }

    const session =
      await stripe.checkout.sessions.create(
        params,
        {
          idempotencyKey:
            `sondi-expert-checkout-v2:${paymentRequest.id}`,
        }
      );

    if (
      !session.livemode ||
      session.mode !== plan.mode ||
      !session.url
    ) {
      throw new Error("INVALID_STRIPE_SESSION");
    }

    const savedSession = await admin
      .from("expert_checkout_requests")
      .update({
        stripe_checkout_session_id: session.id,
        status: "open",
        expires_at: new Date(
          session.expires_at * 1000
        ).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", paymentRequest.id)
      .eq("user_id", user.id)
      .in("status", ["pending", "open"])
      .select("id")
      .single();

    if (savedSession.error) {
      throw savedSession.error;
    }

    return NextResponse.json({
      url: session.url,
    });

  } catch {
    return failure("CHECKOUT_UNAVAILABLE", 500);
  }
}