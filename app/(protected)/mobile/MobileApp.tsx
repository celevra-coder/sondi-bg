"use client";

import { useEffect, useRef, useState } from "react";
import { Map, UserRound, ArrowLeft, MessagesSquare, Sprout } from "lucide-react";
import LunaAssistant from "@/components/luna/LunaAssistant";
import MobileProfile from "./MobileProfile";
import AgroPage from "../agro/page";
import MobileSocialNotifications from "./MobileSocialNotifications";

type Tab = "map" | "forum" | "profile" | "agro";

type Point = {
  latitude: number;
  longitude: number;
};

type MobileCountry = "BG" | "GR";

export default function MobileApp({
  greeceEnabled = false
}: {
  greeceEnabled?: boolean;
}) {
  // SONDI_MOBILE_INTERNATIONAL_V1
  const [country, setCountry] =
    useState<MobileCountry | null>(null);
  const [tab, setTab] = useState<Tab>("map");

  useEffect(() => {
    if (!country) return;

    document.documentElement.dataset.sondiMobileCountry = country;

    window.dispatchEvent(new CustomEvent(
      "sondi-mobile-country",
      { detail: country }
    ));

    return () => {
      delete document.documentElement.dataset.sondiMobileCountry;
    };
  }, [country]);

  function rememberCountry(value: MobileCountry) {
    try {
      localStorage.setItem("sondi_mobile_country", value);
    } catch {}

    document.cookie =
      "sondi_mobile_country=" + value +
      "; Path=/; Max-Age=31536000; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
  }

  useEffect(() => {
    if (!greeceEnabled) {
      setCountry("BG");
      return;
    }

    const requested = new URLSearchParams(
      window.location.search
    ).get("country")?.toUpperCase();

    let saved: string | null = null;

    try {
      saved = localStorage.getItem("sondi_mobile_country");
    } catch {}

    const greekDevice =
      (navigator.language || "").toLowerCase().startsWith("el");

    const next: MobileCountry =
      requested === "GR" || requested === "BG"
        ? requested
        : saved === "GR" || saved === "BG"
          ? saved
          : greekDevice ? "GR" : "BG";

    setCountry(next);
    rememberCountry(next);
  }, [greeceEnabled]);

  useEffect(() => {
    if (country === "GR" && tab === "agro") {
      setTab("map");
    }
  }, [country, tab]);
  // SONDI_MOBILE_AGRO_V1
  const [agroOpened, setAgroOpened] = useState(false);
  const [socialCount, setSocialCount] = useState(0);
  const [forumUrl, setForumUrl] = useState("/forum");
  const [forumOpened, setForumOpened] = useState(false);
  const [forumVersion, setForumVersion] = useState(0);
  const [adminOpen, setAdminOpen] = useState(false);
  const [deletionOpen, setDeletionOpen] = useState(false);
  const [adminUrl, setAdminUrl] = useState("/admin");
  const communityFrame = useRef<HTMLIFrameElement>(null);
  const adminFrame = useRef<HTMLIFrameElement>(null);

  function openForum(url: string) {
    setAnalysisUrl(null);
    setAdminOpen(false);
    setForumUrl(url);
    setForumOpened(true);
    setForumVersion(value => value + 1);
    setTab("forum");
  }
  const [point, setPoint] = useState<Point | null>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const analysisFrame = useRef<HTMLIFrameElement>(null);
  const [analysisUrl, setAnalysisUrl] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("tab") === "profile") {
      setTab("profile");
    }

    

    if (params.get("tab") === "agro") {
      setAgroOpened(true);
      setTab("agro");
    }

    const view = params.get("view");

    if (view) {

      try {

        const url = new URL(view, window.location.origin);

        if (url.origin === window.location.origin) {

          const target = url.pathname + url.search;

          if ([
            "/expert-access",
            "/pro",
            "/depth-structure",
            "/geology/report"
          ].includes(url.pathname)) {

            setAnalysisUrl(target);

          } else if (
            url.pathname === "/forum" ||
            url.pathname.startsWith("/forum/")
          ) {

            setForumUrl(target);
            setForumOpened(true);
            setTab("forum");

          } else if (
            url.pathname === "/admin" ||
            (url.pathname.startsWith("/admin/") &&
             url.pathname !== "/admin/login")
          ) {

            setAdminUrl(target);
            setAdminOpen(true);
            setTab("profile");
          }
        }

      } catch {
        // Ignore invalid destinations.
      }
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

      if (event.source === communityFrame.current?.contentWindow || event.source === adminFrame.current?.contentWindow) {
        if (event.data?.type === "SONDI_MOBILE_COMMUNITY_HOME_V1") {
          setAdminOpen(false);
          setAnalysisUrl(null);
          setTab("map");
        }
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

  function switchCountry(value: MobileCountry) {
    if (value === "GR" && !greeceEnabled) return;

    rememberCountry(value);
    setCountry(value);
    setAnalysisUrl(null);
    setAdminOpen(false);
    setDeletionOpen(false);
    setPoint(null);
    setTab("map");
  }

  const tabs = country === "GR"
    ? ([
        { id: "map", label: "Χάρτης", icon: Map },
        { id: "profile", label: "Προφίλ", icon: UserRound }
      ] as const)
    : ([
        { id: "map", label: "Карта", icon: Map },
        { id: "profile", label: "Профил", icon: UserRound },
        { id: "agro", label: "SONDI AGRO", icon: Sprout }
      ] as const);

  if (country === null) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#f0f8fa] text-xl font-bold text-[#177f98]">
        SONDI.BG
      </div>
    );
  }

  return (
    <div data-sondi-mobile-app="1" lang={country === "GR" ? "el" : "bg"}
      className="fixed inset-0 z-[200] flex flex-col overflow-hidden bg-[#f0f8fa] text-[#173c48]"
      style={{
        position: "fixed",
        inset: 0,
        height: "auto",
        width: "100%",
        maxHeight: "100%",
        boxSizing: "border-box"
      }}>

      <style>{`
        [data-sondi-mobile-agro] {
          container-type: size;
        }

        [data-sondi-mobile-agro] [data-sondi-agro-map-section] {
          height: max(200px, calc(100cqh - 52px)) !important;
          min-height: 0 !important;
        }

        [data-sondi-mobile-agro] [data-sondi-agro-map-section] > iframe {
          display: block;
          height: 100% !important;
          min-height: 0 !important;
          position: static !important;
        }

        [data-sondi-mobile-agro] [data-sondi-agro-book] {
          height: 100% !important;
          min-height: 0 !important;
        }

        [data-sondi-mobile-agro] [data-sondi-agro-book] > div {
          inset: 2px;
        }

        [data-sondi-mobile-agro] [data-sondi-agro-book-launch] {
          display: none !important;
        }

        [data-sondi-mobile-agro] [data-sondi-agro-mobile-action] {
          display: flex !important;
          position: sticky;
          bottom: 0;
          height: 52px;
          padding: 5px;
          align-items: center;
          z-index: 40;
          background: #f0f7f8;
        }

        [data-sondi-mobile-app] button,
        [data-sondi-mobile-app] a {
          touch-action: manipulation;
          -webkit-tap-highlight-color: rgba(23,127,152,.20);
          transition: background-color .12s, opacity .12s,
                      transform .12s;
        }
        [data-sondi-mobile-app] button:active:not(:disabled),
        [data-sondi-mobile-app] a:active {
          opacity: .70;
          transform: scale(.97);
        }
        [data-sondi-mobile-app] button:disabled {
          opacity: .55;
          cursor: wait;
        }
      `}</style>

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
            {country === "GR" ? "Υπόγεια και ιαματικά ύδατα" : "Подземни и минерални води"}
          </div>
        </div>
        <div className="ml-auto flex items-center">
          {greeceEnabled && (
            <select
              aria-label={country === "GR" ? "Χώρα" : "Държава"}
              value={country}
              onChange={event => switchCountry(
                event.target.value as MobileCountry
              )}
              className="max-w-[130px] rounded-lg border border-[#cde5eb] bg-white px-2 py-2 text-sm font-semibold text-[#177f98]"
            >
              <option value="BG">🇧🇬 България</option>
              <option value="GR">🇬🇷 Ελλάδα</option>
            </select>
          )}
          {country === "BG" && (
            <MobileSocialNotifications
              onOpen={openForum}
              onCounts={setSocialCount}
            />
          )}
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
            key={country}
            src={country === "GR"
              ? "/geology-map/gr-preview.html?mobile_app=1&v=20261230-mobile1"
              : "/geology-map/index.html?mobile_app=1"}
            title={country === "GR" ? "Υδρογεωλογικός χάρτης" : "Геоложка карта"}
            allow="geolocation"
            className="h-full w-full border-0"
          />
        </div>

        

        {agroOpened && (
          <div
            data-sondi-mobile-agro="1" className="absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain bg-[#f0f7f8]"
            aria-hidden={tab !== "agro"}
            style={{
              visibility: tab === "agro" ? "visible" : "hidden",
              WebkitOverflowScrolling: "touch",
              pointerEvents: tab === "agro" ? "auto" : "none"
            }}
          >
            <AgroPage />
          </div>
        )}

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
              country={country}
              point={point}
              onOpenDeletion={() => {
                setAnalysisUrl(null);
                setAdminOpen(false);
                setDeletionOpen(true);
              }}
              onOpenAdmin={() => {
                setAdminUrl("/admin");
                setAdminOpen(true);
              }}
              onSelectPoint={() => {
                setAnalysisUrl(null);
                setTab("map");
              }}
            />
          </div>
        )}

        {deletionOpen && tab === "profile" && (
          <section className="absolute inset-0 z-[95] flex flex-col bg-white">
            <div className="flex shrink-0 items-center gap-2 border-b border-[#cde5eb] p-3">
              <button
                type="button"
                onClick={() => setDeletionOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-[#e5f5f8] px-3 py-2 font-semibold text-[#177f98]"
              >
                <ArrowLeft size={19} /> {country === "GR" ? "Πίσω" : "Назад"}
              </button>
              <span className="ml-auto text-sm font-semibold">
                {country === "GR" ? "Διαγραφή λογαριασμού" : "Изтриване на акаунт"}
              </span>
            </div>
            <iframe
              name="sondi_mobile_community"
              src={country === "GR" ? "/delete-account/el" : "/delete-account"}
              title={country === "GR" ? "Διαγραφή λογαριασμού" : "Изтриване на акаунт"}
              className="min-h-0 w-full flex-1 border-0"
            />
          </section>
        )}

        {adminOpen && tab === "profile" && (
          <section className="absolute inset-0 z-[90] flex flex-col bg-white">
            <div className="flex items-center gap-2 border-b border-[#cde5eb] p-3">
              <button
                type="button"
                onClick={() => setAdminOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-[#e5f5f8] px-3 py-2 text-sm font-semibold text-[#177f98]"
              >
                <ArrowLeft size={19} /> {country === "GR" ? "Πίσω" : "Назад"}
              </button>
              <span className="ml-auto text-sm font-semibold">
                Административен център
              </span>
            </div>
            <iframe
              ref={adminFrame}
              name="sondi_mobile_admin"
              src={adminUrl}
              title="Административен център"
              className="min-h-0 w-full flex-1 border-0"
            />
          </section>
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

        {agroOpened && (
          <div
            data-sondi-agro-action-host="1"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[80]"
            style={{
              visibility: tab === "agro" ? "visible" : "hidden"
            }}
          />
        )}

      </main>

      <div style={{
        display: tab === "map" && !analysisUrl ? "block" : "none"
      }}>
        {country === "BG" && (<LunaAssistant
          mobileMode
          latitude={point?.latitude ?? null}
          longitude={point?.longitude ?? null}
          analysisId={null}
        />)}
      </div>

      <nav
        data-sondi-mobile-nav="1"
        aria-label="Mobile navigation"
        className="grid grid-cols-3 border-t border-[#cde5eb] bg-white"
        style={{
          position: "relative", flexShrink: 0,
          touchAction: "manipulation",
          display: "grid",
          gridTemplateColumns: country === "GR" ? "1fr 1fr" : "1fr 1fr 1fr",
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
              setAdminOpen(false);
              setDeletionOpen(false);
              
              if (id === "agro") {
                setAgroOpened(true);
              }
              setTab(id);
            }}
            aria-pressed={tab === id}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-xs font-semibold ${
              tab === id
                ? "bg-[#e5f5f8] text-[#177f98]"
                : "text-[#648894]"
            }`}
          >
            <span className="relative">
              <Icon size={23} />
              
            </span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}