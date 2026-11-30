import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  createExpertLiveStripe,
} from "@/lib/sondi-expert-single-fulfillment";

import {
  fulfillExpertCheckout,
} from "@/lib/sondi-expert-checkout-fulfillment";

import {
  expertCheckoutReturnPath,
  type ExpertCheckoutTarget,
} from "@/lib/sondi-expert-checkout-request";

export const runtime = "nodejs";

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

    const body = await request.json().catch(
      () => null
    );

    const sessionId =
      typeof body?.session_id === "string"
        ? body.session_id.trim()
        : "";

    if (
      !/^cs_live_[a-zA-Z0-9]+$/.test(sessionId) ||
      sessionId.length > 255
    ) {
      return response(
        {
          error: "INVALID_CHECKOUT_SESSION",
        },
        400
      );
    }

    const stripe = createExpertLiveStripe();

    const session =
      await stripe.checkout.sessions.retrieve(
        sessionId
      );

    if (
      !session.livemode ||
      session.metadata?.sondi_purchase_type !==
        "expert_payment_v2" ||
      session.metadata?.sondi_user_id !== user.id ||
      session.client_reference_id !== user.id
    ) {
      return response(
        {
          error: "CHECKOUT_ACCESS_DENIED",
        },
        403
      );
    }

    if (session.status === "expired") {
      return response(
        {
          error: "CHECKOUT_EXPIRED",
        },
        409
      );
    }

    if (
      session.status !== "complete" ||
      session.payment_status !== "paid"
    ) {
      return response(
        {
          success: false,
          processing: true,
        },
        202
      );
    }

    const result =
      await fulfillExpertCheckout(
        stripe,
        session.id,
        user.id
      );

    if (!result.success) {
      return response(
        {
          success: false,
          processing: true,
        },
        202
      );
    }

    const allowedTargets = [
      "pro",
      "driller",
      "depth-structure",
      "account",
    ];

    if (
      !allowedTargets.includes(result.target)
    ) {
      throw new Error(
        "INVALID_PAYMENT_RETURN_TARGET"
      );
    }

    const target =
      result.target as ExpertCheckoutTarget;

    const queryParams =
      result.queryParams || {};

    let redirectTo: string;
    let finalAnalysisId: string | null =
      result.analysisId || null;

    if (result.plan === "single") {

      if (!result.analysisId) {
        throw new Error(
          "PAID_ANALYSIS_ID_REQUIRED"
        );
      }

      // Confirm access through the authenticated
      // database client and its RLS policies.

      const analysis = await supabase
        .from("expert_analyses")
        .select("id")
        .eq("id", result.analysisId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (analysis.error) {
        throw analysis.error;
      }

      if (!analysis.data) {
        return response(
          {
            error: "ANALYSIS_ACCESS_UNAVAILABLE",
          },
          403
        );
      }

      redirectTo =
        expertCheckoutReturnPath(
          target,
          queryParams,
          result.analysisId
        );

    } else {

      if (target === "account") {

        redirectTo = "/account";

      } else {

        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;

        if (
          !subscriptionId ||
          !subscriptionId.startsWith("sub_") ||
          !("subscriptionId" in result) ||
          result.subscriptionId !== subscriptionId
        ) {
          throw new Error(
            "SUBSCRIPTION_SESSION_MISMATCH"
          );
        }

        const admin = createAdminClient();

        const autoStart = await admin.rpc(
          "create_expert_subscription_checkout_analysis",
          {
            p_user_id: user.id,
            p_checkout_session_id: session.id,
            p_subscription_id: subscriptionId,
          }
        );

        if (autoStart.error) {
          throw autoStart.error;
        }

        if (
          typeof autoStart.data !== "string" ||
          !autoStart.data
        ) {
          throw new Error(
            "SUBSCRIPTION_ANALYSIS_ID_REQUIRED"
          );
        }

        const verified = await supabase
          .from("expert_analyses")
          .select("id, payment_type, charged_cents")
          .eq("id", autoStart.data)
          .eq("user_id", user.id)
          .maybeSingle();

        if (verified.error) {
          throw verified.error;
        }

        if (
          !verified.data ||
          verified.data.payment_type !== "unlimited" ||
          Number(verified.data.charged_cents) !== 0
        ) {
          throw new Error(
            "SUBSCRIPTION_ANALYSIS_VERIFICATION_FAILED"
          );
        }

        finalAnalysisId = verified.data.id;

        redirectTo =
          expertCheckoutReturnPath(
            target,
            queryParams,
            finalAnalysisId!
          );
      }
    }

    return response({
      success: true,
      plan: result.plan,
      analysis_id: finalAnalysisId,
      redirect_to: redirectTo,
    });

  } catch {

    return response(
      {
        error: "PAYMENT_VERIFICATION_UNAVAILABLE",
      },
      503
    );
  }
}