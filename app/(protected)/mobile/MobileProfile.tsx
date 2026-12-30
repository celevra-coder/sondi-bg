"use client";

import { prepareMobilePushLogout } from "@/lib/sondi-mobile-push-logout";

import { useEffect, useState } from "react";
import MobileBilling from "./MobileBilling";
import { createClient } from "@/lib/supabase-browser";
import {
  UserRound,
  FileText,
  ShieldCheck,
  LogOut,
  ChevronRight
} from "lucide-react";

type Analysis = {
  id: string;
  latitude: number;
  longitude: number;
  primary_gwb?: string | null;
  location_label: string | null;
  created_at: string;
};

type Account = {
  public_free_access?: boolean;
  admin: boolean;
  unlimited: boolean;
  free_analyses_remaining: number;
  remaining_paid_analyses: number;
  subscription?: {
    plan: string;
    status: string;
  } | null;
  google_play_subscription?: {
    provider: string;
    plan: string;
    status: string;
    current_period_end: string;
    auto_renew: boolean;
  } | null;
  time_access_expires_at?: string | null;
  analyses: Analysis[];
};

type MobileProfileProps = {
  country?: "BG" | "GR";
  point: { latitude: number; longitude: number } | null;
  onSelectPoint: () => void;
  onOpenAdmin: () => void;
  onOpenDeletion: () => void;
};

export default function MobileProfile({
  country = "BG",
  point,
  onSelectPoint,
  onOpenAdmin,
  onOpenDeletion
}: MobileProfileProps) {
  const greek = country === "GR";
  const [supabase] = useState(() => createClient());
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState("");
  const [nativeAvailable, setNativeAvailable] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  useEffect(() => {
    setNativeAvailable(
      Boolean((window as any).SondiNativePush)
    );
  }, []);

  function openNotificationSettings() {

    const bridge = (window as any).SondiNativePush;

    if (!bridge) return;

    bridge.postMessage(JSON.stringify({
      type: "settings",
      requestId: crypto.randomUUID()
    }));
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data: { user }, error: authError } =
          await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          if (
            authError &&
            authError.name !== "AuthSessionMissingError"
          ) {
            throw authError;
          }
          return;
        }

        setSignedIn(true);
        setEmail(user.email || "");

        const response = await fetch(
          "/api/expert-account",
          {
            cache: "no-store",
            credentials: "same-origin"
          }
        );

        if (!response.ok) {
          throw new Error("ACCOUNT_LOAD_FAILED");
        }

        const data = await response.json();

        if (active) setAccount(data);
      } catch {
        if (active) {
          setError(greek ? "Δεν ήταν δυνατή η φόρτωση του προφίλ." : "Профилът не можа да бъде зареден.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [supabase]);

  async function refreshAccount() {
    const response = await fetch("/api/expert-account", {
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!response.ok) {
      throw new Error("ACCOUNT_REFRESH_FAILED");
    }
    setAccount(await response.json());
  }

  function auth(path: string) {
    document.cookie =
      "sondi_auth_next=" +
      encodeURIComponent(greek ? "/mobile?country=GR&tab=profile" : "/mobile?tab=profile") +
      "; path=/; max-age=3600; samesite=lax";

    const target = greek ? "/mobile?country=GR&tab=profile" : "/mobile?tab=profile";
    window.location.href = path + (greek ? "?lang=el&next=" : "?next=") + encodeURIComponent(target);
  }

  async function logout() {
    if (logoutBusy) return;

    setLogoutBusy(true);
    setError("");

    try {
      await prepareMobilePushLogout();

      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      window.location.href = "/mobile";
    } catch {
      setError(greek ? "Η αποσύνδεση απέτυχε. Δοκιμάστε ξανά." : "Неуспешен изход. Опитайте отново.");
      setLogoutBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-sm">
        {greek ? "Φόρτωση προφίλ..." : "Зареждане на профила..."}
      </div>
    );
  }

  return (
    <section className="h-full overflow-y-auto p-4">
      <div className="mx-auto max-w-xl space-y-4">

        <div className="flex items-center gap-3 rounded-2xl border border-[#cde5eb] bg-white p-4">
          <div className="rounded-full bg-[#e5f5f8] p-4">
            <UserRound size={28} color="#177f98" />
          </div>

          <div className="min-w-0">
            <h1 className="text-xl font-semibold">
              {greek ? "Το προφίλ μου" : "Моят профил"}
            </h1>
            <p className="break-all text-sm text-[#648894]">
              {email || "SONDI.BG"}
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!signedIn && (
          <div className="space-y-3 rounded-2xl border border-[#cde5eb] bg-white p-4">

            <p className="text-sm text-[#527682]">
              {greek ? "Συνδεθείτε με τον υπάρχοντα λογαριασμό σας στο SONDI.BG." : "Влезте със съществуващия си акаунт в SONDI.BG."}
            </p>

            <button
              onClick={() => auth("/login")}
              className="w-full rounded-xl bg-[#177f98] p-3 font-semibold text-white"
            >
              {greek ? "Σύνδεση" : "Вход"}
            </button>

            <button
              onClick={() => auth("/register")}
              className="w-full rounded-xl border border-[#177f98] p-3 font-semibold text-[#177f98]"
            >
              {greek ? "Εγγραφή" : "Регистрация"}
            </button>

          </div>
        )}

        {nativeAvailable && (
          <button
            type="button"
            onClick={openNotificationSettings}
            className="flex w-full items-center justify-between rounded-2xl border border-[#cde5eb] bg-white p-4 text-left font-semibold text-[#177f98] active:bg-[#d9edf2]"
          >
            <span>{greek ? "Ρυθμίσεις ειδοποιήσεων" : "Системни известия – настройки"}</span>
            <ChevronRight size={19} />
          </button>
        )}

        {!greek && signedIn && account?.admin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="flex w-full items-center gap-3 rounded-2xl bg-[#14596a] p-4 text-left font-semibold text-white"
          >
            <ShieldCheck size={23} />
            Административен център
            <ChevronRight className="ml-auto" size={19} />
          </button>
        )}

        {signedIn && account && (
          <>
            <div className="rounded-2xl border border-[#cde5eb] bg-white p-4">
              <h2 className="flex items-center gap-2 font-semibold">
                <ShieldCheck size={19} color="#177f98" />
                {greek ? "Η πρόσβασή μου" : "Моят достъп"}
              </h2>

              {account.public_free_access ? (
                <p className="mt-3 text-sm font-semibold text-[#177f98]">
                  {greek ? "Δωρεάν πρόσβαση σε όλες τις γεωλογικές αναλύσεις" : "Безплатен достъп до всички геоложки анализи"}
                </p>
              ) : account.unlimited ? (
                <p className="mt-3 text-sm text-[#177f98]">
                  {greek ? "Απεριόριστη πρόσβαση" : "Неограничен достъп"}
                </p>
              ) : (
                <div className="mt-3 space-y-2 text-sm">
                  <p>
                    {greek ? "Δωρεάν αναλύσεις:" : "Безплатни анализи:"} {account.free_analyses_remaining}
                  </p>
                  <p>
                    {greek ? "Διαθέσιμες αναλύσεις επί πληρωμή:" : "Налични платени анализи:"} {account.remaining_paid_analyses}
                  </p>
                </div>
              )}

              {!greek && !account.google_play_subscription && account.subscription && (
                <p className="mt-2 text-sm">
                  {account.public_free_access ? "Предходен абонамент: " : "Абонамент: "}{account.subscription.plan === "yearly"
                    ? "Годишен"
                    : "Месечен"}
                  {" - "}{account.subscription.status}
                </p>
              )}
            </div>


            {!greek && account.google_play_subscription && (
              <div className="rounded-2xl border border-[#cde5eb] bg-white p-4 text-sm">
                <p className="font-semibold text-[#177f98]">
                  {account.public_free_access ? "Предходен абонамент в Google Play – " : "Google Play – "}
                  {account.google_play_subscription.plan === "yearly" ? "годишен" : "месечен"}
                </p>
                <p className="mt-2">
                  Достъп до: {new Date(account.google_play_subscription.current_period_end).toLocaleDateString(greek ? "el-GR" : "bg-BG")}
                </p>
                <p className="mt-1">
                  Автоматично подновяване: {account.google_play_subscription.auto_renew ? "Да" : "Не"}
                </p>
              </div>
            )}

            {!greek && !account.admin && !account.public_free_access && (
              <MobileBilling
                point={point}
                unlimited={account.unlimited}
                onSelectPoint={onSelectPoint}
                onRefresh={refreshAccount}
              />
            )}


            <div hidden={greek} className="rounded-2xl border border-[#cde5eb] bg-white p-4">
              <h2 className="flex items-center gap-2 font-semibold">
                <FileText size={19} color="#177f98" />
                {greek ? "Οι αναλύσεις μου" : "Моите анализи"}
              </h2>

              {!account.analyses?.length ? (
                <p className="mt-3 text-sm text-[#648894]">
                  {greek ? "Δεν υπάρχουν αποθηκευμένες αναλύσεις." : "Няма показани записани анализи."}
                </p>
              ) : (
                <div className="mt-3 space-y-2">

                  {account.analyses.map(item => {
                    const params = new URLSearchParams({
                      analysis_id: item.id,
                      lat: String(item.latitude),
                      lng: String(item.longitude)
                    });

                    if (item.primary_gwb) {
                      params.set("gwb", item.primary_gwb);
                    }

                    return (
                      <a
                        key={item.id}
                        href={"/pro?" + params.toString()}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#dcecef] p-3 text-sm"
                      >
                        <div>
                          <div className="font-medium">
                            {item.location_label ||
                              `${Number(item.latitude).toFixed(5)}, ${Number(item.longitude).toFixed(5)}`}
                          </div>
                          <div className="mt-1 text-xs text-[#648894]">
                            {new Date(item.created_at).toLocaleDateString(greek ? "el-GR" : "bg-BG")}
                          </div>
                        </div>
                        <ChevronRight size={18} />
                      </a>
                    );
                  })}

                </div>
              )}
            </div>
          </>
        )}

        <div className="divide-y divide-[#dcecef] rounded-2xl border border-[#cde5eb] bg-white px-4 text-sm">

          <a
            href={greek ? "/privacy/el" : "/privacy"}
            className="flex justify-between py-4"
          >
            {greek ? "Πολιτική απορρήτου" : "Политика за поверителност"}
            <ChevronRight size={17} />
          </a>

          <a
            href={greek ? "/terms/el" : "/terms"}
            className="flex justify-between py-4"
          >
            {greek ? "Όροι χρήσης" : "Условия за ползване"}
            <ChevronRight size={17} />
          </a>

          {signedIn && (
            <button
              type="button"
              onClick={onOpenDeletion}
              className="flex w-full items-center justify-between py-4 text-left font-semibold text-[#a14545]"
            >
              {greek ? "Διαγραφή λογαριασμού" : "Изтриване на акаунт"}
              <ChevronRight size={17} />
            </button>
          )}

          {signedIn && (
            <button
              type="button"
              disabled={logoutBusy}
              onClick={() => void logout()}
              className="flex w-full items-center gap-2 py-4 text-left text-[#a14545]"
            >
              <LogOut size={18} />
              {logoutBusy ? (greek ? "Αποσύνδεση..." : "Излизане...") : (greek ? "Αποσύνδεση" : "Изход")}
            </button>
          )}

        </div>

      </div>
    </section>
  );
}