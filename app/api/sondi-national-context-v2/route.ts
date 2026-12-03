import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { resolveNationalDepthLithology, resolveNationalDepthGeologicalDecision } from "@/lib/sondi-national-depth-engine";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({error:"Not found"},{status:404});
  const secret = process.env.SONDI_AI_TEST_TOKEN || "";
  const supplied = request.headers.get("x-sondi-ai-test-token") || "";
  const a = Buffer.from(secret), b = Buffer.from(supplied);
  if (!secret || a.length !== b.length || !timingSafeEqual(a,b)) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const body = await request.json();
    const {latitude,longitude,depthM} = body;
    if (![latitude,longitude,depthM].every(x => typeof x === "number" && Number.isFinite(x)) ||
      latitude < 40 || latitude > 45 || longitude < 20 || longitude > 30 || depthM < 0 || depthM > 10000)
      return NextResponse.json({error:"Invalid input"},{status:400});
    const input = {latitude,longitude,depthM};
    const before = resolveNationalDepthLithology(input);
    const after = resolveNationalDepthGeologicalDecision(input);
    return NextResponse.json({
      nationalUnchanged: JSON.stringify(before) === JSON.stringify(after.national),
      engine: after.national.engine,
      materialStatus: after.geological_decision?.site_material_status ?? null,
      regionalContext: after.geological_decision && "regional_context" in after.geological_decision
        ? after.geological_decision.regional_context : null,
      productionResultModified: after.national_result_modified,
      siteDepthsPromoted: after.new_site_intervals_promoted,
    });
  } catch (error) {
    return NextResponse.json({error:"National context assessment failed",detail:String(error)},{status:500});
  }
}
