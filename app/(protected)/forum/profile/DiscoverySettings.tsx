"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { ShieldCheck } from "lucide-react";

export default function DiscoverySettings() {

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {

    let active = true;

    async function load() {

      try {

        const result = await supabase.rpc(
          "forum_get_discovery_settings"
        );

        if (!active) return;

        if (result.error || result.data?.ok !== true) {

          setError(
            "Настройките не могат да бъдат заредени."
          );

          return;
        }

        setEnabled(
          result.data.discoverable_by_email === true
        );

        setReady(true);

      } catch {

        if (active) {
          setError(
            "Настройките временно не са достъпни."
          );
        }

      }
    }

    void load();

    return () => {
      active = false;
    };

  }, [supabase]);

  async function change(next: boolean) {

    if (!ready || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {

      const result = await supabase.rpc(
        "forum_set_discovery_settings",
        {
          p_discoverable_by_email: next
        }
      );

      if (
        result.error ||
        result.data?.ok !== true
      ) {

        setError(
          result.data?.error ===
            "EMAIL_CONFIRMATION_REQUIRED"
            ? "Първо потвърди своя имейл."
            : "Настройката не може да бъде запазена."
        );

        return;
      }

      setEnabled(
        result.data.discoverable_by_email === true
      );

      setNotice("Настройката е запазена.");

    } catch {

      setError(
        "Връзката е прекъсната. Опитай отново."
      );

    } finally {

      setBusy(false);

    }
  }

  return (

    <section
      className="mt-6 rounded-2xl border border-[#d9e7e9] bg-[#f5fafa] p-4"
    >

      <h2 className="flex items-center gap-2 font-bold text-[#14596a]">
        <ShieldCheck size={22} />
        Поверителност
      </h2>

      <div className="mt-4 flex items-start gap-3">

        <div className="min-w-0 flex-1">

          <p className="text-sm font-bold text-[#14596a]">
            Позволи да ме намират по имейл
          </p>

          <p className="mt-2 text-sm leading-relaxed text-[#60757b]">
            Другите участници могат да намерят
            публичния ти профил, ако знаят точния
            ти имейл. Адресът ти няма да се показва
            публично.
          </p>

        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Позволи откриване по имейл"
          disabled={!ready || busy}
          onClick={() => void change(!enabled)}
          className={
            "relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 " +
            (enabled
              ? "bg-[#177f98]"
              : "bg-gray-300")
          }
        >

          <span
            className={
              "absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform " +
              (enabled
                ? "translate-x-1"
                : "-translate-x-6")
            }
          />

        </button>

      </div>

      <p className="mt-3 text-xs text-[#60757b]">
        {busy
          ? "Запазване..."
          : !ready
            ? "Настройката се зарежда..."
            : enabled
              ? "Откриването по имейл е включено."
              : "Откриването по имейл е изключено."}
      </p>

      {notice && (
        <p role="status" className="mt-2 text-sm text-green-700">
          {notice}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}

    </section>

  );
}