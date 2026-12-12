// SONDI_TRAFFIC_INGESTION_API_V1

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  validateTrafficPayload,
  isLikelyAutomatedTraffic
} from "@/lib/sondi-traffic-payload";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const origins = new Set([
  "https://sondi.bg",
  "https://www.sondi.bg"
]);

function reply(status: number) {

  const headers: Record<string,string> = {
    "Cache-Control":"private, no-store",
    "X-Robots-Tag":"noindex, nofollow"
  };

  if(status === 429){
    headers["Retry-After"] = "60";
  }

  return new NextResponse(null,{
    status,
    headers
  });
}

export async function POST(request: NextRequest) {

  if(
    request.cookies.get(
      "sondi_traffic_notice_v1"
    )?.value!=="granted"
  ){
    return new Response(null,{
      status:403,
      headers:{"Cache-Control":"private, no-store"}
    });
  }


  if(process.env.NEXT_PUBLIC_SONDI_TRAFFIC_ENABLED!=="true"){
    return reply(404);
  }

  try {

    const origin = request.headers.get("origin") ?? "";

    if (
      !origins.has(origin) ||
      origin !== request.nextUrl.origin
    ) return reply(403);

    const fetchSite =
      request.headers.get("sec-fetch-site");

    if (
      fetchSite &&
      fetchSite !== "same-origin"
    ) return reply(403);

    if (
      request.headers.get(
        "x-sondi-analytics-consent"
      ) !== "granted"
    ) return reply(403);

    if (
      request.cookies.get(
        "sondi_analytics_consent_v2"
      )?.value !== "granted"
    ) return reply(403);

    if (
      isLikelyAutomatedTraffic(
        request.headers.get("user-agent") ?? ""
      )
    ) return reply(403);

    if (
      request.headers.get("purpose") === "prefetch" ||
      request.headers.get("sec-purpose")?.includes("prefetch") ||
      request.headers.has("next-router-prefetch")
    ) return reply(403);

    if (
      !/^application\/json(?:\s*;|$)/i.test(
        request.headers.get("content-type") ?? ""
      )
    ) return reply(415);

    const reader = request.body?.getReader();

    if (!reader) return reply(400);

    const decoder = new TextDecoder();

    let raw = "";
    let size = 0;

    while(true){

      const {done,value} = await reader.read();

      if(done) break;

      size += value.byteLength;

      if(size > 2048){

        await reader.cancel();

        return reply(413);
      }

      raw += decoder.decode(value,{
        stream:true
      });
    }

    raw += decoder.decode();

    let body: unknown;

    try {
      body = JSON.parse(raw);
    } catch {
      return reply(400);
    }

    if (!validateTrafficPayload(body)){
      return reply(400);
    }

    const supabase = await createClient();

    const {
      data: {user},
      error: authError
    } = await supabase.auth.getUser();

    if (
      authError &&
      (
        user ||
        authError.name !== "AuthSessionMissingError"
      )
    ) return reply(403);

    const db = createAdminClient();

    if(user){

      const {data:admin,error} = await db
        .from("admin_users")
        .select("user_id")
        .eq("user_id",user.id)
        .maybeSingle();

      if(error || admin) return reply(403);

      const permission =
        await supabase.rpc("forum_is_admin");

      if(
        permission.error ||
        permission.data !== false
      ) return reply(403);
    }

    const {data,error} = await db.rpc(
      "sondi_traffic_ingest",
      {
        p_event_id:body.event_id,
        p_event_name:body.event_name,
        p_source:body.source,
        p_channel:body.channel,
        p_section:body.section,
        p_platform:body.platform,
        p_user_type:user ? "registered" : "guest",
        p_campaign_key:body.campaign_key ?? null
      }
    );

    if(error) return reply(503);

    if(
      data === "accepted" ||
      data === "duplicate"
    ) return reply(204);

    if(data === "rate_limited") return reply(429);

    if(data === "invalid") return reply(400);

    return reply(503);

  }catch{

    return reply(503);
  }
}
