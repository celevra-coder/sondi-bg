import { readFileSync } from "node:fs";
import { join } from "node:path";

type Position = number[];
type Ring = Position[];
type Polygon = Ring[];

let polygons: Polygon[] | undefined;

function insideRing(x: number, y: number, ring: Ring): boolean {
    let inside = false;

    for (let i = 0, j = ring.length - 1;
         i < ring.length; j = i++) {
        const a = ring[i];
        const b = ring[j];

        if ((a[1] > y) !== (b[1] > y) &&
            x < (b[0] - a[0]) *
            (y - a[1]) / (b[1] - a[1]) + a[0]) {
            inside = !inside;
        }
    }

    return inside;
}

export function isInsideGreece(
    lat: number,
    lng: number
): boolean {
    if (!Number.isFinite(lat) ||
        !Number.isFinite(lng)) return false;

    if (!polygons) {
        const file = join(
            process.cwd(),
            "public/geology-map/gr-country-boundary.geojson"
        );

        const geometry = JSON.parse(
            readFileSync(file, "utf8")
        ).geometry;

        if (geometry.type === "Polygon") {
            polygons = [geometry.coordinates];
        } else if (geometry.type === "MultiPolygon") {
            polygons = geometry.coordinates;
        } else {
            throw new Error("GR_BOUNDARY_INVALID");
        }
    }

    return polygons!.some(poly =>
        insideRing(lng, lat, poly[0]) &&
        !poly.slice(1).some(ring =>
            insideRing(lng, lat, ring)
        )
    );
}