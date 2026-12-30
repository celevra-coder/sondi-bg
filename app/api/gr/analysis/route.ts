import { createClient as createSondiAuthClient } from "@/lib/supabase-server";
import { isInsideGreece } from "../../../../lib/sondi-gr-country-boundary";
import { parseGreekAnalysisFocus } from "../../../../lib/sondi-gr-analysis-pipeline";


import { NextRequest, NextResponse } from "next/server";

import OpenAI from "openai";



import {

  getSondiGreekGeologicalAnalysis

} from "../../../../lib/sondi-luna-geological-analyst";



import {

  SondiGreekProvider

} from "../../../../lib/sondi-gr-provider";



export const runtime = "nodejs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;



let active = false;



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



  return NextResponse.json({

    country: "GR",

    engine: "SONDI_SHARED_GEOLOGICAL_ANALYST",

    configured: Boolean(

      process.env.OPENAI_API_KEY &&

      (

        process.env.SONDI_CLIENT_AI_MODEL

      )

    ),

    analysis_performed: false

  });

}



export async function POST(request: NextRequest) {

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



  const origin = request.headers.get("origin");

  const host = request.headers.get("host");



  if (origin) {

    let validOrigin = false;



    try {

      const parsed = new URL(origin);



      validOrigin =
        (
          (
            process.env.SONDI_GR_ENABLED === "1" &&
            ["www.sondi.bg", "sondi.bg"].includes(parsed.hostname) &&
            parsed.protocol === "https:"
          ) ||
          (
            process.env.NODE_ENV === "development" &&
            (
              process.env.SONDI_GR_ENABLED === "1" ||
              process.env.SONDI_GR_PREVIEW === "1"
            ) &&
            ["localhost", "127.0.0.1"].includes(parsed.hostname) &&
            ["localhost", "127.0.0.1"].includes(request.nextUrl.hostname) &&
            parsed.protocol === "http:"
          )
        ) &&

        parsed.protocol === request.nextUrl.protocol &&

        parsed.host === host &&

        parsed.origin === origin;

    } catch {

      validOrigin = false;

    }



    if (!validOrigin) {

      return NextResponse.json(

        { error: "INVALID_ORIGIN" }, { status: 403 }

      );

    }

  }



  let body;



  try {

    body = await request.json();

  } catch {

    return NextResponse.json(

      { error: "INVALID_JSON" }, { status: 400 }

    );

  }



  let analysisFocus: "COLD" | "THERMAL";

    try {
      analysisFocus = parseGreekAnalysisFocus(
        body.analysis_focus
      );
    } catch {
      return NextResponse.json(
        { error: "INVALID_ANALYSIS_FOCUS" },
        { status: 400 }
      );
    }

  const latitude = body?.latitude;

  const longitude = body?.longitude;



  if (

    body?.country !== "GR" ||

    typeof latitude !== "number" ||

    typeof longitude !== "number" ||

    !Number.isFinite(latitude) ||

    !Number.isFinite(longitude) ||

    latitude < 32 || latitude > 44 ||

    longitude < 18 || longitude > 31

  ) {

    return NextResponse.json(

      { error: "INVALID_COORDINATES" }, { status: 400 }

    );

  }



  try {
    if (!isInsideGreece(latitude, longitude)) {
      return NextResponse.json(
        { error: "OUTSIDE_GREECE" },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("SONDI_GR_BOUNDARY", error);
    return NextResponse.json(
      { error: "GR_BOUNDARY_UNAVAILABLE" },
      { status: 503 }
    );
  }

  
  // SONDI_GR_REGISTERED_AI_V1
  if (process.env.SONDI_GR_ENABLED === "1") {
    try {
      const authClient = await createSondiAuthClient();
      const { data: { user }, error } =
        await authClient.auth.getUser();

      if (error || !user) {
        return NextResponse.json(
          { error: "authentication_required" },
          {
            status: 401,
            headers: { "Cache-Control": "private, no-store" }
          }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "AUTH_UNAVAILABLE" },
        { status: 503 }
      );
    }
  }

  const model = process.env.SONDI_CLIENT_AI_MODEL;



  if (!process.env.OPENAI_API_KEY || !model) {

    return NextResponse.json(

      { error: "ANALYSIS_NOT_CONFIGURED" },

      { status: 503 }

    );

  }



  if (active) {

    return NextResponse.json(

      { error: "ANALYSIS_BUSY" }, { status: 429 }

    );

  }



  active = true;



  let provider: SondiGreekProvider | undefined;



  try {

    provider = new SondiGreekProvider();



    const client = new OpenAI({

      apiKey: process.env.OPENAI_API_KEY,

      timeout: 120000,

      maxRetries: 0

    });



    const result = await getSondiGreekGeologicalAnalysis(
      {
        country: "GR",
        latitude,
        longitude,
        analysisFocus
      },

      {

        client,

        model,

        provider

      }

    );



    if (result.country !== "GR") {

      throw new Error("COUNTRY_MISMATCH");

    }



    return NextResponse.json(result, {

      headers: { "Cache-Control": "no-store" }

    });



  } catch (error) {

    console.error("SONDI_GR_ANALYSIS", error);



    return NextResponse.json(

      
{
  error: "ANALYSIS_FAILED",
  ...(process.env.SONDI_GR_PREVIEW === "1"
    ? {
        diagnostic_version: "GR_ANALYSIS_DIAGNOSTIC_V1",
        diagnostic_code:
          error instanceof Error &&
          /^(GR_|LUNA_|SONDI_)[A-Z0-9_]+$/.test(error.message)
            ? error.message
            : "UNCLASSIFIED_RUNTIME_ERROR",
        error_type:
          error instanceof Error
            ? error.name
            : "UnknownError"
      }
    : {})
}, { status: 500 }


    );



  } finally {

    try {

      if (provider) await provider.close();

    } finally {

      active = false;

    }

  }

}

