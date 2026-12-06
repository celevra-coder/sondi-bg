import type {
  SondiExploreShowcaseData
} from "./sondi-explore-showcase-data";

type Point =
  SondiExploreShowcaseData["mapPoints"][number];

export type PackedShowcasePoints = {
  category: Point["category"];
  coordinates: number[];
}[];

export function packShowcasePoints(
  points: readonly Point[]
): PackedShowcasePoints {

  const result: PackedShowcasePoints = [];

  let current:
    PackedShowcasePoints[number] | undefined;

  for (const point of points) {

    if (
      !current ||
      current.category !== point.category
    ) {
      current = {
        category: point.category,
        coordinates: []
      };

      result.push(current);
    }

    current.coordinates.push(
      point.lat,
      point.lng
    );
  }

  return result;
}

export function unpackShowcasePoints(
  groups: PackedShowcasePoints
): Point[] {

  const points: Point[] = [];

  for (const group of groups) {

    if (group.coordinates.length % 2 !== 0) {
      throw new Error(
        "INVALID_PACKED_COORDINATES"
      );
    }

    for (
      let index = 0;
      index < group.coordinates.length;
      index += 2
    ) {

      const lat = group.coordinates[index];
      const lng = group.coordinates[index + 1];

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        throw new Error(
          "INVALID_PACKED_POINT"
        );
      }

      points.push({
        lat,
        lng,
        category: group.category
      });
    }
  }

  return points;
}