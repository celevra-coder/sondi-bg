import { NextResponse } from "next/server";

import {
  recordDirectAdEvent,
} from "@/lib/sondi-ad-event-tracking";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 10;

function response(status: number) {

  return new NextResponse(null, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) return response(403);

  const fetchSite =
    request.headers.get("sec-fetch-site");

  if (
    fetchSite &&
    fetchSite !== "same-origin"
  ) return response(403);

  if (
    !request.headers.get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) return response(415);

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 4096
  ) return response(413);

  let data: {
    token?: unknown;
    event?: unknown;
  };

  try {

    const raw = await request.text();

    if (Buffer.byteLength(raw, "utf8") > 4096) {
      return response(413);
    }

    data = JSON.parse(raw);

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) return response(400);

  } catch {

    return response(400);

  }

  try {

    await recordDirectAdEvent(
      data.token,
      data.event
    );

    // No public counter values or internal errors.

    return response(204);

  } catch {

    return response(503);

  }
}