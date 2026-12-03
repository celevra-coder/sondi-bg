import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { resolveNationalDepthLithology, resolveNationalDepthSpatialMaterialComparison } from "@/lib/sondi-national-depth-engine";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:NextRequest) {
  if (process.env.NODE_ENV==="production") return NextResponse.json({error:"Not found"},{status:404});
  const secret=process.env.SONDI_AI_TEST_TOKEN || "";
  const got=request.headers.get("x-sondi-ai-test-token") || "";
  const a=Buffer.from(secret),b=Buffer.from(got);
  if(!secret || a.length!==b.length || !timingSafeEqual(a,b)) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const p=await request.json();
    const latitude=p?.latitude,longitude=p?.longitude,depthM=p?.depthM;
    if (![latitude,longitude,depthM].every((x:unknown)=>typeof x==="number"&&Number.isFinite(x)) || latitude<41 || latitude>45 || longitude<22 || longitude>29 || depthM<0 || depthM>10000)
      return NextResponse.json({error:"Invalid input"},{status:400});
    const input={latitude,longitude,depthM};
    const baseline=resolveNationalDepthLithology(input);
    const combined=resolveNationalDepthSpatialMaterialComparison(input);
    return NextResponse.json({nationalUnchanged:JSON.stringify(baseline)===JSON.stringify(combined.national),
      national:{engine:combined.national.engine,tier:combined.national.evidence_tier,material:combined.national.probable_lithology},
      material:combined.material,siteDepthsPromoted:combined.site_depth_intervals_promoted,productionResultModified:combined.production_result_modified,openaiCalled:false});
  } catch(e) {return NextResponse.json({error:"Assessment failed",detail:String(e)},{status:500});}
}
