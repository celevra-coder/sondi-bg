import "server-only";

import { NextResponse } from "next/server";

import {
  authenticateGooglePlayRtdn
} from "@/lib/sondi-google-play-rtdn-auth";

import {
  isGooglePlayEnabled
} from "@/lib/sondi-google-play-server";

import {
  synchronizeGooglePlayToken
} from "@/lib/sondi-google-play-lifecycle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_NOTIFICATION");
  }

  return value as RecordValue;
}

function response(
  body: RecordValue,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

/**
 * SONDI_GOOGLE_PLAY_RTDN_V1
 *
 * Authenticated provider notifications.
 * Always refresh provider state.
 */

export async function POST(request: Request) {

  try {

    await authenticateGooglePlayRtdn(request);

  } catch (error) {

    const message = error instanceof Error
      ? error.message
      : "";

    const unavailable = [
      "RTDN_CONFIGURATION_MISSING",
      "GOOGLE_SIGNING_KEYS_UNAVAILABLE",
      "GOOGLE_SIGNING_KEY_NOT_FOUND"
    ].includes(message);

    return response({
      ok: false
    }, unavailable ? 503 : 401);

  }

  if (!isGooglePlayEnabled()) {
    return response({
      ok: false,
      error: "GOOGLE_PLAY_DISABLED"
    }, 503);
  }

  try {

    const reader = request.body?.getReader();

    if (!reader) {
      return response({ ok: false }, 400);
    }

    const chunks: Uint8Array[] = [];

    let size = 0;

    while (true) {

      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > 65536) {
        await reader.cancel();
        return response({ ok: false }, 413);
      }

      chunks.push(value);
    }

    const envelope = record(
      JSON.parse(
        Buffer.concat(chunks).toString("utf8")
      )
    );

    const expectedSubscription =
      process.env.GOOGLE_PLAY_RTDN_SUBSCRIPTION || "";

    if (
      !expectedSubscription ||
      envelope.subscription !== expectedSubscription
    ) {
      return response({ ok: false }, 403);
    }

    const message = record(envelope.message);

    if (
      typeof message.data !== "string" ||
      !message.data ||
      message.data.length > 60000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(message.data)
    ) {
      return response({ ok: false }, 400);
    }

    const notification = record(
      JSON.parse(
        Buffer.from(message.data, "base64")
          .toString("utf8")
      )
    );

    const packageName =
      process.env.GOOGLE_PLAY_PACKAGE_NAME || "";

    if (
      !packageName ||
      notification.packageName !== packageName
    ) {
      return response({ ok: false }, 403);
    }

    if (notification.testNotification != null) {
      return response({
        ok: true,
        test: true
      });
    }

    const events = [

      notification.subscriptionNotification,

      notification.oneTimeProductNotification,

      notification.voidedPurchaseNotification

    ].filter(value => value != null);

    if (events.length !== 1) {
      return response({
        ok: false,
        error: "UNSUPPORTED_NOTIFICATION"
      }, 503);
    }

    const event = record(events[0]);

    if (
      typeof event.purchaseToken !== "string" ||
      !event.purchaseToken
    ) {
      return response({ ok: false }, 400);
    }

    const result =
      await synchronizeGooglePlayToken(
        event.purchaseToken
      );

    // A voided order requires order-specific
    // reconciliation before acknowledging delivery.

    if (
      notification.voidedPurchaseNotification != null
    ) {
      return response({
        ok: false,
        error: "VOIDED_ORDER_RECONCILIATION_REQUIRED"
      }, 503);
    }

    if (
      result.reason === "UNKNOWN_PURCHASE_TOKEN"
    ) {
      return response({
        ok: false,
        error: "PURCHASE_REGISTRATION_REQUIRED"
      }, 503);
    }

    if (
      !result.updated &&
      result.reason !== "PURCHASE_SYNC_NOT_REQUIRED"
    ) {
      return response({
        ok: false,
        error: "SYNCHRONIZATION_RETRY_REQUIRED"
      }, 503);
    }

    return response({
      ok: true
    });

  } catch {

    return response({

      ok: false,

      error: "NOTIFICATION_PROCESSING_FAILED"

    }, 503);

  }
}