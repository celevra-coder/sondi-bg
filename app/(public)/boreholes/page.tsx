import type { Metadata } from "next";
import { getPublicBoreholes } from "@/lib/sondi-public-boreholes";
import BoreholeRegistry from "./BoreholeRegistry";

export const metadata: Metadata = {
    title: "Национален регистър на документалните сондажи | SONDI.BG",
    description:
        "Документални геоложки профили на сондажи в България, литоложки интервали, дълбочини и първични източници.",
    alternates: {
        canonical: "https://www.sondi.bg/boreholes"
    },
    robots: {
        index: true,
        follow: true
    }
};

export default function BoreholesPage() {
    const profiles = getPublicBoreholes();

    const records = profiles.map(p => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        region: p.region,
        depth: p.depth,
        coverage: p.coverage,
        intervalCount: p.intervalCount,
        coordinateStatus: p.coordinateStatus,
        sources: p.sources
    }));

    const totalDepth = records.reduce(
        (sum, p) => sum + p.depth, 0
    );

    const totalIntervals = records.reduce(
        (sum, p) => sum + p.intervalCount, 0
    );

    const regions = new Set(
        records.map(p => p.region)
    ).size;

    const stats = [
        ["Документални профили", records.length],
        ["Области", regions],
        ["Литоложки интервали", totalIntervals],
        ["Обща дълбочина (м)", totalDepth]
    ] as const;

    return (
        <main className="min-h-screen bg-[#f7fbfc] text-[#153943]">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
                <header className="rounded-3xl bg-[#10343e] p-6 text-white sm:p-10">
                    <p className="text-sm tracking-widest text-cyan-200">
                        SONDI.BG / НАУЧНИ РЕГИСТРИ
                    </p>

                    <h1 className="mt-4 text-3xl font-bold sm:text-5xl">
                        Национален регистър на документалните сондажи
                    </h1>

                    <p className="mt-5 max-w-3xl leading-relaxed text-cyan-50">
                        Систематизирани геоложки данни от реални
                        сондажи в България, представени чрез
                        документални литоложки профили и препратки
                        към първичните източници.
                    </p>

                    <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {stats.map(([label, value]) => (
                            <div
                                key={label}
                                className="rounded-xl border border-white/20 bg-white/10 p-4"
                            >
                                <div className="text-2xl font-bold">
                                    {value.toLocaleString("bg-BG", {
                                        maximumFractionDigits: 2
                                    })}
                                </div>
                                <div className="mt-1 text-sm text-cyan-100">
                                    {label}
                                </div>
                            </div>
                        ))}
                    </div>
                </header>

                <BoreholeRegistry records={records} />

                <footer className="mt-10 space-y-2 px-1 text-xs leading-relaxed text-slate-500">
                    <p>
                        Регистърът представя подбрана част от
                        документалната база на SONDI.BG.
                        Покритието показва каква част от записаната
                        дълбочина е описана чрез литоложки интервали.
                        То не е оценка за вероятността за наличие
                        на подземни води.
                    </p>
                    <p>
                        Геоложките данни се отнасят до конкретните
                        сондажи. Те не доказват идентични условия
                        в съседни имоти. Приблизителните координати
                        и ограниченията на източниците се разграничават
                        от документално установените характеристики.
                    </p>
                </footer>
            </div>
        </main>
    );
}
