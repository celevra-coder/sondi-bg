"use client";

import { Suspense, useEffect, useState } from "react";
import {
  usePathname,
  useSearchParams
} from "next/navigation";

import LunaAssistant from "./LunaAssistant";

function coordinate(
  value: string | null,
  min: number,
  max: number
): number | null {

  if (!value || !value.trim()) return null;

  const number = Number(value);

  return Number.isFinite(number) &&
    number >= min &&
    number <= max
      ? number
      : null;
}

function LunaRouteContext() {

  const pathname = usePathname();
  const params = useSearchParams();

  const [mapPoint, setMapPoint] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useEffect(() => {
    setMapPoint(null);

    if (pathname !== "/map") return;

    function receiveMapPoint(event: MessageEvent) {

      if (
        event.origin !== window.location.origin
      ) return;

      const iframe =
        document.querySelector<HTMLIFrameElement>(
          'iframe[src^="/geology-map/index.html"]'
        );

      if (
        !iframe ||
        event.source !== iframe.contentWindow
      ) return;

      const data = event.data;

      if (
        !data ||
        data.type !== "SONDI_LUNA_MAP_POINT_V1" ||
        typeof data.latitude !== "number" ||
        typeof data.longitude !== "number" ||
        !Number.isFinite(data.latitude) ||
        !Number.isFinite(data.longitude) ||
        data.latitude < 40 ||
        data.latitude > 45 ||
        data.longitude < 20 ||
        data.longitude > 30
      ) return;

      setMapPoint({
        latitude: data.latitude,
        longitude: data.longitude
      });
    }

    window.addEventListener(
      "message",
      receiveMapPoint
    );

    return () => {
      window.removeEventListener(
        "message",
        receiveMapPoint
      );
    };

  }, [pathname]);

  const supported =
    pathname === "/map" ||
    pathname === "/account" ||
    pathname === "/pro" ||
    pathname === "/depth-structure" ||
    pathname === "/geology/report" ||
    pathname === "/" ||
    pathname === "/explore" ||
    pathname === "/expert-access";

  if (!supported) return null;

  const rawId = params.get("analysis_id");

  const analysisId =
    rawId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(rawId)
      ? rawId
      : null;

  const latitude =
    pathname === "/map" && mapPoint
      ? mapPoint.latitude
      : coordinate(params.get("lat"), 40, 45);

  const longitude =
    pathname === "/map" && mapPoint
      ? mapPoint.longitude
      : coordinate(
          params.get("lng") || params.get("lon"),
          20,
          30
        );

  const contextKey = [
    analysisId || "none",
    latitude ?? "none",
    longitude ?? "none"
  ].join(":");

  return (
    <LunaAssistant
      key={contextKey}
      analysisId={pathname === "/map" && mapPoint ? null : analysisId}
      latitude={latitude}
      longitude={longitude}
    />
  );
}

export default function LunaAssistantHost() {
  return (
    <Suspense fallback={null}>
      <LunaRouteContext/>
    </Suspense>
  );
}