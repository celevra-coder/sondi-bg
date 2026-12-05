"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import MapAnalyticsBridge from "@/components/MapAnalyticsBridge";
import { recordNativeAnalytics } from "@/lib/sondi-native-analytics-client";
import {
  ANALYTICS_CONSENT_KEY,
  isSensitiveAnalyticsPath
} from "@/lib/sondi-analytics-policy";

export default function NativeAnalyticsRouteTracker() {
  const pathname = usePathname();
  const lastPath = useRef("");

  useEffect(() => {
    if (!pathname) return;

    function track() {
      if (!pathname) return;
      if (isSensitiveAnalyticsPath(pathname)) {
        lastPath.current = "";
        return;
      }

      if (localStorage.getItem(ANALYTICS_CONSENT_KEY) !== "granted") {
        lastPath.current = "";
        return;
      }

      if (lastPath.current === pathname) return;

      lastPath.current = pathname;

      if (
        pathname === "/forum" ||
        pathname.startsWith("/forum/category/") ||
        pathname.startsWith("/forum/topic/")
      ) {
        void recordNativeAnalytics({
          event: "forum_view",
          section: "forum"
        });
      }

      if (pathname === "/mobile") {
        void recordNativeAnalytics({
          event: "mobile_open",
          section: "mobile",
          platform: "mobile_web"
        });
      }
    }

    track();

    function onStorage(event: StorageEvent) {
      if (event.key === ANALYTICS_CONSENT_KEY || event.key === null) {
        track();
      }
    }

    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, [pathname]);

  return pathname === "/mobile"
    ? <MapAnalyticsBridge />
    : null;
}