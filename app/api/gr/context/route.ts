import { NextRequest, NextResponse } from "next/server";
import { SondiGreekProvider } from "@/lib/sondi-gr-provider";


export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let provider: SondiGreekProvider | undefined;

function getProvider() {
  provider ??= new SondiGreekProvider();
  return provider;
}

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "no-store" };

  if (
    process.env.SONDI_GR_ENABLED !== "1" &&
    (process.env.NODE_ENV !== "development" ||
    process.env.SONDI_GR_PREVIEW !== "1" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(
      request.nextUrl.hostname
    ))
  ) {
    return NextResponse.json(
      { error: "NOT_FOUND" },
      { status: 404, headers }
    );
  }

  const params = request.nextUrl.searchParams;
  const lat = params.get("lat");
  const lon = params.get("lon");

  if (!lat?.trim() || !lon?.trim()) {
    return NextResponse.json(
      { error: "INVALID_COORDINATES" },
      { status: 400, headers }
    );
  }

  const latitude = Number(lat);
  const longitude = Number(lon);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < 32 || latitude > 44 ||
    longitude < 18 || longitude > 31
  ) {
    return NextResponse.json(
      { error: "INVALID_COORDINATES" },
      { status: 400, headers }
    );
  }

  try {
    /* SONDI_GR_NEARBY_QUERY_V1 */
    const nearby = params.get("mode") === "nearby";

    const data = await getProvider().query({
      country: "GR",
      latitude,
      longitude,
      radius_m: 10000,
      limit: 30,
      ...(nearby ? {
        categories: ["BOREHOLE", "BOREHOLE_CANDIDATE"],
        domains: []
      } : {})
    });

    if (nearby) {
      const references = data.references
        .filter(record =>
          record.country === "GR" &&
          ["BOREHOLE", "BOREHOLE_CANDIDATE"].includes(
            String(record.point_category)
          ) &&
          typeof record.distance_m === "number" &&
          Number.isFinite(record.distance_m) &&
          record.distance_m >= 0
        )
        .sort((a, b) =>
          Number(a.distance_m) - Number(b.distance_m)
        )
        .map(record => ({
          country: record.country,
          reference_id: record.reference_id,
          source: record.source,
          point_category: record.point_category,
          latitude: record.latitude,
          longitude: record.longitude,
          distance_m: record.distance_m,
          total_depth_raw: record.total_depth_raw
        }));

      return NextResponse.json({
        status: data.status,
        country: data.country,
        radius_m: 10000,
        limit: 30,
        reference_count: references.length,
        references,
        analysis_performed: false
      }, { headers });
    }

    return NextResponse.json(data, { headers });
  } catch {
    return NextResponse.json(
      { error: "GR_PROVIDER_UNAVAILABLE" },
      { status: 503, headers }
    );
  }
}
