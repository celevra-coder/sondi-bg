"use client";

import { useEffect, useRef, useState } from "react";

import {
  type ForumShareDraft,
  readForumShareContext,
  loadForumShareDraft,
  attachForumMapPoint,
  forumShareReturnPath,
} from "@/lib/sondi-forum-share-client";

type MapPoint = {
  latitude: number;
  longitude: number;
};

export default function MapShareBridge() {

  const [contextId, setContextId] =
    useState<string | null>(null);

  const [draft, setDraft] =
    useState<ForumShareDraft | null>(null);

  const [point, setPoint] =
    useState<MapPoint | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  const [collapsed, setCollapsed] =
    useState(false);

  const [error, setError] =
    useState("");

  const lock = useRef(false);

  useEffect(() => {

    const id = readForumShareContext(
      window.location.href
    );

    if (!id) return;

    let active = true;

    setContextId(id);
    setLoading(true);

    function onMapMessage(event: MessageEvent) {

      if (
        event.origin !== window.location.origin
      ) {
        return;
      }

      const frame = Array.from(
        document.querySelectorAll<HTMLIFrameElement>(
          "iframe"
        )
      ).find((item) => {

        try {

          const url = new URL(
            item.src,
            window.location.origin
          );

          return (
            url.origin === window.location.origin &&
            url.pathname.startsWith("/geology-map/") &&
            item.contentWindow === event.source
          );

        } catch {
          return false;
        }
      });

      if (!frame) return;

      const data = event.data;

      if (
        !data ||
        typeof data !== "object" ||
        data.type !== "SONDI_LUNA_MAP_POINT_V1"
      ) {
        return;
      }

      const latitude =
        data.lat ??
        data.latitude ??
        data.point?.lat ??
        data.point?.latitude;

      const longitude =
        data.lng ??
        data.lon ??
        data.longitude ??
        data.point?.lng ??
        data.point?.lon ??
        data.point?.longitude;

      if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < 40 ||
        latitude > 45 ||
        longitude < 20 ||
        longitude > 30
      ) {
        return;
      }

      if (!active || lock.current) return;

      setPoint({
        latitude,
        longitude,
      });

      setError("");
    }

    window.addEventListener(
      "message",
      onMapMessage
    );

    async function restore() {

      try {

        const loaded =
          await loadForumShareDraft(id!);

        if (!active) return;

        setDraft(loaded);

      } catch (e) {

        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : "Дискусията не може да бъде заредена."
          );
        }

      } finally {

        if (active) setLoading(false);

      }
    }

    void restore();

    return () => {

      active = false;

      window.removeEventListener(
        "message",
        onMapMessage
      );

    };

  }, []);

  async function shareSelectedPoint() {

    if (
      !draft ||
      !point ||
      lock.current
    ) {
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");

    try {

      const updated =
        await attachForumMapPoint(
          draft,
          point.latitude,
          point.longitude
        );

      window.location.assign(
        forumShareReturnPath(updated)
      );

    } catch (e) {

      setError(
        e instanceof Error
          ? e.message
          : "Точката не може да бъде прикачена."
      );

    } finally {

      lock.current = false;
      setBusy(false);

    }
  }

  function returnWithoutChanges() {

    if (busy) return;

    window.location.assign(
      draft
        ? forumShareReturnPath(draft)
        : "/forum"
    );

  }

  if (!contextId) return null;

  return (
    <aside
      aria-label="Споделяне в На лафче"
      className="fixed bottom-24 left-3 right-3 z-[10000] max-h-[45dvh] overflow-auto rounded-2xl border border-[#b8d5dc] bg-white shadow-xl sm:left-auto sm:right-5 sm:w-[360px]"
    >

      <div className="flex items-center justify-between gap-2 rounded-t-2xl bg-[#14596a] px-4 py-3 text-white">

        <div>

          <p className="text-[10px] font-bold uppercase tracking-widest text-[#b8e4ed]">
            SONDI.BG · НА ЛАФЧЕ
          </p>

          <h2 className="mt-1 text-sm font-bold">
            {draft?.destination_type === "new_topic"
              ? "Споделяне в общността"
              : "Споделяне в дискусията"}
          </h2>

        </div>

        <button
          type="button"
          disabled={busy}
          aria-expanded={!collapsed}
          aria-label={
            collapsed
              ? "Разгъни панела"
              : "Свий панела"
          }
          onClick={() =>
            setCollapsed((value) => !value)
          }
          className="rounded-lg bg-white/15 px-3 py-2 text-sm font-bold"
        >
          {collapsed ? "+" : "−"}
        </button>

      </div>

      {!collapsed && (

        <div className="grid gap-3 p-4">

          {loading && (
            <p className="text-sm text-[#60757b]">
              Зареждане на дискусията...
            </p>
          )}

          {draft && (

            <>

              <p className="text-sm text-[#344f55]">
                Избери точка на картата.
                Написаният коментар е запазен.
              </p>

              <div className="rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-3">

                {point ? (

                  <>

                    <p className="text-xs font-bold text-[#177f98]">
                      ИЗБРАНА ТОЧКА
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#14596a]">

                      {point.latitude.toFixed(6)},
                      {" "}
                      {point.longitude.toFixed(6)}

                    </p>

                  </>

                ) : (

                  <p className="text-sm text-[#60757b]">
                    Все още няма избрана точка.
                  </p>

                )}

              </div>

              <button
                type="button"
                disabled={!point || busy}
                onClick={() =>
                  void shareSelectedPoint()
                }
                className="rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
              >

                {busy
                  ? "Прикачва се..."
                  : "Прикачи точката към дискусията"}

              </button>

              <p className="text-xs text-[#60757b]">

                Нищо няма да бъде публикувано,
                преди да потвърдиш в дискусията.

              </p>

            </>

          )}

          {error && (

            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>

          )}

          <button
            type="button"
            disabled={busy || loading}
            onClick={returnWithoutChanges}
            className="rounded-xl border border-[#d9e7e9] px-4 py-3 text-sm font-bold text-[#14596a] disabled:opacity-40"
          >
            {draft
              ? "← Върни се без промени"
              : "← Към На лафче"}
          </button>

        </div>

      )}

    </aside>
  );
}