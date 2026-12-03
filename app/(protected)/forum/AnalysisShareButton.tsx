"use client";

import { useEffect, useRef, useState } from "react";

import {
  createForumShareDraft,
  loadForumShareDraft,
  forumShareReturnPath,
  readForumShareContext,
  type ForumShareDraft
} from "@/lib/sondi-forum-share-client";

import {
  captureForumReport,
  type ForumReportKind
} from "@/lib/sondi-forum-report-capture";

const names: Record<ForumReportKind, string> = {
  groundwater: "Анализ за подземни води",
  mineral_water: "Анализ за минерални води",
  lithology: "Литоложки анализ"
};

const icons: Record<ForumReportKind, string> = {
  groundwater: "💧",
  mineral_water: "♨️",
  lithology: "🪨"
};

export default function AnalysisShareButton({
  kind
}: {
  kind: ForumReportKind;
}) {

  const [context, setContext] =
    useState<string | null>(null);

  const [draft, setDraft] =
    useState<ForumShareDraft | null>(null);

  const [snapshot, setSnapshot] =
    useState<ReturnType<typeof captureForumReport> | null>(null);

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setContext(
      readForumShareContext(window.location.href)
    );
  }, []);

  useEffect(() => {

    if (open && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }

    if (!open && dialog.current?.open) {
      dialog.current.close();
    }

  }, [open]);

  function preparePreview() {

    setError("");
    setConfirmed(false);

    try {

      setSnapshot(captureForumReport(kind));
      setOpen(true);

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Анализът не може да бъде подготвен."
      );

    }

  }

  async function attach() {

    if (lock.current || !confirmed || !snapshot) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {

      const params = new URLSearchParams(
        window.location.search
      );

      const rawLat = params.get("lat");

      const rawLng =
        params.get("lng") || params.get("lon");

      const latitude = Number(rawLat);
      const longitude = Number(rawLng);

      if (
        !rawLat ||
        !rawLng ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < 40 ||
        latitude > 45 ||
        longitude < 20 ||
        longitude > 30
      ) {
        throw new Error(
          "Липсват валидни координати на анализа."
        );
      }

      let current = draft;

      if (!current) {

        current = context
          ? await loadForumShareDraft(context)
          : await createForumShareDraft({
              destination_type: "new_topic",
              title: names[kind]
            });

        setDraft(current);

      }

      const response = await fetch(
        "/api/forum/share/report",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            draft_id: current.id,
            expected_updated_at: current.updated_at,
            analysis_id:
              params.get("analysis_id") || undefined,
            kind,
            latitude,
            longitude,
            include_coordinates: true,
            html: snapshot.html
          })
        }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.ok) {

        throw new Error(
          result?.error ||
          "Графичното копие не може да бъде запазено."
        );

      }

      const updated =
        await loadForumShareDraft(current.id);

      setDraft(updated);

      const destination =
        forumShareReturnPath(updated);

      if (window.parent !== window) {

        window.top!.location.href = destination;

      } else {

        window.location.assign(destination);

      }

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Анализът не може да бъде прикачен."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }

  }

  return (
    <>

      <button
        type="button"
        onClick={preparePreview}
        className="sondi-analysis-pdf-button"
        style={{ background: "#177f98" }}
      >
        <span aria-hidden="true">↗</span>
        {context
          ? "Сподели в дискусията"
          : "Сподели в общността"}
      </button>

      {!open && error && (
        <p
          role="alert"
          className="max-w-[280px] rounded-lg bg-red-50 p-3 text-xs text-red-700 shadow"
        >
          {error}
        </p>
      )}

      <dialog
        ref={dialog}
        onCancel={(event) => {
          if (busy) event.preventDefault();
          else setOpen(false);
        }}
        onClose={() => setOpen(false)}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[94vw] max-w-lg overflow-auto rounded-2xl bg-white p-5 text-[#173f48] shadow-2xl backdrop:bg-black/60"
      >

        <div className="flex items-center justify-between gap-3">

          <h2 className="text-xl font-bold text-[#14596a]">
            {context
              ? "Сподели в дискусията"
              : "Сподели в общността"}
          </h2>

          <button
            type="button"
            disabled={busy}
            onClick={() => setOpen(false)}
            aria-label="Затвори"
            className="rounded-lg border px-3 py-2"
          >
            ✕
          </button>

        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-[#b8d5dc]">

          <div className="bg-[#14596a] p-5 text-white">

            <p className="text-xs font-bold tracking-widest text-[#b8e4ed]">
              SONDI.BG
            </p>

            <h3 className="mt-3 text-xl font-bold">
              {icons[kind]} {names[kind]}
            </h3>

            <p className="mt-2 text-sm text-[#d5edf1]">
              Графично копие на готовия анализ
            </p>

          </div>

          <div className="grid gap-3 bg-[#f5fafa] p-4">

            {snapshot?.summary.sections.slice(0, 4)
              .map(section => (
                <p
                  key={section}
                  className="text-sm text-[#34565f]"
                >
                  • {section}
                </p>
              ))}

            <p className="text-sm font-bold text-[#177f98]">
              Целият анализ ще бъде достъпен за разглеждане.
            </p>

            {!!snapshot?.diagnostics.omittedImages && (
              <p className="text-xs text-[#60757b]">
                Някои интерактивни изображения може да липсват
                в статичното копие.
              </p>
            )}

          </div>

        </div>

        <label className="mt-5 flex items-start gap-3 text-sm">

          <input
            type="checkbox"
            disabled={busy}
            checked={confirmed}
            onChange={(event) =>
              setConfirmed(event.target.checked)
            }
          />

          Съгласен съм пълният анализ, включително
          координатите и информацията в него,
          да бъде публично достъпен.

        </label>

        <p className="mt-3 text-xs text-[#60757b]">
          Ще можеш да прегледаш копието и да добавиш
          собствен текст преди публикуване.
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={busy || !confirmed || !snapshot}
          onClick={() => void attach()}
          className="mt-5 w-full rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white disabled:opacity-40"
        >
          {busy
            ? "Прикачва се..."
            : context
              ? "Прикачи и се върни в дискусията"
              : "Продължи към нова тема"}
        </button>

      </dialog>

    </>
  );

}