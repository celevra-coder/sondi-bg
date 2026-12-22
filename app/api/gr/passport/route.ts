import { greekRemoteCompressed } from "@/lib/sondi-gr-remote-client";

import { NextRequest, NextResponse } from "next/server";




export const runtime = "nodejs";
export const dynamic = "force-dynamic";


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

  const id = request.nextUrl.searchParams.get("id") || "";

  if (!/^GR:(SAMY|G_KPS|EMGES|DIPYN|MINERAL_SPRINGS):[0-9]+$/.test(id)) {
    return NextResponse.json(
      { error: "INVALID_REFERENCE" }, { status: 400 }
    );
  }

  if (active >= 4) {
    return NextResponse.json(
      { error: "BUSY" }, { status: 429 }
    );
  }

  

  active++;

  try {
    return await greekRemoteCompressed("passport", {
      reference_id: id
    });

  } catch {
    return NextResponse.json(
      { error: "PASSPORT_ERROR" }, { status: 500 }
    );
  } finally {
    active--;
  }
}
