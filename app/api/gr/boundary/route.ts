import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    const kind = request.nextUrl.searchParams.get("kind");

    const filename =
        kind === "country"
            ? "gr-country-display.geojson"
            : kind === "mask"
                ? "gr-country-display-mask.geojson"
                : null;

    if (!filename) {
        return NextResponse.json(
            { error: "INVALID_BOUNDARY_KIND" },
            { status: 400 }
        );
    }

    try {
        const data = await readFile(
            join(
                process.cwd(),
                "public/geology-map",
                filename
            ),
            "utf8"
        );

        return new Response(data, {
            headers: {
                "Content-Type": "application/geo+json",
                "Cache-Control": "no-store"
            }
        });
    } catch (error) {
        console.error("SONDI_GR_BOUNDARY_API", error);

        return NextResponse.json(
            { error: "GR_BOUNDARY_UNAVAILABLE" },
            { status: 503 }
        );
    }
}