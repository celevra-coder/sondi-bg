import { greekRemoteCompressed } from "@/lib/sondi-gr-remote-client";

import { NextRequest, NextResponse } from "next/server";




export const runtime = "nodejs";
export const dynamic = "force-dynamic";



const metrics = new Set([
  "ec","cl","na","sar","no3","so4","ca",
  "mg","b","hco3","hard","ph","coast","trend"
]);

export async function GET(request: NextRequest) {

  if (
    process.env.SONDI_GR_ENABLED !== "1" &&
    (process.env.SONDI_GR_PREVIEW !== "1" ||
    !["localhost","127.0.0.1","[::1]"].includes(
      request.nextUrl.hostname
    ))
  ) {
    return NextResponse.json(
      { error: "NOT_AVAILABLE" },
      { status: 404 }
    );
  }

  const p = request.nextUrl.searchParams;
  const id = p.get("id");

  let payload: Record<string, unknown>;

  if (id) {
    if (!/^GR:(SAMY|G_KPS|DIPYN):\d+$/.test(id)) {
      return NextResponse.json(
        {error:"INVALID_ID"},{status:400}
      );
    }

    payload = { mode: "passport", reference_id: id };

  } else {

    const metric = p.get("metric") || "ec";
    const keys = ["west","south","east","north","zoom"];

    if (
      !metrics.has(metric) ||
      keys.some(k => !p.has(k) ||
        !Number.isFinite(Number(p.get(k))))
    ) {
      return NextResponse.json(
        {error:"INVALID_QUERY"},{status:400}
      );
    }

    const values = keys.map(k => Number(p.get(k)));

    if (
      values[0] >= values[2] ||
      values[1] >= values[3] ||
      values[0] < -180 ||
      values[2] > 180 ||
      values[1] < -90 ||
      values[3] > 90
    ) {
      return NextResponse.json(
        {error:"INVALID_BOUNDS"},{status:400}
      );
    }

    const [west, south, east, north, zoom] = values;

    if (!Number.isInteger(zoom) || zoom < 0 || zoom > 22) {
      return NextResponse.json(
        { error: "INVALID_ZOOM" }, { status: 400 }
      );
    }

    payload = {
      mode: "viewport",
      metric, west, south, east, north, zoom
    };
  }

  

  try {

    return await greekRemoteCompressed("salinity", payload);

  } catch(error) {

    console.error("GR salinity provider",error);

    return NextResponse.json(
      {error:"SALINITY_PROVIDER_ERROR"},
      {status:500}
    );
  }
}
