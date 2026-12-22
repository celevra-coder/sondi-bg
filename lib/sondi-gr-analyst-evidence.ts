
// SONDI_GR_ANALYST_EVIDENCE_V1
// Evidence adapter, not an independent analytical engine.

import type {
  GreekProviderResult
} from "./sondi-gr-provider";

export type GreekAnalystEvidence = {
  readonly country: "GR";
  readonly locale: "el";
  readonly coordinate: {
    readonly latitude: number;
    readonly longitude: number;
  };
  readonly evidence_scope: "REGIONAL_RESEARCH";
  readonly directLocationContext: Record<string, unknown>;
  readonly nearbyReferenceRecords:
    readonly Record<string, unknown>[];
  readonly providerEvidence: GreekProviderResult;
  readonly verifiedDepthObservationsInSearchArea:
    readonly [];
  readonly restrictions: {
    readonly depth_prediction_authorized: false;
    readonly surface_geology_proves_depth_lithology: false;
    readonly drilling_depth_proves_water_strike: false;
    readonly nearby_temperature_proves_local_temperature: false;
    readonly public_reuse_verified: false;
  };
};

export function buildGreekAnalystEvidence(
  latitude: number,
  longitude: number,
  data: GreekProviderResult
): GreekAnalystEvidence {

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < 32 || latitude > 44 ||
    longitude < 18 || longitude > 31
  ) {
    throw new Error("GR_ANALYST_INVALID_COORDINATE");
  }

  if (
    data.status !== "OK" ||
    data.country !== "GR" ||
    data.analysis_performed !== false
  ) {
    throw new Error("GR_ANALYST_INVALID_PROVIDER");
  }

  if (
    !data.direct_context ||
    typeof data.direct_context !== "object" ||
    Array.isArray(data.direct_context)
  ) {
    throw new Error("GR_ANALYST_DIRECT_CONTEXT_REQUIRED");
  }

  if (
    !Array.isArray(data.references) ||
    data.reference_count !== data.references.length
  ) {
    throw new Error("GR_ANALYST_REFERENCE_COUNT_MISMATCH");
  }


  // SONDI_GR_COORDINATE_BINDING_V1

  const location = data.location as
    Record<string, unknown> | null | undefined;

  if (
    !location ||
    typeof location !== "object" ||
    Array.isArray(location)
  ) {
    throw new Error("GR_ANALYST_LOCATION_REQUIRED");
  }

  if (
    location.country !== "GR" ||
    location.country_status !== "INSIDE_MAPPED_GR" ||
    location.nearest_country_assigned !== false
  ) {
    throw new Error("GR_ANALYST_LOCATION_COUNTRY_MISMATCH");
  }

  if (
    location.latitude !== latitude ||
    location.longitude !== longitude
  ) {
    throw new Error("GR_ANALYST_COORDINATE_MISMATCH");
  }

  const x = location.x_epsg2100;
  const y = location.y_epsg2100;

  if (
    typeof x !== "number" ||
    typeof y !== "number" ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    throw new Error("GR_ANALYST_PROJECTED_COORDINATE_REQUIRED");
  }

  const query = data.query_parameters as
    Record<string, unknown> | null | undefined;

  if (!query || typeof query !== "object") {
    throw new Error("GR_ANALYST_QUERY_PARAMETERS_REQUIRED");
  }

  const radius = query.radius_m;

  if (
    typeof radius !== "number" ||
    !Number.isFinite(radius) ||
    radius < 0 ||
    radius > 200000
  ) {
    throw new Error("GR_ANALYST_INVALID_RADIUS");
  }

  for (const reference of data.references) {

    const rx = reference.x_epsg2100;
    const ry = reference.y_epsg2100;
    const reported = reference.distance_m;

    if (
      typeof rx !== "number" ||
      typeof ry !== "number" ||
      typeof reported !== "number" ||
      !Number.isFinite(rx) ||
      !Number.isFinite(ry) ||
      !Number.isFinite(reported) ||
      reported < 0
    ) {
      throw new Error("GR_ANALYST_REFERENCE_DISTANCE_INVALID");
    }

    const calculated = Math.hypot(rx - x, ry - y);

    // Numeric tolerance only; not a geological uncertainty.
    const tolerance = 0.1;

    if (Math.abs(calculated - reported) > tolerance) {
      throw new Error("GR_ANALYST_REFERENCE_DISTANCE_MISMATCH");
    }

    if (calculated > radius + tolerance) {
      throw new Error("GR_ANALYST_REFERENCE_OUTSIDE_RADIUS");
    }
  }

  const seen = new Set<string>();

  for (const reference of data.references) {

    if (
      reference.country !== "GR" ||
      typeof reference.reference_id !== "string" ||
      !reference.reference_id.startsWith("GR:")
    ) {
      throw new Error("GR_ANALYST_FOREIGN_REFERENCE");
    }

    if (seen.has(reference.reference_id)) {
      throw new Error("GR_ANALYST_DUPLICATE_REFERENCE");
    }

    seen.add(reference.reference_id);

    if (
      typeof reference.latitude !== "number" ||
      typeof reference.longitude !== "number" ||
      !Number.isFinite(reference.latitude) ||
      !Number.isFinite(reference.longitude)
    ) {
      throw new Error("GR_ANALYST_REFERENCE_COORDINATE");
    }
  }

  return {
    country: "GR",
    locale: "el",
    coordinate: {
      latitude,
      longitude
    },
    evidence_scope: "REGIONAL_RESEARCH",
    directLocationContext: data.direct_context,
    nearbyReferenceRecords: data.references,
    providerEvidence: data,
    verifiedDepthObservationsInSearchArea: [],
    restrictions: {
      depth_prediction_authorized: false,
      surface_geology_proves_depth_lithology: false,
      drilling_depth_proves_water_strike: false,
      nearby_temperature_proves_local_temperature: false,
      public_reuse_verified: false
    }
  };
}
