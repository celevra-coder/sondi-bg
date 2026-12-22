
export type SondiCountry = "BG" | "GR";

export type SondiLocale = "bg" | "el";

export interface SondiCountryContext {
  readonly country: SondiCountry;
  readonly locale: SondiLocale;
  readonly routePrefix: string;
  readonly dataNamespace: SondiCountry;
  readonly cacheNamespace: string;
  readonly mapCenter: readonly [number, number];
  readonly mapZoom: number;
}

const BG_CONTEXT: SondiCountryContext = Object.freeze({
  country: "BG",
  locale: "bg",
  routePrefix: "",
  dataNamespace: "BG",
  cacheNamespace: "sondi:BG",
  mapCenter: Object.freeze(
    [42.7339, 25.4858] as const
  ),
  mapZoom: 7,
});

const GR_CONTEXT: SondiCountryContext = Object.freeze({
  country: "GR",
  locale: "el",
  routePrefix: "/gr",
  dataNamespace: "GR",
  cacheNamespace: "sondi:GR",
  mapCenter: Object.freeze(
    [38.5, 23.7] as const
  ),
  mapZoom: 6,
});

export function parseSondiCountry(
  value: unknown
): SondiCountry {
  if (value === undefined || value === null) {
    return "BG";
  }

  if (typeof value !== "string") {
    throw new Error("INVALID_SONDI_COUNTRY");
  }

  const normalized = value.trim().toUpperCase();

  if (normalized === "BG" || normalized === "GR") {
    return normalized;
  }

  throw new Error("UNSUPPORTED_SONDI_COUNTRY");
}

export function getSondiCountryContext(
  value?: unknown
): SondiCountryContext {
  const country = parseSondiCountry(value);

  return country === "GR"
    ? GR_CONTEXT
    : BG_CONTEXT;
}

export function resolveSondiCountryFromPath(
  pathname: string
): SondiCountry {
  if (
    pathname === "/gr" ||
    pathname.startsWith("/gr/")
  ) {
    return "GR";
  }

  return "BG";
}

export function assertSondiCountryMatch(
  expected: unknown,
  actual: unknown
): void {
  if (expected == null || actual == null) {
    throw new Error("MISSING_SONDI_COUNTRY");
  }

  if (
    parseSondiCountry(expected) !==
    parseSondiCountry(actual)
  ) {
    throw new Error("SONDI_COUNTRY_MISMATCH");
  }
}

export function makeSondiCountryCacheKey(
  country: unknown,
  originalKey: string
): string {
  if (
    typeof originalKey !== "string" ||
    !originalKey.trim()
  ) {
    throw new Error("INVALID_CACHE_KEY");
  }

  const context = getSondiCountryContext(country);

  // Preserve existing Bulgarian cache keys.
  if (context.country === "BG") {
    return originalKey;
  }

  return `sondi:GR:v1:${originalKey}`;
}
