import "server-only";
import database from "../data/soil-lithology/bulgaria_borehole_lithology.json";

type Source = {
    source_id: string;
    title?: string;
    institution?: string | null;
    publication_year?: number | null;
    source_reference?: string;
    url?: string;
};

type Interval = {
    depth_from_m: number;
    depth_to_m: number;
    expected_material_bg?: string;
    original_material_bg?: string;
    stratigraphy?: string;
    source_ids?: string[];
};

type Borehole = {
    borehole_id: string;
    name_bg: string;
    oblast: string;
    total_depth_m?: number;
    status?: string;
    coordinates?: {
        latitude?: number;
        longitude?: number;
        status?: string;
    };
    lithology?: Interval[];
    source_context?: unknown;
    source_gaps?: unknown;
    source_overlaps?: unknown;
    structural_intervals?: unknown;
    hydraulic_intervals?: unknown;
    borehole_construction?: unknown;
    groundwater_discharge?: unknown;
    water_temperature?: unknown;
    collector?: unknown;
    intake_intervals?: unknown;
};

const db = database as unknown as {
    boreholes: Borehole[];
    sources: Source[];
};

const publicationIds = [
    "SOF-CITY-KRIVINA-C58HG",
    "SOF-CITY-NADEZHDA-C6HG",
    "SZ-BH-009",
    "PLD-Z038",
    "SOF-CITY-BATALOVA-C6HG",
    "BG-KAMENAR-B53",
    "PLD-Z070",
    "PLD-Z055",
    "PLD-Z066",
    "SZ-BH-003",
    "SOF-CITY-KNYAZHEVO-C1HG",
    "LOVECH-020",
    "SMO-ERMA-REKA-2014",
    "SOF-CITY-LOZENETS-C2HG",
    "KRD-BH-002",
    "SOF-LITH-003",
    "DOB-BH-025",
    "PLD-Z065",
    "SLV-BANI-S3",
    "SOF-LITH-002",
    "YAM-STEFAN-KARADZHOVO-Y32A",
    "YAM-STEFAN-KARADZHOVO-Y33"
] as const;

const recordMap = new Map(
    db.boreholes.map(record => [
        record.borehole_id, record
    ])
);

const sourceMap = new Map(
    db.sources.map(source => [
        source.source_id, source
    ])
);

function safeUrl(value?: string): boolean {
    if (!value) return false;

    try {
        const url = new URL(value);
        return ["https:", "http:"].includes(url.protocol);
    } catch {
        return false;
    }
}

function normalizeRegion(region: string): string {
    if (region === "Sofia-city") return "София-град";
    if (region === "Sofia") return "София";
    return region;
}

function buildProfile(id: string) {
    const record = recordMap.get(id);

    if (!record) {
        throw new Error(`Missing borehole: ${id}`);
    }

    const depth = record.total_depth_m;

    if (
        typeof depth !== "number" ||
        !Number.isFinite(depth) ||
        depth <= 0
    ) {
        throw new Error(`Invalid depth: ${id}`);
    }

    const intervals = [...(record.lithology ?? [])]
        .sort((a, b) => a.depth_from_m - b.depth_from_m);

    if (intervals.length < 3) {
        throw new Error(`Insufficient intervals: ${id}`);
    }

    let covered = 0;
    let previousEnd = 0;

    const gaps: { from: number; to: number }[] = [];

    for (const interval of intervals) {
        const from = interval.depth_from_m;
        const to = interval.depth_to_m;

        if (
            !Number.isFinite(from) ||
            !Number.isFinite(to) ||
            from < 0 ||
            to <= from ||
            to > depth + 0.000001 ||
            !(interval.expected_material_bg ||
              interval.original_material_bg)?.trim()
        ) {
            throw new Error(`Invalid interval: ${id}`);
        }

        if (from < previousEnd - 0.000001) {
            throw new Error(`Overlapping intervals: ${id}`);
        }

        if (from > previousEnd + 0.000001) {
            gaps.push({
                from: previousEnd,
                to: from
            });
        }

        covered += Math.max(
            0, to - Math.max(previousEnd, from)
        );

        previousEnd = Math.max(previousEnd, to);

        if (!interval.source_ids?.length) {
            throw new Error(`Missing interval source: ${id}`);
        }
    }

    if (previousEnd < depth - 0.000001) {
        gaps.push({
            from: previousEnd,
            to: depth
        });
    }

    const coverage = Math.min(100, covered / depth * 100);

    if (coverage < 80) {
        throw new Error(`Insufficient coverage: ${id}`);
    }

    const scientificFields = [
        record.water_temperature,
        record.groundwater_discharge,
        record.collector,
        record.intake_intervals,
        record.hydraulic_intervals,
        record.structural_intervals,
        record.borehole_construction
    ];

    const scientificIds = scientificFields.flatMap(value => {
        const items = Array.isArray(value) ? value : [value];

        return items.flatMap(item => {
            if (!item || typeof item !== "object") return [];

            const ids = (item as { source_ids?: unknown }).source_ids;

            return Array.isArray(ids)
                ? ids.filter((id): id is string =>
                    typeof id === "string")
                : [];
        });
    });

    const sourceIds = [...new Set([
        ...intervals.flatMap(interval =>
            interval.source_ids ?? []),
        ...scientificIds
    ])];

    const sources = sourceIds.map(sourceId => {
        const source = sourceMap.get(sourceId);

        if (!source || !safeUrl(source.url)) {
            throw new Error(`Invalid source: ${sourceId}`);
        }

        return {
            id: source.source_id,
            title: source.title || source.source_id,
            institution: source.institution ?? null,
            year: source.publication_year ?? null,
            reference: source.source_reference ?? null,
            url: source.url!
        };
    });

    return {
        id,
        slug: id.toLowerCase(),
        name: record.name_bg,
        region: normalizeRegion(record.oblast),
        depth,
        coverage: Math.round(coverage * 100) / 100,
        intervalCount: intervals.length,
        coordinateStatus: record.coordinates?.status ?? "UNKNOWN",
        status: record.status ?? "UNKNOWN",
        intervals,
        gaps,
        sources,
        sourceContext: record.source_context ?? null,
        sourceGaps: record.source_gaps ?? [],
        sourceOverlaps: record.source_overlaps ?? [],
        structuralIntervals: record.structural_intervals ?? [],
        hydraulicIntervals: record.hydraulic_intervals ?? [],
        construction: record.borehole_construction ?? null,
        temperature: record.water_temperature ?? null,
        discharge: record.groundwater_discharge ?? null
    };
}

export function getPublicBoreholes() {
    return publicationIds.map(buildProfile);
}

export function getPublicBorehole(slug: string) {
    const id = publicationIds.find(
        item => item.toLowerCase() === slug.toLowerCase()
    );

    return id ? buildProfile(id) : null;
}

export function getPublicBoreholeSlugs() {
    return publicationIds.map(id => id.toLowerCase());
}
