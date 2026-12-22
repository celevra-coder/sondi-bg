"use client";

import { useState, useRef, useEffect } from "react";
import AgroSavedParcels from "@/components/AgroSavedParcels";
import AgroAnalysisBook from "@/components/AgroAnalysisBook";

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

export default function AgroPage() {
  const [cadnum, setCadnum] = useState("");
  const [parcel, setParcel] = useState<Parcel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [matches, setMatches] = useState<Parcel[]>([]);
  const requestId = useRef(0);

  const frame = useRef<HTMLIFrameElement>(null);
  const currentParcel = useRef<Parcel | null>(null);

  useEffect(() => {
    function receive(event: MessageEvent) {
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
        },
        window.location.origin
      );
    }
  }, [parcel, mapReady]);

  function chooseParcel(data: Parcel) {
    currentParcel.current = data;
    setParcel(data);
    setMatches([]);

    frame.current?.contentWindow?.postMessage({
      type:"SONDI_AGRO_SELECT_PARCEL",
      parcel:data
    },window.location.origin);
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

  async function search() {
    const sequence = ++requestId.current;
    setMatches([]);
    setLoading(false);
    const id = cadnum.trim();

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

          <section className="relative min-h-[480px] overflow-hidden rounded-xl border border-[#c9dce0]">
            <iframe
              ref={frame}
              onLoad={() => {
                frame.current?.contentWindow?.postMessage({
                  type: "SONDI_AGRO_PING"
                }, window.location.origin);
              }}
              title="Земеделска карта SONDI AGRO"
              src="/agro-map/index.html?v=5"
              className="h-[65vh] min-h-[480px] w-full border-0 lg:sticky lg:top-4 lg:h-[80vh]"
            />
            <AgroAnalysisBook
              cadnum={
                parcel && parcel.is_cadastral_parcel !== false
                  ? parcel.cadnum
                  : ""
              }
              selected={Boolean(parcel)}
              selectionKey={parcel ? JSON.stringify(parcel.geometry) : ""}
            />
          </section>

        </div>
      </div>
    </main>
  );
}
