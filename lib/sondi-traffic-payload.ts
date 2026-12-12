// SONDI_TRAFFIC_PAYLOAD_V1

import {
  TRAFFIC_SOURCES,
  TRAFFIC_CHANNELS
} from "./sondi-traffic-policy";

export const TRAFFIC_SECTIONS = [
  "home","map","explore","forum","knowledge",
  "water","drilling","services","mobile","information"
] as const;

export const TRAFFIC_PLATFORMS = [
  "desktop","mobile_web","tablet","unknown"
] as const;

const ALLOWED_KEYS = [
  "event_id","event_name","source","channel",
  "section","platform","campaign_key"
];

export type TrafficPayload = {
  event_id: string;
  event_name: "page_view" | "landing_view";
  source: (typeof TRAFFIC_SOURCES)[number];
  channel: (typeof TRAFFIC_CHANNELS)[number];
  section: (typeof TRAFFIC_SECTIONS)[number];
  platform: (typeof TRAFFIC_PLATFORMS)[number];
  campaign_key?: string;
};

function includes(
  values: readonly string[],
  value: unknown
): boolean {
  return typeof value === "string" &&
    values.includes(value);
}

export function validateTrafficPayload(
  input: unknown
): input is TrafficPayload {

  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) return false;

  const value = input as Record<string,unknown>;

  if (
    Object.keys(value).some(
      key => !ALLOWED_KEYS.includes(key)
    )
  ) return false;

  if (
    typeof value.event_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(value.event_id)
  ) return false;

  if (!includes(
    ["page_view","landing_view"],
    value.event_name
  )) return false;

  if (!includes(TRAFFIC_SOURCES,value.source)) return false;
  if (!includes(TRAFFIC_CHANNELS,value.channel)) return false;
  if (!includes(TRAFFIC_SECTIONS,value.section)) return false;
  if (!includes(TRAFFIC_PLATFORMS,value.platform)) return false;

  if (
    (value.source === "internal") !==
    (value.channel === "internal")
  ) return false;

  if (
    value.event_name === "landing_view" &&
    value.source === "internal"
  ) return false;

  if (
    value.channel === "paid_social" &&
    !includes([
      "facebook","instagram","youtube",
      "linkedin","tiktok"
    ],value.source)
  ) return false;

  if (
    value.channel === "paid_search" &&
    !includes(["google","bing"],value.source)
  ) return false;

  if (
    value.channel === "organic_search" &&
    !includes(["google","bing"],value.source)
  ) return false;

  if (
    value.channel === "social" &&
    !includes([
      "meta_unknown",
      "facebook","instagram","youtube",
      "linkedin","tiktok"
    ],value.source)
  ) return false;

  if ("campaign_key" in value) {

    if (
      typeof value.campaign_key !== "string" ||
      !/^[a-z0-9_-]{1,64}$/.test(
        value.campaign_key
      )
    ) return false;

    if (!includes([
      "paid_social","paid_search","paid_other"
    ],value.channel)) return false;
  }

  return true;
}

export function isLikelyAutomatedTraffic(
  userAgent: string
): boolean {

  if (!userAgent || userAgent.length > 2048) return true;

  return /bot|crawler|spider|slurp|headlesschrome|phantomjs|python-requests|curl\/|wget\/|facebookexternalhit|preview|postmanruntime/i
    .test(userAgent);
}
