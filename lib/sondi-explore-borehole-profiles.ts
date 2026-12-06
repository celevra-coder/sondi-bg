import fs from "node:fs";
import path from "node:path";

// SONDI_BOREHOLE_PROFILE_TYPES_V1

export type SondiShowcaseLithologyInterval = {
  id: string;
  from: number;
  to: number;
  material: string;
  originalMaterial: string;
  stratigraphy: string;
  evidenceLevel: string;
  confidence: string;
  intervalStatus: string;
  approximate: boolean;
  color: string;
  sourceIds: string[];
};

export type SondiShowcaseDocumentSource = {
  id: string;
  title: string;
  institution: string;
  url: string;
};

const selectedProfiles = [
  "YAM-IZGREV-368",
  "BG-KAMENAR-B53",
  "PLD-Z055",
  "SOF-CITY-KRIVINA-C58HG",
  "LOVECH-020",
  "R1-GOLITSA-2007"
];

function numeric(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null;
}

function text(value: unknown): string {
  return typeof value === "string"
    ? value
    : "";
}

function materialColor(material: string): string {
  const name = material.toLowerCase();

  if (/гранит|granite/.test(name))
    return "#be7a88";

  if (/базалт|basalt/.test(name))
    return "#566779";

  if (/гнайс|шист|gneiss|schist/.test(name))
    return "#917cab";

  if (/доломит|dolomit/.test(name))
    return "#c8bd8d";

  if (/варовик|варовици|limestone/.test(name))
    return "#b7cfda";

  if (/мергел|marl/.test(name))
    return "#7b9ba8";

  if (/аргилит|argillite/.test(name))
    return "#667486";

  if (/конгломерат|conglomerate/.test(name))
    return "#c88d65";

  if (/пясъчник|sandstone/.test(name))
    return "#dfb475";

  if (/глин|clay/.test(name))
    return "#9d816d";

  if (/чакъл|чакъл|гравий|gravel/.test(name))
    return "#b99e8e";

  if (/пясък|пясъци|sand/.test(name))
    return "#e1c98a";

  if (/почв|хумус|soil/.test(name))
    return "#79674f";

  return "#879ba8";
}

export function getSondiExploreBoreholeProfiles() {
  const database = JSON.parse(
    fs.readFileSync(
      path.join(
        process.cwd(),
        "data/soil-lithology/bulgaria_borehole_lithology.json"
      ),
      "utf8"
    ).replace(/^\uFEFF/, "")
  );

  if (!Array.isArray(database.boreholes)) {
    throw new Error("INVALID_BOREHOLE_DATABASE");
  }

  return selectedProfiles.map(id => {

    const record = database.boreholes.find(
      (item: any) => item.borehole_id === id
    );

    if (!record) {
      throw new Error("PROFILE_NOT_FOUND: " + id);
    }

    const depth = numeric(record.total_depth_m);

    if (depth === null || depth <= 0) {
      throw new Error("INVALID_PROFILE_DEPTH: " + id);
    }

    if (!Array.isArray(record.lithology)) {
      throw new Error("INVALID_PROFILE_INTERVALS: " + id);
    }

    const intervals: SondiShowcaseLithologyInterval[] = record.lithology.map(
      (item: any, index: number) => {

        const from = numeric(item.depth_from_m);
        const to = numeric(item.depth_to_m);

        if (
          from === null ||
          to === null ||
          from < 0 ||
          to <= from ||
          to > depth + 0.000001
        ) {
          throw new Error(
            "INVALID_INTERVAL: " + id + ":" + index
          );
        }

        const material =
          text(item.expected_material_bg) ||
          text(item.original_material_bg);

        if (!material.trim()) {
          throw new Error(
            "MISSING_MATERIAL: " + id + ":" + index
          );
        }

        return {
          id: text(item.interval_id) ||
            id + "-" + index,

          from,
          to,
          material,

          originalMaterial:
            text(item.original_material_bg),

          stratigraphy:
            text(item.stratigraphy_bg) ||
            text(item.stratigraphy),

          evidenceLevel:
            text(item.evidence_level),

          confidence:
            text(item.confidence),

          intervalStatus:
            text(item.interval_status),

          approximate:
            item.graphical_approximation === true ||
            /APPROXIMATE|GRAPHICAL/i.test(
              text(item.interval_status)
            ) ||
            /APPROXIMATE|GRAPHICAL/i.test(
              text(item.original_interval?.boundary_precision)
            ),

          color: materialColor(material),

          sourceIds:
            Array.isArray(item.source_ids)
              ? item.source_ids.filter(
                  (value: unknown) =>
                    typeof value === "string"
                )
              : []
        };
      }
    ).sort(
      (a: any, b: any) =>
        a.from - b.from || a.to - b.to
    );

    const gaps: {
      from: number;
      to: number;
    }[] = [];

    const overlaps: {
      from: number;
      to: number;
    }[] = [];

    let coveredUntil = 0;
    let coveredLength = 0;

    for (const interval of intervals) {

      if (interval.from > coveredUntil + 0.000001) {
        gaps.push({
          from: coveredUntil,
          to: interval.from
        });
      }

      if (interval.from < coveredUntil - 0.000001) {
        overlaps.push({
          from: interval.from,
          to: Math.min(
            coveredUntil,
            interval.to
          )
        });
      }

      coveredLength += Math.max(
        0,
        interval.to -
          Math.max(
            interval.from,
            coveredUntil
          )
      );

      coveredUntil = Math.max(
        coveredUntil,
        interval.to
      );
    }

    if (coveredUntil < depth - 0.000001) {
      gaps.push({
        from: coveredUntil,
        to: depth
      });
    }

    const temperature = numeric(
      record.water_temperature
        ?.technical_resource_temperature_c
    );

    const discharge = numeric(
      record.groundwater_discharge
        ?.technical_possible_flow_l_s
    );

    const sourceIds = [
      ...new Set<string>(
        intervals.flatMap(
          (item: any) => item.sourceIds
        )
      )
    ];

    const sources: SondiShowcaseDocumentSource[] = Array.isArray(database.sources)
      ? database.sources
          .filter(
            (item: any) =>
              sourceIds.includes(item.source_id)
          )
          .map((item: any) => ({
            id: text(item.source_id),
            title: text(item.title),
            institution: text(item.institution),
            url: text(item.url)
          }))
      : [];

    return {

      id,

      name: text(record.name_bg),

      region:
        record.oblast === "Sofia-city"
          ? "София (столица)"
          : record.oblast === "CROSS_REGIONAL_GOLITSA"
            ? "Голица"
            : text(record.oblast),

      totalDepthM: depth,

      coordinateStatus:
        text(record.coordinates?.status),

      recordStatus:
        text(record.status),

      waterType:
        text(record.water_type),

      technicalTemperatureC: temperature,

      technicalPossibleFlowLs: discharge,

      intervals,

      gaps,

      overlaps,

      documentedCoverageM: coveredLength,

      coveragePercent:
        Math.min(
          100,
          coveredLength / depth * 100
        ),

      approximateBoundaries:
        intervals.some(
          (item: any) => item.approximate
        ),

      sources,

      sourceIds
    };
  });
}

export type SondiExploreBoreholeProfile =
  ReturnType<
    typeof getSondiExploreBoreholeProfiles
  >[number];