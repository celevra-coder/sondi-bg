"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import {
  captureTrafficLanding,
  trackTrafficPage,
  cancelTrafficTracking
} from "@/lib/sondi-traffic-client";
import { createClient } from "@/lib/supabase-browser";
import {
  isSensitiveAnalyticsPath,
  inspectAnalyticsCampaignUrl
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

let clarityLoadTimer: number | undefined;
let clarityLoadRevision = 0;

function cancelClarityLoad() {
  clarityLoadRevision++;
  window.clearTimeout(clarityLoadTimer);
  clarityLoadTimer = undefined;
  resetAnalyticsEligibility();
}

function stopLoadedClarity() {
  cancelClarityLoad();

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


// SONDI_SAFE_CAMPAIGN_CLEANUP_V1

// SONDI_TRAFFIC_CONSENT_BRIDGE_V1

function trafficAnalyticsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SONDI_TRAFFIC_ENABLED === "true";
}

function observeTrafficPage() {

  if (!trafficAnalyticsEnabled()) return;

  try {

    if (
      window.localStorage.getItem(STORAGE_KEY) !== "granted"
    ){
      cancelTrafficTracking();
      return;
    }

    if (
      isSensitiveAnalyticsPath(window.location.pathname)
    ){
      cancelTrafficTracking();
      return;
    }

    captureTrafficLanding();

    void trackTrafficPage(
      window.location.pathname
    ).catch(() => {});

  } catch {
    // Traffic analytics must never interrupt navigation.
  }
}

function prepareAnalyticsLandingUrl(): boolean {

  try {

    if (
      window.localStorage.getItem(STORAGE_KEY) !== "granted" ||
      isSensitiveAnalyticsPath(window.location.pathname)
    ) {
      return false;
    }

    const campaign = inspectAnalyticsCampaignUrl(
      window.location.search,
      window.location.hash
    );

    if (!campaign.safe) return false;

    if (!campaign.cleanupRequired) return true;

    // Limit URL cleanup to the public homepage.
    // Other routes may require functional query parameters.

    if (window.location.pathname !== "/") {
      return false;
    }

    // SONDI_CAPTURE_BEFORE_CAMPAIGN_CLEANUP
    if (trafficAnalyticsEnabled()) {
      captureTrafficLanding();
    }

    // Do not persist or export raw campaign parameters.

    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname
    );

    return (
      window.location.search === "" &&
      window.location.hash === ""
    );

  } catch {
    return false;
  }
}

function loadClarity() {

  cancelClarityLoad();

  if (clarityWithdrawalInProgress) return;

  if (!prepareAnalyticsLandingUrl()) {
    stopLoadedClarity();
    return;
  }

  const revision = clarityLoadRevision;

  clarityLoadTimer = window.setTimeout(() => {
    clarityLoadTimer = undefined;

    if (revision !== clarityLoadRevision) return;

    void runClarityLoad(revision);

  }, 200);
}

async function runClarityLoad(revision: number) {

  if (
    revision !== clarityLoadRevision ||
    clarityWithdrawalInProgress
  ) return;

  if (
    process.env.NEXT_PUBLIC_SONDI_CLARITY_ENABLED !== "true"
  ) {
    return;
  }

  if (!prepareAnalyticsLandingUrl()) {
    stopLoadedClarity();
    return;
  }

  const eligible = await refreshAnalyticsEligibility();

  if (
    revision !== clarityLoadRevision ||
    clarityWithdrawalInProgress
  ) return;

  if (!eligible || !canUseAnalytics()) {
    stopLoadedClarity();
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
  const [greek, setGreek] = useState<boolean | null>(null);

  useEffect(() => {
    function updateLocale() {
      const path = pathname || "";
      const params = new URLSearchParams(location.search);

      if (
        path === "/gr" ||
        path.startsWith("/gr/") ||
        ["/terms/el", "/privacy/el", "/delete-account/el", "/cookies/el"].includes(path)
      ) {
        setGreek(true);
        return;
      }

      if (path === "/mobile" || path.startsWith("/mobile/")) {
        const active =
          document.documentElement.dataset.sondiMobileCountry;

        let saved = "";

        try {
          saved = localStorage.getItem("sondi_mobile_country") || "";
        } catch {}

        const value = active ||
          params.get("country") ||
          saved;

        setGreek(value === "GR" ||
          (value !== "BG" &&
            navigator.language.toLowerCase().startsWith("el")));
        return;
      }

      if ([
        "/login", "/register", "/forgot-password", "/reset-password"
      ].includes(path)) {
        const lang = params.get("lang");

        if (lang === "el" || lang === "bg") {
          setGreek(lang === "el");
          return;
        }

        let saved = "";

        try {
          saved = localStorage.getItem("sondi_mobile_country") || "";
        } catch {}

        setGreek(saved === "GR" ||
          (saved !== "BG" &&
            navigator.language.toLowerCase().startsWith("el")));
        return;
      }

      setGreek(false);
    }

    updateLocale();

    window.addEventListener("sondi-mobile-country", updateLocale);

    return () => {
      window.removeEventListener("sondi-mobile-country", updateLocale);
    };
  }, [pathname]);
  const [choice, setChoice] =
    useState<"granted" | "denied" | null>(null);

  // SONDI_CONSENT_INTERACTION_FIX_V1

  const [noticeAccepted, setNoticeAccepted] =
    useState(false);

  const [consentError, setConsentError] =
    useState("");

  useEffect(() => {
    let stored: string | null = null;

    try {
      stored = window.localStorage.getItem(STORAGE_KEY);

      setNoticeAccepted(
        window.localStorage.getItem(
          "sondi_traffic_notice_v1"
        ) === "granted"
      );

      syncAnalyticsConsentCookie(stored);
    } catch {
      setConsentError(
        "Браузърът ограничава запазването на настройките."
      );
    }

    observeTrafficPage();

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

    observeTrafficPage();

    if (isSensitiveAnalyticsPath(pathname)) {
      stopLoadedClarity();
      return;
    }

    void loadClarity();

    return () => {
      cancelClarityLoad();
    };
  }, [pathname]);

  useEffect(() => {
    const supabase = createClient();

    function invalidate() {
      cancelClarityLoad();
    }

    function onNavigation() {
      observeTrafficPage();
      loadClarity();
    }

    function onStorage(event: StorageEvent) {
      if (
        event.key === STORAGE_KEY ||
        event.key === null
      ) {
        invalidate();

        let stored: string | null = null;

        try {
          stored = window.localStorage.getItem(STORAGE_KEY);

          setNoticeAccepted(
            window.localStorage.getItem(
              "sondi_traffic_notice_v1"
            ) === "granted"
          );
        } catch {
          setNoticeAccepted(false);
        }
    syncAnalyticsConsentCookie(stored);

        setChoice(
          stored === "granted" || stored === "denied"
            ? stored
            : null
        );

        if (stored === "granted") {
          observeTrafficPage();
          void loadClarity();
        } else {
          cancelTrafficTracking();
          stopLoadedClarity();
        }
      }
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event) => {

      if (
        trafficAnalyticsEnabled() &&
        event === "SIGNED_OUT"
      ){
        cancelTrafficTracking();
      }

      loadClarity();
    });

    window.addEventListener("storage", onStorage);
    window.addEventListener("popstate", onNavigation);
    window.addEventListener("hashchange", onNavigation);
    window.addEventListener("pageshow", onNavigation);
    window.addEventListener("pagehide", invalidate);

    return () => {
      cancelClarityLoad();
      subscription.unsubscribe();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("popstate", onNavigation);
      window.removeEventListener("hashchange", onNavigation);
      window.removeEventListener("pageshow", onNavigation);
      window.removeEventListener("pagehide", invalidate);
      invalidate();
    };
  }, []);

  function saveChoice(
    value: "granted" | "denied"
  ) {
    setConsentError("");

    try {
      window.localStorage.setItem(
        "sondi_traffic_notice_v1",
        value
      );

      window.localStorage.setItem(
        STORAGE_KEY,
        value
      );
    } catch {
      if (value === "denied") {
        cancelTrafficTracking();
        cancelClarityLoad();
        signalClarityConsent(false);

        try {
          window.localStorage.removeItem(STORAGE_KEY);
          window.localStorage.removeItem(
            "sondi_traffic_notice_v1"
          );
          syncAnalyticsConsentCookie("denied");
        } catch {
          // Browser storage is unavailable.
        }
      }

      setConsentError(
        "Изборът не може да бъде запазен. " +
        "Провери настройките на браузъра и опитай отново."
      );

      return;
    }

    // The user's choice is stored independently
    // of optional analytics service availability.

    setChoice(value);
    setNoticeAccepted(value === "granted");

    try {
      syncAnalyticsConsentCookie(value);

      document.cookie =
        "sondi_traffic_notice_v1=" +
        value +
        "; Path=/; Max-Age=15552000; SameSite=Lax" +
        (location.protocol === "https:" ? "; Secure" : "");
    } catch {
      // Analytics clients still enforce their own
      // cookie and consent requirements.
    }

    resetAnalyticsEligibility();

    if (value === "granted") {
      observeTrafficPage();
      loadClarity();
    } else {
      cancelTrafficTracking();
      stopLoadedClarity();
    }

    window.dispatchEvent(
      new StorageEvent("storage", {
        key: STORAGE_KEY,
        newValue: value
      })
    );
  }

  if (greek === null || !pathname || isSensitiveAnalyticsPath(pathname)) {
    return null;
  }

  if ((pathname === "/cookies" || pathname === "/cookies/el") && choice !== null) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9999] p-4">
        <div className="pointer-events-auto mx-auto max-w-3xl rounded-2xl border border-[#cfe0e3] bg-white p-4 shadow-xl">
          <div className="text-sm font-bold text-[#173f48]">
            {greek ? "Ρυθμίσεις αναλυτικών στατιστικών" : "Настройки за аналитична статистика"}
          </div>
          <p className="mt-2 text-xs">
            {greek
              ? "Τα αναλυτικά στατιστικά περιλαμβάνουν τη χρήση της πλατφόρμας, τις επισκέψεις, τις γενικές πηγές επισκεψιμότητας και την αξιολόγηση διαφημιστικών καμπανιών. Η εσωτερική λειτουργία στατιστικών δεν αποθηκεύει μόνιμα αναγνωριστικά επισκεπτών."
              : "Аналитичната статистика включва използването на платформата, посещаемостта, общите източници на трафик и оценката на рекламните кампании. Не се съхраняват постоянни идентификатори на посетителите в собствения модул за посещаемост."}
          </p>
          <p className="mt-2 text-xs">
            {greek ? "Τρέχουσα επιλογή:" : "Текущ избор:"} {choice === "granted"
              ? (greek ? "Επιτρεπόμενα στατιστικά" : "Разрешена статистика")
              : (greek ? "Μόνο απαραίτητες τεχνολογίες" : "Само необходими технологии")}
          </p>
          {consentError && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {greek ? (consentError.startsWith("Браузърът") ? "Το πρόγραμμα περιήγησης περιορίζει την αποθήκευση των ρυθμίσεων." : "Η επιλογή δεν μπορεί να αποθηκευτεί. Ελέγξτε τις ρυθμίσεις του προγράμματος περιήγησης και δοκιμάστε ξανά.") : consentError}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button"
              onClick={() => saveChoice("denied")}
              className="rounded-xl border px-4 py-2 text-sm">
              {greek ? "Απόρριψη αναλυτικών στατιστικών" : "Отказвам аналитичната статистика"}
            </button>
            <button type="button"
              onClick={() => saveChoice("granted")}
              className="rounded-xl bg-[#173f48] px-4 py-2 text-sm text-white">
              {greek ? "Αποδοχή στατιστικών" : "Разрешавам статистиката"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (
    choice !== null &&
    !consentError &&
    (
      !trafficAnalyticsEnabled() ||
      choice === "denied" ||
      noticeAccepted
    )
  ) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9999] px-4 pb-4 sm:px-6 sm:pb-6 [@media(max-height:450px)]:pb-2">
      <div className="pointer-events-auto mx-auto max-w-4xl rounded-2xl border border-[#cfe0e3] bg-white p-5 shadow-[0_18px_60px_rgba(13,50,60,.22)] sm:flex sm:items-center sm:justify-between sm:gap-6 [@media(max-height:450px)]:max-h-[36dvh] [@media(max-height:450px)]:overflow-y-auto [@media(max-height:450px)]:overscroll-contain [@media(max-height:450px)]:p-3 [@media(max-height:450px)]:items-start [@media(max-height:450px)]:gap-3">
        <div>
          <div className="text-sm font-bold text-[#173f48]">
            {greek ? "Cookies και ανάλυση" : "\u0411\u0438\u0441\u043a\u0432\u0438\u0442\u043a\u0438 \u0438 \u0430\u043d\u0430\u043b\u0438\u0437"}
          </div>

          <p className="mt-1 max-w-2xl text-xs leading-5 text-[#617a81]">
            {greek ? "Το SONDI.BG χρησιμοποιεί τεχνικά απαραίτητες τεχνολογίες. Με τη συγκατάθεσή σας καταγράφουμε στατιστικά συμβάντα σχετικά με τη χρήση χαρτών, αναλύσεων, της Luna και του φόρουμ. Με την ίδια συγκατάθεση μπορούμε να καταγράφουμε επισκέψεις δημόσιων ενοτήτων, τη γενική πηγή επισκεψιμότητας και την αποτελεσματικότητα διαφημιστικών καμπανιών. Τα εσωτερικά στατιστικά δεν περιλαμβάνουν κείμενα συνομιλιών, ακριβείς συντεταγμένες ή διευθύνσεις email. Το Microsoft Clarity μπορεί να χρησιμοποιείται μετά από συγκατάθεση και ενεργοποίηση της υπηρεσίας. Μπορείτε να αλλάξετε την επιλογή σας στη σελίδα cookies." : "SONDI.BG използва технически необходими технологии. С ваше съгласие отчитаме статистически събития за използването на картите, анализите, Луна и форума. Със същото аналитично съгласие можем да отчитаме посещенията на публични раздели, общия източник на трафика и ефективността на рекламните кампании. Собствената статистика не включва текстове на разговори, точни координати или имейл адреси. Microsoft Clarity може да се използва за анализ на посещенията и потребителските взаимодействия след съгласие и активиране на услугата. Можете да промените избора си от страницата за бисквитки."}
            {" "}
            <a
              href={greek ? "/cookies/el" : "/cookies"}
              className="font-semibold text-[#177f98] underline"
            >
              {greek ? "Μάθετε περισσότερα" : "\u041d\u0430\u0443\u0447\u0435\u0442\u0435 \u043f\u043e\u0432\u0435\u0447\u0435"}
            </a>
          </p>
        </div>

        {consentError && (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {greek ? (consentError.startsWith("Браузърът") ? "Το πρόγραμμα περιήγησης περιορίζει την αποθήκευση των ρυθμίσεων." : "Η επιλογή δεν μπορεί να αποθηκευτεί. Ελέγξτε τις ρυθμίσεις του προγράμματος περιήγησης και δοκιμάστε ξανά.") : consentError}
          </p>
        )}

        <div className="mt-4 flex shrink-0 flex-col gap-2 sm:mt-0 sm:flex-row">
          <button
            type="button"
            onClick={() => saveChoice("denied")}
            className="rounded-xl border border-[#bfd3d7] bg-white px-4 py-2.5 text-xs font-bold text-[#365d66]"
          >
            {greek ? "Μόνο τα απαραίτητα" : "\u0421\u0430\u043c\u043e \u043d\u0435\u043e\u0431\u0445\u043e\u0434\u0438\u043c\u0438"}
          </button>

          <button
            type="button"
            onClick={() => saveChoice("granted")}
            className="rounded-xl bg-[#173f48] px-4 py-2.5 text-xs font-bold text-white"
          >
            {greek ? "Αποδοχή αναλυτικών cookies" : "\u041f\u0440\u0438\u0435\u043c\u0430\u043c \u0430\u043d\u0430\u043b\u0438\u0442\u0438\u0447\u043d\u0438"}
          </button>
        </div>
      </div>
    </div>
  );
}
