import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import {
  resolveNationalDepthLithology,
  resolveNationalDepthSpatialComparison,
} from "@/lib/sondi-national-depth-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const secret = process.env.SONDI_AI_TEST_TOKEN || "";
  const token = request.headers.get("x-sondi-ai-test-token") || "";
  const aa = Buffer.from(secret);
  const bb = Buffer.from(token);
  if (!secret || aa.length !== bb.length || !timingSafeEqual(aa, bb)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const p = body as { latitude?: unknown; longitude?: unknown; depthM?: unknown };
  const latitude = p?.latitude;
  const longitude = p?.longitude;
  const depthM = p?.depthM;
  if (
    typeof latitude !== "number" || typeof longitude !== "number" ||
    typeof depthM !== "number" || !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) || !Number.isFinite(depthM) ||
    latitude < 41 || latitude > 45 || longitude < 22 || longitude > 29 ||
    depthM < 0 || depthM > 10000
  ) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const input = { latitude, longitude, depthM };
  try {
    const original = resolveNationalDepthLithology(input);
    const bridge = resolveNationalDepthSpatialComparison(input);
    const nationalUnchanged = JSON.stringify(original) === JSON.stringify(bridge.national);
    const s = bridge.spatial;
    return NextResponse.json({
      status: "LOCAL_READ_ONLY_BRIDGE",
      input,
      nationalUnchanged,
      national: {
        status: bridge.national.status,
        engine: bridge.national.engine,
        evidenceTier: bridge.national.evidence_tier ?? null,
        interpretationScope: bridge.national.interpretation_scope ?? null,
        probableLithology: bridge.national.probable_lithology,
      },
      spatial: s && {
        local_count: s.local_distance_group_count,
        exact_count: s.locally_mapped_exact_boreholes,
        triangle: s.enclosing_triangle,
        structural_continuity: s.structural_continuity,
        mapped_fault_inventory: s.mapped_fault_inventory,
        mapped_geology_status: s.target.mapped_status,
        pair_checks: s.pair_checks,
        descriptive_marker_m: s.descriptive_weighted_marker_m,
        site_material_approved: s.site_material_approved,
        site_depth_intervals_approved: s.site_depth_intervals_approved,
      },
      siteDepthsPromoted: bridge.site_depth_intervals_promoted,
      productionResultModified: bridge.production_result_modified,
      openaiCalled: false,
    });
  } catch (error) {
    return NextResponse.json({ error: "Spatial comparison failed", detail: String(error) }, { status: 500 });
  }
}
