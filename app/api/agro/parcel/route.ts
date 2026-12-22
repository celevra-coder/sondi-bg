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
  const cadnum = (
    request.nextUrl.searchParams.get("cadnum") ?? ""
  ).trim();

  if (!/^\d{5}(?:\.\d{1,10}){2}$/.test(cadnum)) {
    return reply({ status: "INVALID_CADNUM" }, 400);
  }

  // Local integration only. Production access is not enabled.
  const production = agroProductionEnabled();

  if (process.env.NODE_ENV !== "development" && !production) {
    return reply({status:"SERVICE_UNAVAILABLE"},503);
  }

  if (production && !(await agroUserAuthorized())) {
    return reply({status:"AUTH_REQUIRED"},401);
  }

  try {
    const url = new URL(
      "/v1/parcel",
      "http://127.0.0.1:8765"
    );

    url.searchParams.set("cadnum", cadnum);

    const response = production
      ? await agroBackendFetch("parcel", url.searchParams)
      : await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return reply(
        { status: "PARCEL_UNAVAILABLE" },
        response.status === 404 ? 404 :
        response.status === 400 ? 400 : 503
      );
    }

    const data = await response.json();

    if (
      data.status !== "AVAILABLE" ||
      data.cadnum !== cadnum ||
      !Number.isFinite(data.area_m2) ||
      data.area_m2 <= 0 ||
      !["Polygon", "MultiPolygon"].includes(
        data.geometry?.type
      )
    ) {
      return reply({ status: "INVALID_SOURCE_DATA" }, 502);
    }

    return reply({
      cadnum: data.cadnum,
      area_m2: data.area_m2,
      area_dka: data.area_m2 / 1000,
      purpose: data.purpose,
      geometry: data.geometry,
      status: "AVAILABLE",
    });
  } catch {
    return reply(
      { status: "AGRO_SERVICE_UNAVAILABLE" },
      503
    );
  }
}
