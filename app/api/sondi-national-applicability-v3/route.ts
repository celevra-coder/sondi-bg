import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { resolveNationalDepthLithology, resolveNationalDepthGeologicalDecision } from "@/lib/sondi-national-depth-engine";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({error:"Not found"},{status:404});
  const secret = process.env.SONDI_AI_TEST_TOKEN || "";
  const supplied = request.headers.get("x-sondi-ai-test-token") || "";
  const a=Buffer.from(secret), b=Buffer.from(supplied);
  if(!secret || a.length!==b.length || !timingSafeEqual(a,b)) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const {latitude,longitude,depthM} = await request.json();
    if (![latitude,longitude,depthM].every((x:unknown)=>typeof x==="number" && Number.isFinite(x)) ||
      latitude<40 || latitude>45 || longitude<20 || longitude>30 || depthM<0 || depthM>10000)
      return NextResponse.json({error:"Invalid input"},{status:400});
    const input={latitude,longitude,depthM};
    const old=resolveNationalDepthLithology(input);
    const decision=resolveNationalDepthGeologicalDecision(input);
    return NextResponse.json({
      nationalUnchanged: JSON.stringify(old) === JSON.stringify(decision.national),
      engine:decision.national.engine,
      baselineTier:decision.national.evidence_tier,
      materialStatus:decision.geological_decision?.site_material_status,
      applicability:decision.geological_applicability,
      intervalsPromoted:decision.new_site_intervals_promoted,
      productionResultModified:decision.national_result_modified,
    });
  } catch(err) {return NextResponse.json({error:"NATIONAL_APPLICABILITY_ERROR",detail:String(err)},{status:500});}
}
