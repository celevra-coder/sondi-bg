import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { resolveNationalDepthLithology } from "@/lib/sondi-national-depth-engine";
import { resolveNationalDistanceFreeV2 } from "@/lib/sondi-distance-free-v2";
import { assessNationalUnifiedGeology } from "@/lib/sondi-unified-geological-compatibility";
import { assessNationalMaterialEvidence } from "@/lib/sondi-national-material-evidence";
import { assessNationalSequenceCorrelation } from "@/lib/sondi-national-sequence-correlation";
import { assessNationalSpatialCorrelation } from "@/lib/sondi-national-spatial-correlation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const depths = [5, 10, 15, 20, 30, 50, 75, 100];

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const secret = process.env.SONDI_AI_TEST_TOKEN || "";
  const token = request.headers.get("x-sondi-ai-test-token") || "";
  const a = Buffer.from(secret);
  const b = Buffer.from(token);

  if (!secret || a.length !== b.length ||
      !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const input = await request.json();
  const lat = input.latitude;
  const lng = input.longitude;

  if (typeof lat !== "number" || typeof lng !== "number" ||
      !Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat < 41 || lat > 45 || lng < 22 || lng > 29) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  const results = depths.map(depthM => {
    const r = resolveNationalDepthLithology({
      latitude: lat,
      longitude: lng,
      depthM
    });

    const colocated = r.evidence.some(e =>
      e.site_relation === "COLOCATED_COORDINATES"
    );

    const eligible =
      !colocated &&
      r.status === "CONDITIONAL" &&
      r.evidence_tier === "GEOLOGICAL_CORRELATION" &&
      r.interpretation_scope === "SPATIAL_CORRELATION_CONDITIONAL" &&
      typeof r.probable_lithology === "string" &&
      r.probable_lithology.trim().length > 0;

    return {
      depthM,
      status: r.status,
      engine: r.engine,
      evidenceTier: r.evidence_tier ?? null,
      interpretationScope: r.interpretation_scope ?? null,
      confidence: r.confidence,
      material: r.probable_lithology,
      alternatives: r.alternative_lithologies,
      colocated,
      eligible,
      evidenceCount: r.evidence.length,
      v2Diagnostic: resolveNationalDistanceFreeV2(r.evidence, depthM),
      materialEvidence: assessNationalMaterialEvidence(r.evidence, depthM)
    };
  });

  // One multi-source assessment per target; never used to bypass the depth engine.
  const unifiedGeology = await assessNationalUnifiedGeology(
    { latitude: lat, longitude: lng },
    resolveNationalDepthLithology({ latitude: lat, longitude: lng, depthM: 20 }).evidence,
    { includeGlim: input.includeGlim === true, maxBoreholes: 5 }
  );

  return NextResponse.json({
    unifiedGeology,
    sequenceCorrelation: assessNationalSequenceCorrelation(lat, lng, depths),
    spatialCorrelation: assessNationalSpatialCorrelation(lat, lng),
    status: "TEST_ONLY",
    coordinate: { latitude: lat, longitude: lng },
    eligibleDepthCount: results.filter(r => r.eligible).length,
    results,
    openaiCalled: false
  });
}