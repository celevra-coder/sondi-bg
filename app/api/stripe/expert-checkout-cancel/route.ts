import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  createExpertLiveStripe,
} from "@/lib/sondi-expert-single-fulfillment";

export const runtime = "nodejs";

function failure(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function objectId(
  value: string | { id: string } | null | undefined
): string | null {
  return typeof value === "string"
    ? value
    : value?.id || null;
}

export async function POST(request: Request) {
  try {

    if (
      process.env.SONDI_PAYMENT_V2_ENABLED !== "1"
    ) {
      return failure(
        "PAYMENT_V2_NOT_ENABLED",
        503
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return failure(
        "AUTHENTICATION_REQUIRED",
        401
      );
    }

    const body = await request.json().catch(
      () => null
    );

    const requestId =
      typeof body?.request_id === "string"
        ? body.request_id.trim()
        : "";

    if (
      requestId &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        requestId
      )
    ) {
      return failure(
        "INVALID_REQUEST_ID",
        400
      );
    }

    const admin = createAdminClient();

    let query = admin
      .from("expert_checkout_requests")
      .select("*")
      .eq("user_id", user.id);

    if (requestId) {
      query = query.eq("id", requestId);
    } else {
      query = query.in(
        "status",
        ["pending", "open"]
      );
    }

    const found = await query.maybeSingle();

    if (found.error) {
      throw found.error;
    }

    if (!found.data) {
      return NextResponse.json({
        success: true,
        cancelled: false,
        no_active_checkout: true,
      });
    }

    const paymentRequest = found.data;

    if (
      paymentRequest.status === "completed"
    ) {
      return failure(
        "CHECKOUT_ALREADY_COMPLETED",
        409
      );
    }

    if (
      ["expired", "failed"].includes(
        paymentRequest.status
      )
    ) {
      return NextResponse.json({
        success: true,
        cancelled: true,
      });
    }

    const sessionId =
      paymentRequest.stripe_checkout_session_id;

    // Never release a pending request whose
    // Stripe session creation is unresolved.
    if (!sessionId) {
      return failure(
        "CHECKOUT_RECONCILIATION_REQUIRED",
        409
      );
    }

    if (!sessionId.startsWith("cs_live_")) {
      throw new Error(
        "LIVE_CHECKOUT_REQUIRED"
      );
    }

    const stripe = createExpertLiveStripe();

    let session =
      await stripe.checkout.sessions.retrieve(
        sessionId
      );

    if (
      !session.livemode ||
      session.metadata?.sondi_purchase_type !==
        "expert_payment_v2" ||
      session.metadata?.sondi_request_id !==
        paymentRequest.id ||
      session.metadata?.sondi_user_id !==
        user.id ||
      session.client_reference_id !== user.id ||
      session.metadata?.sondi_plan !==
        paymentRequest.plan ||
      objectId(session.customer) !==
        paymentRequest.stripe_customer_id
    ) {
      throw new Error(
        "CHECKOUT_OWNERSHIP_MISMATCH"
      );
    }

    if (session.status === "complete") {
      return NextResponse.json(
        {
          error: "CHECKOUT_ALREADY_COMPLETED",
          session_id: session.id,
          processing: true,
        },
        { status: 409 }
      );
    }

    if (
      session.payment_status === "paid"
    ) {
      return failure(
        "PAID_CHECKOUT_CANNOT_BE_CANCELLED",
        409
      );
    }

    if (session.status === "open") {

      try {

        session =
          await stripe.checkout.sessions.expire(
            session.id
          );

      } catch {

        // Checkout may have completed
        // concurrently with cancellation.
        session =
          await stripe.checkout.sessions.retrieve(
            session.id
          );
      }
    }

    if (session.status === "complete") {
      return NextResponse.json(
        {
          error: "CHECKOUT_ALREADY_COMPLETED",
          session_id: session.id,
          processing: true,
        },
        { status: 409 }
      );
    }

    if (
      session.status !== "expired" ||
      session.payment_status === "paid"
    ) {
      return failure(
        "CHECKOUT_CANCELLATION_UNCONFIRMED",
        409
      );
    }

    const updated = await admin
      .from("expert_checkout_requests")
      .update({
        status: "expired",
        updated_at: new Date().toISOString(),
      })
      .eq("id", paymentRequest.id)
      .eq("user_id", user.id)
      .eq(
        "stripe_checkout_session_id",
        session.id
      )
      .in("status", ["pending", "open"])
      .select("id")
      .maybeSingle();

    if (updated.error) {
      throw updated.error;
    }

    if (!updated.data) {

      const verified = await admin
        .from("expert_checkout_requests")
        .select("status")
        .eq("id", paymentRequest.id)
        .eq("user_id", user.id)
        .single();

      if (verified.error) {
        throw verified.error;
      }

      if (
        verified.data.status !== "expired"
      ) {
        return failure(
          "CHECKOUT_STATE_CHANGED",
          409
        );
      }
    }

    return NextResponse.json({
      success: true,
      cancelled: true,
    });

  } catch {

    return failure(
      "CHECKOUT_CANCELLATION_UNAVAILABLE",
      500
    );
  }
}