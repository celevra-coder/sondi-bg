// SONDI_NATIVE_ANALYTICS_V1
import {
  isAllowedAnalyticsEvent,
  validateAnalyticsTag
} from "./sondi-analytics-policy";
import {
  DEPTH_ANALYTICS_EVENTS,
  validateDepthAnalyticsPayload
} from "./sondi-depth-analytics";

const TAG_KEYS = [
  "region", "map_type", "interest",
  "user_type", "section", "platform"
] as const;

const ALLOWED_KEYS = [
  "event", "outcome", ...TAG_KEYS
];

export type NativeAnalyticsPayload = {
  event: string;
  region?: string;
  map_type?: string;
  interest?: string;
  user_type?: string;
  section?: string;
  platform?: string;
  outcome?: string;
};

export function validateNativeAnalyticsPayload(
  input: unknown
): input is NativeAnalyticsPayload {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some(key => !ALLOWED_KEYS.includes(key))) return false;
  if (typeof value.event !== "string") return false;

  const isDepth = (DEPTH_ANALYTICS_EVENTS as readonly string[]).includes(value.event);

  if (!isDepth && !isAllowedAnalyticsEvent(value.event)) return false;

  for (const key of TAG_KEYS) {
    if (key in value) {
      if (typeof value[key] !== "string") return false;
      if (!validateAnalyticsTag(key, value[key] as string)) return false;
    }
  }

  if (isDepth) {
    const depth: Record<string, unknown> = {
      event: value.event,
      section: value.section
    };
    if ("outcome" in value) depth.outcome = value.outcome;
    return validateDepthAnalyticsPayload(depth);
  }

  if ("outcome" in value) return false;
  return true;
}