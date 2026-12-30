import "server-only";

import fs from "node:fs";
import path from "node:path";

import {
  getMineralWaterProfile,
} from "./mineral-water-profile";

import {
  getMineralLegalDeposits,
} from "./mineral-water-legal";

type Obj = Record<string, unknown>;

export type PublicMineralSource = {
  title: string;
  url: string | null;
  date: string | null;
};

export type PublicMineralFact = {
  key: string;
  label: string;
  value: string;
  unit: string | null;
};

export type PublicMineralSection = {
  title: string;
  origin: string;
  facts: PublicMineralFact[];
  sources: PublicMineralSource[];
};

export type PublicMineralFacility = {
  id: string;
  name: string;
  type: string | null;
  settlement: string | null;
  municipality: string | null;
  depositName: string | null;
  depthM: number | null;
  temperatureC: number | null;
  latitude: number | null;
  longitude: number | null;
  coordinateStatus: string | null;
  registryNumber: string | null;
  hasPassport: boolean;
  sections: PublicMineralSection[];
  sources: PublicMineralSource[];
};

export type PublicMineralDeposit = {
  id: string;
  slug: string;
  name: string;
  officialNumber: number | null;
  aliases: string[];
  municipalities: string[];
  districts: string[];
  ownershipStatus: string | null;
  managementStatus: string | null;
  managingAuthority: string | null;
  delegatedMunicipality: string | null;
  verifiedOn: string | null;
  managementCaveat: string | null;
  facilities: PublicMineralFacility[];
  unresolvedFacilityIds: string[];
  sources: PublicMineralSource[];
};

function object(value: unknown): Obj {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? value as Obj
    : {};
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown): string | null {
  if (
    typeof value !== "string" &&
    typeof value !== "number"
  ) return null;

  const result = String(value).trim();

  return result && !/^\?+$/.test(result)
    ? result
    : null;
}

function number(value: unknown): number | null {
  const raw = text(value);

  if (raw === null) return null;

  const result = Number(raw.replace(",", "."));

  return Number.isFinite(result) ? result : null;
}

function strings(value: unknown): string[] {
  return array(value)
    .map(text)
    .filter((v): v is string => v !== null);
}


/* SONDI_MINERAL_STATIC_FILE_TRACING_V1 */
function read(relative: string): Obj {
    let content: string;

    if (relative === "data/mineral-water/mineral_water_master.json") {
        content = fs.readFileSync(
            path.join(process.cwd(), "data", "mineral-water",
                "mineral_water_master.json"), "utf8"
        );
    } else if (relative === "public/geology-map/data/mineral_technical_passports.json") {
        content = fs.readFileSync(
            path.join(process.cwd(), "public", "geology-map",
                "data", "mineral_technical_passports.json"), "utf8"
        );
    } else {
        throw new Error("UNEXPECTED_MINERAL_DATA_SOURCE");
    }

    return object(JSON.parse(content.replace(/^\uFEFF/, "")));
}


function safeUrl(value: unknown): string | null {
  const raw = text(value);

  if (!raw) return null;

  try {
    const url = new URL(raw);

    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    ) ? url.href : null;

  } catch {
    return null;
  }
}

function collectSources(
  input: unknown
): PublicMineralSource[] {
  const result: PublicMineralSource[] = [];
  const seen = new Set<string>();

  function visit(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    const item = object(value);

    const title =
      text(item.title) ??
      text(item.verified_source) ??
      text(item.technical_source) ??
      text(item.source) ??
      text(item.institution) ??
      text(item.authority);

    const urls = [
      item.url,
      item.source_url,
      item.verified_source_url,
      item.technical_source_url,
      item.document_url,
      item.coordinate_source_url,
    ].map(safeUrl).filter(
      (v): v is string => v !== null
    );

    const date =
      text(item.verified_on) ??
      text(item.source_date) ??
      text(item.assessment_date) ??
      text(item.mh_balneological_assessment_date) ??
      text(item.published);

    for (const url of new Set(urls)) {
      if (seen.has(url)) continue;

      seen.add(url);

      result.push({
        title: url === safeUrl(item.coordinate_source_url)
          ? text(item.coordinate_source_document) ??
            "Документален източник на координатите"
          : title ?? "Документален източник",
        url,
        date:
          url === safeUrl(item.coordinate_source_url)
            ? text(item.coordinate_source_date)
            : date,
      });
    }

    if (!urls.length && title) {
      const key = title + "|" + (date ?? "");

      if (!seen.has(key)) {
        seen.add(key);
        result.push({ title, url: null, date });
      }
    }

    Object.values(item).forEach(child => {
      if (child && typeof child === "object") {
        visit(child);
      }
    });
  }

  visit(input);

  return result;
}

const factLabels: Record<
  string, [string, string | null]
> = {
  static_water_level_elevation_m: ["Кота на статичното водно ниво","m"],
  drawdown_m: ["Понижение на водното ниво","m"],
  allowable_drawdown_m: ["Допустимо понижение","m"],
  total_depth_m: ["Обща дълбочина","m"],
  terrain_elevation_m: ["Кота на терена","m"],
  self_flow_elevation_m: ["Кота на самоизлива","m"],
  approved_resource_l_s: ["Утвърден ресурс според документа","l/s"],
  approved_deposit_resource_l_s: ["Утвърден ресурс на находището","l/s"],
  permitted_average_discharge_l_s: ["Разрешен среден дебит според документа","l/s"],
  sample_discharge_l_s: ["Дебит при пробовземане","l/s"],
  resource_temperature_c: ["Температура при оценката на ресурса","°C"],
  carbonate_mg_l: ["Карбонати","mg/l"],
  lithium_mg_l: ["Литий","mg/l"],
  carbon_dioxide_mg_l: ["Въглероден диоксид","mg/l"],
  casing_diameter_mm: ["Диаметър на обсадната колона","mm"],
  filter_from_m: ["Начало на филтровия интервал","m"],
  filter_to_m: ["Край на филтровия интервал","m"],
  open_hole_from_m: ["Начало на необсадения интервал","m"],
  open_hole_to_m: ["Край на необсадения интервал","m"],
  soz_order: ["Заповед за санитарно-охранителна зона",null],
  depth_m: ["Дълбочина", "m"],
  well_depth_m: ["Дълбочина на сондажа", "m"],
  capture_shaft_depth_m: ["Дълбочина на каптажа", "m"],
  temperature_c: ["Регистрирана температура", "°C"],
  technical_temperature_c: ["Техническа температура", "°C"],
  sample_temperature_c: ["Температура на пробата", "°C"],
  technical_possible_discharge_l_s: [
    "Технически възможен дебит", "l/s"
  ],
  technical_flow_l_s: ["Технически дебит", "l/s"],
  historical_initial_self_flow_l_s: [
    "Исторически начален самоизлив", "l/s"
  ],
  historical_initial_temperature_c: [
    "Историческа начална температура", "°C"
  ],
  total_mineralization_mg_l: ["Обща минерализация", "mg/l"],
  ph: ["pH", null],
  fluoride_mg_l: ["Флуориди", "mg/l"],
  chloride_mg_l: ["Хлориди", "mg/l"],
  sulfate_mg_l: ["Сулфати", "mg/l"],
  bicarbonate_mg_l: ["Хидрогенкарбонати", "mg/l"],
  sodium_mg_l: ["Натрий", "mg/l"],
  calcium_mg_l: ["Калций", "mg/l"],
  magnesium_mg_l: ["Магнезий", "mg/l"],
  potassium_mg_l: ["Калий", "mg/l"],
  arsenic_mg_l: ["Арсен", "mg/l"],
  silicic_acid_mg_l: ["Силициева киселина", "mg/l"],
  hydrogen_sulfide_mg_l: ["Сероводород", "mg/l"],
  radon_222_bq_l: ["Радон-222", "Bq/l"],
  year: ["Година", null],
  construction_year: ["Година на изграждане", null],
  registry_number: ["Регистрационен номер", null],
  status: ["Състояние според източника", null],
  potable_status: ["Оценка за питейна употреба", null],
  historical_value_scope: ["Обхват на историческите данни", null],
  mh_balneological_assessment_no: [
    "Балнеологична оценка №", null
  ],
  mh_balneological_assessment_date: [
    "Дата на балнеологичната оценка", null
  ],
};


function extractFacts(input: unknown): PublicMineralFact[] {
  const facts: PublicMineralFact[] = [];
  const seen = new Set<string>();

  const historicalContexts = new Set([
    "previous_secondary_evidence",
    "historical_measurements",
    "historical_observations",
    "historical_data",
    "historical_values",
    "historical_parameters",
  ]);

  function visit(
    value: unknown,
    context: string[] = []
  ) {
    if (Array.isArray(value)) {
      value.forEach((item,index) =>
        visit(item,[...context,String(index + 1)])
      );
      return;
    }

    for (const [key,val] of Object.entries(object(value))) {
      const definition = factLabels[key];
      let display = text(val);

      // Preserve documented chemical detection/measurement limits.
      if (definition?.[1] === "mg/l" &&
          display !== null &&
          /^\d+(?:[.,]\d+)?$/.test(display)) {
        const noteKey = key.replace(/_mg_l$/, "_value_note");
        const qualified = text(object(value)[noteKey]);
        const match = qualified?.match(
          /^(<=|>=|[<>≤≥])\s*(\d+(?:[.,]\d+)?)\s*(?:mg\s*\/\s*l)?$/i
        );

        if (match &&
            Number(match[2].replace(",", ".")) ===
            Number(display.replace(",", "."))) {
          display = match[1] + match[2];
        }
      }

      if (definition && display !== null) {
        const signature =
          context.join("/") + "|" + key + "|" + display;

        if (!seen.has(signature)) {
          seen.add(signature);

          const historical = context.some(part =>
            historicalContexts.has(part) ||
            /historical|previous/i.test(part)
          );

          const label =
            historical &&
            !definition[0].startsWith("Исторически")
              ? "Исторически данни: " + definition[0]
              : definition[0];

          facts.push({
            key,
            label,
            value: display,
            unit: definition[1],
          });
        }
      }

      if (val && typeof val === "object") {
        visit(val,[...context,key]);
      }
    }
  }

  visit(input);

  return facts;
}

function makeSection(
  title: string,
  origin: string,
  data: unknown
): PublicMineralSection | null {
  const facts = extractFacts(data);

  if (!facts.length) return null;

  return {
    title,
    origin,
    facts,
    sources: collectSources(data),
  };
}

let cache: {
  facilities: PublicMineralFacility[];
  deposits: PublicMineralDeposit[];
  unlinked: PublicMineralFacility[];
} | null = null;

function load() {
  if (cache) return cache;

  const master = read(
    "data/mineral-water/mineral_water_master.json"
  );

  const passports = object(read(
    "public/geology-map/data/mineral_technical_passports.json"
  ).facilities);

  const facilities = array(master.facilities).map(value => {
    const raw = object(value);
    const id = text(raw.mineral_id);

    if (!id) throw new Error("MINERAL_ID_MISSING");

    const profile = getMineralWaterProfile(id);

    if (!profile) {
      throw new Error("MINERAL_PROFILE_MISSING: " + id);
    }

    const passport = object(passports[id]);
    const sections: PublicMineralSection[] = [];

    for (const value of array(passport.sections)) {
      const section = object(value);

      const normalized = makeSection(
        text(section.title_bg) ?? "Документални данни",
        text(section.origin) ?? "passport",
        section.data
      );

      if (normalized) sections.push(normalized);
    }

    const pro = object(raw.pro);

    if (!Object.hasOwn(passports, id)) {
      for (const [title, origin, data] of [
        ["Основни характеристики", "free", raw.free],
        ["Регистрови данни", "register", pro.existing_properties],
        ["Документални данни", "research", pro.research_enrichment],
      ] as const) {
        const section = makeSection(title, origin, data);

        if (section) sections.push(section);
      }
    }

    for (const value of array(pro.matched_existing_records)) {
      const record = object(value);

      const section = makeSection(
        "Допълнителни документални данни",
        "matched_existing_records",
        record.research_enrichment
      );

      if (section) sections.push(section);
    }

    const free = object(raw.free);
    const location = object(raw.location);

    return {
      id,
      name: profile.name,
      type: profile.facilityType,
      settlement: profile.settlement,
      municipality: profile.municipality,
      depositName: profile.deposit,
      depthM: number(free.depth_m),
      temperatureC: number(free.temperature_c),
      latitude: number(location.lat ?? location.latitude),
      longitude: number(location.lon ?? location.longitude),
      coordinateStatus:
        text(location.status) ?? profile.coordinateStatus,
      registryNumber: profile.registryNumber,
      hasPassport: Object.hasOwn(passports, id),
      sections,
      sources: collectSources([
        raw.sources,
        pro.existing_properties,
        pro.research_enrichment,
        pro.matched_existing_records,
        passport.sections,
      ]),
    } satisfies PublicMineralFacility;
  });

  const byId = new Map(
    facilities.map(item => [item.id, item])
  );

  if (byId.size !== facilities.length) {
    throw new Error("DUPLICATE_MINERAL_ID");
  }

  const linked = new Set<string>();

  const deposits = getMineralLegalDeposits().map(deposit => {
    const raw = object(deposit);
    const location = object(raw.location_context);

    const ids = [...new Set(
      deposit.facility_ids ?? []
    )];

    const members = ids.flatMap(id => {
      const facility = byId.get(id);

      if (!facility) return [];

      linked.add(id);
      return [facility];
    });

    return {
      id: deposit.deposit_id,
      slug: deposit.deposit_id.toLowerCase(),
      name: deposit.canonical_name.replace(/\s+/g, " ").trim(),
      officialNumber: deposit.official_number ?? null,
      aliases: deposit.aliases ?? [],
      municipalities: strings(location.municipalities),
      districts: strings(location.districts),
      ownershipStatus: deposit.ownership_status ?? null,
      managementStatus: deposit.management_status ?? null,
      managingAuthority: deposit.managing_authority ?? null,
      delegatedMunicipality: deposit.delegated_municipality ?? null,
      verifiedOn:
        deposit.management_verified_on ??
        text(raw.last_verified),
      managementCaveat:
        deposit.management_current_caveat ?? null,
      facilities: members,
      unresolvedFacilityIds: ids.filter(id => !byId.has(id)),
      sources: collectSources(deposit.sources),
    } satisfies PublicMineralDeposit;
  });

  cache = {
    facilities,
    deposits,
    unlinked: facilities.filter(item => !linked.has(item.id)),
  };

  return cache;
}

export function getPublicMineralRegistry() {
  return load();
}

export function getPublicMineralDeposit(slug: string) {
  return load().deposits.find(
    item => item.slug === slug
  ) ?? null;
}

export function getPublicMineralDepositSlugs() {
  return load().deposits.map(item => item.slug);
}

/* SONDI_MINERAL_INDEXABILITY_V1 */

export function isPublicMineralDepositIndexable(
    d: PublicMineralDeposit
): boolean {
    return d.unresolvedFacilityIds.length === 0 &&
        d.facilities.some(f =>
            f.sections.some(s =>
                new Set(s.facts.map(x => x.key)).size >= 3 &&
                s.sources.some(source => Boolean(source.url))
            )
        );
}

export function getIndexableMineralDepositSlugs(): string[] {
    return load().deposits
        .filter(isPublicMineralDepositIndexable)
        .map(d => d.slug);
}
