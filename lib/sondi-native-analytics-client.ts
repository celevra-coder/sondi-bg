"use client";

import {
  ANALYTICS_CONSENT_KEY,
  isProductionAnalyticsHost,
  isSensitiveAnalyticsPath
} from "./sondi-analytics-policy";

import {
  validateNativeAnalyticsPayload,
  type NativeAnalyticsPayload
} from "./sondi-native-analytics";

type ClientPayload = Omit<NativeAnalyticsPayload, "user_type">;

export async function recordNativeAnalytics(
  payload: ClientPayload,
  eventId?: string
): Promise<boolean> {
  try {
    if (typeof window === "undefined") return false;

    if (!isProductionAnalyticsHost(location.hostname)) {
      return false;
    }

    if (isSensitiveAnalyticsPath(location.pathname)) {
      return false;
    }

    if (localStorage.getItem(ANALYTICS_CONSENT_KEY) !== "granted") {
      return false;
    }
    if (!document.cookie.split(";").some(
      item => item.trim() ===
        "sondi_analytics_consent_v2=granted"
    )) {
      return false;
    }

    if ("user_type" in payload) return false;

    if (!validateNativeAnalyticsPayload(payload)) {
      return false;
    }

    const id = eventId ?? crypto.randomUUID();

    const response = await fetch("/api/analytics/events", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        "X-SONDI-Analytics-Consent": "granted"
      },
      body: JSON.stringify({
        ...payload,
        event_id: id
      })
    });

    return response.status === 204;

  } catch {
    return false;
  }
}