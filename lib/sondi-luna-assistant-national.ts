import "server-only";

import fs from "node:fs";
import path from "node:path";

import {
  getMineralWaterAreaProfile,
  getMineralWaterProfile,
  getExactMineralFacilityRecord
} from "./mineral-water-profile";

import {
  getFaultSpatialProfile
} from "./fault-spatial-profile";

import {
  safeLunaDocumentUrl
} from "./sondi-luna-assistant-message";

type Obj = Record<string, unknown>;

type Coordinates = {
  latitude: number;
  longitude: number;
};

type SettlementRecord = {
  ekatte: string;
  name: string;
  name_en: string;
  municipality: string;
  district: string;
  slug: string;
  lat: number;
  lon: number;
};

type MineralMaster = {
  facilities: Obj[];
  regional_mineral_models?: Obj[];
  non_point_research_records?: Obj[];
};

let mineralCache: MineralMaster | null = null;
let settlementCache: SettlementRecord[] | null = null;

function readData(
  relative:
    | "data/mineral-water/mineral_water_master.json"
    | "data/settlements_master.json"
): unknown {
  const raw =
    relative === "data/mineral-water/mineral_water_master.json"
      ? fs.readFileSync(
          path.join(
            process.cwd(),
            "data",
            "mineral-water",
            "mineral_water_master.json"
          ),
          "utf8"
        )
      : fs.readFileSync(
          path.join(
            process.cwd(),
            "data",
            "settlements_master.json"
          ),
          "utf8"
        );

  return JSON.parse(raw.replace(/^\uFEFF/, ""));
}

function object(value: unknown): Obj {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? value as Obj
    : {};
}

function clean(value: unknown, limit = 200): string {
  return typeof value === "string"
    ? value.trim().slice(0, limit)
    : "";
}

function numeric(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) return null;

  if (String(value).trim() === "") return null;

  const n = Number(
    String(value).replace(",", ".")
  );

  return Number.isFinite(n) ? n : null;
}

function normalize(value: unknown): string {
  const bg =
    "\u0430\u0431\u0432\u0433\u0434\u0435\u0436\u0437\u0438\u0439\u043a\u043b\u043c\u043d\u043e\u043f\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044a\u044c\u044e\u044f";

  const latin = [
    "a","b","v","g","d","e","zh","z","i","y",
    "k","l","m","n","o","p","r","s","t","u",
    "f","h","ts","ch","sh","sht","a","","yu","ya"
  ];

  return String(value ?? "")
    .toLowerCase()
    .split("")
    .map(c => {
      const index = bg.indexOf(c);
      return index >= 0 ? latin[index] : c;
    })
    .join("")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function compact(value: unknown): string {
  return normalize(value).replace(/\s+/g, "");
}

function validCoordinates(
  latitude: unknown,
  longitude: unknown
): Coordinates | null {
  const lat = numeric(latitude);
  const lon = numeric(longitude);

  if (
    lat === null ||
    lon === null ||
    lat < 40 ||
    lat > 45 ||
    lon < 20 ||
    lon > 30
  ) return null;

  return {
    latitude: lat,
    longitude: lon
  };
}

function mineralMaster(): MineralMaster {
  if (mineralCache) return mineralCache;

  const raw = object(
    readData(
      "data/mineral-water/mineral_water_master.json"
    )
  );

  if (!Array.isArray(raw.facilities)) {
    throw new Error("INVALID_MINERAL_MASTER");
  }

  mineralCache = {
    facilities: raw.facilities.map(object),

    regional_mineral_models:
      Array.isArray(raw.regional_mineral_models)
        ? raw.regional_mineral_models.map(object)
        : [],

    non_point_research_records:
      Array.isArray(raw.non_point_research_records)
        ? raw.non_point_research_records.map(object)
        : []
  };

  return mineralCache;
}

function settlements(): SettlementRecord[] {
  if (settlementCache) return settlementCache;

  const raw = readData(
    "data/settlements_master.json"
  );

  if (!Array.isArray(raw)) {
    throw new Error("INVALID_SETTLEMENT_MASTER");
  }

  settlementCache = raw as SettlementRecord[];

  return settlementCache;
}

function distanceKm(
  a: Coordinates,
  b: Coordinates
): number {
  const rad = Math.PI / 180;

  const dLat =
    (b.latitude - a.latitude) * rad;

  const dLon =
    (b.longitude - a.longitude) * rad;

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
    Math.cos(b.latitude * rad) *
    Math.sin(dLon / 2) ** 2;

  return 6371.0088 * 2 *
    Math.asin(Math.min(1, Math.sqrt(h)));
}

function pageResult<T>(
  records: T[],
  pageValue: unknown,
  size = 10
) {
  const p = numeric(pageValue);

  const page =
    p !== null &&
    Number.isSafeInteger(p) &&
    p >= 0 &&
    p <= 10000
      ? p
      : 0;

  return {
    total_matches: records.length,
    page,
    has_more:
      (page + 1) * size < records.length,

    next_page:
      (page + 1) * size < records.length
        ? page + 1
        : null,

    records: records.slice(
      page * size,
      (page + 1) * size
    )
  };
}

function dataPage(
  value: unknown,
  pageValue: unknown
) {
  const serialized = JSON.stringify(value) ?? "null";
  const size = 12000;

  const p = numeric(pageValue);

  const page =
    p !== null &&
    Number.isSafeInteger(p) &&
    p >= 0 &&
    p <= 10000
      ? p
      : 0;

  return {
    page,
    total_pages: Math.ceil(
      serialized.length / size
    ),
    has_more:
      (page + 1) * size < serialized.length,
    next_page:
      (page + 1) * size < serialized.length
        ? page + 1
        : null,
    content_format: "JSON_TEXT_FRAGMENT",
    content: serialized.slice(
      page * size,
      (page + 1) * size
    )
  };
}

export function resolveLunaSettlement(args: Obj) {
  const query = compact(args.query);
  const region = compact(args.region);
  const municipality = compact(args.municipality);

  if (!query) {
    return {
      error: "SETTLEMENT_NAME_REQUIRED"
    };
  }

  const matches = settlements()
    .filter(item => {

      const names = [
        item.name,
        item.name_en,
        item.slug,
        item.ekatte
      ].map(compact);

      if (!names.includes(query)) return false;

      if (
        region &&
        !compact(item.district).includes(region)
      ) return false;

      if (
        municipality &&
        compact(item.municipality) !== municipality
      ) return false;

      return validCoordinates(
        item.lat,
        item.lon
      ) !== null;
    })
    .map(item => ({
      ekatte: item.ekatte,
      name: item.name,
      municipality: item.municipality,
      district: item.district,
      latitude: item.lat,
      longitude: item.lon,
      coordinate_scope: "SETTLEMENT_REFERENCE_POINT"
    }));

  return {
    query: args.query,
    ambiguous: matches.length > 1,
    ...pageResult(matches, args.page, 20),
    note:
      "Settlement reference coordinates are not property or borehole coordinates. Disambiguate identical names using municipality or district."
  };
}

function facilitySummary(record: Obj) {
  const identity = object(record.identity);
  const free = object(record.free);
  const location = object(record.location);

  const pro = object(record.pro);
  const existing = object(pro.existing_properties);

  const coordinates = validCoordinates(
    location.latitude ?? location.lat,
    location.longitude ??
      location.lon ??
      location.lng
  );

  return {
    mineral_id: clean(record.mineral_id),
    name: identity.name ?? free.name ?? null,

    facility_type:
      identity.facility_type ??
      free.facility_type ??
      null,

    settlement:
      identity.settlement ??
      free.settlement ??
      existing.settlement ??
      null,

    municipality:
      identity.municipality ??
      existing.municipality ??
      null,

    district:
      identity.district ??
      existing.district ??
      null,

    deposit:
      identity.deposit ??
      existing.deposit ??
      null,

    depth_m:
      numeric(free.depth_m) ??
      numeric(existing.depth_m),

    temperature_c:
      numeric(free.temperature_c) ??
      numeric(existing.temperature_c),

    coordinates,

    coordinate_status:
      location.status ??
      location.coordinate_status ??
      existing.coordinate_accuracy ??
      null,

    coordinate_origin:
      location.origin ?? null,

    registry_number:
      existing.registry_number ?? null
  };
}

export function searchLunaMineralWater(args: Obj) {
  const query = normalize(args.query);
  const region = normalize(args.region);

  const minTemperature =
    numeric(args.min_temperature_c);

  const maxDepth =
    numeric(args.max_depth_m);

  if (
    !query &&
    !region &&
    minTemperature === null &&
    maxDepth === null
  ) {
    return {
      error: "MINERAL_SEARCH_FILTER_REQUIRED"
    };
  }

  const matches = mineralMaster().facilities
    .map(facilitySummary)
    .filter(item => {

      const identityText = normalize([
        item.name,
        item.deposit,
        item.settlement,
        item.municipality,
        item.district,
        item.mineral_id,
        item.registry_number
      ].join(" "));

      if (
        query &&
        !query.split(" ").every(
          term => identityText.includes(term)
        )
      ) return false;

      if (
        region &&
        !normalize([
          item.district,
          item.municipality,
          item.settlement
        ].join(" ")).includes(region)
      ) return false;

      if (
        minTemperature !== null &&
        (
          item.temperature_c === null ||
          item.temperature_c < minTemperature
        )
      ) return false;

      if (
        maxDepth !== null &&
        (
          item.depth_m === null ||
          item.depth_m > maxDepth
        )
      ) return false;

      return true;
    })
    .sort((a, b) =>
      (b.temperature_c ?? -Infinity) -
      (a.temperature_c ?? -Infinity)
    );

  return {
    ...pageResult(matches, args.page, 15),

    note:
      "National mineral facility register. Missing values are unknown, not zero. Total borehole depth is not water inflow depth. Temperature filters use the available summary temperature field."
  };
}

export function getLunaMineralContext(
  args: Obj,
  location: Coordinates
) {
  const coordinates = validCoordinates(
    location.latitude,
    location.longitude
  );

  if (!coordinates) {
    return {
      error: "VALID_COORDINATES_REQUIRED"
    };
  }

  const area = getMineralWaterAreaProfile(
    coordinates.latitude,
    coordinates.longitude
  );

  const byId = new Map(
    mineralMaster().facilities.map(record => [
      clean(record.mineral_id),
      record
    ])
  );

  const nearby = area.nearbyFacilities
    .filter(item => item.distanceKm <= 25)
    .map(item => {
      const raw = byId.get(item.mineralId);

      return {
        ...item,

        coordinate_provenance:
          raw ? object(raw.location) : null,

        distanceKm:
          Math.round(item.distanceKm * 1000) / 1000
      };
    });

  return {
    coordinates,

    counts: {
      within5Km:
        nearby.filter(x => x.distanceKm <= 5).length,

      within10Km:
        nearby.filter(x => x.distanceKm <= 10).length,

      within25Km:
        nearby.length
    },

    nearest_within25Km: nearby[0] ?? null,

    nearby: pageResult(nearby, args.page, 12),

    represented_deposits:
      area.representedDeposits,

    contextual_unlocated:
      area.contextualUnlocated.slice(0, 10),

    regional_model:
      area.regionalModel
        ? {
            id:
              area.regionalModel.regional_model_id,

            identity:
              area.regionalModel.identity,

            system_framework:
              area.regionalModel.system_framework,

            documented_reference_events:
              area.regionalModel
                .documented_reference_events
                ?.slice(0, 12) ?? []
          }
        : null,

    note:
      "Distances refer to stored facility coordinates. Preserve coordinate accuracy and source provenance. Nearby thermal evidence supports geological reasoning but does not establish hydraulic continuity or exact target depths."
  };
}

export function readLunaMineralFacility(args: Obj) {
  const id = clean(args.mineral_id);

  const raw = getExactMineralFacilityRecord(id);

  if (!raw) {
    return {
      error: "MINERAL_FACILITY_NOT_FOUND"
    };
  }

  const profile = getMineralWaterProfile(id);

  return {
    summary: facilitySummary(raw),

    data: dataPage({
      existing_properties:
        profile?.existingProperties,

      research_enrichment:
        profile?.researchEnrichment,

      regional_model:
        profile?.regionalModel,

      original_record: raw
    }, args.page)
  };
}

export function getLunaFaultContext(
  args: Obj,
  location: Coordinates
) {
  const coordinates = validCoordinates(
    location.latitude,
    location.longitude
  );

  if (!coordinates) {
    return {
      error: "VALID_COORDINATES_REQUIRED"
    };
  }

  const result = getFaultSpatialProfile(
    coordinates.latitude,
    coordinates.longitude
  );

  if (!result) {
    return {
      error: "FAULT_PROFILE_UNAVAILABLE"
    };
  }

  function withoutGeometry(value: unknown) {
    if (!value) return null;

    const {
      geometry,
      ...rest
    } = object(value);

    return rest;
  }

  return {
    coordinates,

    nearest_gem_fault:
      withoutGeometry(result.nearestGem),

    nearby_gem_faults:
      result.nearbyGem
        .slice(0, 6)
        .map(withoutGeometry),

    mrrb_corridors_containing_point:
      result.mrrbAtPoint.map(withoutGeometry),

    nearby_mrrb_corridors:
      result.nearbyMrrb
        .slice(0, 6)
        .map(withoutGeometry),

    counts: result.counts,

    semantics: result.semantics,

    note:
      "GEM distances refer to mapped regional fault lines. MRRB polygons represent buffered corridors, not exact fault traces. Fault proximity alone does not establish hydraulic permeability or a geothermal connection."
  };
}

export function findLunaMineralDocuments(args: Obj) {
  const id = clean(args.mineral_id);

  const query = normalize(args.query);

  if (!id && !query) {
    return {
      error: "MINERAL_DOCUMENT_QUERY_REQUIRED"
    };
  }

  const records = mineralMaster().facilities
    .filter(raw => {
      if (id) {
        return raw.mineral_id === id;
      }

      const summary = facilitySummary(raw);

      const searchable = normalize([
        summary.name,
        summary.deposit,
        summary.settlement,
        summary.municipality,
        summary.district
      ].join(" "));

      return query.split(" ").every(
        term => searchable.includes(term)
      );
    });

  const documents = new Map<string, Obj>();

  function visit(
    value: unknown,
    recordId: string,
    title: string,
    depth = 0
  ) {
    if (depth > 20) return;

    if (Array.isArray(value)) {
      for (const item of value) {
        visit(item, recordId, title, depth + 1);
      }
      return;
    }

    if (!value || typeof value !== "object") {
      return;
    }

    const obj = object(value);

    const relatedTitle =
      clean(obj.title) ||
      clean(obj.title_bg) ||
      clean(obj.source) ||
      title;

    for (const [key, child] of Object.entries(obj)) {

      if (
        typeof child === "string" &&
        (
          /(?:^|_)url$/i.test(key) ||
          /^(sourceUrl|officialUrl|pdfUrl|documentUrl)$/i.test(key)
        )
      ) {
        const url = safeLunaDocumentUrl(child);

        if (url && !documents.has(url)) {
          documents.set(url, {
            record_id: recordId,
            related_title: relatedTitle,
            url,
            hostname: new URL(url).hostname,

            format:
              /\.pdf$/i.test(new URL(url).pathname)
                ? "pdf"
                : "web",

            source_field: key,

            availability:
              "CATALOGUED_NOT_LIVE_CHECKED"
          });
        }
      }

      visit(
        child,
        recordId,
        relatedTitle,
        depth + 1
      );
    }
  }

  for (const raw of records) {
    const summary = facilitySummary(raw);

    visit(
      raw,
      summary.mineral_id,
      clean(summary.name) || summary.mineral_id
    );
  }

  const result = pageResult(
    [...documents.values()],
    args.page,
    10
  );

  return {
    matched_facilities: records.length,
    total_documents: result.total_matches,
    page: result.page,
    has_more: result.has_more,
    next_page: result.next_page,
    documents: result.records,

    note:
      "Original source links stored in the mineral facility register. Live availability has not been checked."
  };
}