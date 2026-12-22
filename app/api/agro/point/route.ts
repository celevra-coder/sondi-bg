import {
  agroBackendFetch,
  agroProductionEnabled,
  agroUserAuthorized,
} from "@/lib/sondi-agro-backend";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: NextRequest) {
  const x = request.nextUrl.searchParams.get("lon");
  const y = request.nextUrl.searchParams.get("lat");

  const lon = Number(x);
  const lat = Number(y);

  if (
    !x?.trim() || !y?.trim() ||
    !Number.isFinite(lon) ||
    !Number.isFinite(lat) ||
    lon < 22 || lon > 29 ||
    lat < 41 || lat > 45
  ) {
    return reply({ status: "INVALID_COORDINATES" }, 400);
  }

  const production = agroProductionEnabled();

  if (process.env.NODE_ENV !== "development" && !production) {
    return reply({status:"SERVICE_UNAVAILABLE"},503);
  }

  if (production && !(await agroUserAuthorized())) {
    return reply({status:"AUTH_REQUIRED"},401);
  }

  try {
    const url = new URL("/v1/point", "http://127.0.0.1:8765");
    url.searchParams.set("lon", String(lon));
    url.searchParams.set("lat", String(lat));

    const response = production
      ? await agroBackendFetch("point", url.searchParams)
      : await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return reply({ status: "LOOKUP_UNAVAILABLE" }, 503);
    }

    const data = await response.json();

    if (!Array.isArray(data.matches)) {
      return reply({ status: "INVALID_SOURCE_DATA" }, 502);
    }

    const matches = data.matches
      .filter((r: any) =>
        Number.isSafeInteger(r.feature_id) &&
        Number.isFinite(r.area_m2) &&
        r.area_m2 > 0 &&
        ["Polygon", "MultiPolygon"].includes(r.geometry?.type)
      )
      .map((r: any) => ({
        cadnum: "",
        feature_id: r.feature_id,
        source_identifier: r.source_identifier,
        area_m2: r.area_m2,
        area_dka: r.area_m2 / 1000,
        geometry: r.geometry,
        campaign: r.campaign,
        purpose: "Земеделска площ",
        geometry_source: "AGRICULTURAL_CAMPAIGN_2025",
        is_cadastral_parcel: false,
        status: "AVAILABLE",
      }));

    return reply({
      status: matches.length ? "AVAILABLE" : "NOT_FOUND",
      matches,
    });

  } catch {
    return reply({ status: "LOOKUP_UNAVAILABLE" }, 503);
  }
}