type Interval = {
    depth_from_m: number;
    depth_to_m: number;
    expected_material_bg?: string;
    original_material_bg?: string;
};

type Gap = {
    from: number;
    to: number;
};

type Material = {
    key: string;
    label: string;
    color: string;
    texture: string;
};

const materials: Record<string, Material> = {
    sand: {
        key: "sand",
        label: "Пясъчни материали",
        color: "#d8bf82",
        texture: "#8c7139"
    },
    clay: {
        key: "clay",
        label: "Глинести материали",
        color: "#aa8068",
        texture: "#694c3b"
    },
    gravel: {
        key: "gravel",
        label: "Чакъли и конгломерати",
        color: "#bcae93",
        texture: "#756954"
    },
    carbonate: {
        key: "carbonate",
        label: "Карбонатни скали",
        color: "#9fc4d0",
        texture: "#527d8b"
    },
    crystalline: {
        key: "crystalline",
        label: "Кристалинни скали",
        color: "#b2a7c7",
        texture: "#685879"
    },
    mixed: {
        key: "mixed",
        label: "Смесени или други материали",
        color: "#a1abb2",
        texture: "#58666f"
    },
    coal: {
        key: "coal",
        label: "Въглищни материали",
        color: "#444b50",
        texture: "#aeb8bf"
    }
};

function classifyMaterial(value: string): Material {
    const text = value.toLocaleLowerCase("bg");

    const matches = [
        ["sand", /пясък|пясъц|пясъч|пясъчник|sand/],
        ["clay", /глина|глини|глинест|аргилит|clay|argill/],
        ["gravel", /чакъл|чакълест|конгломерат|брекча|gravel|conglomerate|breccia/],
        ["carbonate", /варовик|варовици|доломит|мрамор|limestone|dolomite|marble/],
        ["crystalline", /гранит|гнайс|шист|риолит|андезит|гранодиорит|granite|gneiss|schist|rhyolite|andesite/],
        ["coal", /въглищ|лигнит|coal|lignite/]
    ] as const;

    const found = matches.filter(([, pattern]) =>
        pattern.test(text)
    );

    return found.length === 1
        ? materials[found[0][0]]
        : materials.mixed;
}

function formatNumber(value: number) {
    return value.toLocaleString("bg-BG", {
        maximumFractionDigits: 2
    });
}

function tickStep(depth: number) {
    const raw = depth / 10;
    const magnitude = Math.pow(
        10, Math.floor(Math.log10(raw))
    );

    for (const factor of [1, 2, 5, 10]) {
        if (factor * magnitude >= raw) {
            return factor * magnitude;
        }
    }

    return magnitude * 10;
}

export default function LithologyColumn({
    id,
    depth,
    intervals,
    gaps
}: {
    id: string;
    depth: number;
    intervals: Interval[];
    gaps: Gap[];
}) {
    const prefix = id.replace(/[^a-zA-Z0-9_-]/g, "_");

    const top = 60;
    const plotHeight = 760;
    const bottom = top + plotHeight;

    const y = (value: number) =>
        top + value / depth * plotHeight;

    const layers = intervals.map((interval, index) => {
        const description =
            interval.expected_material_bg ||
            interval.original_material_bg ||
            "";

        return {
            ...interval,
            number: index + 1,
            description,
            material: classifyMaterial(description)
        };
    });

    const usedMaterials = [
        ...new Map(
            layers.map(layer => [
                layer.material.key,
                layer.material
            ])
        ).values()
    ];

    const step = tickStep(depth);
    const ticks: number[] = [];

    for (let d = 0; d < depth; d += step) {
        if (d === 0 || depth - d >= depth * 0.025) {
            ticks.push(d);
        }
    }

    ticks.push(depth);

    return (
        <section className="mt-8 rounded-2xl border border-[#d6e8ec] bg-white p-4 sm:p-6">
            <h2 className="text-xl font-bold">
                Документална литоложка колонка
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Вертикалният мащаб е пропорционален на
                записаната дълбочина. Цветовете представляват
                обобщени визуални категории, а не допълнителна
                геоложка интерпретация.
            </p>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
                <figure className="overflow-hidden rounded-2xl bg-[#102c35] p-3">
                    <svg
                        viewBox="0 0 340 870"
                        className="h-auto w-full"
                        role="img"
                        aria-labelledby={`${prefix}-title ${prefix}-desc`}
                    >
                        <title id={`${prefix}-title`}>
                            {`Литоложка колонка на сондаж ${id}`}
                        </title>

                        <desc id={`${prefix}-desc`}>
                            Документални интервали до
                            {" "}{formatNumber(depth)} метра.
                            Пълните описания са в таблицата
                            след визуализацията.
                        </desc>

                        <defs>
                            {usedMaterials.map(material => (
                                <pattern
                                    key={material.key}
                                    id={`${prefix}-${material.key}`}
                                    width="14"
                                    height="14"
                                    patternUnits="userSpaceOnUse"
                                >
                                    <rect
                                        width="14"
                                        height="14"
                                        fill={material.color}
                                    />

                                    {material.key === "sand" ? (
                                        <>
                                            <circle cx="3" cy="3" r="1.2"
                                                fill={material.texture}/>
                                            <circle cx="10" cy="10" r="1.2"
                                                fill={material.texture}/>
                                        </>
                                    ) : material.key === "carbonate" ? (
                                        <path
                                            d="M0 0H14 M0 7H14 M7 0V7 M0 7V14"
                                            stroke={material.texture}
                                            strokeWidth="0.8"
                                            fill="none"
                                        />
                                    ) : material.key === "gravel" ? (
                                        <>
                                            <ellipse cx="4" cy="4" rx="3" ry="2"
                                                stroke={material.texture}
                                                fill="none"/>
                                            <ellipse cx="11" cy="10" rx="2.5" ry="3"
                                                stroke={material.texture}
                                                fill="none"/>
                                        </>
                                    ) : material.key === "clay" ? (
                                        <path
                                            d="M0 3H10 M4 10H14"
                                            stroke={material.texture}
                                            strokeWidth="1"
                                        />
                                    ) : (
                                        <path
                                            d="M0 12L5 4L9 8L14 0"
                                            stroke={material.texture}
                                            strokeWidth="0.9"
                                            fill="none"
                                        />
                                    )}
                                </pattern>
                            ))}

                            <pattern
                                id={`${prefix}-gap`}
                                width="8"
                                height="8"
                                patternUnits="userSpaceOnUse"
                            >
                                <rect width="8" height="8"
                                    fill="#243d46"/>
                                <path d="M0 8L8 0"
                                    stroke="#7d929a"
                                    strokeWidth="0.8"/>
                            </pattern>
                        </defs>

                        <rect width="340" height="870"
                            rx="12" fill="#102c35"/>

                        <text x="15" y="24"
                            fontSize="10" fill="#9dd8df">
                            ДЪЛБОЧИНА
                        </text>

                        <text x="96" y="24"
                            fontSize="10" fill="#9dd8df">
                            ЛИТОЛОГИЯ
                        </text>

                        <text x="233" y="24"
                            fontSize="10" fill="#9dd8df">
                            ИНТЕРВАЛ
                        </text>

                        {ticks.map(tick => (
                            <g key={tick}>
                                <line
                                    x1="75" x2="320"
                                    y1={y(tick)} y2={y(tick)}
                                    stroke="#91b9c3"
                                    strokeOpacity="0.25"
                                    strokeDasharray="3 4"
                                />

                                <line
                                    x1="65" x2="75"
                                    y1={y(tick)} y2={y(tick)}
                                    stroke="#9dd8df"
                                />

                                <text
                                    x="59"
                                    y={y(tick) + 4}
                                    textAnchor="end"
                                    fontSize="11"
                                    fill="#d5e8ec"
                                >
                                    {formatNumber(tick)} м
                                </text>
                            </g>
                        ))}

                        <line x1="75" x2="75"
                            y1={top} y2={bottom}
                            stroke="#9dd8df"/>

                        {gaps.map((gap, index) => (
                            <g key={`gap-${index}`}>
                                <title>
                                    {`Без описание: ${formatNumber(gap.from)} - ${formatNumber(gap.to)} м`}
                                </title>

                                <rect
                                    x="90"
                                    y={y(gap.from)}
                                    width="115"
                                    height={y(gap.to) - y(gap.from)}
                                    fill={`url(#${prefix}-gap)`}
                                />
                            </g>
                        ))}

                        {layers.map(layer => {
                            const start = y(layer.depth_from_m);
                            const end = y(layer.depth_to_m);
                            const height = end - start;
                            const middle = (start + end) / 2;

                            return (
                                <g key={layer.number}>
                                    <title>
                                        {`${layer.number}. ${formatNumber(layer.depth_from_m)} - ${formatNumber(layer.depth_to_m)} м: ${layer.description}`}
                                    </title>

                                    <rect
                                        x="90"
                                        y={start}
                                        width="115"
                                        height={height}
                                        fill={`url(#${prefix}-${layer.material.key})`}
                                    />

                                    <line
                                        x1="90" x2="205"
                                        y1={start} y2={start}
                                        stroke="#102c35"
                                        strokeWidth="0.5"
                                    />

                                    {height >= 19 && (
                                        <>
                                            <line
                                                x1="205" x2="220"
                                                y1={middle} y2={middle}
                                                stroke="#9dd8df"
                                            />

                                            <text
                                                x="227"
                                                y={middle + 4}
                                                fontSize="11"
                                                fill="#e1eff2"
                                            >
                                                № {layer.number}
                                            </text>
                                        </>
                                    )}
                                </g>
                            );
                        })}

                        <rect
                            x="90" y={top}
                            width="115"
                            height={plotHeight}
                            stroke="#9dd8df"
                            strokeWidth="1"
                            fill="none"
                        />

                        <text
                            x="170" y="852"
                            textAnchor="middle"
                            fontSize="12"
                            fill="#9dd8df"
                        >
                            Обща дълбочина: {formatNumber(depth)} м
                        </text>
                    </svg>

                    <figcaption className="px-3 pb-3 text-xs leading-relaxed text-cyan-100">
                        SONDI.BG — документален геоложки профил.
                        Тънките интервали са запазени в реалния
                        мащаб и са описани в пълната таблица.
                    </figcaption>
                </figure>

                <div>
                    <h3 className="font-semibold">
                        Легенда на визуалните категории
                    </h3>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                        {usedMaterials.map(material => (
                            <div
                                key={material.key}
                                className="flex items-center gap-3 rounded-lg border border-slate-200 p-3"
                            >
                                <span
                                    className="h-6 w-9 shrink-0 rounded border border-slate-400"
                                    style={{ backgroundColor: material.color }}
                                    aria-hidden="true"
                                />

                                <span className="text-sm">
                                    {material.label}
                                </span>
                            </div>
                        ))}

                        {gaps.length > 0 && (
                            <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
                                <span className="h-6 w-9 shrink-0 rounded bg-slate-700"
                                    aria-hidden="true"/>
                                <span className="text-sm">
                                    Без литоложко описание
                                </span>
                            </div>
                        )}
                    </div>

                    <h3 className="mt-7 font-semibold">
                        Интервали по дълбочина
                    </h3>

                    <ol className="mt-3 space-y-2">
                        {layers.map(layer => (
                            <li
                                key={layer.number}
                                className="rounded-lg border border-slate-200 p-3"
                            >
                                <div className="flex items-center gap-2 text-sm font-medium">
                                    <span
                                        className="h-4 w-4 shrink-0 rounded"
                                        style={{
                                            backgroundColor:
                                                layer.material.color
                                        }}
                                        aria-hidden="true"
                                    />

                                    <span>
                                        № {layer.number} ·
                                        {" "}{formatNumber(layer.depth_from_m)}
                                        {" - "}{formatNumber(layer.depth_to_m)} м
                                    </span>
                                </div>

                                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                                    {layer.description}
                                </p>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}
