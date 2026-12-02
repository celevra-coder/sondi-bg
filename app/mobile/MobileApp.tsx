"use client";

import { useEffect, useRef, useState } from "react";
import { Map, UserRound, ArrowLeft } from "lucide-react";
import LunaAssistant from "@/components/luna/LunaAssistant";
import MobileProfile from "./MobileProfile";

type Tab = "map" | "profile";

type Point = {
  latitude: number;
  longitude: number;
};

export default function MobileApp() {
  const [tab, setTab] = useState<Tab>("map");
  const [point, setPoint] = useState<Point | null>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const analysisFrame = useRef<HTMLIFrameElement>(null);
  const [analysisUrl, setAnalysisUrl] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("tab") === "profile") {
      setTab("profile");
    }

    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (
        event.source === analysisFrame.current?.contentWindow &&
        event.data?.type === "SONDI_MOBILE_CLOSE_ANALYSIS_V1"
      ) {
        setAnalysisUrl(null);
        return;
      }

      if (event.source !== iframe.current?.contentWindow) return;

      if (event.data?.type === "SONDI_MOBILE_OPEN_ANALYSIS_V1") {
        try {
          if (typeof event.data.url !== "string") return;

          const url = new URL(
            event.data.url,
            window.location.origin
          );

          const allowed = [
            "/expert-access",
            "/pro",
            "/depth-structure",
            "/geology/report"
          ];

          if (
            url.origin !== window.location.origin ||
            !allowed.includes(url.pathname)
          ) return;

          setAnalysisUrl(url.pathname + url.search);
        } catch {
          return;
        }

        return;
      }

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

      setPoint({
        latitude: data.latitude,
        longitude: data.longitude
      });
    }

    window.addEventListener("message", receive);

    return () => {
      window.removeEventListener("message", receive);
    };
  }, []);

  const tabs = [
    { id: "map", label: "Карта", icon: Map },
    { id: "profile", label: "Профил", icon: UserRound }
  ] as const;

  return (
    <div data-sondi-mobile-app="1"
      className="fixed inset-0 z-[200] flex flex-col overflow-hidden bg-[#f0f8fa] text-[#173c48]"
      style={{
        position: "fixed",
        inset: 0,
        height: "100dvh",
        boxSizing: "border-box"
      }}>

      <header className="flex shrink-0 items-center gap-3 border-b border-[#cde5eb] bg-white px-4 py-2">
        <img
          src="/sondi-mark.png"
          alt="SONDI.BG"
          className="h-10 w-10 object-contain"
        />
        <div>
          <div className="text-xl font-semibold tracking-tight">
            Sondi<span className="text-[#19839c]">.bg</span>
          </div>
          <div className="text-[10px] text-[#648894]">
            Подземни и минерални води
          </div>
        </div>
      </header>

      <main
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{
          position: "relative",
          flex: "1 1 0%",
          minHeight: 0,
          overflow: "hidden"
        }}
      >

        <div
          className="absolute inset-0"
          style={{
            visibility: tab === "map" ? "visible" : "hidden",
            pointerEvents: tab === "map" ? "auto" : "none"
          }}
        >
          <iframe
            ref={iframe}
            src="/geology-map/index.html?mobile_app=1"
            title="Геоложка карта"
            allow="geolocation"
            className="h-full w-full border-0"
          />
        </div>

        {tab === "profile" && (
          <div
            className="h-full"
            onClickCapture={event => {
              if (!(event.target instanceof Element)) return;

              const link = event.target.closest("a[href]");

              if (!(link instanceof HTMLAnchorElement)) return;

              const url = new URL(link.href);

              if (
                url.origin === window.location.origin &&
                [
                  "/pro",
                  "/depth-structure",
                  "/geology/report"
                ].includes(url.pathname)
              ) {
                event.preventDefault();
                setAnalysisUrl(url.pathname + url.search);
              }
            }}
          >
            <MobileProfile
              point={point}
              onSelectPoint={() => {
                setAnalysisUrl(null);
                setTab("map");
              }}
            />
          </div>
        )}

        {analysisUrl && (
          <section className="absolute inset-0 z-[100] flex flex-col bg-white">
            <div className="flex shrink-0 items-center border-b border-[#cde5eb] bg-white px-3 py-2">
              <button
                type="button"
                onClick={() => setAnalysisUrl(null)}
                className="flex items-center gap-2 rounded-xl bg-[#e5f5f8] px-4 py-2.5 text-sm font-semibold text-[#177f98]"
              >
                <ArrowLeft size={19} />
                Назад
              </button>

              <span className="ml-auto text-sm font-semibold text-[#177f98]">
                SONDI EXPERT
              </span>
            </div>

            <iframe
              ref={analysisFrame}
              name="sondi_mobile_analysis"
              onLoad={event => {
                try {
                  event.currentTarget.contentDocument
                    ?.documentElement.setAttribute(
                      "data-sondi-analysis-frame",
                      "1"
                    );
                } catch {
                  // Only same-origin reports are modified.
                }
              }}
              src={analysisUrl}
              title="SONDI EXPERT"
              className="min-h-0 w-full flex-1 border-0"
            />
          </section>
        )}

      </main>

      <div style={{
        display: tab === "map" && !analysisUrl ? "block" : "none"
      }}>
        <LunaAssistant
          mobileMode
          latitude={point?.latitude ?? null}
          longitude={point?.longitude ?? null}
          analysisId={null}
        />
      </div>

      <nav
        data-sondi-mobile-nav="1"
        aria-label="Mobile navigation"
        className="grid grid-cols-2 border-t border-[#cde5eb] bg-white"
        style={{
          position: "relative", flexShrink: 0,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          minHeight: 64,
          zIndex: 1600,
          visibility: "visible",
          opacity: 1,
          background: "#ffffff",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          boxShadow: "0 -3px 16px rgba(20,63,73,0.10)"
        }}
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setAnalysisUrl(null);
              setTab(id);
            }}
            aria-pressed={tab === id}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-semibold ${
              tab === id
                ? "bg-[#e5f5f8] text-[#177f98]"
                : "text-[#648894]"
            }`}
          >
            <Icon size={23} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}