import { greekRemoteCompressed } from "@/lib/sondi-gr-remote-client";

import { NextRequest, NextResponse } from "next/server";




export const runtime = "nodejs";
export const dynamic = "force-dynamic";



const allowed = new Set(["geology", "lithology", "waterbody", "districts", "faults", "active_faults", "thermal_fields", "thermal_points", "mineral_springs", "rivers", "natural_lakes", "technical_lakes", "coastline", "boreholes", "monitoring"]);

let running = 0;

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
      { error: "NOT_FOUND" }, { status: 404, headers }
    );
  }

  const p = request.nextUrl.searchParams;
  const layer = p.get("layer") || "";
  const keys = ["west", "south", "east", "north", "zoom"];

  if (
    !allowed.has(layer) ||
    keys.some(k => !p.get(k)?.trim())
  ) {
    return NextResponse.json(
      { error: "INVALID_REQUEST" }, { status: 400, headers }
    );
  }

  const values = keys.map(k => Number(p.get(k)));
  const [w, s, e, n, z] = values;

  if (
    !values.every(Number.isFinite) ||
    w < -180 || e > 180 || w >= e ||
    s < -85 || n > 85 || s >= n ||
    !Number.isInteger(z) || z < 0 || z > 22
  ) {
    return NextResponse.json(
      { error: "INVALID_BOUNDS" }, { status: 400, headers }
    );
  }

  if (running >= 4) {
    return NextResponse.json(
      { error: "BUSY" }, { status: 429, headers }
    );
  }

  

  running++;

  try {
    return await greekRemoteCompressed("layers", {
      layer,
      west: w,
      south: s,
      east: e,
      north: n,
      zoom: z
    });
  } catch {
    return NextResponse.json(
      { error: "GIS_UNAVAILABLE" }, { status: 503, headers }
    );
  } finally {
    running--;
  }
}
