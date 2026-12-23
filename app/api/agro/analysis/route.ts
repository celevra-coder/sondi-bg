import { validAgroReference } from "@/lib/agro/parcel-reference";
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

  const section =
    request.nextUrl.searchParams.get("section") ?? "";

  if (!validAgroReference(cadnum)) {
    return reply({status:"INVALID_CADNUM"},400);
  }

  if (!["soil","terrain","historical_climate","seasonal_climate","vegetation","water_resources","operational","terrain_3d","agroclimate_profiles"].includes(section)) {
    return reply({status:"INVALID_SECTION"},400);
  }

  const production = agroProductionEnabled();

  if (process.env.NODE_ENV !== "development" && !production) {
    return reply({status:"SERVICE_UNAVAILABLE"},503);
  }

  if (production && !(await agroUserAuthorized())) {
    return reply({status:"AUTH_REQUIRED"},401);
  }

  try {
    const url = new URL(
      "/v1/analysis",
      "http://127.0.0.1:8766"
    );

    url.searchParams.set("cadnum",cadnum);
    url.searchParams.set("section",section);

    const response = production
      ? await agroBackendFetch("analysis", url.searchParams)
      : await fetch(url,{
      cache:"no-store",
      signal:AbortSignal.timeout(section==="operational"?210000:120000),
    });

    if (!response.ok) {
      return reply(
        {status:"ANALYSIS_UNAVAILABLE"},
        response.status === 404 ? 404 : 503
      );
    }

    const data = await response.json();

    if (
      data.cadnum !== cadnum ||
      data.section !== section ||
      data.status !== "ANALYSIS_READY"
    ) {
      return reply({status:"INVALID_SOURCE_DATA"},502);
    }

    return reply(data);

  } catch {
    return reply({status:"ANALYSIS_UNAVAILABLE"},503);
  }
}
