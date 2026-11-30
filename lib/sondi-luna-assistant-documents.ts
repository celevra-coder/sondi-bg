import "server-only";

import {
  getNationalResearchEvidenceCatalog
} from "./sondi-national-research-evidence";

type RecordObject = Record<string, unknown>;

export type LunaDocumentReference = {
  record_id: string;
  related_title: string | null;
  url: string;
  hostname: string;
  format: "pdf" | "web";
  source_field: string;
  availability: "CATALOGUED_NOT_LIVE_CHECKED";
};

const URL_FIELDS = new Set([
  "url",
  "source_url",
  "source_urls",
  "pdf_url",
  "original_url",
  "original_source_urls",
  "original_pdf_url",
  "original_online_pdf",
  "primary_pdf_url",
  "primary_document_url",
  "documentary_source_url",
  "full_text_url",
  "alternate_full_text_url",
  "view_url",
  "register_url",
  "ministry_register_url",
  "catalog_url",
  "archive_url",
  "reference_url",
  "evidence_url",
  "evidence_urls",
  "lithology_source_url",
  "municipal_publication_url",
  "original_proceedings_url",
  "url_or_path",
  "source_ids",
  "doi"
]);

function object(value: unknown): RecordObject {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value)
    ? value as RecordObject
    : {};
}

function clean(value: unknown, max = 300): string {
  return typeof value === "string"
    ? value.trim().slice(0, max)
    : "";
}

function publicUrl(value: string): URL | null {
  try {
    if (value.length > 2000) return null;

    const url = new URL(value.trim());

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      (url.port && !["80", "443"].includes(url.port))
    ) return null;

    const host = url.hostname.toLowerCase();

    if (
      !host.includes(".") ||
      host.endsWith(".") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.endsWith(".localhost") ||
      !/^[a-z0-9.-]+$/.test(host) ||
      /^[0-9.]+$/.test(host)
    ) return null;

    for (const key of url.searchParams.keys()) {
      if (
        /token|signature|secret|password|credential|api.?key|auth/i
          .test(key)
      ) return null;
    }

    return url;
  } catch {
    return null;
  }
}

function collectUrls(
  value: unknown,
  result: Map<string, {
    url: URL;
    field: string;
  }>,
  field = "",
  depth = 0
) {
  if (depth > 20 || result.size >= 100) return;

  if (Array.isArray(value)) {
    for (const item of value) {
      collectUrls(item, result, field, depth + 1);
    }
    return;
  }

  if (typeof value === "string") {
    if (!URL_FIELDS.has(field)) return;

    let candidate = value.trim();

    if (
      field === "doi" &&
      /^10\.\d{4,9}\/\S+$/i.test(candidate)
    ) {
      candidate = "https://doi.org/" + candidate;
    }

    const url = publicUrl(candidate);

    if (url && !result.has(url.href)) {
      result.set(url.href, { url, field });
    }

    return;
  }

  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      collectUrls(child, result, key, depth + 1);
    }
  }
}

function referencesFor(
  raw: unknown
): LunaDocumentReference[] {
  const entry = object(raw);
  const record = object(entry.record);
  const id = clean(entry.intake_id, 150);

  if (!id) return [];

  const source = object(record.source);

  const title =
    clean(record.source_title) ||
    clean(record.original_title) ||
    clean(record.title) ||
    clean(record.title_bg) ||
    clean(source.title) ||
    null;

  const links = new Map<string, {
    url: URL;
    field: string;
  }>();

  collectUrls(entry.source_ids, links, "source_ids");
  collectUrls(record, links);

  return [...links.values()].map(({ url, field }) => ({
    record_id: id,
    related_title: title,
    url: url.href,
    hostname: url.hostname,
    format: /\.pdf$/i.test(url.pathname)
      ? "pdf"
      : "web",
    source_field: field,
    availability: "CATALOGUED_NOT_LIVE_CHECKED"
  }));
}

export function findLunaAssistantDocuments(
  args: Record<string, unknown>
) {
  const recordId = clean(args.record_id, 150);
  const query = clean(args.query, 150);
  const page =
    typeof args.page === "number" &&
    Number.isSafeInteger(args.page) &&
    args.page >= 0 &&
    args.page <= 10000
      ? args.page
      : 0;

  if (!recordId && !query) {
    return {
      error: "DOCUMENT_SEARCH_TERM_REQUIRED"
    };
  }

  const catalog = getNationalResearchEvidenceCatalog();
  const matches = new Map<string, LunaDocumentReference>();

  const terms = query.toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  let matchedRecords = 0;

  for (const entry of catalog) {
    if (recordId && entry.intake_id !== recordId) {
      continue;
    }

    if (!recordId && terms.length) {
      const searchable = JSON.stringify(entry)
        .toLowerCase();

      if (!terms.every(term =>
        searchable.includes(term)
      )) continue;
    }

    matchedRecords++;

    for (const item of referencesFor(entry)) {
      if (!matches.has(item.url)) {
        matches.set(item.url, item);
      }
    }
  }

  const size = 10;
  const documents = [...matches.values()];

  return {
    query: query || null,
    record_id: recordId || null,
    matched_records: matchedRecords,
    total_documents: documents.length,
    page,
    has_more: (page + 1) * size < documents.length,
    next_page:
      (page + 1) * size < documents.length
        ? page + 1
        : null,
    documents: documents.slice(
      page * size,
      (page + 1) * size
    ),
    note:
      "These are original source references recorded in the national catalogue. Live availability and redistribution rights have not been checked. The related title identifies the catalogue context, not necessarily the exact document title."
  };
}