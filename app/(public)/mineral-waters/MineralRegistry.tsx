"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type RecordItem = {
  id: string;
  slug: string;
  name: string;
  officialNumber: number | null;
  aliases: string[];
  settlements: string[];
  municipalities: string[];
  facilityNames: string[];
  facilityTypes: string[];
  facilityCount: number;
  passportCount: number;
  temperatureMin: number | null;
  temperatureMax: number | null;
  depthMin: number | null;
  depthMax: number | null;
  sourceCount: number;
};

function range(
  min: number | null,
  max: number | null,
  unit: string
) {
  if (min === null || max === null) return "Няма данни";

  const format = (n: number) =>
    n.toLocaleString("bg-BG", {
      maximumFractionDigits: 2,
    });

  return min === max
    ? `${format(min)} ${unit}`
    : `${format(min)} – ${format(max)} ${unit}`;
}

const control =
  "w-full rounded-lg border border-slate-700 bg-[#081a20] px-4 py-3 text-sm text-slate-100 outline-none focus:border-teal-500";

export default function MineralRegistry({
  records,
}: {
  records: RecordItem[];
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [temperature, setTemperature] = useState("");
  const [sort, setSort] = useState("name");

  const types = useMemo(() =>
    [...new Set(records.flatMap(r => r.facilityTypes))]
      .sort((a,b) => a.localeCompare(b,"bg")),
    [records]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("bg");

    return records.filter(record => {
      const searchable = [
        record.name,
        record.id,
        record.officialNumber,
        ...record.aliases,
        ...record.settlements,
        ...record.municipalities,
        ...record.facilityNames,
      ].join(" ").toLocaleLowerCase("bg");

      if (q && !searchable.includes(q)) return false;

      if (type && !record.facilityTypes.includes(type)) {
        return false;
      }

      if (
        temperature === "hot" &&
        (record.temperatureMax === null ||
         record.temperatureMax < 50)
      ) return false;

      if (
        temperature === "warm" &&
        (record.temperatureMax === null ||
         record.temperatureMax < 20 ||
         record.temperatureMax >= 50)
      ) return false;

      if (
        temperature === "cool" &&
        (record.temperatureMax === null ||
         record.temperatureMax >= 20)
      ) return false;

      if (
        temperature === "unknown" &&
        record.temperatureMax !== null
      ) return false;

      return true;
    }).sort((a,b) => {
      if (sort === "facilities") {
        return b.facilityCount - a.facilityCount ||
          a.name.localeCompare(b.name,"bg");
      }

      if (sort === "temperature") {
        return (b.temperatureMax ?? -Infinity) -
          (a.temperatureMax ?? -Infinity) ||
          a.name.localeCompare(b.name,"bg");
      }

      if (sort === "depth") {
        return (b.depthMax ?? -Infinity) -
          (a.depthMax ?? -Infinity) ||
          a.name.localeCompare(b.name,"bg");
      }

      return a.name.localeCompare(b.name,"bg");
    });
  }, [records,query,type,temperature,sort]);

  return (
    <section className="mt-8">
      <h2 className="mb-5 text-2xl font-semibold">
        Находища на минерални води
      </h2>

      <div className="rounded-xl border border-slate-800 bg-[#0c2229] p-5">
        <label className="block text-xs text-slate-400">
          Търсене в регистъра
          <input
            className={control + " mt-2"}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Находище, населено място или сондаж..."
          />
        </label>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="text-xs text-slate-400">
            Вид съоръжение
            <select
              className={control + " mt-2"}
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option value="">Всички видове</option>
              {types.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>

          <label className="text-xs text-slate-400">
            Максимална регистрирана температура
            <select
              className={control + " mt-2"}
              value={temperature}
              onChange={e => setTemperature(e.target.value)}
            >
              <option value="">Всички температури</option>
              <option value="hot">50 °C и повече</option>
              <option value="warm">20 до под 50 °C</option>
              <option value="cool">Под 20 °C</option>
              <option value="unknown">Няма данни</option>
            </select>
          </label>

          <label className="text-xs text-slate-400">
            Подреждане
            <select
              className={control + " mt-2"}
              value={sort}
              onChange={e => setSort(e.target.value)}
            >
              <option value="name">По име</option>
              <option value="facilities">По брой съоръжения</option>
              <option value="temperature">По температура</option>
              <option value="depth">По дълбочина</option>
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-400" aria-live="polite">
            Показани {filtered.length} от {records.length} находища
          </p>

          <button
            type="button"
            onClick={() => {
              setQuery("");
              setType("");
              setTemperature("");
              setSort("name");
            }}
            className="text-sm text-teal-300 hover:underline"
          >
            Изчисти филтрите
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map(record => (
          <article
            key={record.id}
            className="flex flex-col rounded-xl border border-teal-900/60 bg-[#0c2229] p-5 transition hover:border-teal-600"
          >
            <p className="text-xs text-slate-500">
              {record.officialNumber !== null
                ? `Находище № ${record.officialNumber}`
                : "Находище на минерални води"}
            </p>

            <h3 className="mt-2 text-lg font-semibold text-teal-200">
              <Link href={`/mineral-waters/${record.slug}`}>
                {record.name}
              </Link>
            </h3>

            {record.settlements.length > 0 && (
              <p className="mt-2 text-xs text-slate-400">
                {record.settlements.join(", ")}
              </p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-400">
                  Съоръжения
                </dt>
                <dd className="mt-1 text-xl text-teal-300">
                  {record.facilityCount}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-400">
                  Паспорти
                </dt>
                <dd className="mt-1 text-xl text-teal-300">
                  {record.passportCount}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-400">
                  Температури
                </dt>
                <dd className="mt-1">
                  {range(record.temperatureMin,
                    record.temperatureMax,"°C")}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-slate-400">
                  Дълбочини
                </dt>
                <dd className="mt-1">
                  {range(record.depthMin,
                    record.depthMax,"m")}
                </dd>
              </div>
            </dl>

            <div className="mt-auto pt-5">
              <Link
                href={`/mineral-waters/${record.slug}`}
                className="block border-t border-slate-800 pt-4 text-sm font-medium text-teal-300 hover:text-teal-100"
              >
                Отвори находището →
              </Link>
            </div>
          </article>
        ))}
      </div>

      {!filtered.length && (
        <p className="py-12 text-center text-slate-400">
          Няма находища, отговарящи на избраните филтри.
        </p>
      )}
    </section>
  );
}