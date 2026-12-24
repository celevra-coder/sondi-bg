import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LithologyColumn from "./LithologyColumn";
import BoreholeScientificDetails from "./BoreholeScientificDetails";

import {
    getPublicBorehole,
    getPublicBoreholeSlugs
} from "@/lib/sondi-public-boreholes";

type Props = {
    params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
    return getPublicBoreholeSlugs().map(slug => ({
        slug
    }));
}

function formatNumber(value: number) {
    return value.toLocaleString("bg-BG", {
        maximumFractionDigits: 2
    });
}

function coordinateLabel(status: string) {
    switch (status) {
        case "OFFICIAL_EXACT":
            return "Документални координатни данни";
        case "CADASTRAL_RESOLVED_APPROXIMATE":
            return "Приблизително кадастрално местоположение";
        default:
            return "Местоположение с непотвърдена точност";
    }
}

export async function generateMetadata({
    params
}: Props): Promise<Metadata> {
    const { slug } = await params;
    const profile = getPublicBorehole(slug);

    if (!profile) {
        return {
            title: "Ненамерен сондажен профил",
            robots: { index: false, follow: false }
        };
    }

    return {
        title: `${profile.name} — документален геоложки профил | SONDI.BG`,
        description:
            `${profile.name}: ${formatNumber(profile.depth)} м, ` +
            `${profile.intervalCount} литоложки интервала, ` +
            `документални геоложки данни и първични източници.`,
        alternates: {
            canonical:
                `https://www.sondi.bg/boreholes/${profile.slug}`
        },
        robots: {
            index: true,
            follow: true
        }
    };
}

export default async function BoreholeProfilePage({
    params
}: Props) {
    const { slug } = await params;
    const profile = getPublicBorehole(slug);

    if (!profile) notFound();

    const sourceNumbers = new Map(
        profile.sources.map((s, index) => [
            s.id, index + 1
        ])
    );

    const stats = [
        ["Документирана дълбочина",
            `${formatNumber(profile.depth)} м`],
        ["Литоложки интервали",
            formatNumber(profile.intervalCount)],
        ["Литоложко покритие",
            `${formatNumber(profile.coverage)}%`],
        ["Документални източници",
            formatNumber(profile.sources.length)]
    ];

    return (
        <main className="min-h-screen bg-[#f7fbfc] text-[#153943]">
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">

                <nav aria-label="Навигационна пътека"
                    className="mb-6 flex flex-wrap gap-2 text-sm">
                    <Link href="/" className="text-teal-700">
                        Начало
                    </Link>
                    <span aria-hidden="true">/</span>
                    <Link href="/boreholes" className="text-teal-700">
                        Документални сондажи
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span>{profile.id}</span>
                </nav>

                <header className="rounded-3xl bg-[#10343e] p-6 text-white sm:p-10">
                    <p className="text-xs tracking-widest text-cyan-200">
                        SONDI.BG / ДОКУМЕНТАЛЕН ПРОФИЛ
                    </p>

                    <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
                        {profile.name}
                    </h1>

                    <p className="mt-3 text-cyan-100">
                        {profile.region} · {profile.id}
                    </p>

                    <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {stats.map(([label, value]) => (
                            <div key={label}
                                className="rounded-xl border border-white/20 bg-white/10 p-4">
                                <p className="text-2xl font-bold">
                                    {value}
                                </p>
                                <p className="mt-1 text-sm text-cyan-100">
                                    {label}
                                </p>
                            </div>
                        ))}
                    </div>
                </header>

                <section className="mt-8 rounded-2xl border border-[#d6e8ec] bg-white p-6">
                    <h2 className="text-xl font-bold">
                        Документална характеристика
                    </h2>

                    <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                            <dt className="text-sm text-slate-600">
                                Идентификатор
                            </dt>
                            <dd className="mt-1 font-medium">
                                {profile.id}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-sm text-slate-600">
                                Местоположение
                            </dt>
                            <dd className="mt-1 font-medium">
                                {coordinateLabel(profile.coordinateStatus)}
                            </dd>
                        </div>
                    </dl>

                    <p className="mt-5 leading-relaxed">
                        Документалният профил обхваща
                        {" "}{formatNumber(profile.depth)} м
                        записана дълбочина и съдържа
                        {" "}{profile.intervalCount} литоложки интервала.
                        Описанията са систематизирани от посочените
                        първични източници.
                    </p>
                </section>

                <LithologyColumn
                    id={profile.id}
                    depth={profile.depth}
                    intervals={profile.intervals}
                    gaps={profile.gaps}
                />

                <section className="mt-8 rounded-2xl border border-[#d6e8ec] bg-white p-4 sm:p-6">
                    <h2 className="text-xl font-bold">
                        Литоложки интервали
                    </h2>

                    <p className="mt-3 text-sm text-slate-600">
                        Дълбочините са представени в метри.
                        Наличието на геоложки пласт не означава
                        автоматично наличие на водоприток.
                    </p>

                    <div className="mt-5 overflow-x-auto">
                        <table className="w-full min-w-[620px] border-collapse text-sm">
                            <thead className="bg-[#10343e] text-white">
                                <tr>
                                    <th scope="col" className="p-3 text-left">№</th>
                                    <th scope="col" className="p-3 text-left">От (м)</th>
                                    <th scope="col" className="p-3 text-left">До (м)</th>
                                    <th scope="col" className="p-3 text-left">Дебелина (м)</th>
                                    <th scope="col" className="p-3 text-left">Литология</th>
                                    <th scope="col" className="p-3 text-left">Източник</th>
                                </tr>
                            </thead>

                            <tbody>
                                {profile.intervals.map((interval, index) => (
                                    <tr key={index}
                                        className="border-b border-slate-200 even:bg-[#f1f7f8]">
                                        <td className="p-3 tabular-nums">
                                            {index + 1}
                                        </td>
                                        <td className="p-3 tabular-nums">
                                            {formatNumber(interval.depth_from_m)}
                                        </td>
                                        <td className="p-3 tabular-nums">
                                            {formatNumber(interval.depth_to_m)}
                                        </td>
                                        <td className="p-3 tabular-nums">
                                            {formatNumber(
                                                interval.depth_to_m -
                                                interval.depth_from_m
                                            )}
                                        </td>
                                        <td className="p-3 leading-relaxed">
                                            {interval.expected_material_bg ||
                                                interval.original_material_bg}
                                        </td>
                                        <td className="p-3">
                                            {(interval.source_ids ?? []).map(id => (
                                                <a key={id}
                                                    href={`#source-${sourceNumbers.get(id)}`}
                                                    className="mr-2 text-teal-700 underline">
                                                    [{sourceNumbers.get(id)}]
                                                </a>
                                            ))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {profile.gaps.length > 0 && (
                    <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
                        <h2 className="text-xl font-bold">
                            Интервали без литоложко описание
                        </h2>

                        <p className="mt-3 text-sm leading-relaxed">
                            За следните участъци няма въведено
                            литоложко описание в настоящия профил.
                            Не са добавяни предполагаеми пластове.
                        </p>

                        <ul className="mt-4 list-disc space-y-2 pl-5">
                            {profile.gaps.map((gap, index) => (
                                <li key={index}>
                                    {formatNumber(gap.from)} –
                                    {" "}{formatNumber(gap.to)} м
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <BoreholeScientificDetails
                    id={profile.id}
                    sourceNumbers={sourceNumbers}
                />

                <section className="mt-8 rounded-2xl border border-[#d6e8ec] bg-white p-6">
                    <h2 className="text-xl font-bold">
                        Първични документални източници
                    </h2>

                    <ol className="mt-5 space-y-4">
                        {profile.sources.map((source, index) => (
                            <li key={source.id}
                                id={`source-${index + 1}`}
                                className="scroll-mt-24 rounded-xl bg-[#edf6f8] p-4">
                                <p className="font-semibold">
                                    [{index + 1}] {source.title}
                                </p>

                                {source.institution && (
                                    <p className="mt-2 text-sm">
                                        {source.institution}
                                    </p>
                                )}

                                {source.year && (
                                    <p className="mt-1 text-sm">
                                        Година: {source.year}
                                    </p>
                                )}

                                {source.reference && (
                                    <p className="mt-1 text-sm">
                                        {source.reference}
                                    </p>
                                )}

                                <a href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 inline-block font-medium text-teal-800 underline">
                                    Отвори оригиналния документ
                                </a>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className="mt-8 rounded-2xl border border-[#d6e8ec] bg-white p-6">
                    <h2 className="text-xl font-bold">
                        Научни ограничения
                    </h2>

                    <p className="mt-3 leading-relaxed">
                        Профилът представя документални данни
                        за конкретен сондаж, а не прогноза
                        за геоложките условия в съседни имоти.
                        Литоложкото покритие измерва описаната
                        част от дълбочината, а не достоверността
                        на всяка отделна геоложка интерпретация.
                    </p>

                    <p className="mt-3 text-sm text-slate-600">
                        Профилът е в процес на редакционна
                        проверка. Представените документални
                        препратки и научни ограничения подлежат
                        на окончателно сверяване с оригиналите.
                    </p>
                </section>

                <div className="mt-8">
                    <Link href="/boreholes"
                        className="inline-block rounded-xl bg-[#10343e] px-5 py-3 font-medium text-white">
                        Към националния регистър
                    </Link>
                </div>

            </div>
        </main>
    );
}
