import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { validateNativeAnalyticsPayload } from "@/lib/sondi-native-analytics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const origins = new Set([
  "https://sondi.bg",
  "https://www.sondi.bg"
]);

function reply(status: number) {
  return new NextResponse(null, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin") ?? "";

    if (!origins.has(origin) ||
        origin !== request.nextUrl.origin) {
      return reply(403);
    }

    if (request.headers.get("x-sondi-analytics-consent") !== "granted") {
      return reply(403);
    }
    if (
      request.cookies.get("sondi_analytics_consent_v2")?.value
        !== "granted"
    ) {
      return reply(403);
    }

    if (!(request.headers.get("content-type") ?? "")
        .toLowerCase().startsWith("application/json")) {
      return reply(415);
    }

    const reader = request.body?.getReader();
    if (!reader) return reply(400);

    const decoder = new TextDecoder();
    let raw = "";
    let size = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;

      if (size > 2048) {
        await reader.cancel();
        return reply(413);
      }

      raw += decoder.decode(value, { stream: true });
    }

    raw += decoder.decode();

    let body: Record<string, unknown>;

    try {
      body = JSON.parse(raw);
    } catch {
      return reply(400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply(400);
    }

    const { event_id, ...payload } = body;

    if (
      typeof event_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(event_id)
    ) {
      return reply(400);
    }

    if ("user_type" in payload) return reply(400);

    if (
      ["registration_complete","forum_topic_create","forum_reply"]
        .includes(String(payload.event))
    ) {
      return reply(400);
    }

    if (!validateNativeAnalyticsPayload(payload)) {
      return reply(400);
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError &&
        (user || authError.name !== "AuthSessionMissingError")) {
      return reply(403);
    }

    const db = createAdminClient();

    if (user) {
      const { data: admin, error } = await db
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || admin) return reply(403);

      const permission = await supabase.rpc("forum_is_admin");

      if (permission.error || permission.data !== false) {
        return reply(403);
      }
    }

    const reservation = await db.rpc(
      "sondi_analytics_reserve_event"
    );

    if (reservation.error) {
      return reply(503);
    }

    if (reservation.data !== true) {
      return new NextResponse(null, {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          "Retry-After": "60"
        }
      });
    }

    const { error } = await db
      .from("sondi_native_analytics_events")
      .insert({
        event_id,
        event_name: payload.event,
        region: payload.region ?? "unknown",
        map_type: payload.map_type ?? null,
        interest: payload.interest ?? null,
        user_type: user ? "registered" : "guest",
        section: payload.section ?? null,
        platform: payload.platform ?? "unknown",
        outcome: payload.outcome ?? null
      });

    if (error && error.code !== "23505") {
      return reply(503);
    }

    return reply(204);

  } catch {
    return reply(503);
  }
}