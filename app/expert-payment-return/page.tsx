"use client";

import { useEffect, useState } from "react";

type PaymentState =
  | "checking"
  | "processing"
  | "success"
  | "cancelled"
  | "login"
  | "error";

const messages: Record<PaymentState, string> = {
  checking: "\u041f\u0440\u043e\u0432\u0435\u0440\u044f\u0432\u0430\u043c\u0435 \u043f\u043b\u0430\u0449\u0430\u043d\u0435\u0442\u043e...",
  processing: "\u0418\u0437\u0447\u0430\u043a\u0432\u0430\u043c\u0435 \u043f\u043e\u0442\u0432\u044a\u0440\u0436\u0434\u0435\u043d\u0438\u0435 \u043e\u0442 Stripe.",
  success: "\u041f\u043b\u0430\u0449\u0430\u043d\u0435\u0442\u043e \u0435 \u043f\u043e\u0442\u0432\u044a\u0440\u0434\u0435\u043d\u043e.",
  cancelled: "\u041f\u043b\u0430\u0449\u0430\u043d\u0435\u0442\u043e \u0435 \u043f\u0440\u0435\u043a\u0440\u0430\u0442\u0435\u043d\u043e.",
  login: "\u0412\u043b\u0435\u0437\u0442\u0435 \u0432 \u043f\u0440\u043e\u0444\u0438\u043b\u0430 \u0441\u0438.",
  error: "\u041d\u0435 \u0443\u0441\u043f\u044f\u0445\u043c\u0435 \u0434\u0430 \u043f\u043e\u0442\u0432\u044a\u0440\u0434\u0438\u043c \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435\u0442\u043e.",
};

function safeReturnPath(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return null;
  }

  try {
    const url = new URL(
      value,
      window.location.origin
    );

    const allowed = [
      "/pro",
      "/geology/report",
      "/depth-structure",
      "/expert-access",
      "/account",
    ];

    if (
      url.origin !== window.location.origin ||
      !allowed.includes(url.pathname)
    ) {
      return null;
    }

    return url.pathname + url.search;

  } catch {
    return null;
  }
}

export default function ExpertPaymentReturnPage() {

  const [state, setState] =
    useState<PaymentState>("checking");

  const [attempt, setAttempt] =
    useState(0);

  useEffect(() => {

    let stopped = false;

    const controller =
      new AbortController();

    let timer:
      ReturnType<typeof setTimeout> |
      undefined;

    let resumeDelay:
      (() => void) |
      undefined;

    function delay(ms: number) {
      return new Promise<void>(
        resolve => {
          resumeDelay = resolve;
          timer = setTimeout(() => {
            resumeDelay = undefined;
            resolve();
          }, ms);
        }
      );
    }

    async function post(
      path: string,
      body: Record<string, unknown>
    ) {

      const response = await fetch(path, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json().catch(
        () => ({})
      );

      return { response, data };
    }

    async function run() {

      setState("checking");

      const params =
        new URLSearchParams(
          window.location.search
        );

      let sessionId =
        params.get("session_id") || "";

      try {

        if (
          params.get("cancelled") === "1"
        ) {

          const requestId =
            params.get("request_id") || "";

          if (
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              requestId
            )
          ) {
            setState("error");
            return;
          }

          const { response, data } =
            await post(
              "/api/stripe/expert-checkout-cancel",
              {
                request_id: requestId,
              }
            );

          if (stopped) return;

          if (response.status === 401) {
            setState("login");
            return;
          }

          if (
            response.ok &&
            data.success === true
          ) {
            setState("cancelled");
            return;
          }

          if (
            data.processing === true &&
            typeof data.session_id === "string"
          ) {

            sessionId = data.session_id;

          } else {

            setState("error");
            return;
          }
        }

        if (
          !/^cs_live_[a-zA-Z0-9]+$/.test(
            sessionId
          ) ||
          sessionId.length > 255
        ) {
          setState("error");
          return;
        }

        for (let i = 0; i < 10; i++) {

          if (stopped) return;

          const { response, data } =
            await post(
              "/api/stripe/expert-payment-return",
              {
                session_id: sessionId,
              }
            );

          if (stopped) return;

          if (response.status === 401) {
            setState("login");
            return;
          }

          if (
            response.ok &&
            data.success === true
          ) {

            const destination =
              safeReturnPath(
                data.redirect_to
              );

            if (!destination) {
              setState("error");
              return;
            }

            setState("success");

            window.location.replace(
              destination
            );

            return;
          }

          if (
            response.status === 202 ||
            response.status === 503
          ) {

            setState("processing");

            await delay(
              Math.min(
                2000 + i * 1000,
                8000
              )
            );

            continue;
          }

          setState("error");
          return;
        }

        if (!stopped) {
          setState("error");
        }

      } catch {

        if (!stopped) {
          setState("error");
        }
      }
    }

    void run();

    return () => {
      stopped = true;
      controller.abort();

      if (timer) {
        clearTimeout(timer);
      }

      resumeDelay?.();
    };

  }, [attempt]);

  const busy =
    state === "checking" ||
    state === "processing";

  function retry() {
    setState("checking");
    setAttempt(value => value + 1);
  }

  function goToLogin() {

    const next =
      window.location.pathname +
      window.location.search;

    document.cookie =
      "sondi_auth_next=" +
      encodeURIComponent(next) +
      "; Path=/; Max-Age=1800; SameSite=Lax; Secure";

    window.location.assign("/login");
  }

  return (
    <main
      style={{
        minHeight: "70vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <section
        aria-live="polite"
        aria-busy={busy}
        style={{
          width: "100%",
          maxWidth: 480,
          background: "#0b1521",
          border: "1px solid #244659",
          borderRadius: 18,
          padding: 32,
          color: "#eaf7ff",
          textAlign: "center",
        }}
      >

        <div
          style={{
            color: "#45d9dc",
            fontSize: 24,
            fontWeight: 700,
            marginBottom: 24,
          }}
        >
          SONDI.BG
        </div>

        <div
          style={{
            fontSize: 38,
            marginBottom: 18,
            color:
              state === "error"
                ? "#fbbf24"
                : "#45d9dc",
          }}
        >
          {busy
            ? "\u25cc"
            : state === "success"
              ? "\u2713"
              : "\u2139"}
        </div>

        <h1
          style={{
            fontSize: 22,
            lineHeight: 1.5,
            marginBottom: 24,
          }}
        >
          {messages[state]}
        </h1>

        {state === "error" && (
          <>
            <p
              style={{
                color: "#b8cbd7",
                lineHeight: 1.6,
                marginBottom: 24,
              }}
            >
              {"\u0410\u043a\u043e \u0432\u0435\u0447\u0435 \u0441\u0442\u0435 \u043f\u043b\u0430\u0442\u0438\u043b\u0438, \u043d\u0435 \u043f\u043b\u0430\u0449\u0430\u0439\u0442\u0435 \u043e\u0442\u043d\u043e\u0432\u043e."}
            </p>

            <button
              onClick={retry}
              style={{
                padding: "12px 22px",
                background: "#45d9dc",
                color: "#071018",
                border: 0,
                borderRadius: 10,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {"\u041f\u0440\u043e\u0432\u0435\u0440\u0438 \u043e\u0442\u043d\u043e\u0432\u043e"}
            </button>
          </>
        )}

        {state === "login" && (
          <button
            onClick={goToLogin}
            style={{
              padding: "12px 22px",
              background: "#45d9dc",
              color: "#071018",
              border: 0,
              borderRadius: 10,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {"\u0412\u0445\u043e\u0434"}
          </button>
        )}

        {!busy && state !== "success" && (
          <div
            style={{
              marginTop: 24,
            }}
          >
            <a
              href={
                state === "cancelled"
                  ? "/account"
                  : "/account"
              }
              style={{
                color: "#45d9dc",
                textDecoration: "none",
              }}
            >
              {"\u041a\u044a\u043c \u043c\u043e\u044f \u043f\u0440\u043e\u0444\u0438\u043b"}
            </a>
          </div>
        )}

      </section>
    </main>
  );
}