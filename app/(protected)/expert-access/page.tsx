"use client";

import { recordNativeAnalytics } from "@/lib/sondi-native-analytics-client";

import {
  clarityEvent,
  clarityTag,
} from "@/lib/clarity-client";

import { useEffect, useMemo, useState, useRef } from "react";

import ExpertPricingPlans, {
  type ExpertPricingPlan,
} from "@/components/ExpertPricingPlans";

type PreviousAnalysis = {
  id: string;
  created_at: string;
  analysis_version: number;
  charged_cents: number;
  payment_type: string;
  update_available: boolean;
};

type AccessStatus = {
  authenticated: boolean;
  public_free_access?: boolean;
  payment_v2_enabled?: boolean;
  admin?: boolean;
  unlimited?: boolean;
  time_access_expires_at?: string | null;
  current_version?: number;
  analysis_key?: string;
  free_analyses_remaining?: number;
  paid_balance_cents?: number;
  analysis_price_cents?: number;
  can_top_up?: boolean;
  previous_analysis?: PreviousAnalysis | null;
};

const TIERS = [
  {
    key: "199",
    amount: "1,99 €",
    rate: "1,99 € / анализ",
    analyses: "1 анализ",
  },
  {
    key: "500",
    amount: "5,00 €",
    rate: "1,25 € / анализ",
    analyses: "4 анализа",
  },
  {
    key: "1000",
    amount: "10,00 €",
    rate: "1,00 € / анализ",
    analyses: "10 анализа",
  },
  {
    key: "2000",
    amount: "20,00 €",
    rate: "0,80 € / анализ",
    analyses: "25 анализа",
  },
];

function euro(cents: number) {
  return (cents / 100)
    .toFixed(2)
    .replace(".", ",") + " €";
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("bg-BG", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function ExpertAccessPage() {
  const [status, setStatus] =
    useState<AccessStatus | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [starting, setStarting] =
    useState(false);

  const [checkoutTier, setCheckoutTier] =
    useState<string | null>(null);

  const [paymentPlan, setPaymentPlan] =
    useState<ExpertPricingPlan | null>(null);

  const [paymentConflict, setPaymentConflict] =
    useState(false);

  const [cancellingCheckout, setCancellingCheckout] =
    useState(false);

  const paymentLock = useRef(false);
  const automaticStartLock = useRef(false);
  const analysisStartLock = useRef(false);

  const [error, setError] =
    useState("");

  const [query, setQuery] =
    useState("");

  useEffect(() => {
    setQuery(window.location.search);
  }, []);

  const params = useMemo(
    () => new URLSearchParams(query),
    [query]
  );

  const lat = params.get("lat") || "";
  const lng = params.get("lng") || "";
  const gwb = params.get("gwb") || "";
  const gwbsRaw =
    params.get("gwbs") || "";

  const gwbs = gwbsRaw
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);

  useEffect(() => {
    async function loadAccess() {
      setLoading(true);
      setError("");

      try {
        const accessParams =
          new URLSearchParams();

        accessParams.set("lat", lat);
        accessParams.set("lng", lng);

        const response = await fetch(
          `/api/expert-access?${accessParams.toString()}`,
          {
            cache: "no-store",
          }
        );

        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            data?.error ||
              "Неуспешна проверка на достъпа."
          );
        }

        setStatus(data);

        const clarityUserState =
          data?.admin
            ? "admin"
            : data?.authenticated
              ? "registered"
              : "guest";

        clarityTag(
          "user_state",
          clarityUserState
        );
        clarityTag(
          "funnel_stage",
          "expert_access"
        );
        clarityEvent(
          "expert_access_viewed"
        );

      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Възникна грешка."
        );
      } finally {
        setLoading(false);
      }
    }

    if (!query) { return; }

    if (!lat || !lng) {
      setError(
        "Липсват координати за SONDI EXPERT анализа."
      );
      setLoading(false);
      return;
    }

    void loadAccess();
  }, [query, lat, lng]);

  function rememberReturn() {
    const target =
      `${window.location.pathname}${window.location.search}${window.location.hash}`;

    document.cookie =
      `sondi_auth_next=${encodeURIComponent(target)}; path=/; max-age=3600; samesite=lax`;
  }

  async function startAnalysis() {
    if (starting || paymentLock.current || analysisStartLock.current) {
      return;
    }

    analysisStartLock.current = true;
    setStarting(true);
    setError("");

    clarityTag(
      "user_state",
      status?.admin
        ? "admin"
        : status?.authenticated
          ? "registered"
          : "guest"
    );
    clarityEvent(
      "expert_analysis_clicked"
    );


    try {
      const queryParams:
        Record<string, string> = {};

      params.forEach((value, key) => {
        queryParams[key] = value;
      });

      const response = await fetch(
        "/api/expert-start",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({ publicFreeRequired: status?.public_free_access === true,
            lat,
            lng,
            gwb,
            gwbs,
            queryParams,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        if (
          data?.error ===
            "no_expert_access" ||
          data?.error ===
            "insufficient_expert_balance"
        ) {
          setStatus(current =>
            current
              ? {
                  ...current,
                  free_analyses_remaining:
                    0,
                }
              : current
          );

          throw new Error(
            "Няма достатъчен EXPERT баланс за нов анализ."
          );
        }

        throw new Error(
          data?.error ||
            "Анализът не можа да бъде стартиран."
        );
      }

      clarityTag(
        "funnel_stage",
        "expert_started"
      );
      clarityEvent(
        "expert_analysis_started"
      );


      const proParams =
        new URLSearchParams(params);

      if (data.analysis_id) {
        proParams.set(
          "analysis_id",
          String(data.analysis_id)
        );
      }

      const target =
        params.get("target") === "driller"
          ? "driller"
          : params.get("target") === "depth-structure"
            ? "depth-structure"
            : "pro";

      if (target === "driller") {
        proParams.delete("target");

        window.location.replace(
          `/geology/report?${proParams.toString()}`
        );
      } else if (target === "depth-structure") {
        void recordNativeAnalytics({
          event: "depth_analysis_start",
          section: "depth_analysis"
        });

        window.location.replace(
          `/depth-structure?${proParams.toString()}`
        );
      } else {
        window.location.replace(
          `/pro?${proParams.toString()}`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Възникна грешка."
      );
      analysisStartLock.current = false;
      setStarting(false);
    }
  }

  async function startCheckout(
    tier: string
  ) {
    if (checkoutTier) {
      return;
    }

    clarityTag("funnel_stage", "checkout_clicked");
    clarityTag("checkout_tier", tier);
    clarityEvent("expert_checkout_clicked");

    setCheckoutTier(tier);
    setError("");

    try {
      const response = await fetch(
        "/api/stripe/checkout",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            tier,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        if (
          response.status === 409
        ) {
          throw new Error(
            data?.message ||
              "Първо използвайте текущия си баланс."
          );
        }

        throw new Error(
          data?.error ||
            "Неуспешно стартиране на плащането."
        );
      }

      if (!data?.url) {
        throw new Error(
          "Stripe не върна адрес за плащане."
        );
      }

      clarityTag("funnel_stage", "checkout_redirected");
      clarityTag("checkout_tier", tier);
      clarityEvent("expert_checkout_redirected");

      window.location.href =
        data.url;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Възникна грешка."
      );
      setCheckoutTier(null);
    }
  }

  async function startNewCheckout(plan: ExpertPricingPlan) {

    if (
      paymentLock.current ||
      starting ||
      !status?.authenticated ||
      !status.payment_v2_enabled ||
      status.admin ||
      status.unlimited
    ) {
      return;
    }

    paymentLock.current = true;
    setPaymentPlan(plan);
    setPaymentConflict(false);
    setError("");

    try {

      const target =
        params.get("target") === "driller"
          ? "driller"
          : params.get("target") === "depth-structure"
            ? "depth-structure"
            : "pro";

      const response = await fetch(
        "/api/stripe/expert-checkout",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            plan,
            target,
            lat,
            lng,
            gwb,
            gwbs,
          }),
        }
      );

      const data = await response.json();

      if (
        response.ok &&
        data.already_purchased === true &&
        typeof data.analysis_id === "string"
      ) {

        const reportParams =
          new URLSearchParams();

        // SONDI_FORUM_RESTORED_ANALYSIS_CONTEXT_V1
        for (const key of ["lat", "lng", "gwb", "gwbs", "forum_share"]) {

          const value = params.get(key);

          if (value) {
            reportParams.set(key, value);
          }
        }

        reportParams.set(
          "analysis_id",
          data.analysis_id
        );

        const path =
          target === "driller"
            ? "/geology/report"
            : target === "depth-structure"
              ? "/depth-structure"
              : "/pro";

        if (target === "depth-structure") {
          void recordNativeAnalytics({
            event: "depth_analysis_reopen",
            section: "depth_analysis"
          });
        }

        window.location.replace(
          `${path}?${reportParams.toString()}`
        );

        return;
      }

      if (
        response.ok &&
        data.processing === true &&
        typeof data.session_id === "string" &&
        /^cs_live_[a-zA-Z0-9]+$/.test(data.session_id)
      ) {

        window.location.replace(
          `/expert-payment-return?session_id=${encodeURIComponent(data.session_id)}`
        );

        return;
      }

      if (!response.ok) {

        if (
          data.error === "OTHER_CHECKOUT_ALREADY_OPEN" ||
          data.error === "CHECKOUT_STATE_UNRESOLVED"
        ) {

          setPaymentConflict(true);

          throw new Error(
            "Имате незавършено плащане. Можете да го прекратите, преди да изберете нов план."
          );
        }

        if (
          data.error === "EXISTING_SUBSCRIPTION" ||
          data.error === "UNLIMITED_ACCESS_ALREADY_ACTIVE"
        ) {

          throw new Error(
            "Вече имате абонамент. Проверете състоянието му в личния си профил."
          );
        }

        throw new Error(
          "Плащането не можа да бъде стартирано. Опитайте отново."
        );
      }

      if (typeof data.url !== "string") {
        throw new Error("Липсва адрес за плащане.");
      }

      const checkoutUrl = new URL(data.url);

      if (
        checkoutUrl.protocol !== "https:" ||
        checkoutUrl.hostname !== "checkout.stripe.com"
      ) {
        throw new Error("Невалиден адрес за плащане.");
      }

      clarityTag("funnel_stage", "checkout_redirected");
      clarityTag("checkout_tier", plan);
      clarityEvent("expert_checkout_redirected");

      window.location.assign(checkoutUrl.href);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Възникна грешка при плащането."
      );

      paymentLock.current = false;
      setPaymentPlan(null);
    }
  }

  async function cancelPendingCheckout() {

    if (paymentLock.current) return;

    paymentLock.current = true;
    setCancellingCheckout(true);
    setError("");

    try {

      const response = await fetch(
        "/api/stripe/expert-checkout-cancel",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      const data = await response.json();

      if (
        data.processing === true &&
        typeof data.session_id === "string" &&
        /^cs_live_[a-zA-Z0-9]+$/.test(data.session_id)
      ) {

        window.location.replace(
          `/expert-payment-return?session_id=${encodeURIComponent(data.session_id)}`
        );

        return;
      }

      if (
        !response.ok ||
        data.success !== true
      ) {
        throw new Error(
          "Незавършеното плащане не може да бъде прекратено в момента. Не плащайте повторно."
        );
      }

      setPaymentConflict(false);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Неуспешно прекратяване."
      );

    } finally {

      paymentLock.current = false;
      setCancellingCheckout(false);
    }
  }

  const freeRemaining =
    status?.free_analyses_remaining ??
    0;

  const paidBalance =
    status?.paid_balance_cents ?? 0;

  const activePrice =
    status?.analysis_price_cents ?? 0;

  const previous =
    status?.previous_analysis || null;

  const previousAnalysisHref = (() => {
    if (!previous) {
      return "";
    }

    const previousParams =
      new URLSearchParams(params);

    previousParams.set(
      "analysis_id",
      previous.id
    );

    if (
      params.get("target") === "driller"
    ) {
      previousParams.delete("target");

      return `/geology/report?${previousParams.toString()}`;
    }

    if (
      params.get("target") === "depth-structure"
    ) {
      return `/depth-structure?${previousParams.toString()}`;
    }

    return `/pro?${previousParams.toString()}`;
  })();
  const canStart =
    Boolean(status?.public_free_access && status?.authenticated) ||
    Boolean(status?.admin) ||
    Boolean(status?.unlimited) ||
    freeRemaining > 0 ||
    (
      activePrice > 0 &&
      paidBalance >= activePrice
    );

  // SONDI_AUTOMATIC_PUBLIC_FREE_ANALYSIS_V1

  const automaticFreeMode =
    status?.public_free_access === true &&
    status?.authenticated === true;

  const validAutomaticLocation =
    lat.trim() !== "" &&
    lng.trim() !== "" &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    Number(lat) >= -90 &&
    Number(lat) <= 90 &&
    Number(lng) >= -180 &&
    Number(lng) <= 180;

  useEffect(() => {
    if (
      loading ||
      starting ||
      error ||
      !automaticFreeMode ||
      !validAutomaticLocation ||
      automaticStartLock.current
    ) {
      return;
    }

    automaticStartLock.current = true;
    void startAnalysis();
  }, [
    loading,
    starting,
    error,
    automaticFreeMode,
    validAutomaticLocation,
    query
  ]);

  if (automaticFreeMode) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f2f8f8] px-5">
        <section
          className="w-full max-w-lg rounded-[30px] border border-[#d9e7e9] bg-white p-10 text-center shadow-[0_24px_80px_rgba(20,63,73,.10)]"
          aria-live="polite"
        >
          <div className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#56858e]">
            SONDI.BG
          </div>

          {error || !validAutomaticLocation ? (
            <>
              <h1 className="mt-4 text-xl font-bold text-[#173f48]">
                Анализът не можа да стартира
              </h1>

              <p className="mt-3 text-sm text-[#526e75]">
                {error || "Невалидни координати."}
              </p>

              {validAutomaticLocation && (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void startAnalysis()}
                  className="mt-5 rounded-xl bg-[#173f48] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  Опитай отново
                </button>
              )}

              <a
                href="/map"
                className="mt-4 block text-sm font-semibold text-[#177f98]"
              >
                Обратно към картата
              </a>
            </>
          ) : (
            <>
              <div className="mx-auto mt-7 h-12 w-12 animate-spin rounded-full border-4 border-[#d9e7e9] border-t-[#177f98]" />

              <h1 className="mt-6 text-2xl font-bold text-[#173f48]">
                Подготвяме вашия геоложки анализ
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#526e75]">
                Анализираме зададената локация. Моля, имайте търпение — това може да отнеме до около 2 минути.
              </p>

              <p className="mt-3 text-sm text-[#526e75]">
                {lat}, {lng}
              </p>
            </>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-12 sm:px-6">
      <section className="mx-auto max-w-4xl rounded-[30px] border border-[#d9e7e9] bg-white p-6 shadow-[0_24px_80px_rgba(20,63,73,.10)] sm:p-10">
        <div className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#56858e]">
          SONDI EXPERT
        </div>

        <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#173f48]">
          Професионален анализ на избраната точка
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#6b8187]">
          Координати:{" "}
          <strong className="text-[#365c65]">
            {lat || "—"}, {lng || "—"}
          </strong>
          {gwb ? (
            <>
              {" · "}
              ПВТ:{" "}
              <strong className="text-[#365c65]">
                {gwb}
              </strong>
            </>
          ) : null}
        </p>


        {error && (
          <div className="mt-6 rounded-2xl border border-[#efb5b5] bg-[#fff1f1] px-4 py-3 text-sm font-semibold text-[#a12626]">
            {error}
          </div>
        )}

        {!loading &&
          status &&
          !status.authenticated && (
            <div className="mt-8 rounded-[24px] border border-[#d9e7e9] bg-[#f7fbfb] p-6">
              <h2 className="text-xl font-bold text-[#173f48]">
                Влезте в профила си
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#6b8187]">
                {status.public_free_access
                  ? "Всички анализи са безплатни. Влезте или създайте безплатен профил, за да продължите."
                  : "SONDI EXPERT анализите се запазват в личния ви профил. Новата регистрация включва 1 безплатен EXPERT анализ."}
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <a
                  href="/login"
                  onClick={() => {
                    clarityEvent(
                      "expert_login_clicked"
                    );
                    rememberReturn();
                  }}
                  className="inline-flex items-center justify-center rounded-xl bg-[#173f48] px-5 py-3 text-sm font-bold text-white"
                >
                  Вход
                </a>

                <a
                  href="/register"
                  onClick={() => {
                    clarityEvent(
                      "expert_register_clicked"
                    );
                    rememberReturn();
                  }}
                  className="inline-flex items-center justify-center rounded-xl border border-[#b9d7dc] bg-[#eef8f9] px-5 py-3 text-sm font-bold text-[#245d68]"
                >
                  Регистрация
                </a>
              </div>
            </div>
          )}

        {!loading &&
          status?.authenticated &&
          status.admin && (
            <div className="mt-8 rounded-2xl border border-[#b7dfcf] bg-[#effaf5] p-5">
              <div className="font-bold text-[#176247]">
                Администраторски достъп
              </div>

              <p className="mt-2 text-sm leading-6 text-[#3f6d5d]">
                EXPERT анализите са достъпни
                без ограничение и без таксуване.
              </p>

              <button
                type="button"
                onClick={() =>
                  void startAnalysis()
                }
                disabled={starting || Boolean(paymentPlan) || cancellingCheckout}
                className="mt-5 rounded-xl bg-[#173f48] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {starting
                  ? "Отваряне..."
                  : "Отвори SONDI EXPERT"}
              </button>
            </div>
          )}

        {!loading &&
          status?.authenticated &&
          !status.admin && (
            <>
              {!status.public_free_access && status?.unlimited && (
                <div className="mt-8 rounded-2xl border border-[#b9dfd4] bg-[#eaf8f3] px-5 py-4 text-sm text-[#17634f]">
                  <div className="font-bold">
                    {"SONDI EXPERT \u0430\u043a\u0442\u0438\u0432\u0435\u043d"}

                    {status.time_access_expires_at && (
                      <>
                        {" \u0434\u043e "}
                        {new Intl.DateTimeFormat(
                          "bg-BG",
                          {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          }
                        ).format(
                          new Date(
                            status.time_access_expires_at
                          )
                        )}
                      </>
                    )}
                  </div>

                  <div className="mt-1 text-xs font-semibold">
                    {
                      "\u041f\u044a\u043b\u0435\u043d \u0434\u043e\u0441\u0442\u044a\u043f \u0434\u043e SONDI EXPERT \u0430\u043d\u0430\u043b\u0438\u0437\u0438\u0442\u0435."
                    }
                  </div>
                </div>
              )}
              {!status.public_free_access && !status?.unlimited && freeRemaining > 0 && (
                <div className="mt-8 rounded-2xl border border-[#b9dfd4] bg-[#eaf8f3] px-5 py-4 text-sm font-bold text-[#17634f]">
                  {"\uD83C\uDF81 \u0418\u043c\u0430\u0442\u0435 "}
                  {freeRemaining}
                  {freeRemaining === 1
                    ? " \u0431\u0435\u0437\u043f\u043b\u0430\u0442\u0435\u043d SONDI EXPERT \u0430\u043d\u0430\u043b\u0438\u0437"
                    : " \u0431\u0435\u0437\u043f\u043b\u0430\u0442\u043d\u0438 SONDI EXPERT \u0430\u043d\u0430\u043b\u0438\u0437\u0430"}
                </div>
              )}
              {!status.public_free_access && !status?.unlimited && (
                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#d9e7e9] bg-[#f7fbfb] p-5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#82969b]">
                      Безплатни анализи
                    </div>
                    <div className="mt-2 text-2xl font-bold text-[#173f48]">
                      {freeRemaining}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#d9e7e9] bg-[#f7fbfb] p-5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#82969b]">
                      EXPERT баланс
                    </div>
                    <div className="mt-2 text-2xl font-bold text-[#173f48]">
                      {euro(paidBalance)}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#d9e7e9] bg-[#f7fbfb] p-5">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#82969b]">
                      Текуща ставка
                    </div>
                    <div className="mt-2 text-2xl font-bold text-[#173f48]">
                      {activePrice
                        ? euro(activePrice)
                        : "—"}
                    </div>
                  </div>
                </div>
              )}

              {previous && !status.public_free_access && (
                <div className="mt-6 rounded-2xl border border-[#ead7a3] bg-[#fff8e5] p-5 text-[#87661c]">
                  <div className="font-bold">
                    Тази точка вече е анализирана
                  </div>

                  <p className="mt-2 text-sm leading-6">
                    Последен анализ:{" "}
                    <strong>
                      {formatDate(
                        previous.created_at
                      )}
                    </strong>
                    .
                  </p>

                  <p className="mt-2 text-sm leading-6">
                    {previous.update_available
                      ? "След последния анализ има обновяване на SONDI EXPERT. Новият анализ може да съдържа актуализирани резултати."
                      : "Няма съществено обновяване на SONDI EXPERT след последния анализ."}
                  </p>

                  <p className="mt-2 text-sm font-semibold leading-6">
                    {status?.unlimited
                      ? "\u0410\u043a\u043e \u043f\u0440\u043e\u0434\u044a\u043b\u0436\u0438\u0442\u0435, \u0449\u0435 \u0431\u044a\u0434\u0435 \u0441\u044a\u0437\u0434\u0430\u0434\u0435\u043d \u043d\u043e\u0432 SONDI EXPERT \u0430\u043d\u0430\u043b\u0438\u0437 \u0441 \u0430\u043a\u0442\u0438\u0432\u043d\u0438\u044f \u0432\u0438 \u0431\u0435\u0437\u043f\u043b\u0430\u0442\u0435\u043d \u043c\u0435\u0441\u0435\u0447\u0435\u043d \u0434\u043e\u0441\u0442\u044a\u043f."
                      : freeRemaining > 0
                        ? "Ако продължите, ще бъде създаден нов анализ и ще бъде използван 1 безплатен анализ."
                        : `Ако продължите, ще бъде създаден нов анализ и ще бъде таксуван според текущата ви ставка${activePrice > 0 ? ` (${euro(activePrice)})` : ""}.`}
                  </p>

                  <a
                    href={previousAnalysisHref}
                    onClick={event => {
                      event.preventDefault();
                      window.location.replace(
                        previousAnalysisHref
                      );
                    }}
                    className="mt-4 inline-flex rounded-xl bg-[#87661c] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    {"\u041e\u0442\u0432\u043e\u0440\u0438 \u043f\u0440\u0435\u0434\u0438\u0448\u043d\u0438\u044f \u0430\u043d\u0430\u043b\u0438\u0437"}
                  </a>                </div>
              )}

              {status.public_free_access && (
                <div className="mt-6 rounded-2xl border border-[#b9dfd4] bg-[#eaf8f3] p-5 text-[#17634f]">
                  <div className="font-bold text-lg">
                    SONDI.BG – Свободен достъп
                  </div>
                  <p className="mt-2 text-sm">
                    Всички геоложки анализи са безплатни за регистрирани потребители.
                  </p>
                </div>
              )}

              {canStart && (
                <div className="mt-6 rounded-[24px] border border-[#cfe2dd] bg-[#f1f8f6] p-6">
                  <h2 className="text-xl font-bold text-[#173f48]">
                    Готово за анализ
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-[#526e75]">
                    {status.public_free_access ? ("Анализът е напълно безплатен. Няма да бъдете таксувани.") : status?.unlimited ? (
                      <>
                        <span className="font-bold text-[#16825c]">
                          {"SONDI EXPERT \u0430\u043a\u0442\u0438\u0432\u0435\u043d"}
                        </span>

                        {status.time_access_expires_at && (
                          <>
                            {" \u0434\u043e "}
                            {new Intl.DateTimeFormat(
                              "bg-BG",
                              {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              }
                            ).format(
                              new Date(
                                status.time_access_expires_at
                              )
                            )}
                          </>
                        )}

                        <br />

                        {
                          "\u041f\u044a\u043b\u0435\u043d \u0434\u043e\u0441\u0442\u044a\u043f \u0434\u043e \u043f\u043e\u0434\u0440\u043e\u0431\u043d\u0438\u0442\u0435 \u0430\u043d\u0430\u043b\u0438\u0437\u0438. \u041d\u044f\u043c\u0430 \u0434\u0430 \u0431\u044a\u0434\u0435 \u0438\u0437\u043f\u043e\u043b\u0437\u0432\u0430\u043d \u0431\u0435\u0437\u043f\u043b\u0430\u0442\u0435\u043d \u0430\u043d\u0430\u043b\u0438\u0437 \u0438\u043b\u0438 \u0431\u0430\u043b\u0430\u043d\u0441."
                        }
                      </>
                    ) : freeRemaining > 0 ? (
                      `Ще бъде използван 1 безплатен анализ. След това ще ви останат ${freeRemaining - 1}.`
                    ) : (
                      `Цена на новия анализ: ${euro(activePrice)}. Баланс след анализа: ${euro(paidBalance - activePrice)}.`
                    )}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      void startAnalysis()
                    }
                    disabled={starting || Boolean(paymentPlan) || cancellingCheckout}
                    className="mt-5 rounded-xl bg-[#173f48] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {starting
                      ? "Стартиране..."
                      : previous
                        ? "Анализирай отново"
                        : "Стартирай SONDI EXPERT"}
                  </button>
                </div>
              )}

              {!status.public_free_access && status.payment_v2_enabled &&
                !status.unlimited && (
                  <div className="mt-8 border-t border-[#e1ecee] pt-8">

                    <h2 className="text-2xl font-bold text-[#173f48]">
                      Изберете SONDI EXPERT достъп
                    </h2>

                    <ExpertPricingPlans
                      onSelect={startNewCheckout}
                      busyPlan={paymentPlan}
                      disabled={
                        starting ||
                        cancellingCheckout ||
                        paymentConflict
                      }
                    />

                    {paymentConflict && (
                      <div className="mt-4 rounded-xl border border-[#ead7a3] bg-[#fff8e5] p-4">

                        <button
                          type="button"
                          disabled={cancellingCheckout}
                          onClick={() =>
                            void cancelPendingCheckout()
                          }
                          className="rounded-xl bg-[#173f48] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
                        >
                          {cancellingCheckout
                            ? "Прекратяване..."
                            : "Прекрати незавършеното плащане"}
                        </button>

                      </div>
                    )}

                  </div>
              )}

              {!status.public_free_access && !status.payment_v2_enabled && !canStart && (
                <div className="mt-8 border-t border-[#e1ecee] pt-8">
                  <h2 className="text-2xl font-bold text-[#173f48]">
                    Заредете EXPERT баланс
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-[#6b8187]">
                    По-голямото зареждане дава
                    по-ниска цена за един анализ.
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {TIERS.map(tier => (
                      <button
                        key={tier.key}
                        type="button"
                        onClick={() =>
                          void startCheckout(
                            tier.key
                          )
                        }
                        disabled={
                          Boolean(
                            checkoutTier
                          ) ||
                          paidBalance > 0
                        }
                        className="rounded-2xl border border-[#d9e7e9] bg-[#f7fbfb] p-5 text-left transition hover:border-[#9fc9c1] hover:bg-[#f1f8f6] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <div className="text-xl font-bold text-[#173f48]">
                          {tier.amount}
                        </div>

                        <div className="mt-2 text-sm font-semibold text-[#28634f]">
                          {tier.rate}
                        </div>

                        <div className="mt-1 text-xs text-[#789096]">
                          {tier.analyses}
                        </div>

                        {checkoutTier ===
                          tier.key && (
                          <div className="mt-3 text-xs font-bold text-[#56858e]">
                            Отваряне на плащането...
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  {paidBalance > 0 && (
                    <div className="mt-4 rounded-xl border border-[#ead7a3] bg-[#fff8e5] px-4 py-3 text-xs leading-5 text-[#87661c]">
                      Ново зареждане е възможно
                      след изчерпване на текущия
                      платен баланс.
                    </div>
                  )}

                  <div className="mt-6 rounded-2xl border border-[#d9e7e9] bg-white p-5 text-sm leading-6 text-[#526e75]">
                    За фирми и професионални
                    потребители с постоянна
                    необходимост от SONDI EXPERT:
                    {" "}
                    <a
                      href="mailto:info@sondi.bg"
                      className="font-bold text-[#177f98]"
                    >
                      info@sondi.bg
                    </a>
                    {" "}
                    — възможност за неограничен
                    професионален достъп.
                  </div>
                </div>
              )}
            </>
          )}

        <div className="mt-8 border-t border-[#e3edef] pt-5">
          <a
            href={
              query
                ? `/map${query}`
                : "/map"
            }
            className="text-sm font-bold text-[#56858e]"
          >
            ← Обратно към картата
          </a>
        </div>
      </section>
    </main>
  );
}