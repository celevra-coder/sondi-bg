"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

const fields = [
  ["expert_analyses", "Запазени анализи"],
  ["expert_pdf_files", "PDF документи"],
  ["luna_conversations", "Разговори с Луна"],
  ["luna_turns", "Съобщения към Луна"],
  ["forum_topics", "Форумни теми"],
  ["forum_posts", "Форумни публикации"],
  ["forum_attachments", "Форумни файлове"],
  ["private_conversations", "Лични разговори"],
  ["private_attachments", "Лични прикачени файлове"],
  ["shared_content", "Споделено съдържание"],
  ["service_requests", "Заявки за услуги"],
  ["service_providers", "Профили на изпълнители"],
  ["provider_media", "Файлове на изпълнители"],
  ["push_devices", "Регистрирани устройства"],
  ["stripe_subscriptions", "Stripe абонаменти"],
  ["active_stripe_subscriptions", "Активни Stripe абонаменти"],
  ["stripe_purchases", "Stripe покупки"],
  ["google_play_purchases", "Google Play покупки"],
  ["google_play_checkout_requests", "Google Play платежни заявки"],
  ["payment_ledger_records", "Платежни записи"],
] as const;

export default function DeletionControls({
  requestId,
  initialStatus,
}: {
  requestId: string;
  initialStatus: string;
}) {

  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] =
    useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  async function run(action: "preview" | "start") {

    if (busy) return;

    setBusy(true);
    setError("");

    try {

      const rpc = action === "preview"
        ? "sondi_admin_account_deletion_preview"
        : "sondi_admin_start_account_deletion";

      const { data, error: rpcError } =
        await supabase.rpc(rpc, {
          p_request_id: requestId,
        });

      if (rpcError || !data || typeof data !== "object") {
        throw new Error("REQUEST_FAILED");
      }

      setPreview(data);

      if (action === "start") {
        setStatus("processing");
        router.refresh();
      }

    } catch {
      setError("Операцията не беше изпълнена. Проверете заявката и административните права.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      data-clarity-mask="true"
      className="mt-5 border-t border-[#d9e7e9] pt-5"
    >

      <div className="flex flex-wrap gap-3">

        <button
          type="button"
          disabled={busy}
          onClick={() => void run("preview")}
          className="rounded-xl border border-[#b9d7dc] bg-white px-4 py-3 text-sm font-bold text-[#177f98] disabled:opacity-40"
        >
          Преглед на данните
        </button>

        {status === "pending" && (
          <button
            type="button"
            disabled={busy || preview?.protected_admin === true}
            onClick={() => void run("start")}
            className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
          >
            Започни обработка
          </button>
        )}

      </div>

      {busy && (
        <p className="mt-3 text-sm text-[#648894]">
          Проверка...
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {preview && (
        <div className="mt-4 space-y-3">

          {preview.protected_admin === true && (
            <div className="rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">
              Защитен административен акаунт.
              Изтриването е блокирано.
            </div>
          )}

          {preview.financial_review_required === true && (
            <div className="rounded-xl border border-[#ead7a3] bg-[#fff9eb] p-4 text-sm text-[#79602b]">
              Необходима е отделна проверка на
              платежната история и абонаментите.
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">

            {fields.map(([key, label]) => (
              <div
                key={key}
                className="flex justify-between gap-3 rounded-xl bg-[#f7fbfb] p-3 text-sm"
              >
                <span>{label}</span>
                <strong>
                  {typeof preview[key] === "number"
                    ? String(preview[key])
                    : "—"}
                </strong>
              </div>
            ))}

          </div>

        </div>
      )}

      {status === "processing" && (
        <p className="mt-4 rounded-xl bg-[#e5f5f8] p-4 text-sm text-[#177f98]">
          Заявката е в процес на административна обработка.
          Окончателното изтриване все още не е извършено.
        </p>
      )}

    </section>
  );
}