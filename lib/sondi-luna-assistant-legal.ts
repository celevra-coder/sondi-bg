import "server-only";

import {
  searchMineralLegalDeposits,
  getMineralLegalDepositById,
  getMineralLegalDepositDetail
} from "./mineral-water-legal";

import {
  resolveMineralFacilityLegalContext
} from "./mineral-facility-legal-context";

import {
  resolveGroundwaterBodiesAtPoint
} from "./gwb-spatial-resolver";

import fs from "node:fs";
import path from "node:path";

type LegalMarker = {
  kind: string;
  number: string;
  offset: number;
};

type LegalUnit = LegalMarker & {
  page: number;
  occurrence: number;
};

type LegalDocument = {
  effective_date_exceptions?: Array<{
    paragraph: string;
    effective_date: string;
  }>;
  related_sources?: Array<{
    relation: string;
    source_id: string;
  }>;
  amendment_chain_status?: string;
  document_kind?: string;
  effective_date?: string;
  amendment_target?: Record<string, unknown>;
  source_id: string;
  source_sha256: string;
  version_date: string;
  currency_status: string;
  original_url: string;
  page_count: number;
  runtime_approved: boolean;
  units: LegalUnit[];
};

type LegalPage = {
  source_id: string;
  source_sha256: string;
  version_date: string;
  currency_status: string;
  page: number;
  text: string;
  markers: LegalMarker[];
  runtime_approved: boolean;
};

type LegalIndex = {
  documents: LegalDocument[];
  pages: LegalPage[];
};

let cache: LegalIndex | null = null;

const TITLES: Record<string, string> = {
  "BG-RENEWABLE-ENERGY-AMENDMENT-AUGUST-2026": "\u0417\u0430\u043a\u043e\u043d - \u0417\u0415\u0412\u0418 - \u0414\u0412 70/2026",
  "BG-RENEWABLE-ENERGY-AMENDMENT-2026": "\u0417\u0430\u043a\u043e\u043d - \u0417\u0415\u0412\u0418 - \u0414\u0412 104/2026",
  "BG-WELL-REGISTRATION-AMENDMENT-2020": "\u0417\u0430\u043a\u043e\u043d - \u0417\u041e\u041e\u0421 - \u0414\u0412 102/2020",
  "BG-WELL-REGISTRATION-BASE-2018": "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u043d\u0430 \u0417\u041e\u041e\u0421 - \u0414\u0412 98/2018",
  "BG-WELL-REGISTRATION-AMENDMENT-2022": "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u043d\u0430 \u0417\u041e\u041e\u0421 - \u0414\u0412 96/2022",
  "BG-WELL-REGISTRATION-MOEW-GUIDANCE": "\u041c\u041e\u0421\u0412 - \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044f \u043d\u0430 \u043a\u043b\u0430\u0434\u0435\u043d\u0446\u0438",
  "BG-RENEWABLE-ENERGY-ACT": "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u0435\u043d\u0435\u0440\u0433\u0438\u044f\u0442\u0430 \u043e\u0442 \u0432\u044a\u0437\u043e\u0431\u043d\u043e\u0432\u044f\u0435\u043c\u0438 \u0438\u0437\u0442\u043e\u0447\u043d\u0438\u0446\u0438",
  "BG-UNDERGROUND-RESOURCES-ACT": "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0431\u043e\u0433\u0430\u0442\u0441\u0442\u0432\u0430",
  "BG-WELL-REGISTRATION-AMENDMENT-2025": "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u0438\u0437\u043c\u0435\u043d\u0435\u043d\u0438\u0435 \u043d\u0430 \u0417\u041e\u041e\u0421 - \u0414\u0412 104/2025",
  "BG-WATER-ACT":
    "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u0432\u043e\u0434\u0438\u0442\u0435",
  "BG-GROUNDWATER-ORDINANCE-1":
    "\u041d\u0430\u0440\u0435\u0434\u0431\u0430 \u2116 1 \u2014 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438",
  "BG-SANITARY-ZONES-ORDINANCE-3":
    "\u041d\u0430\u0440\u0435\u0434\u0431\u0430 \u2116 3 \u2014 \u0421\u041e\u0417",
  "BG-DRINKING-WATER-ORDINANCE-9":
    "\u041d\u0430\u0440\u0435\u0434\u0431\u0430 \u2116 9 \u2014 \u043f\u0438\u0442\u0435\u0439\u043d\u0430 \u0432\u043e\u0434\u0430",
  "BG-IRRIGATION-WATER-ORDINANCE-18":
    "\u041d\u0430\u0440\u0435\u0434\u0431\u0430 \u2116 18 \u2014 \u043d\u0430\u043f\u043e\u044f\u0432\u0430\u043d\u0435",
  "BG-MINERAL-WATER-CONCESSIONS":
    "\u041d\u0430\u0440\u0435\u0434\u0431\u0430 \u0437\u0430 \u043a\u043e\u043d\u0446\u0435\u0441\u0438\u0438\u0442\u0435 \u0437\u0430 \u043c\u0438\u043d\u0435\u0440\u0430\u043b\u043d\u0430 \u0432\u043e\u0434\u0430",
  "BG-WATER-FEE-SCHEDULE":
    "\u0422\u0430\u0440\u0438\u0444\u0430 \u0437\u0430 \u0432\u043e\u0434\u043e\u0432\u0437\u0435\u043c\u0430\u043d\u0435",
  "BG-TERRITORIAL-PLANNING-ACT":
    "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u0443\u0441\u0442\u0440\u043e\u0439\u0441\u0442\u0432\u043e \u043d\u0430 \u0442\u0435\u0440\u0438\u0442\u043e\u0440\u0438\u044f\u0442\u0430",
  "BG-CONCESSIONS-ACT":
    "\u0417\u0430\u043a\u043e\u043d \u0437\u0430 \u043a\u043e\u043d\u0446\u0435\u0441\u0438\u0438\u0442\u0435",
  "BG-MOEW-ADMINISTRATIVE-FEES":
    "\u0422\u0430\u0440\u0438\u0444\u0430 \u0437\u0430 \u0430\u0434\u043c\u0438\u043d\u0438\u0441\u0442\u0440\u0430\u0442\u0438\u0432\u043d\u0438 \u0443\u0441\u043b\u0443\u0433\u0438 \u043d\u0430 \u041c\u041e\u0421\u0412"
};

function getIndex(): LegalIndex {

  if (cache) return cache;

  const file = path.join(
    process.cwd(),
    "data",
    "legal",
    "normative_index.json"
  );

  const content = fs.readFileSync(
    file,
    "utf8"
  ).replace(/^\uFEFF/, "");

  cache = JSON.parse(content) as LegalIndex;

  return cache;
}

function normalize(value: unknown): string {

  return String(value ?? "")
    .normalize("NFC")
    .toLocaleLowerCase("bg-BG")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function pageNumber(value: unknown): number {

  const result = Number(value);

  return Number.isFinite(result)
    ? Math.max(0, Math.min(10000, Math.floor(result)))
    : 0;
}

function metadata(document: LegalDocument) {

  return {
    source_id: document.source_id,
    title: TITLES[document.source_id]
      || document.source_id,
    version_date: document.version_date,
    related_sources: document.related_sources ?? [],
    amendment_chain_status: document.amendment_chain_status ?? null,
    document_kind: document.document_kind || "CONSOLIDATED_TEXT",
    effective_date: document.effective_date ?? null,
    effective_date_exceptions: document.effective_date_exceptions ?? [],
    amendment_target: document.amendment_target ?? null,
    source_sha256: document.source_sha256,
    currency_status: document.currency_status,
    runtime_approved: document.runtime_approved,
    original_url: document.original_url,
    page_count: document.page_count,
    evidence_use: document.runtime_approved
      ? "APPROVED_NORMATIVE_EVIDENCE"
      : "VERSION_LIMITED_RESEARCH_ONLY",
    current_effect_verified:
      document.runtime_approved === true
  };
}

export function searchLunaLegal(
  args: {
    query: string;
    source_id?: string | null;
    page?: number | null;
  }
) {

  const index = getIndex();

  const tokens = [...new Set(
    normalize(args.query)
      .split(" ")
      .filter(word => word.length >= 3)
  )].slice(0, 12);

  if (!tokens.length) {
    return {
      error: "LEGAL_QUERY_TOO_SHORT"
    };
  }

  const documents = new Map(
    index.documents.map(
      item => [item.source_id, item]
    )
  );

  const matches = index.pages
    .filter(item =>
      !args.source_id ||
      item.source_id === args.source_id
    )
    .map(item => {

      const text = normalize(item.text);

      const score = tokens.reduce(
        (sum, token) =>
          sum + (text.includes(token) ? 1 : 0),
        0
      );

      return { item, score };
    })
    .filter(item => item.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      a.item.page - b.item.page
    );

  const page = pageNumber(args.page);
  const size = 8;
  const offset = page * size;

  return {
    query: args.query,
    total_matches: matches.length,
    page,
    has_more: offset + size < matches.length,
    results: matches
      .slice(offset, offset + size)
      .map(({ item, score }) => {

        const document = documents.get(
          item.source_id
        )!;

        const lower = item.text
          .toLocaleLowerCase("bg-BG");

        const positions = tokens
          .map(token => lower.indexOf(token))
          .filter(position => position >= 0);

        const start = positions.length
          ? Math.max(
              0,
              Math.min(...positions) - 350
            )
          : 0;

        return {
          ...metadata(document),
          original_page: item.page,
          score,
          markers: item.markers,
          excerpt: item.text.slice(
            start,
            start + 1400
          )
        };
      }),
    note:
      "Search results are excerpts. Read original pages " +
      "before interpreting a provision."
  };
}

export function readLunaLegalArticle(
  args: {
    source_id: string;
    number: string;
    kind?: string | null;
    occurrence?: number | null;
    page?: number | null;
  }
) {

  const index = getIndex();

  const document = index.documents.find(
    item => item.source_id === args.source_id
  );

  if (!document) {
    return { error: "LEGAL_SOURCE_NOT_FOUND" };
  }

  const number = normalize(args.number)
    .replace(/\s/g, "");

  const kind = (
    args.kind || "ARTICLE"
  ).toUpperCase();

  const matches = document.units.filter(
    unit =>
      unit.kind === kind &&
      unit.number.toLowerCase() === number
  );

  if (!matches.length) {
    return {
      ...metadata(document),
      error: "LEGAL_MARKER_NOT_FOUND"
    };
  }

  if (
    matches.length > 1 &&
    args.occurrence == null
  ) {
    return {
      ...metadata(document),
      ambiguous: true,
      occurrences: matches
    };
  }

  const selected = matches.find(
    item => item.occurrence === (
      args.occurrence ?? 1
    )
  );

  if (!selected) {
    return {
      error: "LEGAL_OCCURRENCE_NOT_FOUND"
    };
  }

  const offset = pageNumber(args.page);


  const selectedPage = index.pages.find(item =>
    item.source_id === document.source_id &&
    item.source_sha256 === document.source_sha256 &&
    item.page === selected.page
  );

  if (selectedPage && selectedPage.text.length > 20000) {

    const start = selected.offset + offset * 8000;

    const fragment = selectedPage.text.slice(
      start,
      start + 8000
    );

    return {
      ...metadata(document),
      requested_marker: selected,
      page: offset,
      pages: [{
        original_page: selectedPage.page,
        text: fragment,
        text_offset: start,
        content_format: "ORIGINAL_TEXT_FRAGMENT"
      }],
      has_more:
        start + 8000 < selectedPage.text.length,
      note:
        "Large HTML document. Read further fragments " +
        "when the relevant provision continues."
    };
  }

  const firstPage = selected.page + offset * 3;


  const pages = index.pages
    .filter(item =>
      item.source_id === document.source_id &&
      item.source_sha256 === document.source_sha256 &&
      item.page >= firstPage &&
      item.page < firstPage + 3
    )
    .sort((a, b) => a.page - b.page)
    .map(item => ({
      original_page: item.page,
      text: item.text,
      markers: item.markers
    }));

  return {
    ...metadata(document),
    requested_marker: selected,
    page: offset,
    pages,
    has_more:
      firstPage + 2 < document.page_count,
    note:
      "Full source pages are preserved. " +
      "Markers are automatically extracted. " +
      "Check the complete provision, exceptions, " +
      "amendments and transitional clauses."
  };
}

export function findLunaLegalDocuments(
  args: {
    source_id?: string | null;
    query?: string | null;
  }
) {

  const index = getIndex();

  const query = normalize(args.query);

  const results = index.documents
    .filter(document =>
      !args.source_id ||
      document.source_id === args.source_id
    )
    .filter(document => {

      if (!query) return true;

      return normalize(
        (TITLES[document.source_id] || "") +
        " " + document.source_id
      ).includes(query);
    })
    .map(document => ({
      ...metadata(document),
      url: document.original_url,
      related_title:
        TITLES[document.source_id] ||
        document.source_id,
      hostname:
        new URL(document.original_url).hostname,
      format:
        /\.pdf(?:$|\?)/i.test(
          document.original_url
        ) ? "pdf" : "web",
      availability:
        "CATALOGUED_NOT_LIVE_CHECKED"
    }));

  return {
    total_matches: results.length,
    records: results
  };
}

// LUNA_LEGAL_REGISTRY_V1

const LEGAL_BASINS: Record<
  string,
  {
    name: string;
    website: string;
    forms_url: string;
    register_url: string | null;
  }
> = {
  BG1: {
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u2014 \u0414\u0443\u043d\u0430\u0432\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d",
    website: "https://www.bd-dunav.bg/",
    forms_url:
      "https://www.bd-dunav.bg/content/razreshitelen-rejim/registraciia-na-vodovzemni-saorajeniia/",
    register_url: null
  },
  BG2: {
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u2014 \u0427\u0435\u0440\u043d\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d",
    website: "https://www.bsbd.bg/",
    forms_url:
      "https://www.bsbd.bg/bg/formulqri.html",
    register_url:
      "https://www.bsbd.bg/bg/register.html"
  },
  BG3: {
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u2014 \u0418\u0437\u0442\u043e\u0447\u043d\u043e\u0431\u0435\u043b\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d",
    website: "https://earbd.bg/",
    forms_url:
      "https://earbd.bg/indexdetails.php?menu_id=285",
    register_url:
      "https://earbd.bg/Vodovzemni_syorzheniya-p2452"
  },
  BG4: {
    name: "\u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u2014 \u0417\u0430\u043f\u0430\u0434\u043d\u043e\u0431\u0435\u043b\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d",
    website: "https://wabd.bg/",
    forms_url:
      "https://wabd.bg/",
    register_url: null
  }
};

export function searchLunaLegalDeposits(
  args: {
    query: string;
    page?: number | null;
  }
) {

  const query = String(
    args.query ?? ""
  ).trim().slice(0, 180);

  if (!query) {
    return {
      error: "LEGAL_DEPOSIT_QUERY_REQUIRED"
    };
  }

  const page = pageNumber(args.page);
  const size = 10;

  const matches = searchMineralLegalDeposits(
    query,
    130
  );

  return {
    query,
    page,
    total_matches: matches.length,
    has_more:
      (page + 1) * size < matches.length,
    results: matches.slice(
      page * size,
      (page + 1) * size
    ),
    note:
      "Deposit search results are recorded legal " +
      "identities, not proof that a proposed " +
      "borehole belongs to a deposit."
  };
}

export function readLunaLegalDeposit(
  args: {
    deposit_id: string;
  }
) {

  const id = String(
    args.deposit_id ?? ""
  ).trim().slice(0, 150);

  const raw = getMineralLegalDepositById(id);

  const detail = getMineralLegalDepositDetail(id);

  if (!raw || !detail) {

    return {
      error: "LEGAL_DEPOSIT_NOT_FOUND"
    };
  }

  return {
    deposit: detail,
    location_context:
      raw.location_context ?? null,
    approved_exploitation_resource:
      raw.approved_exploitation_resource ?? null,
    resource_order:
      raw.resource_order ?? null,
    permit_authority:
      raw.permit_authority ?? null,
    soz_status:
      raw.soz_status ?? null,
    last_verified:
      raw.last_verified ?? null,
    sources:
      raw.sources ?? [],
    section_sources:
      (raw.sections || []).map(section => ({
        section_id: section.section_id ?? null,
        name: section.name ?? null,
        sources: section.sources ?? []
      })),
    note:
      "Historical concession evidence must not " +
      "be presented as an active concession. " +
      "Eligibility under paragraph 133 does not " +
      "establish a completed municipal delegation. " +
      "Check verification dates and caveats."
  };
}

export function readLunaFacilityLegalContext(
  args: {
    facility_id: string;
  }
) {

  const id = String(
    args.facility_id ?? ""
  ).trim().slice(0, 150);

  if (!id) {
    return {
      error: "FACILITY_ID_REQUIRED"
    };
  }

  const context =
    resolveMineralFacilityLegalContext(id);

  if (!context) {
    return {
      error: "LEGAL_FACILITY_NOT_FOUND"
    };
  }

  const depositId =
    context.legal.depositId;

  const deposit = depositId
    ? getMineralLegalDepositById(depositId)
    : null;

  return {
    facility_id: context.facilityId,
    identity: context.identity,
    legal: context.legal,
    availability: context.availability,
    resolution: context.resolution,
    official_sources:
      context.officialSources,
    legal_sources:
      deposit?.sources ?? [],
    management_verified_on:
      deposit?.management_verified_on ?? null,
    management_current_caveat:
      deposit?.management_current_caveat ?? null,
    note:
      "Legal identity uses exact facility IDs. " +
      "Nearby facilities do not establish the " +
      "legal regime of a new borehole."
  };
}

export function getLunaLegalLocationContext(
  location: {
    latitude: number;
    longitude: number;
  }
) {

  const latitude = location.latitude;
  const longitude = location.longitude;

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < 40 ||
    latitude > 45 ||
    longitude < 20 ||
    longitude > 30
  ) {
    return {
      error: "INVALID_LEGAL_LOCATION"
    };
  }

  const bodies =
    resolveGroundwaterBodiesAtPoint(
      latitude,
      longitude
    );

  const basinCodes = [...new Set(
    bodies
      .map(body => body.basin)
      .filter(
        (code) =>
          typeof code === "string" &&
          Boolean(code)
      )
  )];

  return {
    coordinates: {
      latitude,
      longitude
    },
    groundwater_bodies: bodies.map(body => ({
      code: body.code,
      basin: body.basin
    })),
    basin_codes: basinCodes,
    basin_directorates:
      basinCodes.map(code => ({
        basin_code: code,
        authority:
          LEGAL_BASINS[code] || null
      })),
    authority_resolution:
      basinCodes.length === 1 &&
      Boolean(LEGAL_BASINS[basinCodes[0]])
        ? "SINGLE_RECORDED_BASIN"
        : "ADDITIONAL_CHECK_REQUIRED",
    national_forms_url:
      "https://www.moew.government.bg/bg/vodi/administrativni-uslugi/obrazci-na-zayavleniya-za-izdavane-na-razreshitelni/",
    legal_wizard_url:
      "https://www.sondi.bg/legal",
    mineral_deposit_membership:
      "NOT_ESTABLISHED_BY_THIS_TOOL",
    note:
      "The groundwater basin indicates a territorial " +
      "administrative context. Mineral-water permit " +
      "authority may depend on exact deposit, section, " +
      "ownership, delegation and purpose of use. " +
      "Form URLs are catalogued, not live checked."
  };
}