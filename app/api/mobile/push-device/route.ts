import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createClient as createAdmin } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function result(ok: boolean, status: number, extra = {}) {
  return NextResponse.json(
    { ok, ...extra },
    {
      status,
      headers: { "Cache-Control": "no-store" }
    }
  );
}

export async function POST(request: Request) {

  if (request.headers.get("origin") !== "https://www.sondi.bg") {
    return result(false, 403);
  }

  if (!(request.headers.get("content-type") || "")
      .startsWith("application/json")) {
    return result(false, 415);
  }

  try {

    const raw = await request.text();

    if (raw.length > 8192) {
      return result(false, 413);
    }

    const input = JSON.parse(raw);

    const installationId = input.installationId;
    const token = input.token;

    if (
      typeof installationId !== "string" ||
      !uuid.test(installationId) ||
      typeof token !== "string" ||
      token.length < 20 ||
      token.length > 4096 ||
      !/^[A-Za-z0-9_:\-.]+$/.test(token)
    ) {
      return result(false, 400);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) return result(false, 503);

    const admin = createAdmin(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    // Removal requires possession of the exact device/token pair.
    // It can also be performed immediately after logout.
    if (input.action === "disable") {

      const { error } = await admin
        .from("sondi_mobile_push_devices")
        .update({
          enabled: false,
          updated_at: new Date().toISOString()
        })
        .eq("installation_id", installationId)
        .eq("fcm_token", token);

      return result(!error, error ? 503 : 200);
    }

    if (
      input.action !== "register" ||
      input.enabled !== true
    ) {
      return result(false, 400);
    }

    const supabase = await createClient();

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      return result(false, 401);
    }

    const now = new Date().toISOString();

    const { error } = await admin
      .from("sondi_mobile_push_devices")
      .upsert(
        {
          installation_id: installationId,
          fcm_token: token,
          user_id: user.id,
          platform: "android",
          enabled: true,
          updated_at: now,
          last_seen_at: now
        },
        { onConflict: "installation_id" }
      );

    if (error) {
      return result(false, 409);
    }

    return result(true, 200, { userId: user.id });

  } catch {
    return result(false, 400);
  }
}