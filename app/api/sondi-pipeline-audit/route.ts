import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { resolveNationalDepthLithology } from "@/lib/sondi-national-depth-engine";
import { getNationalDynamicDepths } from "@/lib/sondi-national-dynamic-depths";
import { getNationalAutomaticPredictedIntervals } from "@/lib/sondi-national-automatic-intervals";
import { resolveNationalDistanceFreeV2 } from "@/lib/sondi-distance-free-v2";
import { getGeologyAtLocation } from "@/lib/geology-location";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({error:"Not found"}, {status:404});
  }
  const secret = process.env.SONDI_AI_TEST_TOKEN || "";
  const received = request.headers.get("x-sondi-ai-test-token") || "";
  const a = Buffer.from(secret);
  const b = Buffer.from(received);
  if (!secret || a.length !== b.length || !timingSafeEqual(a,b)) {
    return NextResponse.json({error:"Unauthorized"}, {status:401});
  }
  try {
    const input = await request.json();
    const latitude = input.latitude;
    const longitude = input.longitude;
    if (typeof latitude !== "number" || typeof longitude !== "number" ||
        !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        latitude < 41 || latitude > 45 || longitude < 22 || longitude > 29) {
      return NextResponse.json({error:"Invalid coordinates"}, {status:400});
    }
    const surface = getGeologyAtLocation(latitude, longitude);
    const rawDepths = getNationalDynamicDepths(latitude, longitude);
    const depths = [...new Set(rawDepths)].filter(v=>Number.isFinite(v) && v>=0).slice(0, 30);
    const prediction = getNationalAutomaticPredictedIntervals(latitude,longitude);
    const samples = depths.map(depthM=> {
      const r = resolveNationalDepthLithology({ latitude,longitude,depthM });
      const v2 = resolveNationalDistanceFreeV2(r.evidence, depthM);
      const boreholes = r.evidence.filter(v=>v.type==="BOREHOLE");
      const unique = [...new Set(boreholes.map(v=>v.borehole_id).filter(Boolean))];
      const spatialApproved = r.status === "CONDITIONAL" &&
        r.evidence_tier === "GEOLOGICAL_CORRELATION" &&
        r.interpretation_scope === "SPATIAL_CORRELATION_CONDITIONAL" &&
        Boolean(r.probable_lithology?.trim());
      const clientSpatialShown = spatialApproved && r.engine === "NATIONAL_REGIONAL" &&
        r.confidence !== "UNRESOLVED";
      return {
        depthM,engine:r.engine,status:r.status,tier:r.evidence_tier ?? null,
        scope:r.interpretation_scope ?? null,material:r.probable_lithology,
        confidence:r.confidence,sourceCount:r.source_ids.length,
        evidenceCount:r.evidence.length, boreholeCount:unique.length,
        coordinateMatches: boreholes.filter(v=>v.site_relation==="COLOCATED_COORDINATES").length,
        mappedUnitSame: [...new Set(boreholes.filter(v=>v.surface_comparison==="SAME_MAPPED_UNIT").map(v=>v.borehole_id))].length,
        mappedUnitUnknown: [...new Set(boreholes.filter(v=>v.surface_comparison==="UNRESOLVED").map(v=>v.borehole_id))].length,
        mappedUnitDifferent: [...new Set(boreholes.filter(v=>v.surface_comparison==="DIFFERENT_MAPPED_UNIT").map(v=>v.borehole_id))].length,
        v2Reason:v2.reason, v2Material:v2.material,v2Passed:v2.passed_ids,
        engineSpatialApproved:spatialApproved, clientSpatialShown,
        clientGateExcludesApproved:spatialApproved && !clientSpatialShown,
      };
    });
    return NextResponse.json({
      status:"LOCAL_AUDIT_ONLY",latitude,longitude,
      flags: {v1:process.env.SONDI_DISTANCE_FREE_CORRELATION_TEST==="1",
        v2:process.env.SONDI_DISTANCE_FREE_V2_TEST==="1"},
      surface: {status:surface.status,unit:surface.unit?.code ?? null},
      dynamicDepthSamples:depths,
      automaticIntervalCount:prediction.length,
      automaticIntervals:prediction.map(v=>({from_m:v.from_m,to_m:v.to_m,
        material:v.material,sourceBoreholes:v.borehole_ids.length})),
      engineApprovedDepthCount:samples.filter(v=>v.engineSpatialApproved).length,
      clientShownSampleCount:samples.filter(v=>v.clientSpatialShown).length,
      clientGateExclusionCount:samples.filter(v=>v.clientGateExcludesApproved).length,
      samples,openaiCalled:false
    });
  } catch(e) {
    return NextResponse.json({status:"ERROR",stage:"PIPELINE_AUDIT",message:e instanceof Error ? e.message : String(e)}, {status:500});
  }
}
