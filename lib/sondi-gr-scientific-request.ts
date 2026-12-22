

// SONDI_GR_SCIENTIFIC_REQUEST_V1

// Preparation of evidence for the existing SONDI analyst.

// No independent geological prediction algorithm.



import {

  buildGreekAnalystEvidence

} from "./sondi-gr-analyst-evidence";



import type {

  GreekProviderResult

} from "./sondi-gr-provider";



const DOMAINS = [

  "geology",

  "lithology",

  "waterbody",

  "faults",

  "karst",

  "thermal",

  "hydrochemistry",

  "coastline",

  "terrain_hydrography"

] as const;



const REFERENCE_FIELDS = [

  "reference_id",

  "runtime_id",

  "country",

  "source",

  "source_oid",

  "latitude",

  "longitude",

  "distance_m",

  "coordinate_status",

  "surveyed_mouth_confirmed",

  "point_type_raw",

  "point_category",

  "total_depth_raw",

  "depth_screening_status",

  "groundwater_level_raw",

  "static_water_level_raw",

  "dynamic_water_level_raw",

  "temperature_raw",

  "elevation_raw",

  "aquifer_raw",

  "source_geology_raw",

  "official_waterbody_code",

  "geology_500k_code",

  "geology_500k_status",

  "lithology_1m_code",

  "lithology_1m_status",

  "validated_interval_count",

  "automatic_interval_prediction_enabled",

  "public_reuse_verified",

  "intervals"

] as const;



function asRecord(value: unknown):

  Record<string, unknown> | null {



  if (

    !value ||

    typeof value !== "object" ||

    Array.isArray(value)

  ) {

    return null;

  }



  return value as Record<string, unknown>;

}



function pick(

  record: Record<string, unknown>,

  fields: readonly string[]

): Record<string, unknown> {



  const result: Record<string, unknown> = {};



  for (const field of fields) {

    if (

      Object.prototype.hasOwnProperty.call(

        record, field

      )

    ) {

      result[field] = record[field];

    }

  }



  return result;

}



export function prepareGreekScientificRequest(

  latitude: number,

  longitude: number,

  data: GreekProviderResult

) {



  const evidence = buildGreekAnalystEvidence(

    latitude, longitude, data

  );



  const domainCoverage: Record<string, number> = {};



  for (const domain of DOMAINS) {

    domainCoverage[domain] = 0;

  }



  const references =

    evidence.nearbyReferenceRecords.map(reference => {



      const scientific = asRecord(

        reference.scientific_context

      );



      const domains: Record<string, unknown> = {};



      for (const domain of DOMAINS) {



        const context = scientific

          ? asRecord(scientific[domain])

          : null;



        domains[domain] = context;



        if (context !== null) {

          domainCoverage[domain]++;

        }

      }



      return {

        ...pick(reference, REFERENCE_FIELDS),

        scientific_context: domains

      };

    });



  const missingDomains = DOMAINS.filter(

    domain => domainCoverage[domain] === 0

  );




  // SONDI_GR_EXTENDED_CATALOG_V1

  const extended = asRecord(
    evidence.directLocationContext.extended_regional_evidence
  );

  const extendedReferences: Record<string, unknown>[] = [];
  const extendedIds = new Set<string>();

  if (extended !== null) {
    if (
      extended.country !== "GR" ||
      extended.scope !== "NEARBY_REGIONAL_REFERENCES" ||
      !Array.isArray(extended.records)
    ) {
      throw new Error("GR_EXTENDED_INVALID_CONTEXT");
    }

    for (const value of extended.records) {
      const row = asRecord(value);

      if (
        !row ||
        row.country !== "GR" ||
        typeof row.reference_id !== "string" ||
        !/^GR:(SAMY|G_KPS|DIPYN|EMGES|MINERAL_SPRINGS):[0-9]+$/.test(
          row.reference_id
        ) ||
        extendedIds.has(row.reference_id) ||
        typeof row.distance_m !== "number" ||
        !Number.isFinite(row.distance_m) ||
        row.distance_m < 0 ||
        row.distance_m > 50000 ||
        typeof row.latitude !== "number" ||
        typeof row.longitude !== "number" ||
        !Number.isFinite(row.latitude) ||
        !Number.isFinite(row.longitude) ||
        row.latitude < 32 || row.latitude > 44 ||
        row.longitude < 18 || row.longitude > 31 ||
        !Array.isArray(row.verified_water_intervals) ||
        row.verified_water_intervals.length !== 0
      ) {
        throw new Error("GR_EXTENDED_INVALID_REFERENCE");
      }

      extendedIds.add(row.reference_id);
      extendedReferences.push(row);
    }

    if (
      extended.unique_reference_count !==
      extendedReferences.length
    ) {
      throw new Error("GR_EXTENDED_COUNT_MISMATCH");
    }
  }

  const request = {

    schema_version: "SONDI_GR_SCIENTIFIC_REQUEST_V1",

    country: "GR" as const,

    locale: "el" as const,

    mode: "REGIONAL" as const,

    coordinate: evidence.coordinate,



    location: data.location,

    query_parameters: data.query_parameters,



    directLocationContext:

      evidence.directLocationContext,



    nearbyReferenceRecords: references,

    extendedRegionalReferences: extendedReferences,
    extendedRegionalGroups: extended?.groups ?? null,



    evidenceCoverage: {

      requested_domains: [...DOMAINS],

      domain_reference_counts: domainCoverage,

      missing_domains: missingDomains,

      reference_count: references.length,
      extended_reference_count: extendedReferences.length

    },



    verifiedDepthObservationsInSearchArea: [],



    providerPolicy: data.evidence_policy,

    providerWarnings: data.warnings,



    restrictions: evidence.restrictions,



    interpretationPolicy: [

      "Use only evidence supplied for Greece.",

      "Do not substitute Bulgarian regional evidence.",

      "Separate direct location evidence from nearby observations.",

      "Surface geology does not establish lithology at depth.",

      "Total drilling depth is not a water strike depth.",

      "Nearby measured temperatures are not local predictions.",

      "Do not infer missing measurement units.",

      "Do not interpret string False as boolean true.",

      "Do not infer hydraulic continuity from proximity alone.",

      "Missing observations are not negative observations.",

      "Do not invent observed vertical intervals or source identifiers. Conditional geological interpretations must be supported by documented vertical evidence.",

      "Extended regional references are nearby observations.",
      "Read extended reference metadata before interpreting its detailed records.",
      "Lithological intervals describe rock units, not automatically water-bearing intervals.",
      "Distinguish geothermal borehole temperatures from spring outlet temperatures.",
      "Preserve the original meaning of hydrogeological source text.",
      "Use concise evidence-specific uncertainty rather than repeated warnings.",
      
"Inspect depth_evidence for source-reviewed water observations and thermal references.",
"One applicable documented vertical reference can support a conditional depth interpretation.",
"Assess geological applicability before selecting the analysis type.",
"Legacy REGIONAL request mode does not require REGIONAL output.",
"Distinguish documented lithology from documented water-bearing intervals.",

      "Integrate geology, lithology, faults, terrain, hydrography and aquifer evidence into a detailed site-centered interpretation."

    ]

  };



  return request;

}



export type GreekScientificRequest =

  ReturnType<typeof prepareGreekScientificRequest>;

