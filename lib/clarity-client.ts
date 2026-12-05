// SONDI_ANALYTICS_V2

import {
  ANALYTICS_CONSENT_KEY,
  canCollectAnalytics,
  hasSafeAnalyticsUrl,
  isAllowedAnalyticsEvent,
  validateAnalyticsTag
} from "./sondi-analytics-policy";

type AnalyticsEligibility = {
  eligible: boolean;
  userType: "guest" | "registered" | "unknown";
};

let eligibility: AnalyticsEligibility | null = null;
let generation = 0;

export function resetAnalyticsEligibility() {
  generation++;
  eligibility = null;
}

export async function refreshAnalyticsEligibility():
  Promise<boolean> {

  const currentGeneration = ++generation;
  eligibility = null;

  if (typeof window === "undefined") {
    return false;
  }

  try {
    if (!canCollectAnalytics({
      hostname: window.location.hostname,
      pathname: window.location.pathname,
      consent: window.localStorage.getItem(
        ANALYTICS_CONSENT_KEY
      ),
      admin: false
    })) {
      return false;
    }

    if (!hasSafeAnalyticsUrl(
      window.location.search,
      window.location.hash
    )) {
      return false;
    }

    const response = await fetch(
      "/api/analytics/eligibility",
      {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
      }
    );

    if (!response.ok) {
      return false;
    }

    const data = await response.json();

    if (currentGeneration !== generation) {
      return false;
    }

    if (
      data.eligible !== true ||
      !["guest", "registered"].includes(data.userType)
    ) {
      return false;
    }

    eligibility = {
      eligible: true,
      userType: data.userType
    };

    return canUseAnalytics();

  } catch {
    return false;
  }
}

export function canUseAnalytics(): boolean {
  if (
    typeof window === "undefined" ||
    eligibility?.eligible !== true ||
    process.env.NEXT_PUBLIC_SONDI_CLARITY_ENABLED !== "true"
  ) {
    return false;
  }

  try {
    return canCollectAnalytics({
      hostname: window.location.hostname,
      pathname: window.location.pathname,
      consent: window.localStorage.getItem(
        ANALYTICS_CONSENT_KEY
      ),
      admin: false
    }) && hasSafeAnalyticsUrl(
      window.location.search,
      window.location.hash
    );

  } catch {
    return false;
  }
}

export function getAnalyticsUserType():
  "guest" | "registered" | "unknown" {

  if (!canUseAnalytics()) {
    return "unknown";
  }

  return eligibility?.userType ?? "unknown";
}

export function clarityEvent(name: string) {
  if (
    !canUseAnalytics() ||
    !isAllowedAnalyticsEvent(name) ||
    typeof window.clarity !== "function"
  ) {
    return;
  }

  window.clarity("event", name);
}

export function clarityTag(
  key: string,
  value: string
) {
  if (
    !canUseAnalytics() ||
    !validateAnalyticsTag(key, value) ||
    typeof window.clarity !== "function"
  ) {
    return;
  }

  window.clarity("set", key, value);
}