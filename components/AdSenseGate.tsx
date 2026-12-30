"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase-browser";

const SCRIPT_ID = "sondi-adsense-script";
const PUBLISHER = "ca-pub-9282527731238854";

function allowedPath(pathname: string) {
  // Navigation-only screens are not AdSense destinations.
  const navigationOnly = [
    "/knowledge",
    "/knowledge/groundwater",
    "/knowledge/geology",
    "/knowledge/water-quality",
    "/knowledge/monitoring",
    "/knowledge/resources",
    "/knowledge/exploration",
    "/knowledge/practice",
    "/drilling",
    "/grupa",
  ];

  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  if (navigationOnly.includes(normalizedPath)) return false;

  const publicPages = [
    "/",
    "/explore",
    "/about",
    "/geology",
    "/sources",
  ];

  const publicSections = [
    "/knowledge/",
    "/drilling/",
    "/services/",


  ];

  return (
    publicPages.includes(pathname) ||
    publicSections.some((prefix) =>
      pathname.startsWith(prefix)
    )
  );
}

export default function AdSenseGate() {
  const pathname = usePathname();
  const loaded = useRef(false);

  const [footerTarget, setFooterTarget] =
    useState<HTMLElement | null>(null);

  useEffect(() => {
    function syncFooter() {
      setFooterTarget(
        document.getElementById("sondi-ad-consent-footer")
      );
    }

    syncFooter();

    const observer = new MutationObserver(syncFooter);

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => observer.disconnect();
  }, [pathname]);

  // SONDI_CONSENT_SEQUENCE_V1
  const [analyticsChoiceMade, setAnalyticsChoiceMade] =
    useState(false);

  useEffect(() => {
    const key = "sondi_analytics_consent_v2";

    function syncChoice() {
      try {
        const value = window.localStorage.getItem(key);

        setAnalyticsChoiceMade(
          value === "granted" || value === "denied"
        );
      } catch {
        setAnalyticsChoiceMade(false);
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) {
        syncChoice();
      }
    }

    syncChoice();

    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const [consentApiReady, setConsentApiReady] =
    useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!analyticsChoiceMade) return;

    // Keep the Android application and embedded
    // mobile views free of Google advertisements.
    if (
      window.self !== window.top ||
      "SondiNativePush" in window ||
      "SondiAndroidBilling" in window ||
      pathname === "/mobile" ||
      pathname.startsWith("/mobile/")
    ) return;

    if (
      window.location.hostname !== "www.sondi.bg" &&
      window.location.hostname !== "sondi.bg"
    ) return;

    if (!allowedPath(pathname)) {
      if (loaded.current) {
        window.location.reload();
      }
      return;
    }

    let active = true;
    let revision = 0;
    const supabase = createClient();

    async function checkEligibility() {
      const current = ++revision;

      try {
        const response = await fetch(
          "/api/adsense-eligibility",
          {
            credentials: "same-origin",
            cache: "no-store",
          }
        );

        if (!active || current !== revision) return;

        if (!response.ok) {
          throw new Error("Eligibility unavailable");
        }

        const data = await response.json();

        if (!active || current !== revision) return;

        if (
          data.eligible !== true ||
          !allowedPath(window.location.pathname)
        ) {
          if (loaded.current) window.location.reload();
          return;
        }

        if (document.getElementById(SCRIPT_ID)) {
          loaded.current = true;
          return;
        }

        const script = document.createElement("script");

        script.id = SCRIPT_ID;
        script.async = true;
        script.crossOrigin = "anonymous";
        script.src =
          "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
          PUBLISHER;

        loaded.current = true;
        document.head.appendChild(script);

      } catch {
        if (
          active &&
          current === revision &&
          loaded.current
        ) {
          window.location.reload();
        }
      }
    }

    void checkEligibility();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(() => {
        if (active) void checkEligibility();
      }, 0);
    });

    function onFocus() {
      void checkEligibility();
    }

    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("focus", onFocus);
    };

  }, [pathname, analyticsChoiceMade]);

  useEffect(() => {

    let active = true;

    setConsentApiReady(false);

    if (!analyticsChoiceMade) return;

    function registerConsentCallback() {

      if (
        !document.getElementById(SCRIPT_ID)
      ) return;

      const host = window as unknown as {
        googlefc?: {
          callbackQueue?: Array<
            Record<string, () => void>
          >;
          showRevocationMessage?: () => void;
        };
      };

      host.googlefc =
        host.googlefc || {};

      host.googlefc.callbackQueue =
        host.googlefc.callbackQueue || [];

      host.googlefc.callbackQueue.push({
        CONSENT_API_READY: () => {

          if (
            active &&
            typeof host.googlefc
              ?.showRevocationMessage === "function"
          ) {

            setConsentApiReady(true);

          }

        },
      });

    }

    registerConsentCallback();

    const observer = new MutationObserver(
      registerConsentCallback
    );

    observer.observe(document.head, {
      childList: true,
    });

    return () => {

      active = false;
      observer.disconnect();

    };

  }, [pathname, analyticsChoiceMade]);

  if (
    !footerTarget || !analyticsChoiceMade || !consentApiReady ||
    !allowedPath(pathname)
  ) return null;

  return createPortal(
    <button

      type="button"

      className="cursor-pointer text-left text-sm text-white/55 transition hover:text-white hover:underline"

      onClick={() => {

        const host = window as unknown as {
          googlefc?: {
            callbackQueue?: Array<
              Record<string, () => void>
            >;
            showRevocationMessage?: () => void;
          };
        };

        host.googlefc?.showRevocationMessage?.();

      }}

    >

      Настройки на рекламното съгласие

    </button>,
    footerTarget
  );
}
