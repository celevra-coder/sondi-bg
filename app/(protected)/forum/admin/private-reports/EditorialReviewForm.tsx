"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { reviewEditorialReport } from "./editorial-actions";

export default function EditorialReviewForm({
  reportId
}: {
  reportId: string;
}) {

  const router = useRouter();
  const lock = useRef(false);

  const [status, setStatus] = useState("resolved");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function save() {

    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setNotice("");

    try {

      const result = await reviewEditorialReport(
        reportId,
        status,
        note
      );

      if (!result.ok) {
        setNotice("Решението не може да бъде запазено.");
        return;
      }

      setNotice("Решението е запазено.");
      router.refresh();

    } catch {
      setNotice("Възникна грешка при запазването.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-4 grid gap-3 border-t border-[#d9e7e9] pt-4"
      onSubmit={event => {
        event.preventDefault();
        void save();
      }}
    >
      <select
        value={status}
        disabled={busy}
        onChange={event => setStatus(event.target.value)}
        className="rounded-xl border border-[#cbdedf] p-3"
      >
        <option value="resolved">Прегледан сигнал</option>
        <option value="dismissed">Неоснователен сигнал</option>
      </select>

      <textarea
        value={note}
        disabled={busy}
        maxLength={2000}
        rows={3}
        placeholder="Административна бележка"
        onChange={event => setNote(event.target.value)}
        className="rounded-xl border border-[#cbdedf] p-3"
      />

      <p className="text-xs text-[#60757b]">
        Решението не налага автоматична санкция.
      </p>

      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-40"
      >
        {busy ? "Запазване..." : "Запази решението"}
      </button>

      {notice && (
        <p role="status" className="text-sm text-[#14596a]">
          {notice}
        </p>
      )}
    </form>
  );
}