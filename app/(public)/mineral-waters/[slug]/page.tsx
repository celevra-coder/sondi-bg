import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getPublicMineralDeposit,
  getPublicMineralDepositSlugs,
  isPublicMineralDepositIndexable,
  type PublicMineralSource,
  type PublicMineralFacility,
} from "@/lib/sondi-public-mineral-registry";

type Props = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublicMineralDepositSlugs().map(slug => ({
    slug,
  }));
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const deposit = getPublicMineralDeposit(slug);

  if (!deposit) {
    return {
      title: "Находището не е намерено",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${deposit.name} – минерални води | SONDI.BG`,
    description:
      `Документален профил на находище ${deposit.name}. ` +
      `${deposit.facilities.length} свързани записа за водоизточници, ` +
      `налични технически характеристики, правен режим и източници.`,
    alternates: {
      canonical: `https://www.sondi.bg/mineral-waters/${deposit.slug}`,
    },
    robots: {
      index: isPublicMineralDepositIndexable(deposit),
      follow: true,
    },
  };
}

const ownershipLabels: Record<string, string> = {
  EXCLUSIVE_STATE: "Изключителна държавна собственост",
  PUBLIC_STATE: "Публична държавна собственост",
  PUBLIC_MUNICIPAL: "Публична общинска собственост",
  MUNICIPAL: "Общинска собственост",
  STATE: "Държавна собственост",
  UNKNOWN: "Неустановена",
  TO_RESEARCH: "Предстои документално уточняване",
};

const managementLabels: Record<string, string> = {
  DELEGATED_TO_MUNICIPALITY:
    "Предоставено за управление и ползване на община според наличния запис",
  STATE_MANAGED: "Държавно управление",
  MUNICIPAL_MANAGED: "Общинско управление",
  TO_RESEARCH: "Предстои документално уточняване",
  UNKNOWN: "Неустановено",
};

function statusLabel(
  value: string | null,
  labels: Record<string, string>
) {
  if (!value) return "Няма потвърдени данни";

  return labels[value] ??
    "Необходима е справка в документалния източник";
}

function formatNumber(value: number) {
  return value.toLocaleString("bg-BG", {
    maximumFractionDigits: 3,
  });
}

function formatRange(values: number[], unit: string) {
  if (!values.length) return "Няма данни";

  const min = Math.min(...values);
  const max = Math.max(...values);

  return min === max
    ? `${formatNumber(min)} ${unit}`
    : `${formatNumber(min)} – ${formatNumber(max)} ${unit}`;
}

function Sources({
  sources,
}: {
  sources: PublicMineralSource[];
}) {
  if (!sources.length) {
    return (
      <p className="text-sm text-slate-400">
        Няма отделна документална препратка в този запис.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {sources.map((source, i) => (
        <li key={`${source.url ?? source.title}-${i}`}>
          {source.url ? (
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="break-words text-sm text-teal-300 hover:underline"
            >
              {source.title} ↗
            </a>
          ) : (
            <span className="text-sm text-slate-300">
              {source.title}
            </span>
          )}

          {!source.url && (
            <span className="ml-2 text-xs text-slate-500">
              Без публична връзка
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function FacilityPassport({
  facility,
}: {
  facility: PublicMineralFacility;
}) {
  const basic = [
    ["Вид съоръжение", facility.type],
    ["Населено място", facility.settlement],
    ["Община", facility.municipality],
    ["Регистрационен номер", facility.registryNumber],
    [
      "Регистрирана температура",
      facility.temperatureC === null
        ? null
        : `${formatNumber(facility.temperatureC)} °C`,
    ],
    [
      "Регистрирана дълбочина",
      facility.depthM === null
        ? null
        : `${formatNumber(facility.depthM)} m`,
    ],
  ].filter(([, value]) => value !== null && value !== "");

  return (
    <article
      id={facility.id}
      className="scroll-mt-24 rounded-2xl border border-teal-900/70 bg-[#0c2229] p-5 md:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-teal-400">
            {facility.hasPassport
              ? "Технически паспорт"
              : "Регистров запис"}
          </p>

          <h3 className="mt-2 text-xl font-semibold text-teal-100">
            {facility.name}
          </h3>
        </div>

        <span className="text-xs text-slate-500">
          {facility.id}
        </span>
      </div>

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {basic.map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-slate-800 bg-[#081a20] p-4"
          >
            <dt className="text-xs text-slate-400">
              {label}
            </dt>
            <dd className="mt-2 text-sm font-medium text-slate-100">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {facility.sections.map((section, index) => (
        <section
          key={`${section.origin}-${index}`}
          className="mt-6"
        >
          <h4 className="mb-3 text-base font-semibold text-teal-200">
            {section.title}
          </h4>

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#081a20] text-xs text-slate-400">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Показател
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Документирана стойност
                  </th>
                </tr>
              </thead>

              <tbody>
                {section.facts.map((fact, i) => (
                  <tr
                    key={`${fact.key}-${i}`}
                    className="border-t border-slate-800"
                  >
                    <th
                      scope="row"
                      className="px-4 py-3 font-normal text-slate-300"
                    >
                      {fact.label}
                    </th>
                    <td className="px-4 py-3 font-medium text-slate-100">
                      {fact.value}
                      {fact.unit ? ` ${fact.unit}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {section.sources.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs text-slate-400">
                Източници към раздела
              </p>
              <Sources sources={section.sources} />
            </div>
          )}
        </section>
      ))}

      <section className="mt-6 border-t border-slate-800 pt-5">
        <h4 className="mb-3 text-sm font-semibold text-teal-200">
          Документални източници за съоръжението
        </h4>

        <Sources sources={facility.sources} />
      </section>
    </article>
  );
}

export default async function MineralDepositPage({
  params,
}: Props) {
  const { slug } = await params;
  const deposit = getPublicMineralDeposit(slug);

  if (!deposit) notFound();

  const temperatures = deposit.facilities
    .map(f => f.temperatureC)
    .filter((v): v is number => v !== null);

  const depths = deposit.facilities
    .map(f => f.depthM)
    .filter((v): v is number => v !== null);

  const passportCount = deposit.facilities.filter(
    f => f.hasPassport
  ).length;

  const settlements = [...new Set(
    deposit.facilities.flatMap(f =>
      f.settlement ? [f.settlement] : []
    )
  )];

  const municipalities = [...new Set([
    ...deposit.municipalities,
    ...deposit.facilities.flatMap(f =>
      f.municipality ? [f.municipality] : []
    ),
  ])];

  const stats = [
    {
      label: "Свързани съоръжения",
      value: String(deposit.facilities.length),
    },
    {
      label: "Технически паспорти",
      value: String(passportCount),
    },
    {
      label: "Регистрирани температури",
      value: formatRange(temperatures, "°C"),
    },
    {
      label: "Регистрирани дълбочини",
      value: formatRange(depths, "m"),
    },
  ];

  const legal = [
    [
      "Собственост",
      statusLabel(deposit.ownershipStatus, ownershipLabels),
    ],
    [
      "Управление",
      statusLabel(deposit.managementStatus, managementLabels),
    ],
    ["Управляващ орган", deposit.managingAuthority],
    ["Община с предоставено управление", deposit.delegatedMunicipality],
    ["Дата на проверка на регистровите данни", deposit.verifiedOn],
  ];

  return (
    <main className="min-h-screen bg-[#071419] text-slate-100">
      <div className="mx-auto max-w-[1320px] px-5 py-10 lg:px-10">

        <nav
          aria-label="Навигационна пътека"
          className="mb-8 flex flex-wrap gap-2 text-sm text-slate-400"
        >
          <Link href="/">Начало</Link>
          <span>/</span>
          <Link href="/knowledge">Знания</Link>
          <span>/</span>
          <Link href="/mineral-waters">Минерални води</Link>
          <span>/</span>
          <span className="text-teal-300">{deposit.name}</span>
        </nav>

        <header className="rounded-2xl border border-teal-900/70 bg-[#0c2229] p-6 lg:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-400">
            SONDI.BG / Регистър на минералните води
          </p>

          <h1 className="mt-3 text-3xl font-semibold md:text-5xl">
            {deposit.name}
          </h1>

          {deposit.officialNumber !== null && (
            <p className="mt-3 text-sm text-slate-300">
              Официален номер на находището: {deposit.officialNumber}
            </p>
          )}

          <div className="mt-4 space-y-1 text-sm text-slate-400">
            {settlements.length > 0 && (
              <p>Населени места: {settlements.join(", ")}</p>
            )}
            {municipalities.length > 0 && (
              <p>Общини: {municipalities.join(", ")}</p>
            )}
            {deposit.districts.length > 0 && (
              <p>Области: {deposit.districts.join(", ")}</p>
            )}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(stat => (
              <div
                key={stat.label}
                className="rounded-xl border border-teal-900/60 bg-[#081a20] p-4"
              >
                <p className="text-xl font-semibold text-teal-300 md:text-2xl">
                  {stat.value}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </header>

        <section className="mt-8 rounded-2xl border border-slate-800 bg-[#0c2229] p-6">
          <h2 className="text-xl font-semibold">
            Правен режим и управление
          </h2>

          <dl className="mt-5 grid gap-4 md:grid-cols-2">
            {legal.map(([label, value]) => (
              <div
                key={label}
                className="border-b border-slate-800 pb-3"
              >
                <dt className="text-xs text-slate-400">
                  {label}
                </dt>
                <dd className="mt-2 text-sm text-slate-100">
                  {value ?? "Няма потвърдени данни"}
                </dd>
              </div>
            ))}
          </dl>

          {deposit.managementCaveat && (
            <p className="mt-5 text-sm leading-relaxed text-slate-300">
              {deposit.managementCaveat}
            </p>
          )}

          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-teal-200">
              Документални източници за находището
            </h3>
            <Sources sources={deposit.sources} />
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold">
            Водоизточници и технически паспорти
          </h2>

          {deposit.facilities.length > 0 ? (
            <>
              <nav
                aria-label="Съоръжения в находището"
                className="mt-5 grid gap-2 sm:grid-cols-2"
              >
                {deposit.facilities.map(facility => (
                  <a
                    key={facility.id}
                    href={`#${facility.id}`}
                    className="rounded-lg border border-slate-800 bg-[#0c2229] px-4 py-3 text-sm text-teal-300 hover:border-teal-600"
                  >
                    {facility.name} ↓
                  </a>
                ))}
              </nav>

              <div className="mt-6 space-y-6">
                {deposit.facilities.map(facility => (
                  <FacilityPassport
                    key={facility.id}
                    facility={facility}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="mt-5 rounded-xl border border-slate-800 p-5 text-sm text-slate-400">
              За това находище все още няма потвърдена връзка
              с индивидуални съоръжения в регистъра.
              Наличните правни и документални данни са
              представени по-горе.
            </p>
          )}

          {deposit.unresolvedFacilityIds.length > 0 && (
            <p className="mt-5 text-xs text-slate-400">
              Неразрешени регистрови препратки:
              {" "}{deposit.unresolvedFacilityIds.length}.
              Не са създавани предполагаеми съответствия.
            </p>
          )}
        </section>

        <footer className="mt-10 space-y-2 px-1 text-xs leading-relaxed text-slate-500">
          <p>
            Стойностите са представени според наличните
            документи и регистрови записи. Различните видове
            температура и дебит не са взаимозаменяеми.
          </p>
          <p>
            Технически възможният дебит не представлява
            разрешен дебит или гарантиран експлоатационен ресурс.
            Химичните показатели не удостоверяват актуална
            годност за питейна употреба.
          </p>
          <p>
            Правният режим е представен според наличната
            документална информация и не замества справка
            при компетентния орган.
          </p>
        </footer>

        <Link
          href="/mineral-waters"
          className="mt-8 inline-block text-sm font-medium text-teal-300 hover:underline"
        >
          ← Към националния регистър
        </Link>

      </div>
    </main>
  );
}