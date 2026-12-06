"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import {
  isSensitiveAnalyticsPath
} from "@/lib/sondi-analytics-policy";

// SONDI_ANALYTICS_NAVIGATION_V2
import {
  refreshAnalyticsEligibility,
  resetAnalyticsEligibility,
  canUseAnalytics,
  getAnalyticsUserType,
  clarityTag
} from "@/lib/clarity-client";

// SONDI_ANALYTICS_CONSENT_V2

const CLARITY_ID = "ye4vsbb4fe";
const STORAGE_KEY = "sondi_analytics_consent_v2";

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

function isRecordingReleaseEnabled(): boolean { return true; }
function signalClarityConsent(
  granted: boolean
) {
  if (
    typeof window.clarity !== "function"
  ) return;

  try {
    window.clarity("consentv2", {
      analytics_Storage: granted
        ? "granted" : "denied",
      ad_Storage: "denied"
    });
  } catch {
    // Consent withdrawal must continue
    // even if the external API is unavailable.
  }
}

let clarityWithdrawalInProgress = false;

function stopLoadedClarity() {
  if (clarityWithdrawalInProgress) return;
  const script = document.getElementById(
    "sondi-clarity-script"
  );

  if (!script && typeof window.clarity !== "function") {
    return;
  }

  clarityWithdrawalInProgress = true;

  signalClarityConsent(false);
  script?.remove();

  window.location.reload();
}

async function loadClarity() {
  if (
    process.env.NEXT_PUBLIC_SONDI_CLARITY_ENABLED !== "true"
  ) {
    return;
  }

  if (!(await refreshAnalyticsEligibility())) {
    return;
  }

  if (!canUseAnalytics()) {
    return;
  }

  // Session recording remains disabled until
  // navigation privacy tests are completed.
  if (!isRecordingReleaseEnabled()) {
    return;
  }
  if (process.env.NEXT_PUBLIC_SONDI_CLARITY_ENABLED !== "true") {
    return;
  }
  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "::1"
  ) {
    return;
  }
  if (document.getElementById("sondi-clarity-script")) {
    return;
  }

  window.clarity =
    window.clarity ||
    function (...args: unknown[]) {
      const fn = window.clarity as
        | ((...values: unknown[]) => void)
        | undefined;

      const queueHost = fn as
        | (((...values: unknown[]) => void) & {
            q?: unknown[][];
          })
        | undefined;

      if (queueHost) {
        queueHost.q = queueHost.q || [];
        queueHost.q.push(args);
      }
    };

  const script = document.createElement("script");
  script.id = "sondi-clarity-script";
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;

    signalClarityConsent(true);

  document.head.appendChild(script);

  const userType = getAnalyticsUserType();

  if (userType !== "unknown") {
    clarityTag("user_type", userType);
  }
}

function syncAnalyticsConsentCookie(
  value: string | null
) {
  if (
    !["sondi.bg","www.sondi.bg"]
      .includes(window.location.hostname)
  ) return;

  if (value === "granted") {
    document.cookie =
      "sondi_analytics_consent_v2=granted; Path=/; Max-Age=15552000; SameSite=Lax; Secure";
  } else {
    document.cookie =
      "sondi_analytics_consent_v2=; Path=/; Max-Age=0; SameSite=Lax; Secure";
  }
}

export default function AnalyticsConsent() {
  const pathname = usePathname();
  const [choice, setChoice] =
    useState<"granted" | "denied" | null>(null);

  useEffect(() => {
    const stored =
      window.localStorage.getItem(STORAGE_KEY);
    syncAnalyticsConsentCookie(stored);

    if (
      stored === "granted" ||
      stored === "denied"
    ) {
      setChoice(stored);

      if (stored === "granted") {
        void loadClarity();
      }
    }
  }, []);


  useEffect(() => {
    resetAnalyticsEligibility();

    if (!pathname) return;

    if (isSensitiveAnalyticsPath(pathname)) {
      stopLoadedClarity();
      return;
    }

    void loadClarity();

    return () => {
      resetAnalyticsEligibility();
    };
  }, [pathname]);

  useEffect(() => {
    const supabase = createClient();

    function invalidate() {
      resetAnalyticsEligibility();
    }

    function onStorage(event: StorageEvent) {
      if (
        event.key === STORAGE_KEY ||
        event.key === null
      ) {
        invalidate();

        const stored = window.localStorage.getItem(
          STORAGE_KEY
        );
    syncAnalyticsConsentCookie(stored);

        setChoice(
          stored === "granted" || stored === "denied"
            ? stored
            : null
        );

        if (stored === "granted") {
          void loadClarity();
        } else {
          stopLoadedClarity();
        }
      }
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(() => {
      invalidate();
    });

    window.addEventListener("storage", onStorage);
    window.addEventListener("popstate", invalidate);
    window.addEventListener("hashchange", invalidate);
    window.addEventListener("pagehide", invalidate);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("popstate", invalidate);
      window.removeEventListener("hashchange", invalidate);
      window.removeEventListener("pagehide", invalidate);
      invalidate();
    };
  }, []);

  function saveChoice(
    value: "granted" | "denied"
  ) {
    window.localStorage.setItem(
      STORAGE_KEY,
      value
    );
    syncAnalyticsConsentCookie(value);

    resetAnalyticsEligibility();
    setChoice(value);

    if (value === "granted") {
      void loadClarity();
    } else {
      stopLoadedClarity();
    }

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: STORAGE_KEY,
        newValue: value
      })
    );
  }

  if (!pathname || isSensitiveAnalyticsPath(pathname)) {
    return null;
  }

  if (pathname === "/cookies" && choice !== null) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9999] p-4">
        <div className="pointer-events-auto mx-auto max-w-3xl rounded-2xl border border-[#cfe0e3] bg-white p-4 shadow-xl">
          <div className="text-sm font-bold text-[#173f48]">
            Настройки за аналитична статистика
          </div>
          <p className="mt-2 text-xs">
            Текущ избор: {choice === "granted"
              ? "Разрешена статистика"
              : "Само необходими технологии"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button"
              onClick={() => saveChoice("denied")}
              className="rounded-xl border px-4 py-2 text-sm">
              Отказвам аналитичната статистика
            </button>
            <button type="button"
              onClick={() => saveChoice("granted")}
              className="rounded-xl bg-[#173f48] px-4 py-2 text-sm text-white">
              Разрешавам статистиката
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (choice !== null) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9999] px-4 pb-4 sm:px-6 sm:pb-6">
      <div className="pointer-events-auto mx-auto max-w-4xl rounded-2xl border border-[#cfe0e3] bg-white p-5 shadow-[0_18px_60px_rgba(13,50,60,.22)] sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <div className="text-sm font-bold text-[#173f48]">
            {"\u0411\u0438\u0441\u043a\u0432\u0438\u0442\u043a\u0438 \u0438 \u0430\u043d\u0430\u043b\u0438\u0437"}
          </div>

          <p className="mt-1 max-w-2xl text-xs leading-5 text-[#617a81]">
            {"SONDI.BG използва технически необходими технологии. С ваше съгласие отчитаме статистически събития за използването на картите, анализите, Луна и форума. Собствената статистика не включва текстове на разговори, точни координати или имейл адреси. Microsoft Clarity може да се използва за анализ на посещенията и потребителските взаимодействия след съгласие и активиране на услугата. Можете да промените избора си от страницата за бисквитки."}
            {" "}
            <a
              href="/cookies"
              className="font-semibold text-[#177f98] underline"
            >
              {"\u041d\u0430\u0443\u0447\u0435\u0442\u0435 \u043f\u043e\u0432\u0435\u0447\u0435"}
            </a>
          </p>
        </div>

        <div className="mt-4 flex shrink-0 flex-col gap-2 sm:mt-0 sm:flex-row">
          <button
            type="button"
            onClick={() => saveChoice("denied")}
            className="rounded-xl border border-[#bfd3d7] bg-white px-4 py-2.5 text-xs font-bold text-[#365d66]"
          >
            {"\u0421\u0430\u043c\u043e \u043d\u0435\u043e\u0431\u0445\u043e\u0434\u0438\u043c\u0438"}
          </button>

          <button
            type="button"
            onClick={() => saveChoice("granted")}
            className="rounded-xl bg-[#173f48] px-4 py-2.5 text-xs font-bold text-white"
          >
            {"\u041f\u0440\u0438\u0435\u043c\u0430\u043c \u0430\u043d\u0430\u043b\u0438\u0442\u0438\u0447\u043d\u0438"}
          </button>
        </div>
      </div>
    </div>
  );
}
