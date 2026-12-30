"use client";
import { agroReference } from "@/lib/agro/parcel-reference";


import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import AgroSavedParcels from "@/components/AgroSavedParcels";
import AgroAnalysisBook from "@/components/AgroAnalysisBook";
import { createClient } from "@/lib/supabase-browser";

type Parcel = {
  cadnum: string;
  feature_id?: number;
  source_identifier?: string;
  campaign?: number;
  geometry_source?: string;
  is_cadastral_parcel?: boolean;
  area_m2: number;
  area_dka: number;
  purpose?: string | null;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
  status: string;
};

const modules = [
  ["Почви", "Почвен състав, водозадържане и характеристики"],
  ["Релеф", "Надморска височина, наклон и изложение"],
  ["Климат", "Исторически климат и сезонни тенденции"],
  ["Растителност", "Сателитни индекси и развитие"],
  ["Водни ресурси", "Подземни и повърхностни води"],
  ["Напояване", "Воден баланс и потребности"],
  ["Прогнози", "Метеорологични условия"],
  ["Предупреждения", "Потенциални климатични рискове"],
];

function validResumeGeometry(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;

  const geometry = value as {
    type?: unknown;
    coordinates?: unknown;
  };

  let vertices = 0;

  function validRing(ring: unknown): boolean {
    if (!Array.isArray(ring) || ring.length < 4) {
      return false;
    }

    vertices += ring.length;

    if (vertices > 100000) return false;

    const valid = ring.every(point =>
      Array.isArray(point) &&
      point.length === 2 &&
      typeof point[0] === "number" &&
      typeof point[1] === "number" &&
      Number.isFinite(point[0]) &&
      Number.isFinite(point[1]) &&
      Math.abs(point[0]) <= 180 &&
      Math.abs(point[1]) <= 90
    );

    if (!valid) return false;

    const first = ring[0];
    const last = ring[ring.length - 1];

    return first[0] === last[0] &&
           first[1] === last[1];
  }

  function validPolygon(polygon: unknown): boolean {
    return Array.isArray(polygon) &&
      polygon.length > 0 &&
      polygon.every(validRing);
  }

  if (geometry.type === "Polygon") {
    return validPolygon(geometry.coordinates);
  }

  if (geometry.type === "MultiPolygon") {
    return Array.isArray(geometry.coordinates) &&
      geometry.coordinates.length > 0 &&
      geometry.coordinates.every(validPolygon);
  }

  return false;
}

export default function AgroPage() {
  const [cadnum, setCadnum] = useState("");
  const [parcel, setParcel] = useState<Parcel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);
  const authDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = authDialog.current;
    if (!dialog) return;

    if (authRequired && !dialog.open) {
      dialog.showModal();
    } else if (!authRequired && dialog.open) {
      dialog.close();
    }
  }, [authRequired]);

  function requireRegistration() {
    setError("");
    setAuthRequired(true);
  }

  async function authorizeAnalysis(): Promise<boolean> {
    setError("");

    try {
      const {
        data: { user },
        error: authError
      } = await createClient().auth.getUser();

      if (
        !user &&
        (
          !authError ||
          authError.name === "AuthSessionMissingError" ||
          authError.status === 401
        )
      ) {
        pendingAction.current = null;
        requireRegistration();
        return false;
      }

      if (authError || !user) {
        setError(
          "Проверката на профила временно е недостъпна. Опитайте отново."
        );
        return false;
      }

      return true;
    } catch {
      setError(
        "Неуспешна връзка със сървъра. Опитайте отново."
      );
      return false;
    }
  }

  function goToAuth(path: "/login" | "/register") {
    const url = new URL(window.location.href);

    try {
      const resumeId = crypto.randomUUID();

      const prefix = "sondi_agro_resume_";

      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);

        if (!key?.startsWith(prefix)) continue;

        try {
          const old = JSON.parse(localStorage.getItem(key) || "{}");

          if (
            !Number.isFinite(old.createdAt) ||
            Date.now() - old.createdAt > 86400000
          ) {
            localStorage.removeItem(key);
          }
        } catch {
          localStorage.removeItem(key);
        }
      }

      localStorage.setItem(
        prefix + resumeId,
        JSON.stringify({
          createdAt: Date.now(),
          cadnum,
          action: pendingAction.current,
          parcel: pendingAction.current
            ? null
            : currentParcel.current,
          view: mapView.current
        })
      );

      url.searchParams.set("resume", resumeId);
    } catch {
      // Authentication remains available without browser storage.
    }

    const target = url.pathname + url.search + url.hash;


    document.cookie =
      "sondi_auth_next=" +
      encodeURIComponent(target) +
      "; path=/; max-age=3600; samesite=lax";

    window.location.href =
      path + "?next=" + encodeURIComponent(target);
  }

  const [mapReady, setMapReady] = useState(false);
  const [matches, setMatches] = useState<Parcel[]>([]);
  const requestId = useRef(0);

  const frame = useRef<HTMLIFrameElement>(null);
  const currentParcel = useRef<Parcel | null>(null);

  const pendingAction = useRef<
    | { type: "point"; lon: number; lat: number }
    | { type: "cadnum"; cadnum: string }
    | null
  >(null);

  const mapView = useRef<{
    lat: number;
    lon: number;
    zoom: number;
  } | null>(null);

  const resumeHandled = useRef(false);

  const resumeView = useRef<{
    lat: number;
    lon: number;
    zoom: number;
  } | null>(null);

  useEffect(() => {
    if (!mapReady || resumeHandled.current) return;

    resumeHandled.current = true;

    const url = new URL(window.location.href);
    const resumeId = url.searchParams.get("resume");

    if (!resumeId || !/^[a-f0-9-]{36}$/i.test(resumeId)) {
      return;
    }

    try {
      const key = "sondi_agro_resume_" + resumeId;
      const raw = localStorage.getItem(key);

      localStorage.removeItem(key);

      url.searchParams.delete("resume");

      window.history.replaceState(
        window.history.state,
        "",
        url.pathname + url.search + url.hash
      );

      if (!raw) return;

      if (raw.length > 2000000) return;

      const saved = JSON.parse(raw);

      if (!saved || typeof saved !== "object") return;

      if (
        !Number.isFinite(saved.createdAt) ||
        saved.createdAt > Date.now() ||
        Date.now() - saved.createdAt > 86400000
      ) return;

      const view = saved.view;

      if (
        view &&
        Number.isFinite(view.lat) &&
        Number.isFinite(view.lon) &&
        Number.isFinite(view.zoom) &&
        Math.abs(view.lat) <= 90 &&
        Math.abs(view.lon) <= 180 &&
        view.zoom >= 1 &&
        view.zoom <= 22
      ) {
        resumeView.current = view;

        frame.current?.contentWindow?.postMessage({
          type: "SONDI_AGRO_RESTORE_VIEW",
          view
        }, window.location.origin);
      }

      if (typeof saved.cadnum === "string") {
        setCadnum(saved.cadnum.slice(0, 40));
      }

      const action = saved.action;
      const restored = saved.parcel;

      if (
        !action &&
        restored &&
        typeof restored.cadnum === "string" &&
        Number.isFinite(restored.area_m2) &&
        restored.area_m2 > 0 &&
        Number.isFinite(restored.area_dka) &&
        restored.area_dka > 0 &&
        restored.geometry &&
        (
          restored.geometry.type === "Polygon" ||
          restored.geometry.type === "MultiPolygon"
        ) &&
        validResumeGeometry(restored.geometry)
      ) {
        chooseParcel(restored as Parcel);
      }


      if (
        action?.type === "point" &&
        Number.isFinite(action.lon) &&
        Number.isFinite(action.lat) &&
        Math.abs(action.lon) <= 180 &&
        Math.abs(action.lat) <= 90
      ) {
        void selectPoint(action.lon, action.lat);
      } else if (
        action?.type === "cadnum" &&
        typeof action.cadnum === "string" &&
        /^\d{5}(?:\.\d{1,10}){2}$/.test(action.cadnum)
      ) {
        setCadnum(action.cadnum);
        void search(action.cadnum);
      }
    } catch {
      // The map remains usable if browser storage is unavailable.
    }
  }, [mapReady]);


  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "SONDI_AGRO_MAP_VIEW"
      ) {
        const view = event.data.view;

        if (
          view &&
          Number.isFinite(view.lat) &&
          Number.isFinite(view.lon) &&
          Number.isFinite(view.zoom)
        ) {
          mapView.current = view;
        }

        return;
      }

      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "SONDI_AGRO_DRAW_COMPLETE"
      ) {
        const data = event.data.parcel;

        if (
          data?.geometry_source === "USER_DRAWN" &&
          data.geometry?.type === "Polygon" &&
          Number.isFinite(data.area_m2) &&
          data.area_m2 > 0
        ) {
          requestId.current++;
          setLoading(false);
          setError("");
          chooseParcel(data);
        }

        return;
      }
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "SONDI_AGRO_POINT_SELECT"
      ) {
        void selectPoint(event.data.lon,event.data.lat);
        return;
      }
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "SONDI_AGRO_PARCEL_RENDERED"
      ) {
        console.info("AGRO_MAP_CONFIRMED", event.data.cadnum);
      }
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "SONDI_AGRO_MAP_READY"
      ) {
        setMapReady(true);
        if (currentParcel.current) {
          frame.current?.contentWindow?.postMessage({
            type: "SONDI_AGRO_SELECT_PARCEL",
            parcel: currentParcel.current
          }, window.location.origin);
        }
      }
    }

    window.addEventListener("message", receive);

    return () => {
      window.removeEventListener("message", receive);
    };
  }, []);

  useEffect(() => {
    if (parcel && mapReady) {
      frame.current?.contentWindow?.postMessage(
        {
          type: "SONDI_AGRO_SELECT_PARCEL",
          parcel,
          view: resumeView.current
        },
        window.location.origin
      );

      resumeView.current = null;
    }
  }, [parcel, mapReady]);

  // SONDI_MOBILE_PARCEL_UX_V1
  const [bookRequest, setBookRequest] = useState(0);
  const [mobileActionHost, setMobileActionHost] =
    useState<HTMLElement | null>(null);

  useEffect(() => {
    const host = frame.current
      ?.closest("[data-sondi-mobile-agro]")
      ?.parentElement
      ?.querySelector<HTMLElement>("[data-sondi-agro-action-host]");

    setMobileActionHost(host ?? null);
  }, []);

  function scrollToMobileMap() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const section = frame.current?.closest(
          "[data-sondi-agro-map-section]"
        );
        const container = section?.closest(
          "[data-sondi-mobile-agro]"
        );

        if (!section || !container) return;

        const top =
          container.scrollTop +
          section.getBoundingClientRect().top -
          container.getBoundingClientRect().top;

        container.scrollTo({
          top,
          behavior: "smooth"
        });
      });
    });
  }

  function chooseParcel(data: Parcel) {
    pendingAction.current = null;
    currentParcel.current = data;
    setParcel(data);
    setMatches([]);
    scrollToMobileMap();

    // Rendering is handled by the parcel/mapReady effect.
  }

  async function selectPoint(lon: number,lat: number) {
    const id = ++requestId.current;

    setLoading(true);
    setError("");
    setMatches([]);

    try {
      const response = await fetch(
        `/api/agro/point?lon=${encodeURIComponent(lon)}&lat=${encodeURIComponent(lat)}`,
        {cache:"no-store"}
      );

      const data = await response.json();

      if (id !== requestId.current) return;

      if (response.status === 401) {
        pendingAction.current = { type: "point", lon, lat };
        requireRegistration();
        return;
      }

      if (!response.ok) {
        throw new Error("Пространственото търсене временно не е достъпно.");
      }

      if (!data.matches?.length) {
        throw new Error("На това място няма намерена земеделска площ от кампания 2025.");
      }

      if (data.matches.length === 1) {
        chooseParcel(data.matches[0]);
      } else {
        setMatches(data.matches);
      }
    } catch (e) {
      if (id === requestId.current) {
        setError(e instanceof Error ? e.message : "Възникна грешка.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  async function search(value = cadnum) {
    const sequence = ++requestId.current;
    setMatches([]);
    setLoading(false);
    const id = value.trim();

    if (!/^\d{5}(?:\.\d{1,10}){2}$/.test(id)) {
      setError("Въведете валиден кадастрален номер.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/agro/parcel?cadnum=${encodeURIComponent(id)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (sequence !== requestId.current) return;

      if (response.status === 401) {
        pendingAction.current = { type: "cadnum", cadnum: id };
        requireRegistration();
        return;
      }

      if (!response.ok || data.status !== "AVAILABLE") {
        throw new Error(
          response.status === 503
            ? "Кадастралната услуга временно не е достъпна."
            : "Имотът не е намерен или данните са недостъпни."
        );
      }

      chooseParcel(data);
    } catch (e) {
      if (sequence === requestId.current) {
        setError(
          e instanceof Error ? e.message : "Възникна грешка."
        );
      }
    } finally {
      if (sequence === requestId.current) setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f0f7f8] text-slate-800">
      <div className="mx-auto max-w-[1800px] px-4 py-6">

        <header className="mb-6">
          <div className="text-sm tracking-widest text-[#21858e]">
            SONDI.BG
          </div>

          <h1 className="text-3xl font-bold text-[#176b76]">
            SONDI AGRO
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Земеделски имоти и анализ на природните ресурси
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[350px_minmax(0,1fr)]">

          <aside className="space-y-4">

            <section className="rounded-xl border border-[#c9dce0] bg-white p-4">
              <h2 className="mb-3 font-semibold">
                Намери имот
              </h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void search();
                }}
              >
                <label htmlFor="agro-cadnum" className="text-sm text-slate-600">
                  Кадастрален номер
                </label>

                <input
                  id="agro-cadnum"
                  value={cadnum}
                  onChange={(e) => setCadnum(e.target.value)}
                  placeholder="02909.64.2"
                  autoComplete="off"
                  className="mt-2 w-full rounded-lg border border-[#c9dce0] bg-[#f0f7f8] p-3"
                />

                <button
                  disabled={loading}
                  className="mt-3 w-full rounded-lg bg-[#247d87] p-3 font-semibold text-white hover:bg-[#196975] disabled:opacity-50"
                >
                  {loading ? "Търсене..." : "Намери имота"}
                </button>
              </form>

              <p className="mt-3 text-xs text-slate-600">
                Приближете картата и натиснете върху земеделска площ.
              </p>

              {matches.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-sm font-semibold">
                    Изберете една от намерените площи:
                  </p>
                  {matches.map((item) => (
                    <button
                      key={item.feature_id}
                      onClick={() => chooseParcel(item)}
                      className="w-full rounded-lg border border-[#98cbd0] p-2 text-left text-sm"
                    >
                      Площ {item.feature_id} — {item.area_dka.toFixed(3)} дка
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  {error}
                </p>
              )}
            </section>

            {parcel && (
              <section className="rounded-xl border border-[#98cbd0] bg-white p-4">
                <h2 className="font-semibold text-[#176b76]">
                  Избран имот
                </h2>

                <p className="mt-2 text-sm">
                  {parcel.geometry_source === "USER_DRAWN"
                    ? "Ръчно очертана площ"
                    : parcel.is_cadastral_parcel === false
                    ? `Земеделска площ ${parcel.feature_id}`
                    : parcel.cadnum}
                </p>

                <p className="mt-3 text-3xl font-bold">
                  {parcel.area_dka.toLocaleString("bg-BG", {
                    maximumFractionDigits: 3,
                  })} дка
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  {parcel.area_m2.toLocaleString("bg-BG", {
                    maximumFractionDigits: 1,
                  })} кв. м
                </p>

                {parcel.purpose && (
                  <p className="mt-3 text-sm">
                    {parcel.purpose}
                  </p>
                )}

                <p className="mt-3 text-xs text-[#21858e]">
                  {parcel.geometry_source === "USER_DRAWN"
                    ? "Потребителско очертание — приблизителна площ"
                    : parcel.is_cadastral_parcel === false
                    ? "Земеделски граници — кампания 2025 (не са кадастрални)"
                    : "Граници от кадастралната база"}
                </p>
              </section>
            )}

            <AgroSavedParcels
              parcel={parcel}
              onSelect={(item) => {
                requestId.current++;
                setLoading(false);
                setError("");
                chooseParcel(item);
              }}
            />

<section className="rounded-xl border border-[#dce8eb] bg-white p-4">
              <h2 className="mb-3 font-semibold">
                Анализи на имота
              </h2>

              <div className="space-y-2">
                

                <p className="text-sm text-slate-600">Изберете площ и отворете аналитичната книга върху картата.</p>
              </div>
            </section>
          </aside>

          <section data-sondi-agro-map-section="1" className="relative min-h-[480px] overflow-hidden rounded-xl border border-[#c9dce0]">
            <iframe
              ref={frame}
              onLoad={() => {
                frame.current?.contentWindow?.postMessage({
                  type: "SONDI_AGRO_PING"
                }, window.location.origin);
              }}
              title="Земеделска карта SONDI AGRO"
              src="/agro-map/index.html?v=7"
              className="h-[65vh] min-h-[480px] w-full border-0 lg:sticky lg:top-4 lg:h-[80vh]"
            />
            <AgroAnalysisBook
            openRequest={bookRequest}
              authorizeAnalysis={authorizeAnalysis}
              cadnum={agroReference(parcel)}
              selected={Boolean(parcel)}
              selectionKey={parcel ? JSON.stringify(parcel.geometry) : ""}
            />
          </section>

        </div>
        {parcel && mobileActionHost && createPortal(
          <div
            data-sondi-agro-mobile-fixed-action="1"
            className="pointer-events-auto flex h-[52px] items-center border-t border-[#c9dce0] bg-white px-3 py-1"
          >
            <button
              type="button"
              onClick={() => {
                scrollToMobileMap();
                setBookRequest(value => value + 1);
              }}
              className="flex h-full w-full items-center justify-center rounded-xl bg-[#247d87] font-semibold text-white"
            >
              Анализ на имота
            </button>
          </div>,
          mobileActionHost
        )}
      </div>
      <dialog
        ref={authDialog}
        aria-labelledby="agro-auth-title"
        aria-describedby="agro-auth-description"
        onCancel={() => setAuthRequired(false)}
        onClose={() => setAuthRequired(false)}
        className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[#c9dce0] bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-black/60"
      >
        <div className="relative space-y-5 p-6 sm:p-8">

          <button
            type="button"
            aria-label="Затвори"
            onClick={() => setAuthRequired(false)}
            className="absolute right-4 top-4 rounded-full p-2 text-xl text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e6f4ea] text-3xl">
            🌱
          </div>

          <h2
            id="agro-auth-title"
            className="pr-4 text-2xl font-bold text-[#176b76]"
          >
            Открийте възможностите на SONDI AGRO
          </h2>

          <p
            id="agro-auth-description"
            className="text-sm leading-relaxed text-slate-600"
          >
            За да избирате и анализирате земеделски имоти
            и да получите достъп до подробните научни
            анализи, е необходима регистрация.
          </p>

          <p className="rounded-xl bg-[#edf7ef] p-3 text-sm font-semibold text-[#287a42]">
            ✓ Регистрацията и анализите са напълно безплатни.
          </p>

          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => goToAuth("/register")}
              className="w-full rounded-xl bg-[#287a42] px-4 py-3 font-semibold text-white hover:bg-[#206536]"
            >
              Създай безплатен профил
            </button>

            <button
              type="button"
              onClick={() => goToAuth("/login")}
              className="w-full rounded-xl border border-[#287a42] px-4 py-3 font-semibold text-[#287a42] hover:bg-[#edf7ef]"
            >
              Вече имам профил – Вход
            </button>

            <button
              type="button"
              onClick={() => setAuthRequired(false)}
              className="w-full rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-50"
            >
              Продължи разглеждането на картата
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
