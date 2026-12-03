import { NextResponse } from "next/server";
import { resolveNationalConditionalSpatial } from "@/lib/sondi-national-conditional-spatial";
import { resolveNationalDepthLithology } from "@/lib/sondi-national-depth-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Local-only, authenticated, read-only evidence proof; no OpenAI/network request. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({error: "LOCAL_ONLY"}, {status: 404});
  }
  const expected = process.env.SONDI_AI_TEST_TOKEN;
  if (!expected || request.headers.get("x-sondi-ai-test-token") !== expected) {
    return NextResponse.json({error: "UNAUTHORIZED"}, {status: 401});
  }
  let input: {latitude?: number; longitude?: number; depthM?: number};
  try { input = await request.json(); }
  catch { return NextResponse.json({error: "BAD_JSON"}, {status: 400}); }
  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  const depthM = Number(input.depthM);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      !Number.isFinite(depthM) || latitude < 40 || latitude > 45 ||
      longitude < 20 || longitude > 30 || depthM < 0 || depthM > 10000) {
    return NextResponse.json({error: "INVALID_INPUT"}, {status: 400});
  }
  try {
    const baseline = resolveNationalDepthLithology({latitude, longitude, depthM});
    const candidate = resolveNationalConditionalSpatial(latitude, longitude, depthM);
    return NextResponse.json({
      version: "SONDI_NATIONAL_CONDITIONAL_SPATIAL_V4",
      input: {latitude, longitude, depthM},
      baseline: {
        status: baseline.status, engine: baseline.engine,
        tier: baseline.evidence_tier, material: baseline.probable_lithology,
        interpretation_scope: baseline.interpretation_scope,
      },
      candidate,
      production_result_modified: false,
      site_contacts_proven: false,
      openai_requests: 0,
    });
  } catch (error) {
    return NextResponse.json({error: error instanceof Error ? error.message : "EVALUATION_FAILED"}, {status: 500});
  }
}
