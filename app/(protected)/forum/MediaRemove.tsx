"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MediaRemove({
  kind,
  id,
}: {
  kind: "avatar" | "attachment";
  id?: string;
}) {

  const router = useRouter();

  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {

    if (busy) return;

    setBusy(true);
    setError("");

    try {

      const response = await fetch(
        "/api/forum/media/remove",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ kind, id }),
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok || !data?.ok) {
        throw new Error(
          data?.error ||
          "Изображението не може да бъде премахнато."
        );
      }

      setConfirm(false);
      router.refresh();

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Възникна грешка."
      );

    } finally {

      setBusy(false);

    }
  }

  return (
    <div className="mt-2 text-xs">

      {!confirm ? (

        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="font-semibold text-red-700 hover:underline"
        >
          {kind === "avatar"
            ? "Премахни профилната снимка"
            : "Премахни снимката"}
        </button>

      ) : (

        <div className="rounded-lg border border-red-200 bg-red-50 p-3">

          <p className="mb-2 text-red-800">
            Да премахнем ли изображението?
          </p>

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className="rounded-md bg-red-700 px-3 py-2 font-bold text-white disabled:opacity-50"
            >
              {busy ? "Премахва се..." : "Потвърди"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirm(false);
                setError("");
              }}
              className="rounded-md bg-white px-3 py-2 font-semibold text-[#14596a]"
            >
              Отказ
            </button>

          </div>

        </div>

      )}

      {error && (
        <p role="alert" className="mt-2 text-red-700">
          {error}
        </p>
      )}

    </div>
  );
}