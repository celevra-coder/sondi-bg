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
    const data = await getProvider().query({
      country: "GR",
      latitude,
      longitude,
      radius_m: 10000,
      limit: 30
    });

    return NextResponse.json(data, { headers });
  } catch {
    return NextResponse.json(
      { error: "GR_PROVIDER_UNAVAILABLE" },
      { status: 503, headers }
    );
  }
}
