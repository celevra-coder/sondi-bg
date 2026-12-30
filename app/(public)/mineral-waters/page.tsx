import type { Metadata } from "next";
import Link from "next/link";

import {
  getPublicMineralRegistry,
} from "@/lib/sondi-public-mineral-registry";

import MineralRegistry from "./MineralRegistry";

export const metadata: Metadata = {
  title: "Национален регистър на минералните води | SONDI.BG",
  description:
    "Находища на минерални води в България, сондажи, извори, температури, технически паспорти и документални източници.",
  alternates: {
    canonical: "https://www.sondi.bg/mineral-waters",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function MineralWatersPage() {
  const { facilities, deposits, unlinked } =
    getPublicMineralRegistry();

  const records = deposits.map(deposit => {
    const temperatures = deposit.facilities
      .map(f => f.temperatureC)
      .filter((v): v is number => v !== null);

    const depths = deposit.facilities
      .map(f => f.depthM)
      .filter((v): v is number => v !== null);

    return {
      id: deposit.id,
      slug: deposit.slug,
      name: deposit.name,
      officialNumber: deposit.officialNumber,
      aliases: deposit.aliases,
      settlements: [...new Set(
        deposit.facilities.flatMap(f =>
          f.settlement ? [f.settlement] : []
        )
      )],
      municipalities: [...new Set([
        ...deposit.municipalities,
        ...deposit.facilities.flatMap(f =>
          f.municipality ? [f.municipality] : []
        ),
      ])],
      facilityNames: deposit.facilities.map(f => f.name),
      facilityTypes: [...new Set(
        deposit.facilities.flatMap(f =>
          f.type ? [f.type] : []
        )
      )],
      facilityCount: deposit.facilities.length,
      passportCount: deposit.facilities.filter(
        f => f.hasPassport
      ).length,
      temperatureMin: temperatures.length
        ? Math.min(...temperatures) : null,
      temperatureMax: temperatures.length
        ? Math.max(...temperatures) : null,
      depthMin: depths.length
        ? Math.min(...depths) : null,
      depthMax: depths.length
        ? Math.max(...depths) : null,
      sourceCount: deposit.sources.length,
    };
  });

  const stats = [
    {
      label: "Находища",
      value: deposits.length,
    },
    {
      label: "Водоизточници",
      value: facilities.length,
    },
    {
      label: "Технически паспорти",
      value: facilities.filter(f => f.hasPassport).length,
    },
    {
      label: "Технически характеристики",
      value: facilities.reduce(
        (sum, f) => sum + f.sections.reduce(
          (n, s) => n + s.facts.length, 0
        ), 0
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-[#071419] text-slate-100">
      <div className="mx-auto max-w-[1320px] px-5 py-10 lg:px-10">

        <nav className="mb-8 flex flex-wrap gap-2 text-sm text-slate-400">
          <Link href="/">Начало</Link>
          <span>/</span>
          <Link href="/knowledge">Знания</Link>
          <span>/</span>
          <span className="text-teal-300">Минерални води</span>
        </nav>

        <header className="rounded-2xl border border-teal-900/70 bg-[#0c2229] p-6 lg:p-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-teal-400">
            SONDI.BG / Научни регистри
          </p>

          <h1 className="max-w-4xl text-3xl font-semibold leading-tight md:text-5xl">
            Национален регистър на минералните води
          </h1>

          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
            Документална информация за находищата на минерални
            води в България, свързаните сондажи, естествени
            извори, каптажи и техните технически,
            хидрогеоложки и химични характеристики.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(stat => (
              <div
                key={stat.label}
                className="rounded-xl border border-teal-900/60 bg-[#081a20] p-4"
              >
                <div className="text-2xl font-semibold text-teal-300 md:text-3xl">
                  {stat.value.toLocaleString("bg-BG")}
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </header>

        <MineralRegistry records={records} />

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-slate-100">
            Съоръжения без установена връзка с правния регистър
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {unlinked.length} записа са представени отделно,
            без да бъдат приписвани към находище по предположение.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {unlinked.map(facility => (
              <article
                key={facility.id}
                className="rounded-xl border border-slate-800 bg-[#0c2229] p-5"
              >
                <h3 className="font-semibold text-teal-200">
                  {facility.name}
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  {[facility.settlement, facility.type]
                    .filter(Boolean).join(" · ")}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  {facility.depthM !== null && (
                    <div>
                      <dt className="text-slate-400">Дълбочина</dt>
                      <dd>{facility.depthM} m</dd>
                    </div>
                  )}
                  {facility.temperatureC !== null && (
                    <div>
                      <dt className="text-slate-400">Температура</dt>
                      <dd>{facility.temperatureC} °C</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-4 space-y-2 text-xs">
                  {facility.sources.map((source, i) => (
                    <div key={i}>
                      {source.url ? (
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-teal-300 hover:underline"
                        >
                          {source.title}
                        </a>
                      ) : (
                        <span className="text-slate-400">
                          {source.title}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-10 space-y-2 px-1 text-xs leading-relaxed text-slate-500">
          <p>
            Регистърът обединява налични документални данни.
            Липсващите характеристики не се допълват чрез
            предположения.
          </p>
          <p>
            Температурите, дебитите и химичните показатели
            се отнасят до конкретните документи и измервания.
            Данните не удостоверяват актуална годност за
            питейна употреба или право на водовземане.
          </p>
        </footer>

      </div>
    </main>
  );
}