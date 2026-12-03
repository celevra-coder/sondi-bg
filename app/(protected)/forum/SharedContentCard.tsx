"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import type {
  PublicForumShare
} from "@/lib/sondi-forum-shared-content";

import {
  withdrawForumShare,
} from "@/lib/sondi-forum-share-client";

const names: Record<string, string> = {
  map_point: "Точка от картата",
  groundwater: "Анализ за подземни води",
  mineral_water: "Анализ за минерални води",
  lithology: "Литоложки анализ",
  pdf: "Споделен PDF",
};

const icons: Record<string, string> = {
  map_point: "📍",
  groundwater: "💧",
  mineral_water: "♨️",
  lithology: "🪨",
  pdf: "📄",
};

export default function SharedContentCard({
  item,
  canWithdraw = false,
}: {
  item: PublicForumShare;
  canWithdraw?: boolean;
}) {

  const router = useRouter();

  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const [error, setError] = useState("");

  const pdfNames: Record<string, string> = {
    expert: "Анализ за подземни води",
    driller: "Сондажен доклад",
    lithology: "Литоложки анализ",
  };

  const pdfTitle =
    pdfNames[item.public_snapshot?.document_kind ?? ""] ||
    "Споделен PDF доклад";

  const report =
    item.public_snapshot?.report_text;

  const graphical =
    report === "SONDI_GRAPHICAL_REPORT_SNAPSHOT_V2";

  const hasCoordinates =
    item.latitude !== null &&
    item.longitude !== null &&
    Number.isFinite(item.latitude) &&
    Number.isFinite(item.longitude);

  const mapUrl = hasCoordinates
    ? "/map?" + new URLSearchParams({
        lat: String(item.latitude),
        lng: String(item.longitude),
      }).toString()
    : null;

  async function withdraw() {

    if (busy) return;

    setBusy(true);
    setError("");

    try {

      await withdrawForumShare(item.id);

      setWithdrawn(true);
      router.refresh();

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Съдържанието не може да бъде оттеглено."
      );

    } finally {

      setBusy(false);

    }
  }

  if (graphical && !withdrawn) {

    return (
      <section className="mt-4 rounded-xl border border-[#b8d5dc] bg-[#f3f9fa] p-3">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#deedf0] text-2xl">
            {icons[item.content_type] || "📄"}
          </div>

          <div className="min-w-0 flex-1">

            <h3 className="text-sm font-bold text-[#14596a]">
              {names[item.content_type] || "Споделен анализ"}
            </h3>

            <p className="mt-1 text-xs text-[#60757b]">
              Прикачен анализ · SONDI.BG
            </p>

          </div>

        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">

          <a
            href={
              "/api/forum/share/report/" +
              encodeURIComponent(item.id)
            }
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="flex-1 rounded-lg bg-[#177f98] px-4 py-2.5 text-center text-sm font-bold text-white"
          >
            Отвори целия анализ ↗
          </a>

          {mapUrl && (
            <a
              href={mapUrl}
              className="rounded-lg border border-[#b8d5dc] bg-white px-4 py-2.5 text-center text-sm font-bold text-[#14596a]"
            >
              📍 Карта
            </a>
          )}

        </div>

        <p className="mt-2 text-[11px] text-[#60757b]">
          Графично копие, споделено от автора.
        </p>

        {canWithdraw && (

          <div className="mt-2">

            {!confirm ? (

              <button
                type="button"
                onClick={() => setConfirm(true)}
                className="text-[11px] text-[#60757b] hover:text-red-700"
              >
                Премахни прикачения анализ
              </button>

            ) : (

              <div className="mt-2 rounded-lg border border-red-200 bg-white p-3">

                <p className="text-sm text-red-800">
                  Анализът ще бъде оттеглен.
                  Публикацията ще остане.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void withdraw()}
                    className="rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white"
                  >
                    {busy ? "Обработва се..." : "Потвърди"}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirm(false)}
                    className="rounded-lg border bg-white px-3 py-2 text-xs"
                  >
                    Отказ
                  </button>

                </div>

              </div>

            )}

          </div>

        )}

        {error && (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {error}
          </p>
        )}

      </section>
    );

  }

  if (withdrawn) {
    return (
      <p className="mt-4 text-sm text-[#60757b]">
        Споделеното съдържание е оттеглено.
      </p>
    );
  }

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-[#b8d5dc] bg-[#f5fafa]">

      <div className="bg-[#14596a] p-4 text-white">

        <p className="text-[10px] font-bold uppercase tracking-widest text-[#b8e4ed]">
          SONDI.BG · НА ЛАФЧЕ
        </p>

        <h3 className="mt-2 flex items-center gap-2 text-lg font-bold">

          <span aria-hidden="true">
            {icons[item.content_type] || "📄"}
          </span>

          {names[item.content_type] ||
            "Споделено съдържание"}

        </h3>

      </div>

      <div className="grid gap-3 p-4">

        <p className="text-xs text-[#60757b]">
          Доброволно споделено от потребител.
        </p>

        {item.location_label && (
          <p className="break-words text-sm font-bold text-[#14596a]">
            {item.location_label}
          </p>
        )}

        {graphical && (

          <div className="grid gap-3 rounded-xl border border-[#b8d5dc] bg-white p-4">

            <p className="font-bold text-[#14596a]">
              Пълен графичен анализ
            </p>

            <p className="text-sm text-[#60757b]">
              Таблици, геоложки данни и графики от
              споделеното копие на анализа.
            </p>

            <a
              href={
                "/api/forum/share/report/" +
                encodeURIComponent(item.id)
              }
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="rounded-xl bg-[#177f98] px-4 py-3 text-center text-sm font-bold text-white"
            >
              Отвори целия анализ ↗
            </a>

            <p className="text-xs text-[#60757b]">
              Графично копие, предоставено от автора.
            </p>

          </div>

        )}

        {report && !graphical && (

          <>

            <div className="whitespace-pre-wrap break-words text-sm text-[#344f55]">

              {report.slice(0, 300)}

              {report.length > 300 ? "..." : ""}

            </div>

            <details className="rounded-xl border border-[#d9e7e9] bg-white p-4">

              <summary className="cursor-pointer font-bold text-[#177f98]">
                Разгледай споделения анализ
              </summary>

              <div className="mt-4 max-h-[70dvh] overflow-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-[#344f55]">
                {report}
              </div>

            </details>

            <p className="text-xs leading-relaxed text-[#60757b]">
              Това е текстово копие, което може да е
              редактирано от автора. Не представлява
              независимо потвърден официален документ.
            </p>

          </>

        )}

        {item.content_type === "pdf" && (

          <div className="grid gap-3 rounded-xl border border-[#d9e7e9] bg-white p-4">

            <div className="flex items-center gap-3">

              <span className="text-3xl" aria-hidden="true">
                📄
              </span>

              <div>

                <p className="font-bold text-[#14596a]">
                  {pdfTitle}
                </p>

                <p className="mt-1 text-xs text-[#60757b]">
                  PDF документ, споделен от потребител
                </p>

              </div>

            </div>

            <a
              href={
                "/api/forum/share/document/" +
                encodeURIComponent(item.id)
              }
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="rounded-xl bg-[#177f98] px-4 py-3 text-center text-sm font-bold text-white"
            >
              Разгледай PDF доклада ↗
            </a>

            <p className="text-xs leading-relaxed text-[#60757b]">
              Доброволно публикувано копие.
              Документът не е независимо проверен
              от модераторите на общността.
            </p>

          </div>

        )}

        {hasCoordinates && (

          <p className="text-sm text-[#344f55]">

            {Number(item.latitude).toFixed(7)},
            {" "}
            {Number(item.longitude).toFixed(7)}

          </p>

        )}

        {mapUrl && (

          <a
            href={mapUrl}
            className="rounded-xl bg-[#177f98] px-4 py-3 text-center text-sm font-bold text-white"
          >
            📍 Отвори точката на картата
          </a>

        )}

        {canWithdraw && (

          <div className="border-t border-[#d9e7e9] pt-3">

            {!confirm ? (

              <button
                type="button"
                onClick={() => setConfirm(true)}
                className="text-xs font-semibold text-red-700"
              >
                Оттегли споделеното съдържание
              </button>

            ) : (

              <div className="rounded-lg bg-red-50 p-3">

                <p className="text-sm text-red-800">
                  Анализът ще бъде скрит,
                  но темата или коментарът ще останат.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void withdraw()}
                    className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white"
                  >
                    {busy ? "Обработва се..." : "Потвърди"}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirm(false)}
                    className="rounded-lg border bg-white px-4 py-2 text-sm"
                  >
                    Отказ
                  </button>

                </div>

              </div>

            )}

          </div>

        )}

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

      </div>

    </section>
  );
}