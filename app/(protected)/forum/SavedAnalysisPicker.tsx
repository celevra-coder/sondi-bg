"use client";

import { useEffect, useRef, useState } from "react";

import type {
  ForumShareDraft,
} from "@/lib/sondi-forum-share-client";

type PdfKind = "expert" | "driller" | "lithology";

type SavedAnalysis = {
  id: string;
  location_label: string | null;
  latitude: number;
  longitude: number;
  created_at: string;
  documents: {
    kind: PdfKind;
    name: string;
  }[];
};

export default function SavedAnalysisPicker({
  draft,
  onAttached,
  onPrepared,
  onClose,
}: {
  draft: ForumShareDraft;
  onAttached: (draft: ForumShareDraft) => void;
  onPrepared: (draft: ForumShareDraft) => void;
  onClose: () => void;
}) {

  const [items, setItems] = useState<SavedAnalysis[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [previewed, setPreviewed] = useState(false);

  const [selected, setSelected] = useState<{
    analysis: SavedAnalysis;
    kind: PdfKind;
    name: string;
  } | null>(null);

  const lock = useRef(false);

  const [preparedDraft, setPreparedDraft] =
    useState<ForumShareDraft | null>(
      draft.source_type === "pdf" &&
      draft.prepared_at
        ? draft
        : null
    );

  useEffect(() => {

    const controller = new AbortController();

    setLoading(true);
    setError("");

    async function load() {

      try {

        const response = await fetch(
          "/api/forum/share/saved?page=" + page,
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.ok) {
          throw new Error(
            result.error || "Документите не могат да бъдат заредени."
          );
        }

        if (!controller.signal.aborted) {
          setItems(result.items ?? []);
          setHasMore(result.has_more === true);
        }

      } catch (e) {

        if (!controller.signal.aborted) {
          setError(
            e instanceof Error ? e.message : "Възникна грешка."
          );
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }

    void load();

    return () => controller.abort();

  }, [page]);

  async function preview() {

    if ((!selected && !preparedDraft) || lock.current) return;

    const popup = window.open("about:blank", "_blank");

    if (!popup) {
      setError("Разреши отварянето на нов прозорец за PDF.");
      return;
    }

    popup.opener = null;

    lock.current = true;
    setBusy(true);
    setError("");

    try {

      let current = preparedDraft;

      if (!current) {

        const response = await fetch(
          "/api/forum/share/saved",
          {
            method: "POST",
            credentials: "same-origin",
            cache: "no-store",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "prepare",
              draft_id: draft.id,
              expected_updated_at: draft.updated_at,
              analysis_id: selected!.analysis.id,
              kind: selected!.kind,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error(
            data.error || "PDF копието не може да бъде създадено."
          );
        }

        current = data.draft as ForumShareDraft;

        setPreparedDraft(current);
        onPrepared(current);
      }

      const response = await fetch(
        "/api/forum/share/saved?preview=" +
          encodeURIComponent(current.id),
        {
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      const data = await response.json();

      const value = data.url;

      if (!response.ok || typeof value !== "string") {
        throw new Error("PDF копието не може да бъде отворено.");
      }

      const target = new URL(value);

      if (target.protocol !== "https:") {
        throw new Error("Невалиден PDF адрес.");
      }

      popup.location.replace(target.href);

      setPreviewed(true);

    } catch (e) {

      popup.close();

      setError(
        e instanceof Error ? e.message : "Възникна грешка."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }
  }

  async function attach() {

    if (
      !preparedDraft ||
      !previewed ||
      !consent ||
      lock.current
    ) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {

      const response = await fetch(
        "/api/forum/share/saved",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "approve",
            draft_id: preparedDraft.id,
            expected_updated_at: preparedDraft.updated_at,
            document_public_consent: true,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.ok) {
        throw new Error(
          result.error || "Документът не може да бъде прикачен."
        );
      }

      onAttached(result.draft);

    } catch (e) {

      setError(
        e instanceof Error ? e.message : "Възникна грешка."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }
  }

  return (
    <section className="grid gap-3 rounded-xl border border-[#b8d5dc] bg-[#f5fafa] p-4">

      <div className="flex items-center justify-between gap-3">

        <h4 className="font-bold text-[#14596a]">
          Моите запазени анализи
        </h4>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Затвори"
          className="rounded-lg border bg-white px-3 py-1"
        >
          ✕
        </button>

      </div>

      {loading && (
        <p className="text-sm">Зареждане...</p>
      )}

      {!loading && !items.length && !error && (
        <p className="text-sm text-[#60757b]">
          Нямаш запазени PDF доклади.
          Можеш да избереш точка от картата и да направиш нов анализ.
        </p>
      )}

      {!loading && (

        <div className="grid max-h-[350px] gap-2 overflow-auto">

          {items.map((item) => (

            <div
              key={item.id}
              className="rounded-xl border bg-white p-3"
            >

              <p className="break-words font-bold text-[#14596a]">
                {item.location_label ||
                  `${Number(item.latitude).toFixed(5)}, ${Number(item.longitude).toFixed(5)}`}
              </p>

              <p className="mt-1 text-xs text-[#60757b]">
                {new Date(item.created_at).toLocaleDateString("bg-BG")}
              </p>

              {item.documents.map((document) => (

                <button
                  key={document.kind}
                  type="button"
                  disabled={busy || !!preparedDraft}
                  onClick={() => {
                    setSelected({
                      analysis: item,
                      kind: document.kind,
                      name: document.name,
                    });
                    setConsent(false);
                    setPreviewed(false);
                    setError("");
                  }}
                  className={
                    "mt-2 block w-full rounded-lg border p-3 text-left text-sm font-semibold " +
                    (
                      selected?.analysis.id === item.id &&
                      selected.kind === document.kind
                        ? "border-[#177f98] bg-[#e5f2f4]"
                        : "border-[#d9e7e9] bg-white"
                    )
                  }
                >
                  📄 {document.name}
                </button>

              ))}

            </div>

          ))}

        </div>

      )}

      {(page > 1 || hasMore) && (

        <div className="flex items-center justify-between">

          <button
            type="button"
            disabled={page <= 1 || loading || busy}
            onClick={() => setPage((value) => value - 1)}
            className="text-sm font-bold text-[#177f98] disabled:opacity-40"
          >
            ← Предишни
          </button>

          <span className="text-xs">Страница {page}</span>

          <button
            type="button"
            disabled={!hasMore || loading || busy}
            onClick={() => setPage((value) => value + 1)}
            className="text-sm font-bold text-[#177f98] disabled:opacity-40"
          >
            Следващи →
          </button>

        </div>

      )}

      {(selected || preparedDraft) && (

        <div className="grid gap-3 rounded-xl border bg-white p-4">

          <strong className="text-[#14596a]">
            {selected?.name || preparedDraft?.prepared_display_title || "Подготвен PDF"}
          </strong>

          <button
            type="button"
            disabled={busy}
            onClick={() => void preview()}
            className="rounded-lg border border-[#177f98] p-3 text-sm font-bold text-[#177f98]"
          >
            Отвори точното PDF копие за преглед ↗
          </button>

          <p className="text-xs leading-relaxed text-[#60757b]">
            PDF файлът ще бъде споделен изцяло.
            Може да съдържа точни координати,
            адрес или друга лична информация.
          </p>

          <label className="flex items-start gap-2 text-sm">

            <input
              type="checkbox"
              disabled={busy || !previewed}
              checked={consent}
              onChange={(event) =>
                setConsent(event.target.checked)
              }
            />

            Прегледах документа и съм съгласен
            цялото му съдържание да бъде публично.

          </label>

          <button
            type="button"
            disabled={busy || !previewed || !consent}
            onClick={() => void attach()}
            className="rounded-xl bg-[#177f98] px-4 py-3 font-bold text-white disabled:opacity-40"
          >
            {busy
              ? "Обработва се..."
              : "Прикачи към коментара"}
          </button>

        </div>

      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

    </section>
  );
}