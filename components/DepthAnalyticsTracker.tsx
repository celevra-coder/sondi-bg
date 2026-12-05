"use client";

import { useEffect, useRef } from "react";
import { recordNativeAnalytics } from "@/lib/sondi-native-analytics-client";
import { validateAnalyticsTag } from "@/lib/sondi-analytics-policy";

type Props = {
  region: string;
  outcome: "documented" | "predicted" | "regional" | "unavailable";
};

export default function DepthAnalyticsTracker({
  region,
  outcome
}: Props) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;

    const safeRegion = validateAnalyticsTag("region", region)
      ? region : "unknown";

    const event = outcome === "unavailable"
      ? "depth_analysis_unavailable"
      : "depth_analysis_complete";

    void recordNativeAnalytics({
      event,
      section: "depth_analysis",
      region: safeRegion,
      outcome
    });
  }, [region, outcome]);

  return null;
}