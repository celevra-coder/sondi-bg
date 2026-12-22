import { greekRemoteCompressed } from "@/lib/sondi-gr-remote-client";

import { NextRequest, NextResponse } from "next/server";




export const runtime = "nodejs";
export const dynamic = "force-dynamic";


const allowed = new Set(["registered_boreholes", "historical_boreholes", "wells", "springs", "research_profiles", "geothermal_boreholes", "geothermal_springs", "geothermal_wells", "hot_mineral_springs", "cold_mineral_springs", "monitoring_points", "unclassified_points"]);
let active = 0;

export async function GET(request: NextRequest) {
  if (
    process.env.SONDI_GR_ENABLED !== "1" &&
    (process.env.NODE_ENV !== "development" ||
    process.env.SONDI_GR_PREVIEW !== "1" ||
    !["localhost", "127.0.0.1"].includes(
      request.nextUrl.hostname
    ))
  ) {
    return NextResponse.json(
      { error: "NOT_AVAILABLE" }, { status: 404 }
    );
  }

  const p = request.nextUrl.searchParams;
  const layer = p.get("layer") || "";
  const keys = ["west", "south", "east", "north", "zoom"];

  if (
    !allowed.has(layer) ||
    keys.some(k => !p.has(k) || !p.get(k)?.trim())
  ) {
    return NextResponse.json(
      { error: "INVALID_QUERY" }, { status: 400 }
    );
  }

  const values = keys.map(k => Number(p.get(k)));
  const [w,s,e,n,z] = values;

  if (
    !values.every(Number.isFinite) ||
    w < -180 || e > 180 || w >= e ||
    s < -90 || n > 90 || s >= n ||
    !Number.isInteger(z) || z < 0 || z > 22
  ) {
    return NextResponse.json(
      { error: "INVALID_VIEWPORT" }, { status: 400 }
    );
  }

  if (active >= 4) {
    return NextResponse.json(
      { error: "BUSY" }, { status: 429 }
    );
  }

  

  active++;

  try {
    return await greekRemoteCompressed("point-layers", {
      layer,
      west: w,
      south: s,
      east: e,
      north: n,
      zoom: z
    });

  } catch {
    return NextResponse.json(
      { error: "POINT_LAYER_ERROR" }, { status: 500 }
    );
  } finally {
    active--;
  }
}
