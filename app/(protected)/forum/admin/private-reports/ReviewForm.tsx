"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function ReviewForm({
  reportId,
  currentStatus,
  initialNote
}: {
  reportId: string;
  currentStatus: string;
  initialNote: string;
}) {

  const router = useRouter();

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [status, setStatus] = useState(
    currentStatus === "pending"
      ? "reviewed"
      : currentStatus
  );

  const [note, setNote] = useState(initialNote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const lock = useRef(false);

  async function save() {

    if (lock.current) return;

    if (
      status === "action_taken" &&
      !note.trim()
    ) {

      setError(
        "Опиши предприетото действие."
      );

      return;

    }

    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");

    try {

      const { data, error: reviewError } =
        await supabase.rpc(
          "forum_review_private_report",
          {
            p_report_id: reportId,
            p_status: status,
            p_note: note.trim()
          }
        );

      if (reviewError || data?.ok !== true) {

        setError(
          "Промените не могат да бъдат запазени."
        );

        return;

      }

      setNotice("Промените са запазени.");

      router.refresh();

    } catch {

      setError(
        "Връзката е прекъсната. Провери статуса на сигнала."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }

  }

  return (

    <form
      className="mt-5 border-t border-[#d9e7e9] pt-4"
      onSubmit={event => {
        event.preventDefault();
        void save();
      }}
    >

      <div className="grid gap-3 sm:grid-cols-[220px_minmax(0,1fr)]">

        <label className="text-sm font-bold text-[#14596a]">

          Решение по сигнала

          <select
            value={status}
            disabled={busy}
            onChange={event => {
              setStatus(event.target.value);
              setNotice("");
            }}
            className="mt-2 block w-full rounded-xl border border-[#cbdedf] bg-white p-3 text-sm"
          >

            <option value="reviewed">
              Прегледан – без санкция
            </option>

            <option value="dismissed">
              Неоснователен сигнал
            </option>

            <option value="action_taken">
              Отбележи предприето действие
            </option>

          </select>

        </label>

        <label className="text-sm font-bold text-[#14596a]">

          Вътрешна административна бележка

          <textarea
            value={note}
            disabled={busy}
            required={status === "action_taken"}
            maxLength={2000}
            rows={3}
            placeholder="Опиши решението..."
            onChange={event => {
              setNote(event.target.value);
              setNotice("");
            }}
            className="mt-2 block w-full rounded-xl border border-[#cbdedf] p-3 text-base font-normal"
          />

        </label>

      </div>

      <p className="mt-2 text-xs text-[#60757b]">
        Промяната на статуса се записва в историята
        на модерацията. Тя не налага автоматична
        санкция на потребителя и не изпраща известие до подателя.
      </p>

      {error && (

        <p
          role="alert"
          className="mt-3 text-sm text-red-700"
        >
          {error}
        </p>

      )}

      {notice && (

        <p
          role="status"
          className="mt-3 text-sm text-[#177f98]"
        >
          {notice}
        </p>

      )}

      <div className="mt-4 flex justify-end">

        <button
          type="submit"
          disabled={
            busy ||
            (
              status === "action_taken" &&
              !note.trim()
            )
          }
          className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
        >
          {busy ? "Запазване..." : "Запази решението"}
        </button>

      </div>

    </form>

  );

}