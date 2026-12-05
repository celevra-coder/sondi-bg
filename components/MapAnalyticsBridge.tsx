"use client";

import { recordNativeAnalytics } from "@/lib/sondi-native-analytics-client";

import { useEffect } from "react";
import {
  clarityEvent,
  clarityTag
} from "@/lib/clarity-client";

import {
  validateAnalyticsTag
} from "@/lib/sondi-analytics-policy";

const MAP_EVENTS = new Set([
  "map_open",
  "map_layer_select",
  "location_search",
  "depth_analysis_start",
  "borehole_view",
  "mineral_water_view"
]);

export default function MapAnalyticsBridge() {
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin) {
        return;
      }

      if (!["/map","/mobile"].includes(window.location.pathname)) {
        return;
      }

      const frames = Array.from(
        document.querySelectorAll<HTMLIFrameElement>(
          'iframe[src^="/geology-map/index.html"]'
        )
      );

      if (!frames.some(
        frame => frame.contentWindow === event.source
      )) {
        return;
      }

      const data = event.data;

      if (
        !data ||
        typeof data !== "object" ||
        data.type !== "SONDI_MAP_ANALYTICS_V1" ||
        typeof data.event !== "string" ||
        !MAP_EVENTS.has(data.event)
      ) {
        return;
      }

      const allowedKeys = [
        "type", "event", "map_type", "region"
      ];

      if (Object.keys(data).some(
        key => !allowedKeys.includes(key)
      )) {
        return;
      }

      for (const key of ["map_type", "region"]) {
        if (
          key in data &&
          (
            typeof data[key] !== "string" ||
            !validateAnalyticsTag(key, data[key])
          )
        ) {
          return;
        }
      }

      clarityTag("section", "map");

      if (typeof data.map_type === "string") {
        clarityTag("map_type", data.map_type);
      }

      if (typeof data.region === "string") {
        clarityTag("region", data.region);
      }

      if (data.event !== "depth_analysis_start") {
        void recordNativeAnalytics({
          event: data.event,
          section: "map",
          ...(typeof data.map_type === "string"
            ? { map_type: data.map_type } : {}),
          ...(typeof data.region === "string"
            ? { region: data.region } : {}),
          platform: window.location.pathname === "/mobile"
            ? "mobile_web"
            : window.matchMedia("(pointer: coarse)").matches
              ? "mobile_web" : "desktop"
        });
      }

      clarityEvent(data.event);
    }

    window.addEventListener("message", receive);

    return () => {
      window.removeEventListener("message", receive);
    };
  }, []);

  return null;
}