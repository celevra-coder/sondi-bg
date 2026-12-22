"use client";
import AgroFarm62 from "./AgroFarm62";

import { useState, useEffect, useCallback } from "react";

type Parcel = {
  cadnum: string;
  feature_id?: number;
  area_m2: number;
  area_dka: number;
  purpose?: string | null;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
  geometry_source?: string;
  is_cadastral_parcel?: boolean;
  status: string;
};

type Saved = {
  id: string;
  name: string;
  cadnum: string | null;
  feature_id: number | null;
  geometry_source: string;
  geometry: Parcel["geometry"];
  area_m2: number;
  purpose?: string | null;
};

const buttonClass =
  "rounded-lg border border-[#98cbd0] px-3 py-2 text-sm text-[#176b76] hover:bg-[#f0f7f8] disabled:opacity-50";

export default function AgroSavedParcels({
  parcel,
  onSelect,
}: {
  parcel: Parcel | null;
  onSelect: (parcel: Parcel) => void;
}) {
  const [items,setItems] = useState<Saved[]>([]);
  const [name,setName] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [authRequired,setAuthRequired] = useState(false);
  const [page,setPage] = useState(0);
  const [hasMore,setHasMore] = useState(false);

  const refresh = useCallback(async (pageNumber: number) => {
    try {
      const response = await fetch(
        `/api/agro/saved?page=${pageNumber}`,
        {cache:"no-store"}
      );

      if (response.status === 401) {
        setAuthRequired(true);
        setItems([]);
        return;
      }

      if (!response.ok) {
        throw new Error("Съхранението временно не е достъпно.");
      }

      const data = await response.json();

      setAuthRequired(false);
      setItems(data.items ?? []);
      setHasMore(Boolean(data.hasMore));
      setPage(pageNumber);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Грешка.");
    }
  }, []);

  useEffect(() => {
    void refresh(0);
  }, [refresh]);

  useEffect(() => {
    if (parcel) {
      setName(
        parcel.cadnum ||
        (parcel.feature_id
          ? `Нива ${parcel.feature_id}`
          : "Моята земеделска площ")
      );
    }
  }, [parcel]);

  async function save() {
    if (!parcel || !name.trim()) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/agro/saved",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name,parcel}),
      });

      if (!response.ok) {
        throw new Error("Имотът не може да бъде запазен.");
      }

      await refresh(0);
      setMessage("Имотът е запазен.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Грешка.");
    } finally {
      setBusy(false);
    }
  }

  async function rename(item: Saved) {
    const value = window.prompt("Ново име на имота:",item.name);

    if (!value?.trim() || value.length > 120) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/agro/saved",{
        method:"PATCH",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:item.id,name:value.trim()}),
      });

      if (!response.ok) throw new Error("Преименуването е неуспешно.");

      await refresh(page);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Грешка.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: Saved) {
    if (!window.confirm(`Да премахнем ли „${item.name}“?`)) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/agro/saved?id=${encodeURIComponent(item.id)}`,
        {method:"DELETE"}
      );

      if (!response.ok) throw new Error("Изтриването е неуспешно.");

      await refresh(items.length === 1 ? Math.max(0,page-1) : page);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Грешка.");
    } finally {
      setBusy(false);
    }
  }

  function open(item: Saved) {
    onSelect({
      cadnum:item.cadnum ?? "",
      feature_id:item.feature_id ?? undefined,
      geometry_source:item.geometry_source,
      is_cadastral_parcel:item.geometry_source === "CADASTRE",
      geometry:item.geometry,
      area_m2:item.area_m2,
      area_dka:item.area_m2/1000,
      purpose:item.purpose,
      status:"AVAILABLE",
    });
  }

  return (
    <section className="rounded-xl border border-[#c9dce0] bg-white p-4">
      <h2 className="font-semibold text-[#176b76]">
        Моите имоти
      </h2>

      <p className="mt-1 text-xs text-slate-600">
        Лично стопанство — запазените площи са видими само за вас.
      </p>

      {authRequired ? (
        <a href="/login" className="mt-3 block text-sm text-[#176b76]">
          Влезте в профила си, за да запазвате имоти.
        </a>
      ) : (
        <>
          <AgroFarm62<Saved> select={open}/>
          {parcel && (
            <div className="mt-4 space-y-2">
              <label htmlFor="agro-parcel-name" className="text-sm">
                Име на избраната площ
              </label>

              <input
                id="agro-parcel-name"
                value={name}
                maxLength={120}
                onChange={e=>setName(e.target.value)}
                className="w-full rounded-lg border border-[#c9dce0] bg-[#f0f7f8] p-2 text-sm"
              />

              <button
                disabled={busy || !name.trim()}
                onClick={()=>void save()}
                className="w-full rounded-lg bg-[#247d87] p-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                Запази имота
              </button>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {items.map(item=>(
              <div key={item.id} className="rounded-lg border border-[#dce8eb] bg-[#f0f7f8] p-3">
                <button
                  onClick={()=>open(item)}
                  className="w-full text-left font-semibold text-[#176b76]"
                >
                  {item.name}
                </button>

                <div className="mt-1 text-sm text-slate-600">
                  {(item.area_m2/1000).toLocaleString("bg-BG",{
                    maximumFractionDigits:3
                  })} дка
                </div>

                <div className="mt-1 text-xs text-slate-500">
                  Запазено очертание
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={busy} className={buttonClass}
                    onClick={()=>open(item)}>
                    Покажи
                  </button>
                  <button disabled={busy} className={buttonClass}
                    onClick={()=>void rename(item)}>
                    Име
                  </button>
                  <button disabled={busy} className={buttonClass}
                    onClick={()=>void remove(item)}>
                    Премахни
                  </button>
                </div>
              </div>
            ))}

            {!items.length && (
              <p className="text-sm text-slate-500">
                Няма запазени имоти на тази страница.
              </p>
            )}
          </div>

          {(page > 0 || hasMore) && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button disabled={page===0 || busy}
                className={buttonClass}
                onClick={()=>void refresh(page-1)}>
                Назад
              </button>
              <span className="text-xs">{page+1}</span>
              <button disabled={!hasMore || busy}
                className={buttonClass}
                onClick={()=>void refresh(page+1)}>
                Напред
              </button>
            </div>
          )}
        </>
      )}

      {message && (
        <p role="status" className="mt-3 text-sm text-[#176b76]">
          {message}
        </p>
      )}
    </section>
  );
}