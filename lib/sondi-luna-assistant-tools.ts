import "server-only";

import {
  findLunaAdministrativeForms,
  getLunaMineralAdministrativeProcedure
} from "./sondi-luna-assistant-procedures";

import {
  searchLunaLegal,
  readLunaLegalArticle,
  findLunaLegalDocuments,
  searchLunaLegalDeposits,
  readLunaLegalDeposit,
  readLunaFacilityLegalContext,
  getLunaLegalLocationContext
} from "./sondi-luna-assistant-legal";

import {
  resolveLunaSettlement,
  searchLunaMineralWater,
  getLunaMineralContext,
  readLunaMineralFacility,
  getLunaFaultContext,
  findLunaMineralDocuments
} from "./sondi-luna-assistant-national";

import { findLunaAssistantDocuments } from
  "./sondi-luna-assistant-documents";

import { searchLunaNationalResearch } from
  "./sondi-luna-national-research-tools";

import { searchLunaNationalSpatialEvidence } from
  "./sondi-luna-national-spatial-index";

import { searchLunaNationalBoreholes } from
  "./sondi-luna-research-tools";

import { getNationalResearchEvidenceCatalog } from
  "./sondi-national-research-evidence";

import { getNationalBoreholeIndex } from
  "./sondi-national-borehole-index";

import { buildSondiLunaSharedContext } from
  "./sondi-luna-shared-context";

import { getSpatialProfile } from
  "./spatial-profile";

import { getGwbProfile } from
  "./gwb-profile";

import { resolveGroundwaterBodiesAtPoint } from
  "./gwb-spatial-resolver";

export type LunaAssistantLocation = {
  latitude: number;
  longitude: number;
};

type Arguments = Record<string, unknown>;

const PAGE_CHARS = 10000;
const SEARCH_PAGE_SIZE = 15;

function text(value: unknown, limit = 150): string {
  return typeof value === "string"
    ? value.trim().slice(0, limit)
    : "";
}

function pageNumber(value: unknown): number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? value
    : 0;
}

function radius(value: unknown): number {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? Math.max(0.1, Math.min(50, value))
    : 15;
}

function paginate(value: unknown, page: number) {
  const serialized = JSON.stringify(value) ?? "null";
  const totalPages = Math.ceil(
    serialized.length / PAGE_CHARS
  );

  if (page >= totalPages) {
    return {
      error: "PAGE_OUT_OF_RANGE",
      total_pages: totalPages
    };
  }

  return {
    page,
    total_pages: totalPages,
    has_more: page + 1 < totalPages,
    next_page: page + 1 < totalPages
      ? page + 1
      : null,
    content_format: "JSON_TEXT_FRAGMENT",
    content: serialized.slice(
      page * PAGE_CHARS,
      (page + 1) * PAGE_CHARS
    )
  };
}

function validLocation(
  location: LunaAssistantLocation
): boolean {
  return Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    location.latitude >= 40 &&
    location.latitude <= 45 &&
    location.longitude >= 20 &&
    location.longitude <= 30;
}

function readResearch(id: string, page: number) {
  const record =
    getNationalResearchEvidenceCatalog()
      .find(item => item.intake_id === id);

  if (!record) {
    return { error: "RESEARCH_RECORD_NOT_FOUND" };
  }

  return {
    id: record.intake_id,
    kind: record.evidence_kind,
    original_id: record.original_id,
    source_ids: record.source_ids,
    source_file: record.source_file,
    intended_use: record.intended_use,
    data: paginate(record.record, page)
  };
}

function readBorehole(id: string, page: number) {
  const matches = getNationalBoreholeIndex()
    .filter(item => item.id === id);

  if (matches.length !== 1) {
    return {
      error: "BOREHOLE_NOT_FOUND_OR_AMBIGUOUS"
    };
  }

  const hole = matches[0];
  const size = 25;
  const total = hole.intervals.length;

  return {
    id: hole.id,
    oblast: hole.oblast,
    origin: hole.origin,
    latitude: hole.latitude,
    longitude: hole.longitude,
    coordinate_status: hole.coordinate_status,
    total_intervals: total,
    page,
    has_more: (page + 1) * size < total,
    next_page: (page + 1) * size < total
      ? page + 1
      : null,
    intervals: hole.intervals
      .slice(page * size, (page + 1) * size)
      .map(interval => ({
        from_m: interval.from_m,
        to_m: interval.to_m,
        material_bg: interval.material_bg,
        stratigraphy: interval.stratigraphy,
        interval_status: interval.interval_status,
        evidence_level: interval.evidence_level,
        source_ids: interval.source_ids
      })),
    note:
      "Documented intervals refer to this borehole."
  };
}

export const LUNA_ASSISTANT_TOOL_NAMES = [
  "search_research",
  "read_research",
  "search_spatial",
  "search_boreholes",
  "read_borehole",
  "location_context",
  "water_context",
  "find_documents",
  "resolve_settlement",
  "search_mineral_water",
  "mineral_water_context",
  "read_mineral_facility",
  "fault_context",
  "find_mineral_documents",
  "search_legal",
  "read_legal_article",
  "find_legal_documents",
  "search_legal_deposits",
  "read_legal_deposit",
  "read_facility_legal_context",
  "legal_location_context",
  "find_administrative_forms",
  "mineral_administrative_procedure"
] as const;

export async function executeLunaAssistantTool(
  name: string,
  args: Arguments,
  baseLocation: LunaAssistantLocation | null,
  accessType: "single" | "subscription" | "admin" | "public_free"
): Promise<unknown> {

  const page = pageNumber(args.page);

  // Nationwide documentary searches do not require a point.
  switch (name) {
    case "search_legal":
      return searchLunaLegal({
        query: text(args.query, 300),
        source_id: text(args.source_id) || null,
        page
      });

    case "read_legal_article":
      return readLunaLegalArticle({
        source_id: text(args.source_id),
        number: text(args.number, 30),
        kind: text(args.kind, 30) || null,
        occurrence:
          typeof args.occurrence === "number" &&
          Number.isSafeInteger(args.occurrence) &&
          args.occurrence > 0
            ? args.occurrence : null,
        page
      });

    case "find_legal_documents": {
      const result = findLunaLegalDocuments({
        source_id: text(args.source_id) || null,
        query: text(args.query, 250) || null
      });

      return {
        total_matches: result.total_matches,
        documents: result.records
      };
    }

    case "search_legal_deposits":
      return searchLunaLegalDeposits({
        query: text(args.query, 180),
        page
      });

    case "read_legal_deposit":
      return paginate(
        readLunaLegalDeposit({
          deposit_id: text(args.deposit_id)
        }),
        page
      );

    case "read_facility_legal_context":
      return paginate(
        readLunaFacilityLegalContext({
          facility_id: text(args.facility_id)
        }),
        page
      );

    case "find_administrative_forms":
      return findLunaAdministrativeForms({
        basin_code: text(args.basin_code, 10),
        form_code: text(args.form_code, 20) || null
      });

    case "mineral_administrative_procedure":
      return getLunaMineralAdministrativeProcedure({
        facility_id: text(args.facility_id) || null,
        deposit_id: text(args.deposit_id) || null,
        stage: text(args.stage, 40)
      });

    case "resolve_settlement":
      return resolveLunaSettlement(args);


    case "search_mineral_water":
      return searchLunaMineralWater(args);


    case "read_mineral_facility":
      return readLunaMineralFacility(args);


    case "find_mineral_documents":
      return findLunaMineralDocuments(args);


    case "find_documents":
      return findLunaAssistantDocuments(args);


    case "search_research": {
      const result = searchLunaNationalResearch({
        query: text(args.query, 120) || undefined,
        region: text(args.region, 100) || undefined
      });

      if (!Array.isArray(result.returned_records)) {
        return result;
      }

      const records = result.returned_records;
      const offset = page * SEARCH_PAGE_SIZE;

      return {
        query: args.query ?? null,
        region: args.region ?? null,
        total_matches: records.length,
        page,
        has_more:
          offset + SEARCH_PAGE_SIZE < records.length,
        next_page:
          offset + SEARCH_PAGE_SIZE < records.length
            ? page + 1
            : null,
        records: records.slice(
          offset,
          offset + SEARCH_PAGE_SIZE
        ),
        note: result.warning
      };
    }


    case "read_research":
      return readResearch(text(args.id), page);


    case "read_borehole":
      return readBorehole(text(args.id), page);

    default:
      break;
  }

  const spatialTools = [
    "mineral_water_context",
    "fault_context",
    "search_spatial",
    "search_boreholes",
    "location_context",
    "water_context",
    "legal_location_context"
  ];

  if (!spatialTools.includes(name)) {
    return { error: "UNKNOWN_ASSISTANT_TOOL" };
  }

  let location = baseLocation;

  const explicitCoordinates =
    args.latitude != null ||
    args.longitude != null;

  if (explicitCoordinates) {

    if (
      typeof args.latitude !== "number" ||
      typeof args.longitude !== "number"
    ) {
      return {
        error: "COORDINATE_PAIR_REQUIRED"
      };
    }

    const requested = {
      latitude: args.latitude,
      longitude: args.longitude
    };

    if (!validLocation(requested)) {
      return {
        error: "INVALID_SPATIAL_COORDINATES"
      };
    }

    if (accessType === "single") {

      if (
        !baseLocation ||
        Math.abs(
          requested.latitude - baseLocation.latitude
        ) > 0.000001 ||
        Math.abs(
          requested.longitude - baseLocation.longitude
        ) > 0.000001
      ) {
        return {
          error: "SINGLE_PURCHASE_LOCATION_BOUND",
          note:
            "National research and documentary searches remain available. Spatial property tools are limited to the purchased location."
        };
      }

      // Preserve the actual purchased coordinates.
      location = baseLocation;

    } else if (
      accessType === "subscription" ||
      accessType === "admin" || accessType === "public_free"
    ) {
      location = requested;

    } else {
      return {
        error: "INVALID_ASSISTANT_ACCESS"
      };
    }
  }

  if (!location || !validLocation(location)) {
    return {
      error: "LOCATION_REQUIRED_FOR_SPATIAL_TOOL",
      note:
        "Resolve the requested settlement first or supply customer-provided coordinates. General research tools work without a location."
    };
  }

  const latitude = location.latitude;
  const longitude = location.longitude;

  switch (name) {
    case "mineral_water_context":
      return getLunaMineralContext(args, location);


    case "fault_context":
      return getLunaFaultContext(args, location);


    case "search_spatial":
      return paginate(
        searchLunaNationalSpatialEvidence({
          latitude,
          longitude,
          radius_km: radius(args.radius_km),
          region: text(args.region, 100) || undefined
        }),
        page
      );


    case "search_boreholes":
      return paginate(
        searchLunaNationalBoreholes({
          latitude,
          longitude,
          radius_km: radius(args.radius_km)
        }),
        page
      );


    case "location_context": {
      const context =
        await buildSondiLunaSharedContext(
          latitude,
          longitude
        );

      return paginate(context, page);
    }


    case "legal_location_context":
      return getLunaLegalLocationContext(location);

    case "water_context": {
      const bodies =
        resolveGroundwaterBodiesAtPoint(
          latitude,
          longitude
        );

      const profiles = bodies.map(body => ({
        code: body.code,
        profile: getGwbProfile(body.code)
      }));

      const spatial = getSpatialProfile(
        String(latitude),
        String(longitude)
      );

      return paginate({
        coordinates: location,
        groundwater_bodies: bodies,
        groundwater_profiles: profiles,
        spatial
      }, page);
    }

    default:
      return {
        error: "UNKNOWN_ASSISTANT_TOOL"
      };
  }
}
