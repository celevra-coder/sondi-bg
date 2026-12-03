"use client";

import { useEffect, useRef, useState } from "react";
import { Map, UserRound, ArrowLeft, MessagesSquare } from "lucide-react";
import LunaAssistant from "@/components/luna/LunaAssistant";
import MobileProfile from "./MobileProfile";
import MobileSocialNotifications from "./MobileSocialNotifications";

type Tab = "map" | "forum" | "profile";

type Point = {
  latitude: number;
  longitude: number;
};

export default function MobileApp() {
  const [tab, setTab] = useState<Tab>("map");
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

    if (params.get("tab") === "forum") {
      const social = params.get("social");

      if (social === "messages") {
        setForumUrl("/forum/messages");
      } else if (social === "notifications") {
        setForumUrl("/forum/notifications");
      }

      setForumOpened(true);
      setTab("forum");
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

  const tabs = [
    { id: "map", label: "Карта", icon: Map },
    { id: "forum", label: "На лафче", icon: MessagesSquare },
    { id: "profile", label: "Профил", icon: UserRound }
  ] as const;

  return (
    <div data-sondi-mobile-app="1"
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
            Подземни и минерални води
          </div>
        </div>
        <MobileSocialNotifications
          onOpen={openForum}
          onCounts={setSocialCount}
        />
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

        {forumOpened && (
          <section
            className="absolute inset-0 flex flex-col bg-white"
            style={{
              visibility: tab === "forum" ? "visible" : "hidden",
              pointerEvents: tab === "forum" ? "auto" : "none"
            }}
          >
            <div className="flex items-center gap-2 border-b border-[#cde5eb] bg-white p-2">
              <button
                type="button"
                onClick={() => openForum("/forum")}
                className="rounded-xl bg-[#e5f5f8] px-3 py-2 text-sm font-semibold text-[#177f98]"
              >
                <span>На лафче</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    communityFrame.current?.contentWindow?.history.back();
                  } catch {
                    openForum("/forum");
                  }
                }}
                className="ml-auto flex items-center gap-1 px-3 py-2 text-sm text-[#177f98]"
              >
                <ArrowLeft size={17} /> Назад
              </button>
            </div>
            <iframe
              key={forumVersion}
              ref={communityFrame}
              name="sondi_mobile_community"
              src={forumUrl}
              title="На лафче"
              className="min-h-0 w-full flex-1 border-0"
            />
          </section>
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
                <ArrowLeft size={19} /> Назад
              </button>
              <span className="ml-auto text-sm font-semibold">
                Изтриване на акаунт
              </span>
            </div>
            <iframe
              name="sondi_mobile_community"
              src="/delete-account"
              title="Изтриване на акаунт"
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
                <ArrowLeft size={19} /> Назад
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
        className="grid grid-cols-3 border-t border-[#cde5eb] bg-white"
        style={{
          position: "relative", flexShrink: 0,
          touchAction: "manipulation",
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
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
              if (id === "forum") setForumOpened(true);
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
              {id === "forum" && socialCount > 0 && (
                <span className="absolute -right-3 -top-2 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white">
                  {socialCount > 99 ? "99+" : socialCount}
                </span>
              )}
            </span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}