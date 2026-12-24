"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type RecordItem = {
    id: string;
    slug: string;
    name: string;
    region: string;
    depth: number;
    coverage: number;
    intervalCount: number;
    coordinateStatus: string;
    sources: {
        id: string;
        title: string;
        url: string;
    }[];
};

function formatNumber(value: number) {
    return value.toLocaleString("bg-BG", {
        maximumFractionDigits: 2
    });
}

function locationLabel(status: string) {
    if (status === "OFFICIAL_EXACT") {
        return "Документални координатни данни";
    }

    if (status === "CADASTRAL_RESOLVED_APPROXIMATE") {
        return "Приблизително кадастрално местоположение";
    }

    return "Местоположение с непотвърдена точност";
}

export default function BoreholeRegistry({
    records
}: {
    records: RecordItem[];
}) {
    const [query, setQuery] = useState("");
    const [region, setRegion] = useState("");
    const [sort, setSort] = useState("name");

    const regions = useMemo(
        () => [...new Set(records.map(r => r.region))]
            .sort((a, b) => a.localeCompare(b, "bg")),
        [records]
    );

    const filtered = useMemo(() => {
        const q = query.trim().toLocaleLowerCase("bg");

        return records
            .filter(r =>
                (!region || r.region === region) &&
                (!q || `${r.name} ${r.region} ${r.id}`
                    .toLocaleLowerCase("bg").includes(q))
            )
            .sort((a, b) => {
                if (sort === "depth") return b.depth - a.depth;
                if (sort === "intervals") {
                    return b.intervalCount - a.intervalCount;
                }
                return a.name.localeCompare(b.name, "bg");
            });
    }, [records, query, region, sort]);

    return (
        <section className="mt-10">
            <h2 className="text-2xl font-bold">
                Документални сондажни профили
            </h2>

            <div className="mt-5 grid gap-3 rounded-2xl border border-[#d6e8ec] bg-white p-4 md:grid-cols-3">
                <label className="text-sm font-medium">
                    Търсене
                    <input
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Сондаж, населено място..."
                        className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3"
                    />
                </label>

                <label className="text-sm font-medium">
                    Област
                    <select
                        value={region}
                        onChange={e => setRegion(e.target.value)}
                        className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3"
                    >
                        <option value="">Всички области</option>
                        {regions.map(r => (
                            <option key={r} value={r}>{r}</option>
                        ))}
                    </select>
                </label>

                <label className="text-sm font-medium">
                    Подреждане
                    <select
                        value={sort}
                        onChange={e => setSort(e.target.value)}
                        className="mt-2 w-full rounded-lg border border-slate-300 bg-white p-3"
                    >
                        <option value="name">По наименование</option>
                        <option value="depth">По дълбочина</option>
                        <option value="intervals">По брой интервали</option>
                    </select>
                </label>
            </div>

            <p aria-live="polite" className="my-5 text-sm text-slate-600">
                Показани {filtered.length} от {records.length} профила
            </p>

            {filtered.length === 0 && (
                <div className="rounded-xl border bg-white p-6">
                    Няма резултати за избраните критерии.
                </div>
            )}

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map(r => (
                    <article
                        key={r.id}
                        className="flex flex-col rounded-2xl border border-[#d6e8ec] bg-white p-5"
                    >
                        <p className="text-xs font-medium text-teal-700">
                            {r.region}
                        </p>

                        <h3 className="mt-2 text-lg font-bold">
                            <Link
                                href={`/boreholes/${r.slug}`}
                                className="hover:text-teal-700 hover:underline"
                            >
                                {r.name}
                            </Link>
                        </h3>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                            <div className="rounded-lg bg-[#edf6f8] p-3">
                                <p className="text-xs">Дълбочина</p>
                                <p className="text-xl font-bold">
                                    {formatNumber(r.depth)} м
                                </p>
                            </div>

                            <div className="rounded-lg bg-[#edf6f8] p-3">
                                <p className="text-xs">Интервали</p>
                                <p className="text-xl font-bold">
                                    {r.intervalCount}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5">
                            <div className="flex justify-between text-xs">
                                <span>Литоложко покритие</span>
                                <span>{formatNumber(r.coverage)}%</span>
                            </div>

                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                                <div
                                    className="h-full rounded-full bg-teal-600"
                                    style={{ width: `${r.coverage}%` }}
                                />
                            </div>
                        </div>

                        <p className="mt-4 text-xs leading-relaxed text-slate-600">
                            {locationLabel(r.coordinateStatus)}
                        </p>

                        <div className="mt-auto pt-5">
                            <p className="text-xs font-semibold">
                                Документални източници
                            </p>

                            {r.sources.map(s => (
                                <a
                                    key={s.id}
                                    href={s.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-2 block text-sm text-teal-800 underline underline-offset-2"
                                >
                                    {s.title}
                                </a>
                            ))}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
