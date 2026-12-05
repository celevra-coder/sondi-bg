export const ANALYTICS_POLICY_VERSION = "2.0";

export const ANALYTICS_CONSENT_KEY =
  "sondi_analytics_consent_v2";

export const ANALYTICS_EVENTS = [
  "map_open",
  "map_layer_select",
  "location_search",
  "depth_analysis_start",
  "depth_analysis_complete",
  "borehole_view",
  "mineral_water_view",
  "luna_open",
  "luna_question",
  "forum_view",
  "forum_topic_create",
  "forum_reply",
  "registration_complete",
  "report_download",
  "mobile_open"
] as const;

export type AnalyticsEvent =
  (typeof ANALYTICS_EVENTS)[number];

export const ANALYTICS_TAGS = [
  "region",
  "map_type",
  "interest",
  "user_type",
  "section",
  "platform"
] as const;

export type AnalyticsTag =
  (typeof ANALYTICS_TAGS)[number];

export function isProductionAnalyticsHost(
  hostname: string
): boolean {
  return [
    "sondi.bg",
    "www.sondi.bg"
  ].includes(hostname.toLowerCase());
}

export function isSensitiveAnalyticsPath(
  pathname: string
): boolean {
  const path = pathname.toLowerCase();

  return /^\/(?:admin|api|account|auth|login|register|forgot-password|reset-password|delete-account)(?:\/|$)/.test(path)
    || /^\/forum\/(?:admin|messages|profile|users|user|notifications|new)(?:\/|$)/.test(path)
    || /^\/en\/(?:login|register|account|admin|dashboard)(?:\/|$)/.test(path);
}

export function canCollectAnalytics(input: {
  hostname: string;
  pathname: string;
  consent: string | null;
  admin: boolean | null;
}): boolean {
  return (
    isProductionAnalyticsHost(input.hostname) &&
    !isSensitiveAnalyticsPath(input.pathname) &&
    input.consent === "granted" &&
    input.admin === false
  );
}

export function isAllowedAnalyticsEvent(
  value: string
): value is AnalyticsEvent {
  return (
    ANALYTICS_EVENTS as readonly string[]
  ).includes(value);
}

export function isAllowedAnalyticsTag(
  value: string
): value is AnalyticsTag {
  return (
    ANALYTICS_TAGS as readonly string[]
  ).includes(value);
}

export const ANALYTICS_TAG_VALUES = {
  region: [
    "blagoevgrad", "burgas", "varna",
    "veliko_tarnovo", "vidin", "vratsa",
    "gabrovo", "dobrich", "kardzhali",
    "kyustendil", "lovech", "montana",
    "pazardzhik", "pernik", "pleven",
    "plovdiv", "razgrad", "ruse",
    "silistra", "sliven", "smolyan",
    "sofia_city", "sofia_region",
    "stara_zagora", "targovishte",
    "haskovo", "shumen", "yambol",
    "national", "unknown"
  ],
  map_type: [
    "geology", "groundwater",
    "mineral_water", "faults",
    "seismic", "boreholes",
    "monitoring", "water_abstraction",
    "hydrogeology", "soil",
    "terrain", "other"
  ],
  interest: [
    "groundwater", "mineral_water",
    "geothermal", "drilling",
    "agriculture", "geology",
    "research", "education",
    "community", "other"
  ],
  user_type: [
    "guest", "registered"
  ],
  section: [
    "home", "map", "forum",
    "luna", "depth_analysis",
    "boreholes", "mineral_water",
    "groundwater", "knowledge",
    "services", "mobile",
    "agriculture", "other"
  ],
  platform: [
    "desktop", "mobile_web",
    "android", "ios", "unknown"
  ]
} as const satisfies Record<
  AnalyticsTag,
  readonly string[]
>;

export function validateAnalyticsTag(
  key: string,
  value: string
): boolean {
  if (!isAllowedAnalyticsTag(key)) {
    return false;
  }

  return (
    ANALYTICS_TAG_VALUES[key] as readonly string[]
  ).includes(value);
}

export function hasSafeAnalyticsUrl(
  search: string,
  hash: string
): boolean {
  return search === "" && hash === "";
}