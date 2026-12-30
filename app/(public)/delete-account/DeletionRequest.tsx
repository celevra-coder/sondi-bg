"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase-browser";

type RequestStatus = {
  id: string;
  status: string;
};

export default function DeletionRequest({ greek = false }: { greek?: boolean }) {
  const supabase = useMemo(() => createClient(), []);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [request, setRequest] = useState<RequestStatus | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data: { user }, error: authError } =
          await supabase.auth.getUser();

        if (!active) return;

        if (!user) {
          setSignedIn(false);
          return;
        }

        if (authError) throw authError;

        setSignedIn(true);

        const { data, error: requestError } = await supabase
          .from("account_deletion_requests")
          .select("id,status")
          .eq("user_id", user.id)
          .in("status", ["pending", "processing"])
          .limit(1)
          .maybeSingle();

        if (requestError) throw requestError;

        if (active && data) setRequest(data);

      } catch {
        if (active) setError(greek ? "Δεν ήταν δυνατός ο έλεγχος των αιτημάτων σας." : "Не успяхме да проверим заявките Ви.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => { active = false; };

  }, [supabase, greek]);

  async function submitRequest() {
    if (!confirmed || busy || request || !signedIn) return;

    setBusy(true);
    setError("");

    try {
      const { data, error: rpcError } = await supabase
        .rpc("sondi_request_account_deletion");

      if (rpcError || typeof data !== "string") {
        throw new Error("REQUEST_FAILED");
      }

      setRequest({ id: data, status: "pending" });

    } catch {
      setError(greek ? "Το αίτημα δεν υποβλήθηκε. Δοκιμάστε ξανά ή επικοινωνήστε με το info@sondi.bg." : "Заявката не беше изпратена. Опитайте отново или се свържете с info@sondi.bg.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      data-clarity-mask="true"
      className="mt-8 rounded-2xl border border-[#d8e8ea] bg-[#f7fbfb] p-5"
    >
      <h2 className="text-xl font-bold text-[#173f48]">
        {greek ? "Αίτημα διαγραφής" : "Заявка за изтриване"}
      </h2>

      {loading ? (
        <p className="mt-4">{greek ? "Φόρτωση..." : "Зареждане..."}</p>
      ) : !signedIn ? (
        <a
          href={greek ? "/login?lang=el" : "/login"}
          className="mt-4 inline-block rounded-xl bg-[#173f48] px-5 py-3 font-bold text-white"
        >
          {greek ? "Σύνδεση στον λογαριασμό" : "Вход в акаунта"}
        </a>
      ) : request ? (
        <div role="status" className="mt-4 rounded-xl bg-[#e8f8f0] p-4 text-[#17634f]">
          {greek
            ? "Το αίτημα διαγραφής σας καταχωρίστηκε και θα εξεταστεί από την ομάδα του SONDI.BG."
            : "Вашата заявка за изтриване е регистрирана. Тя предстои да бъде обработена от екипа на SONDI.BG."}
          <div className="mt-2 break-all text-xs">
            {greek ? "Αριθμός:" : "Номер:"} {request.id}
          </div>
        </div>
      ) : (
        <>
          <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-[#526c73]">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0"
              checked={confirmed}
              onChange={event => setConfirmed(event.target.checked)}
            />
            {greek
              ? "Επιβεβαιώνω ότι επιθυμώ την οριστική διαγραφή του λογαριασμού μου και των σχετικών προσωπικών δεδομένων."
              : "Потвърждавам, че желая окончателно изтриване на моя акаунт и свързаните с него лични данни."}
          </label>

          <button
            type="button"
            disabled={!confirmed || busy}
            onClick={() => void submitRequest()}
            className="mt-5 rounded-xl bg-[#a43a3a] px-5 py-3 font-bold text-white disabled:opacity-40"
          >
            {busy ? (greek ? "Υποβολή..." : "Изпращане...") : (greek ? "Υποβολή αιτήματος διαγραφής" : "Заяви изтриване на акаунта")}
          </button>
        </>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}