
// SONDI_GR_TEMPERATURE_DISPLAY_V1

type RecordValue = Record<string, unknown>;

function object(v: unknown): v is RecordValue {
    return typeof v === "object" &&
        v !== null && !Array.isArray(v);
}

function number(v: unknown): number | null {
    if (typeof v !== "number" &&
        typeof v !== "string") return null;

    if (typeof v === "string" &&
        !v.trim()) return null;

    const n = Number(v);

    return Number.isFinite(n) &&
        n > 0 && n <= 350 ? n : null;
}

function format(n: number): string {
    return new Intl.NumberFormat("el-GR", {
        maximumFractionDigits: 1
    }).format(n);
}

export function buildGreekTemperatureDisplay(
    context: unknown,
    radiusM = 20000
) {
    const outlet = new Map<string, number>();
    const deep = new Map<string, number>();

    function visit(v: unknown) {
        if (Array.isArray(v)) {
            v.forEach(visit);
            return;
        }

        if (!object(v)) return;

        if (
            v.layer === "emges_geothermal_points" &&
            (
                v.temperature_unit_status ===
                    "INTERPRETED_CELSIUS" ||
                v.temperature_unit_status ===
                    "VERIFIED_CELSIUS"
            )
        ) {
            const distance = Number(v.distance_m);

            if (
                v.distance_m !== null &&
                v.distance_m !== undefined &&
                Number.isFinite(distance) &&
                distance >= 0 &&
                distance <= radiusM &&
                v.source_oid !== undefined
            ) {
                const id = String(v.source_oid);

                const a = number(
                    v.outlet_temperature_raw
                );

                const b = number(
                    v.deep_temperature_raw
                );

                if (a !== null) outlet.set(id, a);
                if (b !== null) deep.set(id, b);
            }
        }

        Object.values(v).forEach(visit);
    }

    visit(context);

    function summarize(
        values: Map<string, number>,
        title: string
    ) {
        const rows = [...values.values()];

        if (!rows.length) return null;

        const minimum = Math.min(...rows);
        const maximum = Math.max(...rows);

        const range = minimum === maximum
            ? format(minimum)
            : format(minimum) + "\u2013" +
                format(maximum);

        return {
            title,
            count: rows.length,
            minimum_c: minimum,
            maximum_c: maximum,
            display: range + " \u00b0C",
            temperature_unit: "degC",
            temperature_unit_status:
                "INTERPRETED_CELSIUS"
        };
    }

    const groups = [
        summarize(
            outlet,
            "\u0398\u03b5\u03c1\u03bc\u03bf\u03ba\u03c1\u03b1\u03c3\u03af\u03b1 \u03b5\u03be\u03cc\u03b4\u03bf\u03c5"
        ),
        summarize(
            deep,
            "\u0398\u03b5\u03c1\u03bc\u03bf\u03ba\u03c1\u03b1\u03c3\u03af\u03b1 \u03c3\u03b5 \u03b2\u03ac\u03b8\u03bf\u03c2"
        )
    ].filter(v => v !== null);

    return {
        country: "GR",
        scope: "REGIONAL_OBSERVATIONS",
        radius_m: radiusM,
        groups,
        local_temperature_prediction: null,
        source_unit_note:
            "\u039f\u03b9 \u03c4\u03b9\u03bc\u03ad\u03c2 \u03c0\u03b1\u03c1\u03bf\u03c5\u03c3\u03b9\u03ac\u03b6\u03bf\u03bd\u03c4\u03b1\u03b9 \u03c3\u03b5 \u00b0C \u03b2\u03ac\u03c3\u03b5\u03b9 \u03b5\u03c1\u03bc\u03b7\u03bd\u03b5\u03af\u03b1\u03c2 \u03c4\u03c9\u03bd \u03c0\u03c1\u03c9\u03c4\u03bf\u03b3\u03b5\u03bd\u03ce\u03bd \u03b4\u03b5\u03b4\u03bf\u03bc\u03ad\u03bd\u03c9\u03bd."
    };
}
