// SONDI_DEPTH_ANALYTICS_V1

export const DEPTH_ANALYTICS_EVENTS = [
  "depth_analysis_start",
  "depth_analysis_complete",
  "depth_analysis_unavailable",
  "depth_analysis_reopen"
] as const;

export type DepthAnalyticsEvent =
  (typeof DEPTH_ANALYTICS_EVENTS)[number];

export const DEPTH_ANALYTICS_OUTCOMES = [
  "documented",
  "predicted",
  "regional",
  "unavailable"
] as const;

export type DepthAnalyticsOutcome =
  (typeof DEPTH_ANALYTICS_OUTCOMES)[number];

export type DepthAnalyticsPayload = {
  event: DepthAnalyticsEvent;
  section: "depth_analysis";
  outcome?: DepthAnalyticsOutcome;
};

export function validateDepthAnalyticsPayload(
  input: unknown
): input is DepthAnalyticsPayload {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some(key => !["event","section","outcome"].includes(key))) return false;
  if (value.section !== "depth_analysis") return false;
  if (typeof value.event !== "string") return false;
  if (!(DEPTH_ANALYTICS_EVENTS as readonly string[]).includes(value.event)) return false;
  if (value.event === "depth_analysis_start" || value.event === "depth_analysis_reopen") {
    return !("outcome" in value);
  }
  if (value.event === "depth_analysis_unavailable") {
    return value.outcome === "unavailable";
  }
  return typeof value.outcome === "string" &&
    ["documented","predicted","regional"].includes(value.outcome);
}