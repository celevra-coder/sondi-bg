import "server-only";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { GoogleAuth } from "google-auth-library";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

type QueueEvent = {
  id: string;
  recipient_id: string;
  source_table: string;
  source_id: string;
  event_type: string;
  attempts: number;
  created_at: string;
};

type Device = {
  id: string;
  user_id: string;
  fcm_token: string;
  enabled: boolean;
  created_at: string;
};

type DeliveryResult =
  "accepted" | "invalid" | "retry";

const eventTypes = new Set([
  "private_message",
  "new_comment",
  "new_reply",
  "topic_like",
  "post_like"
]);

function authorized(request: Request) {

  const secret = process.env.CRON_SECRET;

  if (!secret) return false;

  const received = Buffer.from(
    request.headers.get("authorization") || ""
  );

  const expected = Buffer.from(
    `Bearer ${secret}`
  );

  return (
    received.length === expected.length &&
    timingSafeEqual(received, expected)
  );
}

function response(data: object, status = 200) {

  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}

export async function GET(request: Request) {

  if (!authorized(request)) {
    return response({ ok: false }, 401);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const firebaseKey =
    process.env.SONDI_FIREBASE_SERVICE_ACCOUNT_B64;

  if (!url || !key || !firebaseKey) {
    return response({
      ok: false,
      error: "SERVER_CONFIGURATION_MISSING"
    }, 503);
  }

  const admin = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    global: {
      fetch: (input, init) => fetch(input, {
        ...init,
        signal: AbortSignal.timeout(8000)
      })
    }
  });

  const stats = {
    claimed: 0,
    sent: 0,
    skipped: 0,
    retry: 0,
    failed: 0,
    acceptedByFirebase: 0,
    invalidDevices: 0,
    updateErrors: 0
  };

  let accessToken: string | null = null;

  async function getAccessToken() {

    if (accessToken) return accessToken;

    const credentials = JSON.parse(
      Buffer.from(firebaseKey!, "base64")
        .toString("utf8")
    );

    if (
      credentials.type !== "service_account" ||
      credentials.project_id !== "sondi-a5cc4"
    ) {
      throw new Error("FIREBASE_PROJECT_MISMATCH");
    }

    const auth = new GoogleAuth({
      credentials,
      scopes: [
        "https://www.googleapis.com/auth/firebase.messaging"
      ]
    });

    const client = await auth.getClient();
    const result = await client.getAccessToken();

    if (!result.token) {
      throw new Error("FCM_AUTH_FAILED");
    }

    accessToken = result.token;

    return accessToken;
  }

  async function finish(
    event: QueueEvent,
    state: "sent" | "skipped" | "pending" | "failed",
    error: string | null = null
  ) {

    const now = new Date();

    const update = {
      status: state,
      locked_until: null,
      last_error: error,
      processed_at:
        state === "pending" ? null : now.toISOString(),
      next_attempt_at:
        state === "pending"
          ? new Date(
              now.getTime() +
              Math.min(
                15,
                Math.pow(2, event.attempts)
              ) * 60000
            ).toISOString()
          : now.toISOString()
    };

    const { error: updateError } = await admin
      .from("sondi_mobile_push_queue")
      .update(update)
      .eq("id", event.id)
      .eq("attempts", event.attempts)
      .eq("status", "processing");

    if (updateError) {
      stats.updateErrors++;
      return;
    }

    if (state === "pending") {
      stats.retry++;
    } else {
      stats[state]++;
    }
  }

  async function retry(event: QueueEvent, reason: string) {

    await finish(
      event,
      event.attempts >= 5 ? "failed" : "pending",
      reason
    );
  }

  async function stillRelevant(event: QueueEvent) {

    if (!eventTypes.has(event.event_type)) {
      return false;
    }

    if (event.source_table === "forum_notifications") {

      const { data, error } = await admin
        .from("forum_notifications")
        .select(
          "id,recipient_id,event_type,is_read,topic_id,post_id"
        )
        .eq("id", event.source_id)
        .maybeSingle();

      if (error) throw new Error("SOURCE_LOOKUP_FAILED");

      if (
        !data ||
        data.is_read ||
        data.recipient_id !== event.recipient_id ||
        data.event_type !== event.event_type
      ) {
        return false;
      }

      const { data: topic, error: topicError } =
        await admin
          .from("forum_topics")
          .select("status")
          .eq("id", data.topic_id)
          .maybeSingle();

      if (topicError) {
        throw new Error("TOPIC_LOOKUP_FAILED");
      }

      if (!topic || topic.status !== "published") {
        return false;
      }

      if (data.post_id) {

        const { data: post, error: postError } =
          await admin
            .from("forum_posts")
            .select("status")
            .eq("id", data.post_id)
            .maybeSingle();

        if (postError) {
          throw new Error("POST_LOOKUP_FAILED");
        }

        if (!post || post.status !== "published") {
          return false;
        }
      }

      return true;
    }

    if (
      event.source_table === "forum_private_messages" &&
      event.event_type === "private_message"
    ) {

      const { data, error } = await admin
        .from("forum_private_messages")
        .select("id,conversation_id,sender_id,read_at")
        .eq("id", event.source_id)
        .maybeSingle();

      if (error) throw new Error("MESSAGE_LOOKUP_FAILED");

      if (
        !data ||
        data.read_at ||
        data.sender_id === event.recipient_id
      ) {
        return false;
      }

      const { data: conversation, error: conversationError } =
        await admin
          .from("forum_private_conversations")
          .select("participant_a,participant_b")
          .eq("id", data.conversation_id)
          .maybeSingle();

      if (conversationError) {
        throw new Error("CONVERSATION_LOOKUP_FAILED");
      }

      if (!conversation) return false;

      const receiver =
        conversation.participant_a === data.sender_id
          ? conversation.participant_b
          : conversation.participant_b === data.sender_id
            ? conversation.participant_a
            : null;

      return receiver === event.recipient_id;
    }

    return false;
  }

  async function deliver(
    event: QueueEvent,
    device: Device
  ): Promise<DeliveryResult> {

    const { data: current, error } = await admin
      .from("sondi_mobile_push_devices")
      .select("id")
      .eq("id", device.id)
      .eq("user_id", event.recipient_id)
      .eq("fcm_token", device.fcm_token)
      .eq("enabled", true)
      .maybeSingle();

    if (error) return "retry";
    if (!current) return "invalid";

    const token = await getAccessToken();

    const fcm = await fetch(
      "https://fcm.googleapis.com/v1/projects/sondi-a5cc4/messages:send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          message: {
            token: device.fcm_token,
            data: {
              type: event.event_type,
              event_id: event.id,
              recipient_id: event.recipient_id
            },
            android: {
              priority: "HIGH",
              ttl: "900s",
              restricted_package_name: "bg.sondi.app"
            }
          }
        })
      }
    );

    if (fcm.ok) {
      stats.acceptedByFirebase++;
      return "accepted";
    }

    const body = await fcm.json().catch(() => null);

    const unregistered =
      Array.isArray(body?.error?.details) &&
      body.error.details.some(
        (detail: { errorCode?: string }) =>
          detail.errorCode === "UNREGISTERED"
      );

    if (unregistered) {

      const { error: disableError } = await admin
        .from("sondi_mobile_push_devices")
        .update({
          enabled: false,
          updated_at: new Date().toISOString()
        })
        .eq("id", device.id)
        .eq("user_id", event.recipient_id)
        .eq("fcm_token", device.fcm_token);

      if (disableError) return "retry";

      stats.invalidDevices++;

      return "invalid";
    }

    return "retry";
  }

  try {

    const { data, error } = await admin.rpc(
      "sondi_claim_mobile_push",
      { p_limit: 10 }
    );

    if (error) {
      return response({
        ok: false,
        error: "QUEUE_CLAIM_FAILED"
      }, 503);
    }

    const events = (data || []) as QueueEvent[];

    stats.claimed = events.length;

    // Avoid requesting Google OAuth when the queue is empty.

    if (!events.length) {
      return response({ ok: true, ...stats });
    }

    // Process up to ten events concurrently, with bounded
    // device batches to avoid excessive outbound requests.

    await Promise.all(
      events.map(async event => {

        try {

          if (!(await stillRelevant(event))) {

            await finish(
              event,
              "skipped",
              "SOURCE_NO_LONGER_RELEVANT"
            );

            return;
          }

          const { data: deviceRows, error: deviceError } =
            await admin
              .from("sondi_mobile_push_devices")
              .select(
                "id,user_id,fcm_token,enabled,created_at"
              )
              .eq("user_id", event.recipient_id)
              .eq("enabled", true)
              .lte("created_at", event.created_at)
              .order("last_seen_at", {
                ascending: false
              })
              .limit(10);

          if (deviceError) {
            throw new Error("DEVICE_LOOKUP_FAILED");
          }

          const devices = (deviceRows || []) as Device[];

          if (!devices.length) {

            await finish(
              event,
              "skipped",
              "NO_ACTIVE_DEVICE"
            );

            return;
          }

          const results: DeliveryResult[] = [];

          for (let i = 0; i < devices.length; i += 5) {

            const batch = await Promise.all(
              devices.slice(i, i + 5).map(
                device => deliver(event, device)
                  .catch(
                    (): DeliveryResult => "retry"
                  )
              )
            );

            results.push(...batch);
          }

          if (results.includes("retry")) {

            await retry(
              event,
              "FCM_DELIVERY_RETRY"
            );

          } else if (results.includes("accepted")) {

            await finish(event, "sent");

          } else {

            await finish(
              event,
              "skipped",
              "NO_VALID_DEVICE"
            );
          }

        } catch {

          await retry(
            event,
            "DISPATCH_TEMPORARY_FAILURE"
          );
        }
      })
    );

    return response({
      ok: stats.updateErrors === 0,
      ...stats
    });

  } catch {

    return response({
      ok: false,
      error: "DISPATCH_FAILED",
      ...stats
    }, 503);
  }
}