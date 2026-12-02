import { isSondiFreeAccessEnabled } from "@/lib/sondi-free-access";
import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  getGooglePlayEntitlements,
  mergeExpertAccessExpiry
} from "@/lib/sondi-google-play-entitlements";

export const runtime = "nodejs";

export async function GET() {
  try {
    const publicFreeAccess = await isSondiFreeAccessEnabled();
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "authentication_required" },
        { status: 401 }
      );
    }

    const { data: adminRow, error: adminError } =
      await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminError) {
      throw adminError;
    }

    if (adminRow) {
      return NextResponse.json({
        admin: true,
        subscription: null,
        google_play_subscription: null,
        google_play_unlimited: false,
        billing_customer_available: false,
        payment_v2_enabled:
          !publicFreeAccess && process.env.SONDI_PAYMENT_V2_ENABLED === "1",
        unlimited: true,
        time_access_expires_at: null,
        free_analyses_remaining: 0,
        paid_balance_cents: 0,
        analysis_price_cents: 0,
        remaining_paid_analyses: 0,
        can_top_up: false,
        analyses: [],
      });
    }

    const [
      walletResult,
      lotsResult,
      analysesResult,
      timeAccessResult,
    ] = await Promise.all([
      supabase
        .from("expert_wallets")
        .select("free_analyses_remaining")
        .eq("user_id", user.id)
        .maybeSingle(),

      supabase
        .from("expert_balance_lots")
        .select(
          "id, remaining_cents, analysis_price_cents, created_at"
        )
        .eq("user_id", user.id)
        .gt("remaining_cents", 0)
        .order("created_at", {
          ascending: true,
        }),

      supabase
        .from("expert_analyses")
        .select(
          "id, analysis_key, latitude, longitude, primary_gwb, groundwater_bodies, query_params, payment_type, charged_cents, analysis_version, location_label, pdf_storage_path, pdf_generated_at, driller_pdf_storage_path, driller_pdf_generated_at, lithology_pdf_storage_path, lithology_pdf_generated_at, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", {
          ascending: false,
        }),

      supabase
        .from("expert_time_access")
        .select("expires_at")
        .eq("user_id", user.id)
        .lte(
          "starts_at",
          new Date().toISOString()
        )
        .gt(
          "expires_at",
          new Date().toISOString()
        )
        .order("expires_at", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle(),
    ]);

    if (walletResult.error) {
      throw walletResult.error;
    }

    if (lotsResult.error) {
      throw lotsResult.error;
    }

    if (analysesResult.error) {
      throw analysesResult.error;
    }

    if (timeAccessResult.error) {
      throw timeAccessResult.error;
    }

    const admin = createAdminClient();

    const [
      subscriptionResult,
      billingCustomerResult,
    ] = await Promise.all([

      supabase
        .from("expert_subscriptions")
        .select(
          "plan, status, current_period_start, current_period_end, cancel_at_period_end, created_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("created_at", {
          ascending: false,
        }),

      admin
        .from("expert_stripe_customers")
        .select("stripe_customer_id")
        .eq("user_id", user.id)
        .maybeSingle(),

    ]);

    if (subscriptionResult.error) {
      throw subscriptionResult.error;
    }

    if (billingCustomerResult.error) {
      throw billingCustomerResult.error;
    }

    const subscriptions =
      subscriptionResult.data || [];

    const subscription =
      subscriptions.find(
        item => item.status === "active"
      ) ||
      subscriptions.find(
        item =>
          [
            "past_due",
            "unpaid",
            "incomplete",
            "paused",
            "trialing",
          ].includes(item.status)
      ) ||
      subscriptions[0] ||
      null;

    const billingCustomerAvailable =
      Boolean(
        billingCustomerResult.data
          ?.stripe_customer_id
      );

    // SONDI_GOOGLE_PLAY_EXPERT_ACCOUNT_V1

    const activeTimeAccess =
      timeAccessResult.data || null;

    const googlePlayAccess =
      await getGooglePlayEntitlements(user.id);

    const effectiveExpiry =
      mergeExpertAccessExpiry(
        activeTimeAccess?.expires_at,
        googlePlayAccess.expiresAt
      );

    const hasUnlimitedAccess =
      effectiveExpiry !== null;

    const lots = lotsResult.data || [];

    const paidBalanceCents =
      lots.reduce(
        (sum, lot) =>
          sum +
          Number(lot.remaining_cents || 0),
        0
      );

    const analysisPriceCents =
      lots.length > 0
        ? Number(
            lots[0].analysis_price_cents || 0
          )
        : 0;

    const remainingPaidAnalyses =
      analysisPriceCents > 0
        ? Math.floor(
            paidBalanceCents /
              analysisPriceCents
          )
        : 0;

    return NextResponse.json({
      public_free_access: publicFreeAccess,
      admin: false,

      subscription: subscription
        ? {
            plan: subscription.plan,
            status: subscription.status,
            current_period_start:
              subscription.current_period_start,
            current_period_end:
              subscription.current_period_end,
            cancel_at_period_end:
              subscription.cancel_at_period_end,
            auto_renew:
              subscription.status === "active" &&
              !subscription.cancel_at_period_end,
          }
        : null,

      google_play_subscription:
        googlePlayAccess.subscription,

      google_play_unlimited:
        googlePlayAccess.unlimited,

      billing_customer_available:
        billingCustomerAvailable,

      payment_v2_enabled:
        !publicFreeAccess && process.env.SONDI_PAYMENT_V2_ENABLED === "1",
      unlimited:
        hasUnlimitedAccess,
      time_access_expires_at:
        effectiveExpiry,
      free_analyses_remaining:
        walletResult.data
          ?.free_analyses_remaining ?? 1,
      paid_balance_cents:
        paidBalanceCents,
      analysis_price_cents:
        analysisPriceCents,
      remaining_paid_analyses:
        remainingPaidAnalyses,
      can_top_up:
        !hasUnlimitedAccess &&
        paidBalanceCents === 0,
      analyses:
        analysesResult.data || [],
    });
  } catch (error) {
    console.error(
      "EXPERT account error",
      error
    );

    return NextResponse.json(
      {
        error:
          "Unable to load SONDI EXPERT account data.",
      },
      { status: 500 }
    );
  }
}