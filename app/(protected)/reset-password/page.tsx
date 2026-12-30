"use client";

import {
  useState,
  useEffect,
  type FormEvent,
} from "react";

import { createClient } from "@/lib/supabase-browser";

export default function ResetPasswordPage() {
  const supabase = createClient();

  const [greek, setGreek] = useState<boolean | null>(null);

  useEffect(() => {
    const lang = new URLSearchParams(
      window.location.search
    ).get("lang");

    let locale = false;

    if (lang === "el" || lang === "bg") {
      locale = lang === "el";
    } else {
      let preferred = "";

      try {
        preferred =
          localStorage.getItem("sondi_mobile_country") || "";
      } catch {}

      if (!preferred) {
        preferred = document.cookie.match(
          /(?:^|;\s*)sondi_mobile_country=([^;]*)/
        )?.[1] || "";
      }

      locale = preferred === "GR" ||
        (preferred !== "BG" &&
          navigator.language.toLowerCase().startsWith("el"));
    }

    setGreek(locale);
  }, []);

  const t = (bg: string, el: string) =>
    greek ? el : bg;


  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [messageType, setMessageType] =
    useState<"error" | "success" | "">("");


  const [showPassword, setShowPassword] =
    useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);
async function submit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;
    const data = new FormData(form);

    const password = String(
      data.get("password") || ""
    );

    const repeatPassword = String(
      data.get("repeatPassword") || ""
    );

    if (password.length < 6) {
      setMessageType("error");
      setMessage(
        t("\u041f\u0430\u0440\u043e\u043b\u0430\u0442\u0430 \u0442\u0440\u044f\u0431\u0432\u0430 \u0434\u0430 \u0435 \u043f\u043e\u043d\u0435 6 \u0441\u0438\u043c\u0432\u043e\u043b\u0430.", "Ο κωδικός πρέπει να περιέχει τουλάχιστον 6 χαρακτήρες.")
      );
      return;
    }

    if (password !== repeatPassword) {
      setMessageType("error");
      setMessage(
        t("\u0414\u0432\u0435\u0442\u0435 \u043f\u0430\u0440\u043e\u043b\u0438 \u043d\u0435 \u0441\u044a\u0432\u043f\u0430\u0434\u0430\u0442.", "Οι κωδικοί πρόσβασης δεν ταιριάζουν.")
      );
      return;
    }

    setLoading(true);
    setMessage("");
    setMessageType("");

    const { error } =
      await supabase.auth.updateUser({
        password,
      });

    setLoading(false);

    if (error) {
      setMessageType("error");
      setMessage(
        t("\u041b\u0438\u043d\u043a\u044a\u0442 \u0437\u0430 \u0432\u044a\u0437\u0441\u0442\u0430\u043d\u043e\u0432\u044f\u0432\u0430\u043d\u0435 \u0435 \u043d\u0435\u0432\u0430\u043b\u0438\u0434\u0435\u043d \u0438\u043b\u0438 \u0435 \u0438\u0437\u0442\u0435\u043a\u044a\u043b.", "Ο σύνδεσμος ανάκτησης δεν είναι έγκυρος ή έχει λήξει.")
      );
      return;
    }

    setMessageType("success");
    setMessage(
      t("\u041f\u0430\u0440\u043e\u043b\u0430\u0442\u0430 \u0435 \u0441\u043c\u0435\u043d\u0435\u043d\u0430 \u0443\u0441\u043f\u0435\u0448\u043d\u043e. \u041f\u0440\u0435\u043d\u0430\u0441\u043e\u0447\u0432\u0430\u043d\u0435 \u043a\u044a\u043c \u0432\u0445\u043e\u0434...", "Ο κωδικός άλλαξε με επιτυχία. Μετάβαση στη σύνδεση...")
    );

    setTimeout(() => {
      window.location.href = greek ? "/login?lang=el" : "/login";
    }, 1200);
  }

  if (greek === null) return <main className="min-h-screen bg-black" />;

  return (
    <main lang={greek ? "el" : "bg"} className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black px-4 py-12">
      <video
        className="absolute inset-0 h-full w-full object-cover object-[52%_center] sm:object-center"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source
          src="/videos/sondi-hero-lite.mp4"
          type="video/mp4"
        />
      </video>

      <div className="absolute inset-0 bg-black/45" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/60" />

      <section className="relative z-10 w-full max-w-md rounded-[30px] border border-white/70 bg-white/95 p-7 shadow-[0_28px_90px_rgba(0,0,0,.30)] backdrop-blur-sm sm:p-9">
        <div className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#56858e]">
          {t("\u041d\u041e\u0412\u0410 \u041f\u0410\u0420\u041e\u041b\u0410", "ΝΕΟΣ ΚΩΔΙΚΟΣ")}
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-[#173f48]">
          {t("\u0421\u044a\u0437\u0434\u0430\u0439\u0442\u0435 \u043d\u043e\u0432\u0430 \u043f\u0430\u0440\u043e\u043b\u0430", "Δημιουργήστε νέο κωδικό πρόσβασης")}
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#667f86]">
          {t("\u0412\u044a\u0432\u0435\u0434\u0435\u0442\u0435 \u043d\u043e\u0432\u0430\u0442\u0430 \u0441\u0438 \u043f\u0430\u0440\u043e\u043b\u0430 \u0434\u0432\u0430 \u043f\u044a\u0442\u0438.", "Εισαγάγετε τον νέο κωδικό πρόσβασης δύο φορές.")}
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

        <form
          onSubmit={submit}
          className="mt-6 space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#294a53]">
              {t("\u041d\u043e\u0432\u0430 \u043f\u0430\u0440\u043e\u043b\u0430", "Νέος κωδικός πρόσβασης")}
            </label>

            <div className="relative"><input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full rounded-2xl border border-[#d7e5e8] px-4 py-3 outline-none focus:border-[#56a4a8] focus:ring-4 focus:ring-[#dff1f2] pr-12"
            />
                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      value => !value
                    )
                  }
                  aria-label={
                    showPassword
                      ? t("\u0421\u043a\u0440\u0438\u0439 \u043f\u0430\u0440\u043e\u043b\u0430\u0442\u0430", "Απόκρυψη κωδικού")
                      : t("\u041f\u043e\u043a\u0430\u0436\u0438 \u043f\u0430\u0440\u043e\u043b\u0430\u0442\u0430", "Εμφάνιση κωδικού")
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
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#294a53]">
              {t("\u041f\u043e\u0432\u0442\u043e\u0440\u0435\u0442\u0435 \u043f\u0430\u0440\u043e\u043b\u0430\u0442\u0430", "Επαναλάβετε τον κωδικό")}
            </label>

            <div className="relative"><input
              name="repeatPassword"
              type={showConfirmPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full rounded-2xl border border-[#d7e5e8] px-4 py-3 outline-none focus:border-[#56a4a8] focus:ring-4 focus:ring-[#dff1f2] pr-12"
            />
                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      value => !value
                    )
                  }
                  aria-label={
                    showConfirmPassword
                      ? t("\u0421\u043a\u0440\u0438\u0439 \u043f\u0430\u0440\u043e\u043b\u0430\u0442\u0430", "Απόκρυψη κωδικού")
                      : t("\u041f\u043e\u043a\u0430\u0436\u0438 \u043f\u0430\u0440\u043e\u043b\u0430\u0442\u0430", "Εμφάνιση κωδικού")
                  }
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#6f858b] transition hover:text-[#173f48]"
                >
                  {showConfirmPassword ? (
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
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#173f48] px-6 py-3.5 font-bold text-white transition hover:bg-[#102f36] disabled:opacity-60"
          >
            {loading
              ? t("\u0417\u0430\u043f\u0430\u0437\u0432\u0430\u043d\u0435...", "Αποθήκευση...")
              : t("\u0417\u0430\u043f\u0430\u0437\u0438 \u043d\u043e\u0432\u0430\u0442\u0430 \u043f\u0430\u0440\u043e\u043b\u0430", "Αποθήκευση νέου κωδικού")}
          </button>
        </form>
      </section>
    </main>
  );
}
