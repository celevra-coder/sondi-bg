import "server-only";
import fs from "node:fs";
import path from "node:path";

type RecordData = Record<string, unknown>;

type Fact = {
    label: string;
    value: string;
    sourceIds?: string[];
    externalSource?: { url: string; title: string };
};

function object(value: unknown): RecordData {
    return value && typeof value === "object" &&
        !Array.isArray(value)
        ? value as RecordData
        : {};
}

function array(value: unknown): RecordData[] {
    return Array.isArray(value)
        ? value.map(object)
        : [];
}

function text(value: unknown): string {
    return typeof value === "string"
        ? value.trim()
        : "";
}

function number(value: unknown): number | null {
    return typeof value === "number" &&
        Number.isFinite(value)
        ? value
        : null;
}

function format(value: number) {
    return value.toLocaleString("bg-BG", {
        maximumFractionDigits: 2
    });
}

function add(
    facts: Fact[],
    label: string,
    value: unknown,
    unit = ""
) {
    const n = number(value);

    if (n !== null) {
        facts.push({
            label,
            value: `${format(n)}${unit ? " " + unit : ""}`
        });
    }
}

function addText(
    facts: Fact[],
    label: string,
    value: unknown
) {
    const result = text(value);

    if (result) {
        facts.push({ label, value: result });
    }
}

function intervalLabel(
    from: unknown,
    to: unknown
) {
    const a = number(from);
    const b = number(to);

    if (a === null || b === null || b <= a) {
        return "";
    }

    return `${format(a)} – ${format(b)} м`;
}

function SourceCitation({
    ids,
    numbers
}: {
    ids: unknown;
    numbers: Map<string, number>;
}) {
    const sourceIds = Array.isArray(ids)
        ? [...new Set(ids.filter(
            (id): id is string => typeof id === "string"
        ))]
        : [];

    return (
        <span className="ml-2 inline-flex flex-wrap gap-1">
            {sourceIds.map(id => {
                const n = numbers.get(id);

                if (n === undefined) {
                    throw new Error("Unresolved citation: " + id);
                }

                return (
                    <a key={id}
                        href={`#source-${n}`}
                        aria-label={`Документален източник ${n}`}
                        className="text-xs font-medium text-teal-700 underline">
                        [{n}]
                    </a>
                );
            })}
        </span>
    );
}

function Facts({
    facts,
    numbers
}: {
    facts: Fact[];
    numbers: Map<string, number>;
}) {
    return (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {facts.map((fact, index) => (
                <div key={index}
                    className="rounded-xl bg-[#edf6f8] p-4">
                    <dt className="text-sm text-slate-600">
                        {fact.label}
                    </dt>
                    <dd className="mt-2 font-semibold leading-relaxed">
                        {fact.value}
                        {fact.sourceIds?.length ? (
                            <SourceCitation
                                ids={fact.sourceIds}
                                numbers={numbers}/>
                        ) : null}
                        {fact.externalSource && (
                            <a href={fact.externalSource.url}
                                title={fact.externalSource.title}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-2 text-xs text-teal-700 underline">
                                [Документ]
                            </a>
                        )}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

function Section({
    title,
    children
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="mt-8 rounded-2xl border border-[#d6e8ec] bg-white p-5 sm:p-6">
            <h2 className="text-xl font-bold">{title}</h2>
            {children}
        </section>
    );
}

let cache: RecordData[] | undefined;

function findRecord(id: string) {
    if (!cache) {
        const file = path.join(
            process.cwd(),
            "data",
            "soil-lithology",
            "bulgaria_borehole_lithology.json"
        );

        const database = JSON.parse(
            fs.readFileSync(file, "utf8")
        );

        cache = array(database.boreholes);
    }

    return cache.find(r => r.borehole_id === id);
}

export default function BoreholeScientificDetails({
    id,
    sourceNumbers
}: {
    id: string;
    sourceNumbers: Map<string, number>;
}) {
    const r = findRecord(id);

    if (!r) return null;

    const temp = object(r.water_temperature);
    const flow = object(r.groundwater_discharge);
    const construction = object(r.borehole_construction);
    const collector = object(r.collector);
    const context = object(r.source_context);
    const coordinates = object(r.coordinates);

    const resourceFacts: Fact[] = [];
    const constructionFacts: Fact[] = [];
    const collectorFacts: Fact[] = [];
    const limitations: string[] = [];

    add(resourceFacts,
        "Температура при ресурсната оценка",
        temp.technical_resource_temperature_c, "°C");

    add(resourceFacts,
        "Температура на водната проба",
        temp.sampled_temperature_c, "°C");

    add(resourceFacts,
        "Технически възможен дебит",
        flow.technical_possible_flow_l_s, "l/s");

    add(resourceFacts,
        "Допустимо понижение",
        flow.allowable_drawdown_m, "м");

    add(resourceFacts,
        "Дълбочина на пиезометричното ниво",
        flow.piezometric_level_depth_m, "м");

    add(resourceFacts,
        "Допустимо динамично водно ниво",
        flow.allowable_dynamic_level_depth_m, "м");

    add(resourceFacts,
        "Кота на допустимото динамично ниво",
        flow.allowable_dynamic_level_elevation_m, "м");

    if (flow.discharge_type === "pumped_operation") {
        addText(resourceFacts,
            "Режим на експлоатация",
            "Помпено водочерпене");
    }

    add(constructionFacts,
        "Година на изграждане",
        construction.year_constructed ??
        construction.construction_year);

    addText(constructionFacts,
        "Период на изграждане",
        construction.construction_period);

    for (const i of [1, 2, 3]) {
        const prefix = `casing_${i}_`;

        const interval = intervalLabel(
            construction[prefix + "from_m"],
            construction[prefix + "to_m"]
        );

        if (interval) {
            const diameter = number(
                construction[prefix + "diameter_mm"]
            );

            constructionFacts.push({
                label: `Обсадна колона ${i}`,
                value: interval +
                    (diameter !== null
                        ? `; Ø ${format(diameter)} мм`
                        : "")
            });
        }
    }

    for (const item of array(construction.casing_intervals)) {
        const interval = intervalLabel(
            item.depth_from_m ?? item.from_m,
            item.depth_to_m ?? item.to_m
        );

        if (interval) {
            const diameter = number(item.diameter_mm);

            constructionFacts.push({
                label: "Обсадна колона",
                value: interval +
                    (diameter !== null
                        ? `; Ø ${format(diameter)} мм`
                        : "")
            });
        }
    }

    for (const pair of (
        Array.isArray(construction.filter_intervals_m)
            ? construction.filter_intervals_m
            : []
    )) {
        if (!Array.isArray(pair)) continue;

        const interval = intervalLabel(pair[0], pair[1]);

        if (interval) {
            constructionFacts.push({
                label: "Филтърен интервал",
                value: interval
            });
        }
    }

    add(constructionFacts,
        "Кота на сондажната площадка",
        construction.drilled_site_elevation_m, "м");

    const constructionRanges = [
        ["Комбинирана филтърна колона",
            "combined_filter_column"],
        ["Филтърна колона", "filter_column"],
        ["Филтърен интервал", "filter"],
        ["Открит ствол", "open_hole"]
    ];

    for (const [label, prefix] of constructionRanges) {
        const interval = intervalLabel(
            construction[prefix + "_from_m"],
            construction[prefix + "_to_m"]
        );

        if (interval) {
            constructionFacts.push({
                label,
                value: interval
            });
        }
    }

    for (const item of array(construction.open_hole_intervals)) {
        const interval = intervalLabel(
            item.from_m,
            item.to_m
        );

        if (interval) {
            constructionFacts.push({
                label: "Открит ствол",
                value: interval
            });
        }
    }

    add( constructionFacts,
        "Дължина на плътната тръба в повтарящата се схема",
        construction.filter_pattern_solid_m, "м");

    add(constructionFacts,
        "Дължина на филтъра в повтарящата се схема",
        construction.filter_pattern_filter_m, "м");

    addText(collectorFacts,
        "Вид на колектора",
        collector.collector_type_bg);

    addText(collectorFacts,
        "Геоложка среда",
        collector.material_bg);

    addText(collectorFacts,
        "Хидрогеоложка роля",
        collector.role_bg);

    const collectorInterval = intervalLabel(
        collector.depth_from_m,
        collector.depth_to_m
    );

    if (collectorInterval) {
        collectorFacts.push({
            label: "Документиран интервал на колектора",
            value: collectorInterval
        });
    }

    const structural = array(r.structural_intervals);
    const hydraulic = array(r.hydraulic_intervals);
    const intake = array(r.intake_intervals);

    const notes = text(r.hydro_notes_bg);

    if (text(context.notes)) {
        limitations.push(text(context.notes));
    }

    if (text(context.source_typo)) {
        limitations.push(
            "Нееднозначно описание в оригиналния източник: " +
            text(context.source_typo) +
            ". Не се приема като доказана граница."
        );
    }

    const originalDepth = number(
        context.original_logged_depth_m
    );

    const laterDepth = number(
        context.later_reported_depth_m
    );

    if (
        originalDepth !== null &&
        laterDepth !== null &&
        laterDepth !== originalDepth &&
        context.later_depth_lithology_documented === false
    ) {
        limitations.push(
            `Литоложкият разрез е документиран до ${format(originalDepth)} м. ` +
            `По-късно е посочена дълбочина ${format(laterDepth)} м, ` +
            "но допълнителният литоложки интервал не е документиран."
        );
    }

    if (
        coordinates.status ===
        "CADASTRAL_RESOLVED_APPROXIMATE"
    ) {
        limitations.push(
            "Местоположението е определено на ниво кадастрален имот. " +
            "Точната позиция на устието не е потвърдена."
        );
    }

    if (coordinates.status === "TO_RESEARCH") {
        limitations.push(
            "Точното местоположение остава предмет на документална проверка."
        );
    }

    if (id === "SOF-CITY-KRIVINA-C58HG") {
        limitations.push(
            "Координатите са преобразувани от публикувани проекционни данни. " +
            "Координатната система е определена чрез съпоставка, " +
            "а не изрично посочена в оригиналния регистър."
        );
    }

    const idsOf = (item: RecordData): string[] =>
        Array.isArray(item.source_ids)
            ? item.source_ids.filter(
                (id): id is string => typeof id === "string")
            : [];

    for (const fact of resourceFacts) {
        fact.sourceIds = idsOf(
            fact.label === "Температура при ресурсната оценка" ||
            fact.label === "Температура на водната проба"
                ? temp
                : flow
        );
    }

    for (const fact of constructionFacts) {
        fact.sourceIds = idsOf(construction);
    }

    for (const fact of collectorFacts) {
        fact.sourceIds = idsOf(collector);
    }

    const chemistryFacts: Fact[] = [];
    let nestedSourceUrl = "";
    let nestedSourceTitle = "";
    let nestedGeology = "";

    // Explicitly reviewed schema and borehole identities.
    // Do not recursively extract arbitrary numeric fields.
    if (id === "SZ-BH-009" || id === "SZ-BH-003") {
        const nested = object(
            coordinates.coordinate_resolution
        );

        const rawUrl = text(nested.verified_source_url);
        const rawTitle = text(nested.verified_source);

        try {
            const parsed = new URL(rawUrl);

            if (
                parsed.protocol === "https:" &&
                [
                    "mh.government.bg",
                    "www.mh.government.bg",
                    "old.mh.government.bg"
                ].includes(parsed.hostname) &&
                rawTitle
            ) {
                nestedSourceUrl = parsed.href;
                nestedSourceTitle = rawTitle;
            }
        } catch {
            // Unverified source URLs are not displayed.
        }

        if (nestedSourceUrl) {
            if (number(temp.technical_resource_temperature_c) === null) {
                add(resourceFacts,
                    "Температура при ресурсната оценка",
                    nested.technical_temperature_c, "°C");
            }

            if (number(temp.sampled_temperature_c) === null) {
                add(resourceFacts,
                    "Температура на водната проба",
                    nested.sample_temperature_c, "°C");
            }

            if (number(flow.technical_possible_flow_l_s) === null) {
                add(resourceFacts,
                    "Технически възможен дебит",
                    nested.technical_possible_discharge_l_s, "l/s");
            }

            if (number(flow.allowable_drawdown_m) === null) {
                add(resourceFacts,
                    "Допустимо понижение",
                    nested.allowable_drawdown_m, "м");
            }

            add(resourceFacts,
                "Кота на статичното водно ниво",
                nested.static_water_level_elevation_m, "м");

            if (
                number(
                    flow.allowable_dynamic_level_elevation_m
                ) === null
            ) {
                add(resourceFacts,
                    "Кота на допустимото динамично ниво",
                    nested.allowable_dynamic_water_level_elevation_m,
                    "м");
            }

            if (
                number(
                    construction.year_constructed ??
                    construction.construction_year
                ) === null
            ) {
                add(constructionFacts,
                    "Година на изграждане",
                    nested.construction_year);
            }

            add(constructionFacts,
                "Кота на терена",
                nested.terrain_elevation_m, "м");

            add(chemistryFacts,
                "Обща минерализация",
                nested.total_mineralization_mg_l, "mg/l");

            add(chemistryFacts,
                "pH", nested.ph);

            add(chemistryFacts,
                "Флуориди",
                nested.fluoride_mg_l, "mg/l");

            add(chemistryFacts,
                "Хлориди",
                nested.chloride_mg_l, "mg/l");

            add(chemistryFacts,
                "Сулфати",
                nested.sulfate_mg_l, "mg/l");

            add(chemistryFacts,
                "Хидрогенкарбонати",
                nested.bicarbonate_mg_l, "mg/l");

            add(chemistryFacts,
                "Натрий",
                nested.sodium_mg_l, "mg/l");

            add(chemistryFacts,
                "Калций",
                nested.calcium_mg_l, "mg/l");

            add(chemistryFacts,
                "Силициева киселина",
                nested.silicic_acid_mg_l, "mg/l");

            const graniteTop = number(nested.granite_top_m);

            if (graniteTop !== null) {
                nestedGeology =
                    `В документалните данни горната граница ` +
                    `на гранитната подложка е посочена на ` +
                    `${format(graniteTop)} м.`;
            }
        }
    }

    if (nestedSourceUrl) {
        for (const fact of [
            ...resourceFacts,
            ...constructionFacts,
            ...chemistryFacts
        ]) {
            if (!fact.sourceIds?.length) {
                fact.externalSource = {
                    url: nestedSourceUrl,
                    title: nestedSourceTitle
                };
            }
        }
    }

    const strata = new Map<string, number>();

    for (const interval of array(r.lithology)) {
        const code = text(interval.stratigraphy);

        if (code) {
            strata.set(code, (strata.get(code) ?? 0) + 1);
        }
    }

    return (
        <>
            {resourceFacts.length > 0 && (
                <Section title="Температура и ресурсни характеристики">
                    <Facts facts={resourceFacts} numbers={sourceNumbers}/>
                    <p className="mt-4 text-sm text-slate-600">
                        Ресурсните оценки не са текущи измервания.
                        Технически възможният дебит не е гарантиран
                        експлоатационен или разрешен дебит.
                    </p>
                </Section>
            )}

            {chemistryFacts.length > 0 && (
                <Section title="Документален химичен състав">
                    <Facts facts={chemistryFacts} numbers={sourceNumbers}/>
                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                        Стойностите се отнасят до анализираната
                        водна проба в документалния източник.
                        Те не представляват текущ лабораторен
                        анализ или оценка за питейна пригодност.
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-amber-800">
                        {text(object(coordinates.coordinate_resolution)
                            .potable_status) ===
                            "not suitable for drinking due to high fluoride content according to MH assessment"
                            ? "Според посочената балнеологична оценка на МЗ водата е неподходяща за пиене поради високото съдържание на флуориди."
                            : "Данните за флуоридите следва да се разглеждат при оценката на пригодността на водата за пиене."}
                        <a href={nestedSourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 text-xs underline">
                            [Документ]
                        </a>
                    </p>
                </Section>
            )}

            {nestedGeology && (
                <Section title="Геоложка особеност на сондажа">
                    <p className="mt-4 leading-relaxed">
                        {nestedGeology}
                        <a href={nestedSourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 text-xs text-teal-700 underline">
                            [Документ]
                        </a>
                    </p>
                </Section>
            )}

            {nestedSourceUrl && (
                <Section title="Източник на допълнителните характеристики">
                    <p className="mt-4 font-medium">
                        {nestedSourceTitle}
                    </p>
                    <a
                        href={nestedSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-block text-teal-800 underline"
                    >
                        Оригинален документ на Министерството на здравеопазването
                    </a>
                    <p className="mt-3 text-sm text-slate-600">
                        Допълнителните ресурсни, химични и
                        геоложки характеристики са извлечени
                        от документалната база и предстои
                        окончателното им сверяване с оригинала.
                    </p>
                </Section>
            )}

            {strata.size > 0 && (
                <Section title="Документална стратиграфия">
                    <Facts numbers={sourceNumbers} facts={[...strata.entries()].map(
                        ([code, count]) => ({
                            label: code,
                            value: `${count} литоложки интервала`,
                            sourceIds: [...new Set(
                                array(r.lithology)
                                    .filter(item =>
                                        text(item.stratigraphy) === code)
                                    .flatMap(idsOf)
                            )]
                        })
                    )}/>
                    <p className="mt-4 text-sm text-slate-600">
                        Стратиграфските означения са запазени
                        според документалните записи.
                    </p>
                </Section>
            )}

            {collectorFacts.length > 0 && (
                <Section title="Хидрогеоложки колектор">
                    <Facts facts={collectorFacts} numbers={sourceNumbers}/>
                    {text(collector.structural_control_bg) && (
                        <p className="mt-4 leading-relaxed">
                            {text(collector.structural_control_bg)}
                                    <SourceCitation
                                        ids={collector.source_ids}
                                        numbers={sourceNumbers}/>
                        </p>
                    )}
                </Section>
            )}

            {constructionFacts.length > 0 && (
                <Section title="Конструкция на сондажа">
                    <Facts facts={constructionFacts} numbers={sourceNumbers}/>
                </Section>
            )}

            {intake.length > 0 && (
                <Section title="Водоприемна конструкция">
                    <div className="mt-4 space-y-3">
                        {intake.map((item, index) => (
                            <div key={index}
                                className="rounded-xl bg-[#edf6f8] p-4">
                                <p className="font-semibold">
                                    {intervalLabel(
                                        item.depth_from_m,
                                        item.depth_to_m
                                    )}
                                </p>
                                <p className="mt-2 text-sm">
                                    {text(item.interpretation_bg)}
                                    <SourceCitation
                                        ids={item.source_ids}
                                        numbers={sourceNumbers}/>
                                </p>
                                {text(item.pattern_bg) && (
                                    <p className="mt-2 text-sm">
                                        {text(item.pattern_bg)}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                    <p className="mt-4 text-sm text-slate-600">
                        Конструктивните интервали не доказват
                        самостоятелни водопритоци.
                    </p>
                </Section>
            )}

            {structural.length > 0 && (
                <Section title="Документирани структурни особености">
                    <div className="mt-4 space-y-3">
                        {structural.map((item, index) => (
                            <div key={index}
                                className="rounded-xl border border-slate-200 p-4">
                                <p className="font-semibold">
                                    {intervalLabel(
                                        item.depth_from_m,
                                        item.depth_to_m
                                    )}
                                </p>
                                <p className="mt-2 text-sm">
                                    {text(item.description_bg) ||
                                        text(item.type_bg)}
                                    <SourceCitation
                                        ids={item.source_ids}
                                        numbers={sourceNumbers}/>
                                </p>
                                {text(item.significance_bg) && (
                                    <p className="mt-2 text-sm">
                                        {text(item.significance_bg)}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                    <p className="mt-4 text-sm text-slate-600">
                        Напукаността не доказва водоприток
                        без отделни хидравлични наблюдения.
                    </p>
                </Section>
            )}

            {hydraulic.length > 0 && (
                <Section title="Документални хидравлични наблюдения">
                    <div className="mt-4 space-y-3">
                        {hydraulic.map((item, index) => (
                            <div key={index}
                                className="rounded-xl bg-[#edf6f8] p-4">
                                <p className="leading-relaxed">
                                    {text(item.event_bg)}
                                    <SourceCitation
                                        ids={item.source_ids}
                                        numbers={sourceNumbers}/>
                                </p>
                            </div>
                        ))}
                    </div>
                    <p className="mt-4 text-sm text-slate-600">
                        Наблюденията при прокарване на сондажа
                        не определят автоматично точните граници
                        на водоносните пластове.
                    </p>
                </Section>
            )}

            {(notes || limitations.length > 0) && (
                <Section title="Индивидуални научни бележки">
                    {notes && (
                        <p className="mt-4 leading-relaxed">
                            {notes}
                        </p>
                    )}
                    {limitations.length > 0 && (
                        <ul className="mt-4 list-disc space-y-3 pl-5">
                            {limitations.map((item, index) => (
                                <li key={index}>{item}</li>
                            ))}
                        </ul>
                    )}
                </Section>
            )}
        </>
    );
}
