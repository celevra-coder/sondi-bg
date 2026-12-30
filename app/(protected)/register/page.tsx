"use client";

import SondiAuthBackground from "@/components/SondiAuthBackground";

import { isSafeSondiAuthReturn } from "@/lib/sondi-safe-auth-return";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { createClient } from "@/lib/supabase-browser";
import { startAndroidGoogleLogin } from "@/lib/sondi-android-auth";
import {
  clarityEvent,
  clarityTag,
} from "@/lib/clarity-client";

const T_BG = {
  eyebrow:
    "\u0420\u0415\u0413\u0418\u0421\u0422\u0420\u0410\u0426\u0418\u042f",
  title:
    "\u0421\u044a\u0437\u0434\u0430\u0439\u0442\u0435 \u0430\u043a\u0430\u0443\u043d\u0442 \u0432 SONDI.BG",
  help:
    "\u0421 \u0435\u0434\u0438\u043d \u0430\u043a\u0430\u0443\u043d\u0442 \u043c\u043e\u0436\u0435\u0442\u0435 \u0434\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u0442\u0435 \u0437\u0430\u044f\u0432\u043a\u0438, \u0434\u0430 \u043f\u0440\u0435\u0434\u043b\u0430\u0433\u0430\u0442\u0435 \u0443\u0441\u043b\u0443\u0433\u0438 \u0438 \u0434\u0430 \u0432\u0438\u0436\u0434\u0430\u0442\u0435 \u043a\u043e\u043d\u0442\u0430\u043a\u0442\u0438.",
  who:
    "\u041a\u0430\u043a \u0449\u0435 \u0438\u0437\u043f\u043e\u043b\u0437\u0432\u0430\u0442\u0435 SONDI.BG?",
  client:
    "\u0422\u044a\u0440\u0441\u044f \u0443\u0441\u043b\u0443\u0433\u0438",
  provider:
    "\u041f\u0440\u0435\u0434\u043b\u0430\u0433\u0430\u043c \u0443\u0441\u043b\u0443\u0433\u0438",
  email:
    "\u0418\u043c\u0435\u0439\u043b",
  password:
    "\u041f\u0430\u0440\u043e\u043b\u0430",
  passwordHelp:
    "\u041c\u0438\u043d\u0438\u043c\u0443\u043c 6 \u0441\u0438\u043c\u0432\u043e\u043b\u0430",
  create:
    "\u0421\u044a\u0437\u0434\u0430\u0439 \u0430\u043a\u0430\u0443\u043d\u0442",
  creating:
    "\u0421\u044a\u0437\u0434\u0430\u0432\u0430\u043d\u0435...",
  google:
    "\u041f\u0440\u043e\u0434\u044a\u043b\u0436\u0438 \u0441 Google",
  or:
    "\u0438\u043b\u0438",
  existing:
    "\u0412\u0435\u0447\u0435 \u0438\u043c\u0430\u0442\u0435 \u0430\u043a\u0430\u0443\u043d\u0442?",
  login:
    "\u0412\u0445\u043e\u0434",
  success:
    "\u0420\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044f\u0442\u0430 \u0435 \u0443\u0441\u043f\u0435\u0448\u043d\u0430.",
};

function detectGreekAuth(): boolean {
  const language = new URLSearchParams(location.search).get("lang");

  if (language === "el") return true;
  if (language === "bg") return false;

  try {
    const next = new URLSearchParams(location.search).get("next");

    if (next && next.startsWith("/")) {
      const target = new URL(next, location.origin);

      if (
        target.origin === location.origin &&
        target.pathname === "/mobile"
      ) {
        const country = target.searchParams.get("country");

        if (country === "GR") return true;
        if (country === "BG") return false;
      }
    }
  } catch {}

  try {
    const referrer = new URL(document.referrer);
    if (
      referrer.origin === location.origin &&
      (referrer.pathname === "/gr" ||
       referrer.pathname.startsWith("/gr/"))
    ) return true;
  } catch {}

  try {
    const saved = localStorage.getItem("sondi_mobile_country");
    if (saved === "GR") return true;
    if (saved === "BG") return false;
  } catch {}

  const preference = document.cookie.match(
    /(?:^|;\s*)sondi_mobile_country=(BG|GR)(?:;|$)/
  );

  if (preference) return preference[1] === "GR";

  return (navigator.language || "").toLowerCase().startsWith("el");
}

const T_GR = {
  eyebrow: "ΕΓΓΡΑΦΗ",
  title: "Δημιουργήστε λογαριασμό στο SONDI.BG",
  help: "Με έναν λογαριασμό μπορείτε να διαχειρίζεστε αιτήματα και να χρησιμοποιείτε τις υπηρεσίες της πλατφόρμας.",
  who: "Πώς θα χρησιμοποιήσετε το SONDI.BG;",
  client: "Αναζητώ υπηρεσίες",
  provider: "Προσφέρω υπηρεσίες",
  email: "Email",
  password: "Κωδικός πρόσβασης",
  passwordHelp: "Τουλάχιστον 6 χαρακτήρες",
  create: "Δημιουργία λογαριασμού",
  creating: "Δημιουργία...",
  google: "Συνέχεια με Google",
  or: "ή",
  existing: "Έχετε ήδη λογαριασμό;",
  login: "Σύνδεση",
  success: "Η εγγραφή ολοκληρώθηκε επιτυχώς.",
};

export default function RegisterPage() {
  const [greek, setGreek] = useState<boolean | null>(null);
  const T = greek ? T_GR : T_BG;
  const supabase = createClient();

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [messageType, setMessageType] =
    useState<"error" | "success" | "">("");

  const [returnTo, setReturnTo] =
    useState("/explore");

  useEffect(() => {
    setGreek(detectGreekAuth());
    function readReturnCookie() {
      const match =
        document.cookie.match(
          /(?:^|; )sondi_auth_next=([^;]*)/
        );

      if (!match) return "";

      try {
        return decodeURIComponent(match[1]);
      } catch {
        return "";
      }
    }

    function validReturn(value: unknown): value is string {
      if (!isSafeSondiAuthReturn(value)) return false;

      try {
        const path = new URL(
          value,
          window.location.origin
        ).pathname.replace(/\/+$/, "") || "/";

        return !(
          path === "/login" ||
          path === "/register" ||
          path === "/forgot-password" ||
          path === "/reset-password" ||
          path === "/admin/login" ||
          path === "/auth" ||
          path.startsWith("/auth/")
        );
      } catch {
        return false;
      }
    }

    const explicitNext = new URLSearchParams(
      window.location.search
    ).get("next");

    const cookieNext = readReturnCookie();

    let referrerNext = "";

    try {
      if (document.referrer) {
        const referrer = new URL(document.referrer);

        if (referrer.origin === window.location.origin) {
          referrerNext =
            referrer.pathname +
            referrer.search +
            referrer.hash;
        }
      }
    } catch {
      // Ignore invalid referrers.
    }

    const target =
      [explicitNext, cookieNext, referrerNext]
        .find(validReturn) || (detectGreekAuth() ? "/mobile?country=GR&tab=profile" : "/explore");
    setReturnTo(target);

    document.cookie =
      `sondi_auth_next=${encodeURIComponent(target)}; path=/; max-age=3600; samesite=lax`;

    document.cookie =
      "ai_smm_auth_next=; path=/; max-age=0; samesite=lax";
  }, []);

  const [showPassword, setShowPassword] =
    useState(false);

  async function registerWithEmail(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;
    const data = new FormData(form);

    const email = String(
      data.get("email") || ""
    ).trim();

    const password = String(
      data.get("password") || ""
    );

    setLoading(true);
    setMessage("");
    setMessageType("");

    clarityEvent("registration_started");
    clarityTag(
      "funnel_stage",
      "registration"
    );


    const { data: result, error } =
      await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            account_type:
              "both",
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}`,
        },
      });

    setLoading(false);

    if (error) {
      setMessageType("error");

      if (
        error.message.toLowerCase().includes(
          "user already registered"
        )
      ) {
        setMessage(greek ? "Αυτό το email είναι ήδη καταχωρισμένο. Συνδεθείτε στον λογαριασμό σας." : "\u0422\u043e\u0437\u0438 \u0438\u043c\u0435\u0439\u043b \u0432\u0435\u0447\u0435 \u0435 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u0430\u043d. " +
          "\u0412\u043b\u0435\u0437\u0442\u0435 \u0432 \u043f\u0440\u043e\u0444\u0438\u043b\u0430 \u0441\u0438.");
      } else {
        setMessage(greek ? "Παρουσιάστηκε σφάλμα. Δοκιμάστε ξανά." : error.message);
      }

      return;
    }

    clarityTag(
      "user_state",
      "registered"
    );
    clarityTag(
      "funnel_stage",
      "registration_completed"
    );
    clarityEvent(
      "registration_completed"
    );


    if (result.session) {
      document.cookie =
        "sondi_auth_next=; path=/; max-age=0; samesite=lax";

      window.location.href =
        returnTo;
      return;
    }

    setMessageType("success");
    setMessage(
      T.success +
        " " +
        (greek ? "Ελέγξτε το email σας εάν απαιτείται επιβεβαίωση." : "\u041f\u0440\u043e\u0432\u0435\u0440\u0435\u0442\u0435 \u0438\u043c\u0435\u0439\u043b\u0430 \u0441\u0438, \u0430\u043a\u043e \u0435 \u043d\u0435\u043e\u0431\u0445\u043e\u0434\u0438\u043c\u043e \u043f\u043e\u0442\u0432\u044a\u0440\u0436\u0434\u0435\u043d\u0438\u0435.")
    );
  }

  async function registerWithGoogle() {

    try {
      if (await startAndroidGoogleLogin(returnTo)) {
        return;
      }
    } catch {
      setMessage(greek ? "Δεν ήταν δυνατή η σύνδεση με Google στο Android." : "Входът с Google в Android не може да бъде стартиран.");
      return;
    }
    setMessage("");
    setMessageType("");

    clarityEvent(
      "registration_google_started"
    );
    clarityTag(
      "funnel_stage",
      "registration"
    );


    document.cookie =
      `sondi_auth_next=${encodeURIComponent(returnTo)}; path=/; max-age=3600; samesite=lax`;

    document.cookie =
      "sondi_account_type=both; path=/; max-age=900; samesite=lax";

    const { error } =
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo:
            `${window.location.origin}/auth/callback`,
        },
      });

    if (error) {
      setMessageType("error");
      setMessage(greek ? "Παρουσιάστηκε σφάλμα. Δοκιμάστε ξανά." : error.message);
    }
  }

  if (greek === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f0f8fa] font-bold text-[#177f98]">
        SONDI.BG
      </div>
    );
  }

  return (
    <main lang={greek ? "el" : "bg"} className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black px-4 py-12">
      <SondiAuthBackground />

      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/60" />
      <section className="relative z-10 w-full max-w-lg rounded-[30px] border border-white/70 bg-white/95 p-7 shadow-[0_28px_90px_rgba(0,0,0,.30)] backdrop-blur-sm sm:p-9">
        <div className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#56858e]">
          {T.eyebrow}
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-[#173f48]">
          {T.title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#667f85]">
          {T.help}
        </p>

        {message && (
          <div
            className={
              "mt-6 rounded-2xl border px-4 py-3 text-sm font-semibold " +
              (messageType === "error"
                ? "border-[#efb5b5] bg-[#fff1f1] text-[#a12626]"
                : "border-[#b7dfcf] bg-[#effaf5] text-[#176247]")
            }
          >
            {message}
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            void registerWithGoogle()
          }
          className="mt-7 flex w-full items-center justify-center gap-3 rounded-2xl border border-[#d5e2e4] bg-white px-5 py-3.5 font-bold text-[#294a53] transition hover:bg-[#f7fafb]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
          >
            <path
              fill="#4285F4"
              d="M21.805 10.023h-9.18v3.955h5.282c-.228 1.272-.914 2.35-1.95 3.073v2.55h3.16c1.85-1.705 2.916-4.218 2.916-7.196 0-.828-.074-1.625-.228-2.382Z"
            />
            <path
              fill="#34A853"
              d="M12.625 22c2.638 0 4.85-.872 6.467-2.364l-3.16-2.55c-.876.588-1.997.936-3.307.936-2.55 0-4.71-1.723-5.485-4.037H3.88v2.63A9.77 9.77 0 0 0 12.625 22Z"
            />
            <path
              fill="#FBBC05"
              d="M7.14 13.985a5.86 5.86 0 0 1-.306-1.86c0-.646.111-1.272.306-1.86V7.634H3.88A9.89 9.89 0 0 0 2.84 12.125c0 1.594.38 3.103 1.04 4.49l3.26-2.63Z"
            />
            <path
              fill="#EA4335"
              d="M12.625 6.228c1.437 0 2.726.494 3.742 1.464l2.805-2.805C17.47 3.3 15.258 2.25 12.625 2.25A9.77 9.77 0 0 0 3.88 7.634l3.26 2.63c.775-2.314 2.935-4.036 5.485-4.036Z"
            />
          </svg>
          {T.google}
        </button>

        <div className="my-6 flex items-center gap-3 text-xs text-[#84979b]">
          <div className="h-px flex-1 bg-[#e0e9eb]" />
          {T.or}
          <div className="h-px flex-1 bg-[#e0e9eb]" />
        </div>

        <form
          onSubmit={registerWithEmail}
          className="space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#294a53]">
              {T.email}
            </label>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-2xl border border-[#d7e5e8] px-4 py-3 outline-none focus:border-[#56a4a8] focus:ring-4 focus:ring-[#dff1f2]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#294a53]">
              {T.password}
            </label>
            <div className="relative">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full rounded-2xl pr-12 border border-[#d7e5e8] px-4 py-3 outline-none focus:border-[#56a4a8] focus:ring-4 focus:ring-[#dff1f2]"
            />
              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (value) => !value
                  )
                }
                aria-label={
                  showPassword
                    ? (greek ? "Απόκρυψη κωδικού" : "Скрий паролата")
                    : (greek ? "Εμφάνιση κωδικού" : "Покажи паролата")
                }
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#6f858b] transition hover:text-[#173f48]"
              >
                {showPassword ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 4.3A10.7 10.7 0 0 1 12 4c5.5 0 9.5 5 9.5 8a7.4 7.4 0 0 1-2 3.7" />
                    <path d="M6.5 6.5C4 8.1 2.5 10.3 2.5 12c0 3 4 8 9.5 8 1.4 0 2.7-.3 3.8-.8" />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                )}
              </button>
            </div>
            <div className="mt-2 text-xs text-[#819398]">
              {T.passwordHelp}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#16825c] px-6 py-3.5 font-bold text-white transition hover:bg-[#126d4d] disabled:opacity-60"
          >
            {loading
              ? T.creating
              : T.create}
          </button>
        </form>

        <div className="mt-7 text-center text-sm text-[#6b8187]">
          {T.existing}
          {" "}
          <a
            href={(greek ? "/login?lang=el&next=" : "/login?next=") + encodeURIComponent(returnTo)}
            className="font-bold text-[#167454]"
          >
            {T.login}
          </a>
        </div>
      </section>
    </main>
  );
}
