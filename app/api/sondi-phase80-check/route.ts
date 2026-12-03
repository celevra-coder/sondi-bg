import { resolveNationalDepthLithology } from "../../../lib/sondi-national-depth-engine";
import { resolveNationalCorrelation } from "../../../lib/sondi-national-correlation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const expected = process.env.SONDI_AI_TEST_TOKEN || "";
  const supplied = request.headers.get("x-sondi-ai-test-token") || "";

  if (!expected || supplied !== expected) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const points = [
    {
      name: "RAVNO_POLE_MAIN",
      lat: 42.66988,
      lon: 23.52591,
      depths: [20, 80, 100, 300]
    },
    {
      name: "RAVNO_POLE_INTERIOR",
      lat: 42.66860844,
      lon: 23.51979672,
      depths: [20, 100, 300]
    },
    {
      name: "VRATSA_PRESERVATION",
      lat: 43.21,
      lon: 23.56,
      depths: [100]
    }
  ];

  const results = points.map(point => ({
    name: point.name,
    coordinates: [point.lat, point.lon],
    depths: point.depths.map(depth => {
      const national = resolveNationalDepthLithology({
        latitude: point.lat,
        longitude: point.lon,
        depthM: depth
      });

      const correlation =
        national.engine === "VRATSA_COMPATIBLE"
          ? null
          : resolveNationalCorrelation(
              point.lat,
              point.lon,
              depth
            );

      return {
        depth_m: depth,
        engine: national.engine,
        status: national.status,
        confidence: national.confidence,
        probable_lithology: national.probable_lithology,
        interpretation_scope:
          national.interpretation_scope ?? null,
        borehole_correlation:
          correlation?.borehole_ids ?? [],
        correlation_method:
          correlation?.method ?? null,
        evidence_count: national.evidence.length
      };
    })
  }));

  return Response.json({
    phase: 80,
    results
  });
}