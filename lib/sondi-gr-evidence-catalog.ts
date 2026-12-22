

// SONDI_GR_EVIDENCE_CATALOG_V1

// Local evidence access for the existing SONDI research cycle.

// No independent analytical algorithm.



import { createHash } from "node:crypto";



import type {

  GreekScientificRequest

} from "./sondi-gr-scientific-request";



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



export type GreekEvidenceDomain =

  typeof DOMAINS[number];



const INITIAL_REQUEST_LIMIT = 60000;



function digest(value: unknown): string {

  return createHash("sha256")

    .update(JSON.stringify(value), "utf8")

    .digest("hex");

}



function copy<T>(value: T): T {

  return JSON.parse(JSON.stringify(value)) as T;

}



export function createGreekEvidenceCatalog(

  request: GreekScientificRequest

) {



  if (

    request.country !== "GR" ||

    request.mode !== "REGIONAL" ||

    request.restrictions.depth_prediction_authorized

      !== false

  ) {

    throw new Error("GR_CATALOG_INVALID_REQUEST");

  }



  if (

    request.verifiedDepthObservationsInSearchArea

      .length !== 0

  ) {

    throw new Error("GR_CATALOG_UNVERIFIED_INTERVALS");

  }



  // Keep an isolated snapshot for this request.

  const snapshot = copy(request);



  const references = new Map<

    string,

    Record<string, unknown>

  >();



  for (

    const reference of snapshot.nearbyReferenceRecords

  ) {



    const record =

      reference as Record<string, unknown>;



    const id = record.reference_id;



    if (

      typeof id !== "string" ||

      !id.startsWith("GR:") ||

      record.country !== "GR"

    ) {

      throw new Error("GR_CATALOG_FOREIGN_REFERENCE");

    }



    if (references.has(id)) {

      throw new Error("GR_CATALOG_DUPLICATE_REFERENCE");

    }



    if (

      record.validated_interval_count !== 0 ||

      record.automatic_interval_prediction_enabled !== 0 ||

      !Array.isArray(record.intervals) ||

      record.intervals.length !== 0

    ) {

      throw new Error("GR_CATALOG_UNVERIFIED_INTERVALS");

    }



    references.set(id, record);

  }




  const extendedReferences = new Map<
    string, Record<string, unknown>
  >();

  for (const record of snapshot.extendedRegionalReferences) {
    const id = record.reference_id;

    if (
      typeof id !== "string" ||
      !id.startsWith("GR:") ||
      record.country !== "GR" ||
      extendedReferences.has(id)
    ) {
      throw new Error("GR_CATALOG_INVALID_EXTENDED_REFERENCE");
    }

    extendedReferences.set(id, record);
  }

  function listExtendedReferences() {
    return [...extendedReferences.entries()].map(
      ([id, record]) => ({
        reference_id: id,
        source: record.source,
        layer_id: record.layer_id,
        distance_m: record.distance_m,
        latitude: record.latitude,
        longitude: record.longitude,
        registered_total_depth_raw:
          record.registered_total_depth_raw,
        has_lithological_profile:
          record.lithological_profile != null,
        has_hydrogeological_text:
          Boolean(record.hydrogeological_source_text),
        evidence_scope: "NEARBY_REFERENCE"
      })
    );
  }

  const evidenceHash = digest(snapshot);




  function listReferences() {



    return [...references.entries()].map(

      ([id, record]) => {



        const scientific =

          record.scientific_context as

            Record<string, unknown> | null;



        return {

          reference_id: id,

          source: record.source,

          source_oid: record.source_oid,

          point_category: record.point_category,

          latitude: record.latitude,

          longitude: record.longitude,

          distance_m: record.distance_m,

          coordinate_status: record.coordinate_status,

          total_depth_raw: record.total_depth_raw,

          depth_screening_status:

            record.depth_screening_status,

          groundwater_level_raw:

            record.groundwater_level_raw,

          static_water_level_raw:

            record.static_water_level_raw,

          dynamic_water_level_raw:

            record.dynamic_water_level_raw,

          temperature_raw: record.temperature_raw,

          aquifer_raw: record.aquifer_raw,

          geology_500k_code: record.geology_500k_code,

          lithology_1m_code: record.lithology_1m_code,

          official_waterbody_code:

            record.official_waterbody_code,

          available_domains: DOMAINS.filter(

            domain => scientific?.[domain] != null

          ),

          verified_vertical_intervals: 0

        };

      }

    );

  }



  function readReference(id: string) {



    const record = references.get(id);
    const extended = extendedReferences.get(id);

    if (!record && !extended) {
      throw new Error("GR_CATALOG_REFERENCE_NOT_FOUND");
    }

    const {
      scientific_context,

      ...metadata

    } = record ?? {};

    return copy({
      country: "GR",
      reference_id: id,
      evidence_scope: "NEARBY_REFERENCE",
      metadata,
      extended_regional_evidence: extended ?? null
    });

  }



  function readDomain(

    id: string,

    domain: GreekEvidenceDomain

  ) {



    if (!DOMAINS.includes(domain)) {

      throw new Error("GR_CATALOG_UNKNOWN_DOMAIN");

    }



    const record = references.get(id);



    if (!record) {

      throw new Error("GR_CATALOG_REFERENCE_NOT_FOUND");

    }



    const scientific =

      record.scientific_context as

        Record<string, unknown> | null;



    const data = scientific?.[domain] ?? null;



    return copy({

      country: "GR",

      reference_id: id,

      domain,

      evidence_scope: "NEARBY_REFERENCE",

      status: data === null

        ? "NOT_AVAILABLE"

        : "AVAILABLE",

      data

    });

  }



  function readDirectContext() {



    return copy({

      country: "GR",

      coordinate: snapshot.coordinate,

      evidence_scope: "DIRECT_LOCATION_CONTEXT",

      data: snapshot.directLocationContext

    });

  }



  function initialRequest() {



    const direct = snapshot.directLocationContext;



    const initial = {

      schema_version:

        "SONDI_GR_INITIAL_RESEARCH_REQUEST_V1",



      country: "GR",

      locale: "el",

      
mode: "REGIONAL",
analysisPolicy: {
  preferred_method: "EVIDENCE_BASED_SONDI",
  regional_is_fallback: true,
  conditional_depth_interpretation_allowed: true,
  minimum_applicable_vertical_references: 1,
  independently_verified_local_prediction: false
},


      coordinate: snapshot.coordinate,

      location: snapshot.location,



      evidence_hash: evidenceHash,



      evidenceCoverage:

        snapshot.evidenceCoverage,



      directLocationContext: {

        polygon_memberships:

          direct.polygon_memberships ?? null,



        available_sections:

          Object.keys(direct),



        full_context_available: true

      },



      nearbyReferenceCatalog:
        listReferences(),

      extendedRegionalCatalog:
        listExtendedReferences(),

      extendedRegionalGroups:
        snapshot.extendedRegionalGroups,



      verifiedDepthObservationsInSearchArea: [],



      restrictions: snapshot.restrictions,



      providerWarnings: snapshot.providerWarnings,



      interpretationPolicy:

        snapshot.interpretationPolicy,



      evidenceAccess: {

        direct_context: "readDirectContext",

        reference_metadata: "readReference",

        scientific_domain: "readDomain",

        available_domains: [...DOMAINS]

      }

    };



    const serialized = JSON.stringify(initial);



    if (serialized.length > INITIAL_REQUEST_LIMIT) {

      throw new Error(

        "GR_CATALOG_INITIAL_REQUEST_TOO_LARGE"

      );

    }



    return copy(initial);

  }



  return {

    evidenceHash,

    listReferences,
    listExtendedReferences,
    readReference,

    readDomain,

    readDirectContext,

    initialRequest

  };

}

