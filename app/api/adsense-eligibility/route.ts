import { NextResponse } from "next/server";

import {
  getManagedAdSenseSettings,
} from "@/lib/sondi-adsense-settings";

import {
  isSondiAdvertisingEligible,
} from "@/lib/sondi-advertising-eligibility";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function result(eligible: boolean) {
  return NextResponse.json(
    { eligible },
    {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
      },
    }
  );
}

export async function GET() {

  try {

    const settings = await getManagedAdSenseSettings();

    if (!settings.enabled) {
      return result(false);
    }

    return result(
      await isSondiAdvertisingEligible()
    );

  } catch {

    return result(false);

  }
}