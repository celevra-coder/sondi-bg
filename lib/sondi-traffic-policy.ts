
// SONDI_TRAFFIC_ANALYTICS_V1

export const TRAFFIC_POLICY_VERSION = "1.0";

export const TRAFFIC_SOURCES = [
  "meta_unknown",
  "facebook",
  "instagram",
  "google",
  "bing",
  "youtube",
  "linkedin",
  "tiktok",
  "chatgpt",
  "other_referral",
  "internal",
  "direct_or_unknown"
] as const;

export const TRAFFIC_CHANNELS = [
  "paid_social",
  "paid_search",
  "paid_other",
  "social",
  "organic_search",
  "referral",
  "internal",
  "direct_or_unknown"
] as const;

export type TrafficSource =
  (typeof TRAFFIC_SOURCES)[number];

export type TrafficChannel =
  (typeof TRAFFIC_CHANNELS)[number];

export type TrafficAttribution = {
  source: TrafficSource;
  channel: TrafficChannel;
};

function matchesHost(host: string, domain: string) {
  return host === domain ||
    host.endsWith("." + domain);
}

function sourceFromReferrer(
  referrer: string
): TrafficSource {

  try {

    const url = new URL(referrer);

    if (!["http:", "https:"].includes(url.protocol)) {
      return "direct_or_unknown";
    }

    const host = url.hostname.toLowerCase();

    if (matchesHost(host, "sondi.bg")) return "internal";

    if (
      matchesHost(host, "facebook.com") ||
      matchesHost(host, "fb.com")
    ) return "facebook";

    if (matchesHost(host, "instagram.com")) return "instagram";

    if (
      host === "accounts.google.com" ||
      host === "myaccount.google.com" ||
      host === "mail.google.com" ||
      host === "drive.google.com"
    ) return "other_referral";

    if (
      matchesHost(host, "google.com") ||
      matchesHost(host, "google.bg") ||
      matchesHost(host, "google.gr") ||
      matchesHost(host, "google.co.uk")
    ) return "google";

    if (matchesHost(host, "bing.com")) return "bing";

    if (
      matchesHost(host, "youtube.com") ||
      matchesHost(host, "youtu.be")
    ) return "youtube";

    if (matchesHost(host, "linkedin.com")) return "linkedin";
    if (matchesHost(host, "tiktok.com")) return "tiktok";

    if (
      matchesHost(host, "chatgpt.com") ||
      matchesHost(host, "chat.openai.com")
    ) return "chatgpt";

    return "other_referral";

  } catch {
    return "direct_or_unknown";
  }
}

export function classifyTraffic(
  search: string,
  referrer: string
): TrafficAttribution {

  const params = new URLSearchParams(
    search.length <= 4096 ? search : ""
  );

  const sourceTag = params.getAll("utm_source");
  const mediumTag = params.getAll("utm_medium");

  const rawSource = sourceTag.length === 1
    ? sourceTag[0].toLowerCase().trim()
    : "";

  const medium = mediumTag.length === 1
    ? mediumTag[0].toLowerCase().trim()
    : "";

  let source = sourceFromReferrer(referrer);

  const aliases: Record<string, TrafficSource> = {
    facebook: "facebook",
    fb: "facebook",
    instagram: "instagram",
    ig: "instagram",
    google: "google",
    bing: "bing",
    youtube: "youtube",
    linkedin: "linkedin",
    tiktok: "tiktok",
    chatgpt: "chatgpt"
  };

  if (Object.prototype.hasOwnProperty.call(aliases, rawSource)) {
    source = aliases[rawSource];
  }

  if (
    source === "direct_or_unknown" &&
    params.getAll("fbclid").length === 1 &&
    params.get("fbclid")
  ) {
    source = "meta_unknown";
  }

  const social = [
    "meta_unknown",
    "facebook", "instagram", "youtube",
    "linkedin", "tiktok"
  ].includes(source);

  const searchEngine = [
    "google", "bing"
  ].includes(source);

  let channel: TrafficChannel;

  if (medium === "paid_social") {
    channel = social ? "paid_social" : "paid_other";

  } else if (medium === "paid_search") {
    channel = searchEngine ? "paid_search" : "paid_other";

  } else if (["cpc", "ppc", "paid"].includes(medium)) {
    channel = searchEngine
      ? "paid_search"
      : social ? "paid_social" : "paid_other";

  } else if (social) {
    channel = "social";

  } else if (searchEngine) {
    channel = "organic_search";

  } else if (source === "internal") {
    channel = "internal";

  } else if (source === "direct_or_unknown") {
    channel = "direct_or_unknown";

  } else {
    channel = "referral";
  }

  return { source, channel };
}

export function classifyTrafficSection(
  pathname: string
): string | null {

  if (pathname === "/") return "home";

  const path = pathname.toLowerCase();

  if (
    /^\/(?:admin|api|account|auth|login|register|forgot-password|reset-password|delete-account|aidu|a|expert|expert-access|expert-payment-return|pro|depth-structure)(?:\/|$)/.test(path)
    ||
    /^\/forum\/(?:admin|messages|profile|users|user|notifications|new|editorial|editorial-messages)(?:\/|$)/.test(path)
    ||
    /^\/geology\/report(?:\/|$)/.test(path)
  ) return null;

  if (path === "/map") return "map";
  if (path === "/geology-map") return "map";
  if (path === "/explore") return "explore";

  if (
    path === "/forum" ||
    /^\/forum\/(?:category|topic)\/[^/]+$/.test(path)
  ) return "forum";

  if (/^\/knowledge(?:\/|$)/.test(path)) return "knowledge";
  if (/^\/water(?:\/|$)/.test(path)) return "water";
  if (/^\/drilling(?:\/|$)/.test(path)) return "drilling";
  if (/^\/services(?:\/|$)/.test(path)) return "services";

  if (path === "/mobile") return "mobile";

  if ([
    "/about", "/contact", "/sources",
    "/geology", "/legal", "/privacy",
    "/cookies", "/terms", "/disclaimer"
  ].includes(path)) return "information";

  return null;
}
