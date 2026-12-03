import { getSondiLunaExpertSynthesis } from "@/lib/sondi-luna-expert-synthesis";

import {
  signLunaOfficialContext
} from "@/lib/sondi-luna-assistant-official-context";
// SONDI_EXPERT_LUNA_DURATION_V1
export const maxDuration = 300;

import Link from "next/link";
import { buildSondiLunaSharedContext } from "@/lib/sondi-luna-shared-context";
import { getSondiLunaGeologicalAnalysis } from "@/lib/sondi-luna-geological-analyst";
import { isSondiLithologyLocationRegistered } from "@/lib/sondi-regional-report";
import fs from "node:fs";
import path from "node:path";
import { getGwbProfile } from "@/lib/gwb-profile";
import { getSpatialProfile } from "@/lib/spatial-profile";
import { getFaultSpatialProfile } from "@/lib/fault-spatial-profile";
import { getMineralWaterProfile, getMineralWaterAreaProfile } from "@/lib/mineral-water-profile";
import MineralWaterAnalysisCard from "./MineralWaterAnalysisCard";
import MineralAreaAnalysisCard from "./MineralAreaAnalysisCard";
import MineralWaterPrintReport from "./MineralWaterPrintReport";
import MineralAreaPrintReport from "./MineralAreaPrintReport";
import PrintReportButton from "./PrintReportButton";
import FaultActivityMap from "./FaultActivityMap";
import MonitoringBodyDetails from "./MonitoringBodyDetails";
import ProPrintReport from "./ProPrintReport";
import ProClarityTracker from "./ProClarityTracker";
import { resolveGroundwaterBodiesAtPoint } from "@/lib/gwb-spatial-resolver";
import { getBlackSeaGisAnalysis } from "@/lib/black-sea-gis";
import { getSurfaceWaterWetnessProfile } from "@/lib/surface-water-wetness-profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

type SearchParams = Promise<{
  gwb?: string;
  gwbs?: string;
  lat?: string;
  lng?: string;
  lon?: string;
  analysis_id?: string;
  mineral_id?: string;
  analysis?: string;
}>;

function Card({
  title,
  subtitle,
  knowledgeHref,
  children,
}: {
  title: string;
  subtitle?: string;
  knowledgeHref?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="sondi-pro-card" style={{
      position: "relative",
      background: "#fff",
      border: "1px solid #dce8eb",
      borderRadius: 18,
      padding: 20,
      boxShadow: "0 8px 28px rgba(16,62,73,.05)",
    }}>
      {knowledgeHref && (
      <Link
        href={knowledgeHref}
        aria-label={`Прочети повече за ${title} в Знания`}
        title="Прочети повече в Знания"
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          width: 30,
          height: 30,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "2px solid #0d8055",
          background: "#eef8f4",
          color: "#0d8055",
          textDecoration: "none",
          fontSize: 18,
          lineHeight: 1,
          fontWeight: 900,
          boxShadow: "0 3px 10px rgba(13,128,85,.12)",
        }}
      >
        !
      </Link>
      )}

      <h2 style={{
        margin: 0,
        paddingRight: 42,
        color: "#123b46",
        fontSize: 19,
      }}>
        {title}
      </h2>

      {subtitle && (
        <p style={{
          margin: "6px 0 0",
          paddingRight: 34,
          fontSize: 13,
          lineHeight: 1.5,
          color: "#708288",
        }}>
          {subtitle}
        </p>
      )}

      <div style={{ marginTop: 14 }}>
        {children}
      </div>
    </section>
  );
}
function Row({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "minmax(150px,220px) 1fr",
      gap: 12,
      padding: "8px 0",
      borderBottom: "1px solid #edf2f3",
      fontSize: 13,
    }}>
      <strong style={{ color: "#38535b" }}>
        {label}
      </strong>

      <div style={{ color: "#1f343a" }}>
        {value ?? "—"}
      </div>
    </div>
  );
}

function Status({
  label,
  value,
  tone = "neutral",
  help,
}: {
  label: string;
  value: string;
  tone?: "good" | "bad" | "warn" | "neutral";
  help?: string;
}) {
  const styles = {
    good: { bg: "#eaf7ef", fg: "#177344" },
    bad: { bg: "#fdecec", fg: "#b33434" },
    warn: { bg: "#fff4df", fg: "#9b6814" },
    neutral: { bg: "#edf3f4", fg: "#39555d" },
  };

  const s = styles[tone];

  return (
    <div style={{
      position: "relative",
      background: s.bg,
      borderRadius: 14,
      padding: 14,
    }}>
      <div style={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 8,
      }}>
        <div style={{
          fontSize: 11,
          fontWeight: 800,
          opacity: .7,
          textTransform: "uppercase",
        }}>
          {label}
        </div>

        {help ? (
          <details style={{
            position: "relative",
            flexShrink: 0,
          }}>
            <summary
              aria-label={`Пояснение: ${label}`}
              style={{
                display: "grid",
                placeItems: "center",
                width: 22,
                height: 22,
                borderRadius: "50%",
                background: "rgba(255,255,255,.72)",
                border: "1px solid rgba(31,52,58,.18)",
                color: "#294950",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 900,
                listStyle: "none",
                userSelect: "none",
              }}
            >
              ?
            </summary>

            <div style={{
              position: "absolute",
              zIndex: 30,
              top: 28,
              right: 0,
              width: "min(280px,calc(100vw - 54px))",
              padding: 12,
              borderRadius: 11,
              background: "#fff",
              border: "1px solid #d6e3e6",
              boxShadow:
                "0 10px 30px rgba(16,62,73,.18)",
              color: "#334f56",
              fontSize: 12,
              fontWeight: 500,
              lineHeight: 1.55,
              textTransform: "none",
            }}>
              {help}
            </div>
          </details>
        ) : null}
      </div>

      <div style={{
        marginTop: 5,
        fontSize: 17,
        fontWeight: 800,
        color: s.fg,
      }}>
        {value}
      </div>
    </div>
  );
}

export default async function ProPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  let params = await searchParams;

  /* SONDI_PUBLIC_MINERAL_ACCESS_V1 */

  let publicMineralProfile:
    ReturnType<typeof getMineralWaterProfile> = null;

  if (
    params.analysis === "mineral" &&
    typeof params.mineral_id === "string" &&
    params.mineral_id.trim()
  ) {
    try {
      const publicMinerals = JSON.parse(
        fs.readFileSync(
          path.join(
            process.cwd(),
            "public/geology-map/data/mineral_water_free.geojson"
          ),
          "utf8"
        )
      );

      const requestedId = params.mineral_id.trim();

      const matches = publicMinerals.features.filter(
        (feature: any) =>
          feature?.properties?.mineral_id === requestedId ||
          feature?.properties?.previous_mineral_id === requestedId
      );

      const facility =
        matches.length === 1 ? matches[0] : null;

      const coords = facility?.geometry?.coordinates;

      const canonicalId =
        facility?.properties?.mineral_id;

      if (
        typeof canonicalId === "string" &&
        canonicalId.length > 0 &&
        Array.isArray(coords) &&
        Number.isFinite(coords[0]) &&
        Number.isFinite(coords[1]) &&
        Math.abs(coords[0]) <= 180 &&
        Math.abs(coords[1]) <= 90
      ) {
        publicMineralProfile =
          getMineralWaterProfile(canonicalId);

        if (publicMineralProfile) {
          params = {
            analysis: "mineral",
            mineral_id: canonicalId,
            lat: String(coords[1]),
            lng: String(coords[0])
          };
        }
      }
    } catch (error) {
      publicMineralProfile = null;

      console.error(
        "Public mineral facility validation failed",
        error
      );
    }
  }

  const isPublicMineralAccess =
    publicMineralProfile !== null;

  /* SONDI_PUBLIC_MINERAL_ACCESS_END */

  const mineralId =
    params.mineral_id?.trim() || "";

  const isMineralAnalysis =
    params.analysis === "mineral" &&
    Boolean(mineralId);

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const analysisId =
    params.analysis_id?.trim() || "";

  let hasExpertAccess = false;
  let isAdmin = false;

  if (user) {
    const { data: adminRow } =
      await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminRow) {
      isAdmin = true;
      hasExpertAccess = true;
    } else if (analysisId) {
      const { data: analysisRow } =
        await supabase
          .from("expert_analyses")
          .select("id, latitude, longitude, primary_gwb, query_params")
          .eq("id", analysisId)
          .eq("user_id", user.id)
          .maybeSingle();

      if (analysisRow) {
        const requestedLat = Number(params.lat);
        const requestedLng = Number(
          params.lng ?? params.lon
        );

        const savedLat = Number(
          analysisRow.latitude
        );
        const savedLng = Number(
          analysisRow.longitude
        );

        const coordinatesMatch =
          Number.isFinite(requestedLat) &&
          Number.isFinite(requestedLng) &&
          Number.isFinite(savedLat) &&
          Number.isFinite(savedLng) &&
          requestedLat.toFixed(6) ===
            savedLat.toFixed(6) &&
          requestedLng.toFixed(6) ===
            savedLng.toFixed(6);

        const savedQueryParams =
          analysisRow.query_params &&
          typeof analysisRow.query_params === "object" &&
          !Array.isArray(analysisRow.query_params)
            ? analysisRow.query_params as Record<string, unknown>
            : {};

        const savedGwb =
          typeof savedQueryParams.gwb === "string"
            ? savedQueryParams.gwb
            : analysisRow.primary_gwb || "";

        const savedGwbs =
          typeof savedQueryParams.gwbs === "string"
            ? savedQueryParams.gwbs
            : "";

        const gwbMatches =
          (params.gwb || "") === savedGwb;

        const gwbsMatch =
          (params.gwbs || "") === savedGwbs;

        if (
          coordinatesMatch &&
          gwbMatches &&
          gwbsMatch
        ) {
          hasExpertAccess = true;
        }
      }
    }
  }

  if (!hasExpertAccess && !isPublicMineralAccess) {
    const accessParams =
      new URLSearchParams();

    if (params.lat) {
      accessParams.set("lat", params.lat);
    }

    if (params.lng || params.lon) {
      accessParams.set(
        "lng",
        params.lng || params.lon || ""
      );
    }

    if (params.gwb) {
      accessParams.set("gwb", params.gwb);
    }

    if (params.gwbs) {
      accessParams.set("gwbs", params.gwbs);
    }

    if (params.mineral_id) {
      accessParams.set("mineral_id", params.mineral_id);
    }

    if (params.analysis) {
      accessParams.set("analysis", params.analysis);
    }

    const query = accessParams.toString();

    redirect(
      query
        ? `/expert-access?${query}`
        : "/expert-access"
    );
  }

  const lat = params.lat ?? null;
  const lng =
    params.lng ??
    params.lon ??
    null;

  const explicitGwb =
    params.gwb?.trim().toUpperCase() || "";

  const hasValidCoordinates =
    lat != null &&
    lng != null &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng));

  const resolvedGroundwaterBodies =
    hasValidCoordinates
      ? resolveGroundwaterBodiesAtPoint(
          Number(lat),
          Number(lng)
        )
      : [];

  const spatialGwbCodes = new Set(
    resolvedGroundwaterBodies.map(
      (item) => item.code
    )
  );

  const validatedExplicitGwb =
    explicitGwb &&
    (
      !hasValidCoordinates ||
      spatialGwbCodes.has(explicitGwb)
    )
      ? explicitGwb
      : "";

  const gwb =
    validatedExplicitGwb ||
    resolvedGroundwaterBodies[0]?.code ||
    "";

  const gwbsFromParams =
    String(params.gwbs || "")
      .split(",")
      .map((code) =>
        code.trim().toUpperCase()
      )
      .filter(Boolean)
      .filter(
        (code) =>
          !hasValidCoordinates ||
          spatialGwbCodes.has(code)
      );

  const resolvedAdditionalGwbs =
    resolvedGroundwaterBodies
      .map((item) => item.code)
      .filter((code) => code !== gwb);

  const groundwaterCodes = Array.from(
    new Set([
      gwb,
      ...gwbsFromParams,
      ...resolvedAdditionalGwbs,
    ].filter(Boolean))
  );

  const spatial =
    getSpatialProfile(lat, lng);

  const faultSpatial =
    getFaultSpatialProfile(
      lat,
      lng
    );

  const surfaceWaterWetness =
    hasValidCoordinates
      ? await getSurfaceWaterWetnessProfile(
          Number(lat),
          Number(lng)
        )
      : null;

  const mineralWaterProfile =
    publicMineralProfile ??
    (isMineralAnalysis
      ? getMineralWaterProfile(mineralId)
      : null);

  const isMineralAreaAnalysis =
    params.analysis === "mineral-area" &&
    hasValidCoordinates;

  const mineralWaterAreaProfile =
    isMineralAreaAnalysis
      ? getMineralWaterAreaProfile(
          Number(lat),
          Number(lng)
        )
      : null;

  const profile = getGwbProfile(gwb);

  const normalizedGwbCode =
    gwb.toUpperCase();

  const isDanubeGwb =
    normalizedGwbCode.startsWith("BG1G");

  const isBlackSeaGwb =
    normalizedGwbCode.startsWith("BG2G");

  const isEastAegeanGwb =
    normalizedGwbCode.startsWith("BG3G");

  const isWesternAegeanGwb =
    normalizedGwbCode.startsWith("BG4G");


  const groundwaterProfiles =
    groundwaterCodes.map(
      (code) => getGwbProfile(code)
    );

  const additionalGroundwaterProfiles =
    groundwaterProfiles.filter(
      (item) =>
        item.gwbCode.toUpperCase() !==
        gwb.toUpperCase()
    );

  const activeBasinPrefix =
    String(normalizedGwbCode || "")
      .toUpperCase()
      .slice(0, 4);

  const activeGroundwaterAssessments =
    groundwaterProfiles
      .filter(
        (item) =>
          String(item.gwbCode || "")
            .toUpperCase()
            .startsWith(activeBasinPrefix)
      )
      .map((item) => {
        const code =
          String(item.gwbCode || "")
            .toUpperCase();

        const isBg1 =
          code.startsWith("BG1G");

        const isBg2 =
          code.startsWith("BG2G");

        const isBg3 =
          code.startsWith("BG3G");

        const isBg4 =
          code.startsWith("BG4G");

        const danubeS2 =
          item.danubeSection2 ?? null;

        const danubeS4 =
          item.danubeSection4 ?? null;

        const danubeS5 =
          item.danubeSection5 ?? null;

        const blackSeaS4 =
          item.blackSeaSection4 ?? null;

        const eastAegeanS4 =
          item.section4 ?? null;

        const westernS2 =
          item.westernAegeanSection2 ?? null;

        const westernS4 =
          item.westernAegeanSection4 ?? null;

        const westernS5 =
          item.westernAegeanSection5 ?? null;

        const sourceSection =
          isBg1
            ? danubeS4
            : isBg2
              ? blackSeaS4
              : isBg4
                ? westernS4
                : eastAegeanS4;

        const chemicalStatus =
          isBg1
            ? (
                danubeS5
                  ?.environmental_objectives
                  ?.chemical_status ??
                (
                  Array.isArray(
                    danubeS4?.chemical_status
                  )
                    ? (
                        danubeS4
                          ?.chemical_status?.[2] ??
                        null
                      )
                    : (
                        danubeS4
                          ?.chemical_status ??
                        null
                      )
                )
              )
            : sourceSection
                ?.chemical_status ??
              null;

        const quantitativeStatus =
          isBg1
            ? (
                danubeS5
                  ?.environmental_objectives
                  ?.quantitative_status ??
                danubeS4
                  ?.quantitative_status ??
                null
              )
            : isBg2
              ? (
                  blackSeaS4
                    ?.quantitative_status ??
                  blackSeaS4
                    ?.water_balance
                    ?.status ??
                  null
                )
              : isBg3
                ? (
                    eastAegeanS4
                      ?.water_balance
                      ?.quantitative_status ??
                    eastAegeanS4
                      ?.quantitative_status ??
                    null
                  )
                : (
                    westernS4
                      ?.quantitative_status ??
                    null
                  );

        const problemIndicators =
          isBg1
            ? (
                danubeS5
                  ?.environmental_objectives
                  ?.problem_indicators ??
                danubeS5
                  ?.problem_indicators ??
                danubeS4
                  ?.pollutants ??
                null
              )
            : isBg4
              ? (
                  westernS5
                    ?.problem_indicators ??
                  westernS5
                    ?.purb3
                    ?.chemical_deviation_indicators ??
                  westernS4
                    ?.pollutants ??
                  null
                )
              : sourceSection
                  ?.pollutants ??
                null;

        const chemicalRisk =
          isBg1
            ? (
                danubeS2
                  ?.chemical_risk
                  ?.risk_assessment ??
                null
              )
            : isBg3
              ? (
                  eastAegeanS4
                    ?.comparison
                    ?.risk_2022_2027 ??
                  null
                )
              : isBg4
                ? (
                    westernS4
                      ?.chemical_risk ??
                    westernS2
                      ?.chemical_risk
                      ?.purb3_risk ??
                    null
                  )
                : (
                    blackSeaS4
                      ?.chemical_risk ??
                    null
                  );

        const quantitativeRisk =
          isBg1
            ? (
                danubeS2
                  ?.quantitative_risk
                  ?.risk_assessment ??
                null
              )
            : isBg4
              ? (
                  westernS4
                    ?.quantitative_risk ??
                  westernS2
                    ?.quantitative_risk
                    ?.purb3_risk ??
                  null
                )
              : sourceSection
                  ?.quantitative_risk ??
                null;

        const upwardTrendRaw =
          sourceSection
            ?.upward_trend ??
          null;

        const upwardTrend =
          upwardTrendRaw === true
            ? "\u0434\u0430"
            : upwardTrendRaw === false
              ? "\u043d\u0435"
              : upwardTrendRaw;

        const chemicalMonitoring =
          isBg3
            ? (
                Array.isArray(
                  eastAegeanS4
                    ?.drinking_monitoring
                )
                  ? eastAegeanS4
                      .drinking_monitoring
                  : []
              )
            : (
                Array.isArray(
                  sourceSection
                    ?.chemical_monitoring
                )
                  ? sourceSection
                      .chemical_monitoring
                  : []
              );

        const quantitativeMonitoring =
          Array.isArray(
            sourceSection
              ?.quantitative_monitoring
          )
            ? sourceSection
                .quantitative_monitoring
            : [];

        const drinkingMonitoring =
          isBg3
            ? (
                Array.isArray(
                  eastAegeanS4
                    ?.drinking_monitoring
                )
                  ? eastAegeanS4
                      .drinking_monitoring
                  : []
              )
            : isBg2
              ? chemicalMonitoring.filter(
                  (station: any) =>
                    station
                      ?.drinking_water_monitoring === true
                )
              : isBg4
                ? chemicalMonitoring.filter(
                    (station: any) =>
                      station?.point_use === "DW" ||
                      station
                        ?.drinking_water_protection_zone === "X"
                  )
                : chemicalMonitoring.filter(
                    (station: any) =>
                      station
                        ?.drinking_water_monitoring === true ||
                      station?.point_use === "DW" ||
                      station
                        ?.drinking_water_protection_zone === "X"
                  );

        const trendSeries =
          Array.isArray(
            sourceSection
              ?.trend_series
          )
            ? sourceSection
                .trend_series
            : [];

        const rawAssessmentThresholds =
          Array.isArray(
            sourceSection
              ?.thresholds
          )
            ? sourceSection
                .thresholds
            : Array.isArray(
                sourceSection
                  ?.chemistry_thresholds
              )
              ? sourceSection
                  .chemistry_thresholds
              : [];

        const thresholds =
          rawAssessmentThresholds
            .map((threshold: any) => ({
              ...threshold,

              indicator:
                threshold?.indicator ??
                threshold?.parameter ??
                null,

              threshold_value:
                threshold?.threshold_value ??
                threshold?.ps_value ??
                null,

              background_value:
                threshold?.background_value ??
                threshold?.fs_value ??
                null,

              quality_standard:
                threshold?.quality_standard ??
                threshold?.criterion_value ??
                null,
            }))
            .filter((threshold: any) => {
              const hasName =
                String(
                  threshold?.indicator ?? ""
                ).trim().length > 0;

              const hasUnit =
                String(
                  threshold?.unit ?? ""
                ).trim().length > 0;

              const hasAnyValue =
                threshold?.threshold_value != null ||
                threshold?.background_value != null ||
                threshold?.quality_standard != null ||
                threshold?.baseline_value != null ||
                threshold?.baseline_level != null ||
                threshold?.bn_value != null;

              const normalizedName =
                String(
                  threshold?.indicator ?? ""
                )
                  .trim()
                  .toLowerCase();

              const normalizedUnit =
                String(
                  threshold?.unit ?? ""
                )
                  .trim()
                  .toLowerCase();

              const isTableHeader =
                normalizedName ===
                  "\u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b" ||
                normalizedUnit ===
                  "\u0434\u0438\u043c\u0435\u043d\u0441\u0438\u044f";

              return (
                !isTableHeader &&
                hasName &&
                (
                  hasUnit ||
                  hasAnyValue
                )
              );
            });

        const explicitExceedances =
          drinkingMonitoring.flatMap(
            (station: any) =>
              Array.isArray(
                station?.indicators
              )
                ? station.indicators
                    .filter(
                      (indicator: any) =>
                        indicator
                          ?.exceeds_standard === true
                    )
                    .map(
                      (indicator: any) => ({
                        stationCode:
                          station
                            ?.station_code ??
                          station
                            ?.eu_point_code ??
                          null,

                        stationName:
                          station
                            ?.station_name ??
                          null,

                        ...indicator,

                        indicator:
                          indicator
                            ?.indicator ??
                          null,
                      })
                    )
                : []
          );

        const affectedArea =
          sourceSection
            ?.affected_area ??
          null;

        const affectedStationCodes =
          Array.isArray(
            affectedArea
              ?.monitoring_station_codes
          )
            ? affectedArea
                .monitoring_station_codes
            : [];

        const affectedIndicators =
          String(
            affectedArea
              ?.status_deteriorating_indicators ??
            ""
          )
            .split(",")
            .map((value) =>
              value.trim()
            )
            .filter(Boolean);

        const exceedanceStationCount =
          explicitExceedances.length > 0
            ? new Set(
                explicitExceedances
                  .map(
                    (entry: any) =>
                      entry.stationCode
                  )
                  .filter(Boolean)
              ).size
            : affectedStationCodes.length;

        const exceedanceIndicators =
          Array.from(
            new Set([
              ...explicitExceedances
                .map(
                  (entry: any) =>
                    String(
                      entry.indicator || ""
                    ).trim()
                )
                .filter(Boolean),

              ...affectedIndicators,
            ])
          );

        return {
          code: item.gwbCode,

          name:
            item.identity?.nameBg ??
            sourceSection?.name ??
            item.gwbCode,

          chemicalStatus,
          quantitativeStatus,
          problemIndicators,
          chemicalRisk,
          quantitativeRisk,
          upwardTrend,

          chemicalMonitoring,
          quantitativeMonitoring,
          drinkingMonitoring,
          trendSeries,
          thresholds,

          exceedances:
            explicitExceedances,

          exceedanceStationCount,
          exceedanceIndicators,
        };
      });

  const knownChemicalStatuses =
    activeGroundwaterAssessments
      .map((item) =>
        String(
          item.chemicalStatus || ""
        )
          .trim()
          .toLowerCase()
      )
      .filter(Boolean);

  const hasGoodChemicalStatus =
    knownChemicalStatuses.includes(
      "\u0434\u043e\u0431\u0440\u043e"
    );

  const hasBadChemicalStatus =
    knownChemicalStatuses.includes(
      "\u043b\u043e\u0448\u043e"
    );

  const hasMissingChemicalStatus =
    knownChemicalStatuses.length <
    activeGroundwaterAssessments.length;

  const aggregateChemicalStatus =
    hasGoodChemicalStatus &&
    hasBadChemicalStatus
      ? "\u0421\u043c\u0435\u0441\u0435\u043d\u043e"

      : hasMissingChemicalStatus
        ? "\u041d\u0435\u043f\u044a\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"

        : knownChemicalStatuses.length > 0 &&
          knownChemicalStatuses.every(
            (value) =>
              value ===
              "\u043b\u043e\u0448\u043e"
          )
          ? "\u041b\u043e\u0448\u043e"

          : knownChemicalStatuses.length > 0 &&
            knownChemicalStatuses.every(
              (value) =>
                value ===
                "\u0434\u043e\u0431\u0440\u043e"
            )
            ? "\u0414\u043e\u0431\u0440\u043e"

            : null;

  const danubeSection1 =
    isDanubeGwb
      ? profile.danubeSection1
      : undefined;

  const danubeSection2 =
    isDanubeGwb
      ? profile.danubeSection2
      : undefined;

  const danubeSection3 =
    isDanubeGwb
      ? profile.danubeSection3
      : undefined;

  const danubeSection4 =
    isDanubeGwb
      ? profile.danubeSection4
      : undefined;

  const danubeSection5 =
    isDanubeGwb
      ? profile.danubeSection5
      : undefined;

  const danubeSection7 =
    isDanubeGwb
      ? profile.danubeSection7
      : undefined;

  const danubeCurrentRegisters =
    isDanubeGwb
      ? profile.danubeCurrentRegisters ?? null
      : null;

  const danubeClimate =
    isDanubeGwb
      ? profile.danubeClimate ?? null
      : null;

  const blackSeaSection1 =
    profile.blackSeaSection1;

  const blackSeaSection2 =
    profile.blackSeaSection2;

  const blackSeaSection3 =
    profile.blackSeaSection3;

  const blackSeaSection4 =
    profile.blackSeaSection4;

  const blackSeaSection5 =
    profile.blackSeaSection5;

  const blackSeaSection7 =
    profile.blackSeaSection7;

  const blackSeaCurrentRegisters =
    profile.blackSeaCurrentRegisters ?? null;

  const blackSeaAdditionalRegisters =
    profile.blackSeaAdditionalRegisters ?? null;

  const westernAegeanSection1 =
    isWesternAegeanGwb
      ? profile.westernAegeanSection1
      : undefined;

  const westernAegeanSection2 =
    isWesternAegeanGwb
      ? profile.westernAegeanSection2
      : undefined;

  const westernAegeanSection3 =
    isWesternAegeanGwb
      ? profile.westernAegeanSection3
      : undefined;

  const westernAegeanSection4 =
    isWesternAegeanGwb
      ? profile.westernAegeanSection4
      : undefined;

  const westernAegeanSection5 =
    isWesternAegeanGwb
      ? profile.westernAegeanSection5
      : undefined;

  const westernAegeanSection7 =
    isWesternAegeanGwb
      ? profile.westernAegeanSection7
      : undefined;

  const westernAegeanCurrentRegisters =
    isWesternAegeanGwb
      ? profile.westernAegeanCurrentRegisters ?? null
      : null;

  const westernAegeanAdditionalRegisters =
    isWesternAegeanGwb
      ? profile.westernAegeanAdditionalRegisters ?? null
      : null;

  const activeAdditionalRegisters =
    isWesternAegeanGwb
      ? westernAegeanAdditionalRegisters
      : isBlackSeaGwb
        ? blackSeaAdditionalRegisters
        : null;


  const officialHydrogeologicalInvestigations: any[] =
    Array.isArray(
      activeAdditionalRegisters
        ?.hydrogeological_investigations
    )
      ? activeAdditionalRegisters
          .hydrogeological_investigations
      : [];

  const officialInvestigationDepths =
    officialHydrogeologicalInvestigations
      .map(
        (item: any) =>
          item?.project_depth_m ??
          item?.survey_depth_m_raw ??
          item?.survey_depth_m
      )
      .filter(
        (value: any) =>
          value !== null &&
          value !== undefined &&
          Number.isFinite(Number(value)) &&
          Number(value) > 0
      )
      .map((value: any) => Number(value));

  const blackSeaRegisterResource =
    blackSeaCurrentRegisters?.current_resource ?? null;

  const blackSeaOrdinaryPermits =
    blackSeaCurrentRegisters?.ordinary_groundwater_permits ?? null;

  const blackSeaMineralPermits =
    blackSeaCurrentRegisters?.mineral_water_permits ?? null;

  const blackSeaRegisterPeriod =
    blackSeaRegisterResource?.month_label_bg &&
    blackSeaRegisterResource?.year
      ? (
          String(blackSeaRegisterResource.month_label_bg) +
          " " +
          String(blackSeaRegisterResource.year)
        )
      : null;

  const blackSeaChemicalMonitoring: any[] =
    Array.isArray(
      blackSeaSection4?.chemical_monitoring
    )
      ? blackSeaSection4.chemical_monitoring
      : [];

  const blackSeaQuantitativeMonitoring: any[] =
    Array.isArray(
      blackSeaSection4?.quantitative_monitoring
    )
      ? blackSeaSection4.quantitative_monitoring
      : [];

  const blackSeaAffectedArea =
    blackSeaSection4?.affected_area ?? null;

  const blackSeaAffectedStationCodes: string[] =
    Array.isArray(
      blackSeaAffectedArea?.monitoring_station_codes
    )
      ? blackSeaAffectedArea.monitoring_station_codes
      : [];

  const blackSeaDrinkingAssessment =
    blackSeaSection4?.drinking_water_protection ?? null;

  const blackSeaSurfaceWaterLinks: any[] =
    Array.isArray(
      blackSeaSection4?.surface_water_links
    )
      ? blackSeaSection4.surface_water_links
      : [];

  const blackSeaDrinkingProtection =
    blackSeaSection3?.drinking_water_protection ?? null;

  const blackSeaNitrateVulnerability =
    blackSeaSection3?.nitrate_vulnerability ?? null;

  const blackSeaIsNitrateVulnerable =
    blackSeaNitrateVulnerability
      ?.is_currently_vulnerable === true;

  const blackSeaWasNitrateVulnerable2019 =
    blackSeaNitrateVulnerability
      ?.was_vulnerable_2019 === true;

  const blackSeaIsDrinkingProtectionZone =
    blackSeaDrinkingProtection
      ?.is_designated === true;

  const blackSeaSection2Chemical =
    blackSeaSection2?.chemical_risk ?? null;

  const blackSeaSection2Quantitative =
    blackSeaSection2?.quantitative_risk ?? null;

  const blackSeaSection2Vulnerability =
    blackSeaSection2?.vulnerability ?? null;

  const blackSeaPollutionSources: any[] =
    Array.isArray(
      blackSeaSection2?.pollution_sources
    )
      ? blackSeaSection2.pollution_sources
      : [];

  const blackSeaPointSourceCount =
    Number(
      blackSeaSection2?.point_source_count ?? 0
    );

  const blackSeaDiffuseSourceCount =
    Number(
      blackSeaSection2?.diffuse_source_count ?? 0
    );

  const blackSeaMarineIntrusion =
    blackSeaSection2
      ?.marine_intrusion
      ?.mentioned_in_official_pressure_assessment === true;

  const blackSeaChemicalRiskLabel =
    blackSeaSection2Chemical?.at_risk === true
      ? "в риск"
      : blackSeaSection2Chemical?.at_risk === false
        ? "не в риск"
        : null;

  const blackSeaQuantitativeRiskLabel =
    blackSeaSection2Quantitative?.at_risk === true
      ? "в риск"
      : blackSeaSection2Quantitative?.at_risk === false
        ? "не в риск"
        : null;

  const blackSeaDetailed =
    blackSeaSection1?.detailed;

  const blackSeaInitial =
    blackSeaSection1?.initial;

  const blackSeaGis =
    blackSeaSection1?.gis;

  const blackSeaLevelMonitoring: any[] =
    Array.isArray(blackSeaSection1?.monitoring)
      ? blackSeaSection1.monitoring
      : [];

  const blackSeaCurrentResources =
    blackSeaDetailed?.resources ?? null;

  const blackSeaRegionalGeology =
    blackSeaGis?.regionalGeology;

  const westernAegeanDetailed =
    westernAegeanSection1?.detailed ?? null;

  const westernAegeanInitial =
    westernAegeanSection1?.initial ?? null;

  const westernAegeanGeology =
    westernAegeanDetailed
      ? {
          ...profile.geology,

          aquifer_type_name:
            westernAegeanDetailed.aquifer_type ??
            profile.geology?.aquifer_type_name,

          water_type:
            westernAegeanSection1
              ?.typology
              ?.groundwater_body_type ??
            profile.geology?.water_type,

          hydrogeological_horizon:
            westernAegeanSection1
              ?.typology
              ?.vertical_horizon ??
            profile.geology
              ?.hydrogeological_horizon,

          aquifer_pressure_type:
            westernAegeanDetailed
              .pressure_condition ??
            profile.geology
              ?.aquifer_pressure_type,

          lithology:
            westernAegeanDetailed.lithology ??
            profile.geology?.lithology,

          stratigraphy:
            westernAegeanDetailed.stratigraphy,

          tectonics:
            westernAegeanDetailed.tectonics,

          aquifer_thickness_m:
            westernAegeanDetailed
              .aquifer_thickness_m,

          hydraulic_conductivity_m_day:
            westernAegeanDetailed
              .hydraulic_conductivity_m_day,

          transmissivity_m2_day:
            westernAegeanDetailed
              .transmissivity_m2_day,

          filtration_properties:
            westernAegeanDetailed
              .filtration_properties,

          porosity_percent:
            westernAegeanDetailed
              .porosity_percent,

          delineation_criteria:
            westernAegeanInitial
              ?.delineation_criteria,

          flow_characteristics:
            westernAegeanInitial
              ?.flow_characteristics,

          total_area_km2:
            westernAegeanInitial
              ?.total_area_km2,

          source:
            "BDZBR PURB3 Section 1",

          is_detailed_point_geology: false,
        }
      : profile.geology;

  const danubeDetailed =
    danubeSection1?.detailed ?? null;

  const danubeInitial =
    danubeSection1?.initial ?? null;

  const danubeTypology =
    danubeSection1?.typology ?? null;

  const danubeGeology =
    isDanubeGwb && danubeSection1
      ? {
          ...profile.geology,

          aquifer_type_name:
            danubeDetailed?.aquifer_type ??
            danubeTypology?.groundwater_body_type ??
            profile.geology?.aquifer_type_name,

          water_type:
            danubeTypology?.groundwater_body_type ??
            profile.geology?.water_type,

          collector_type:
            danubeTypology?.collector_type ??
            danubeDetailed?.collector_type ??
            profile.geology?.collector_type,

          hydrogeological_horizon:
            danubeTypology?.vertical_horizon ??
            danubeInitial?.vertical_horizon ??
            profile.geology?.hydrogeological_horizon,

          aquifer_pressure_type:
            danubeDetailed?.pressure_condition ??
            danubeInitial?.pressure_condition ??
            profile.geology?.aquifer_pressure_type,

          lithology:
            danubeDetailed?.lithology ??
            danubeInitial?.covering_geology_recharge_zone ??
            profile.geology?.lithology,

          stratigraphy:
            danubeDetailed?.stratigraphy,

          aquifer_thickness_m:
            danubeDetailed?.average_aquifer_thickness_m,

          hydraulic_conductivity_m_day:
            danubeDetailed?.hydraulic_conductivity_m_day,

          transmissivity_m2_day:
            danubeDetailed?.transmissivity_m2_day,

          porosity_percent:
            danubeDetailed?.porosity_percent,

          total_area_km2:
            danubeInitial?.total_area_km2 ??
            danubeSection1?.official?.total_area_km2,

          river_basin:
            danubeInitial?.main_river_basins ??
            danubeSection1?.official?.river_basins,

          location:
            danubeInitial?.location_and_boundaries,

          source:
            "BDDR PURB3 Section 1",

          is_detailed_point_geology: false,
        }
      : profile.geology;

  const geology =
    isDanubeGwb
      ? danubeGeology
      : isWesternAegeanGwb
      ? westernAegeanGeology
      : isBlackSeaGwb &&
        blackSeaRegionalGeology
        ? {
            ...profile.geology,

            aquifer_type_name:
              blackSeaRegionalGeology
                .aquifer_environment ||
              profile.geology
                ?.aquifer_type_name,

            water_type:
              blackSeaRegionalGeology
                .aquifer_environment
                ? `${blackSeaRegionalGeology.aquifer_environment} \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438`
                : profile.geology
                    ?.water_type,

            hydrogeological_horizon:
              blackSeaRegionalGeology
                .hydrogeological_horizons ||
              profile.geology
                ?.hydrogeological_horizon,

            lithology:
              blackSeaRegionalGeology
                .geological_age_label
                ? `\u0420\u0435\u0433\u0438\u043e\u043d\u0430\u043b\u043d\u0430 \u0433\u0435\u043e\u043b\u043e\u0436\u043a\u0430 \u0432\u044a\u0437\u0440\u0430\u0441\u0442: ${blackSeaRegionalGeology.geological_age_label}`
                : profile.geology?.lithology,

            regional_geological_age:
              blackSeaRegionalGeology
                .geological_age_label,

            regional_explanation:
              blackSeaRegionalGeology
                .regional_explanation,

            is_detailed_point_geology: false,
          }
        : profile.geology;

  const geologyAvailable =
    Boolean(geology);

  const geologyAquiferType =
    geology?.aquifer_type_name ??
    "Няма налични данни";

  const geologyWaterType =
    geology?.water_type ??
    geology?.collector_type ??
    null;

  const geologyHorizon =
    geology?.hydrogeological_horizon ??
    null;

  const geologyPressureType =
    geology?.aquifer_pressure_type ??
    null;

  const geologyLithology =
    geology?.lithology ??
    null;

  const geologyAquiferThickness = (() => {
    const value = geology?.aquifer_thickness_m;

    if (value == null) {
      return null;
    }

    const text = String(value).trim();

    if (
      !text ||
      /^\d{4}-\d{2}-\d{2}(?:[ T].*)?$/.test(text)
    ) {
      return null;
    }

    return value;
  })();

  const geologySummary =
    geologyAvailable
      ? (
          geology?.water_type &&
          geology?.hydrogeological_horizon
            ? `Водното тяло е свързано с ${String(geology.water_type).toLowerCase()} във водоносен хоризонт ${geology.hydrogeological_horizon}.`
            : geology?.collector_type
              ? `Водното тяло е свързано с ${String(geology.collector_type).toLowerCase()} водоносен колектор.`
              : "За това подземно водно тяло има официална характеристика на водоносния хоризонт и геоложките условия."
        )
      : null;

  const climate =
    isDanubeGwb
      ? danubeClimate?.climate ?? null
      : profile.climate;

  const danubeClimateRcp45 =
    isDanubeGwb &&
    Array.isArray(climate?.rcp45)
      ? climate.rcp45
      : [];

  const danubeClimateRcp85 =
    isDanubeGwb &&
    Array.isArray(climate?.rcp85)
      ? climate.rcp85
      : [];

  const danubeClimateRecharge45 =
    danubeClimateRcp45.length > 0 &&
    Number.isFinite(
      Number(
        danubeClimateRcp45[0]
          ?.recharge_change_fraction
      )
    )
      ? Number(
          danubeClimateRcp45[0]
            .recharge_change_fraction
        ) * 100
      : null;

  const danubeClimateRecharge85 =
    danubeClimateRcp85.length > 0 &&
    Number.isFinite(
      Number(
        danubeClimateRcp85[0]
          ?.recharge_change_fraction
      )
    )
      ? Number(
          danubeClimateRcp85[0]
            .recharge_change_fraction
        ) * 100
      : null;

  const danubeProjectedLevels45 =
    danubeClimateRcp45
      .map(
        (row: any) =>
          Number(
            row?.projected_water_level_elevation_m
          )
      )
      .filter(
        (value: number) =>
          Number.isFinite(value)
      );

  const danubeProjectedLevels85 =
    danubeClimateRcp85
      .map(
        (row: any) =>
          Number(
            row?.projected_water_level_elevation_m
          )
      )
      .filter(
        (value: number) =>
          Number.isFinite(value)
      );

  const danubeProjectedLevel45Min =
    danubeProjectedLevels45.length > 0
      ? Math.min(...danubeProjectedLevels45)
      : null;

  const danubeProjectedLevel45Max =
    danubeProjectedLevels45.length > 0
      ? Math.max(...danubeProjectedLevels45)
      : null;

  const danubeProjectedLevel85Min =
    danubeProjectedLevels85.length > 0
      ? Math.min(...danubeProjectedLevels85)
      : null;

  const danubeProjectedLevel85Max =
    danubeProjectedLevels85.length > 0
      ? Math.max(...danubeProjectedLevels85)
      : null;

  const formatClimatePercent = (
    value: unknown
  ) => {
    const n = Number(value);

    if (!Number.isFinite(n)) {
      return "—";
    }

    return `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;
  };

  const climateLongTerm45 =
    isDanubeGwb
      ? danubeClimateRecharge45
      : Number(
          climate?.rcp45?.["2071_2100"]
        );

  const climateLongTerm85 =
    isDanubeGwb
      ? danubeClimateRecharge85
      : Number(
          climate?.rcp85?.["2071_2100"]
        );

  const climateConclusion =
    isDanubeGwb
      ? (
          danubeClimateRecharge45 != null &&
          danubeClimateRecharge85 != null
            ? (
                danubeClimateRecharge45 > 0 &&
                danubeClimateRecharge85 > 0
                  ? "\u0418 \u0434\u0432\u0430\u0442\u0430 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0438 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u044f \u043f\u043e\u043a\u0430\u0437\u0432\u0430\u0442 \u043f\u043e\u043b\u043e\u0436\u0438\u0442\u0435\u043b\u043d\u0430 \u043f\u0440\u043e\u043c\u044f\u043d\u0430 \u043d\u0430 \u043f\u043e\u0434\u0445\u0440\u0430\u043d\u0432\u0430\u043d\u0435\u0442\u043e. \u0422\u043e\u0432\u0430 \u0435 \u043c\u043e\u0434\u0435\u043b\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0437\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u041f\u0412\u0422, \u0430 \u043d\u0435 \u043f\u0440\u043e\u0433\u043d\u043e\u0437\u0430 \u0437\u0430 \u0434\u0435\u0431\u0438\u0442 \u0432 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430."
                  : danubeClimateRecharge45 < 0 &&
                    danubeClimateRecharge85 < 0
                    ? "\u0418 \u0434\u0432\u0430\u0442\u0430 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0438 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u044f \u043f\u043e\u043a\u0430\u0437\u0432\u0430\u0442 \u043d\u0430\u043c\u0430\u043b\u0435\u043d\u0438\u0435 \u043d\u0430 \u043f\u043e\u0434\u0445\u0440\u0430\u043d\u0432\u0430\u043d\u0435\u0442\u043e."
                    : "\u0414\u0432\u0430\u0442\u0430 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0438 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u044f \u0434\u0430\u0432\u0430\u0442 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u0430 \u043f\u043e\u0441\u043e\u043a\u0430 \u043d\u0430 \u043f\u0440\u043e\u043c\u044f\u043d\u0430\u0442\u0430."
              )
            : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435."
        )
      : (
          typeof climateLongTerm45 === "number" &&
          typeof climateLongTerm85 === "number" &&
          Number.isFinite(climateLongTerm45) &&
          Number.isFinite(climateLongTerm85)
            ? (
                climateLongTerm45 < 0 &&
                climateLongTerm85 < 0
                  ? "\u0418 \u0434\u0432\u0430\u0442\u0430 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u044f \u043f\u043e\u043a\u0430\u0437\u0432\u0430\u0442 \u043d\u0430\u043c\u0430\u043b\u0435\u043d\u0438\u0435 \u043d\u0430 \u043f\u043e\u0434\u0445\u0440\u0430\u043d\u0432\u0430\u043d\u0435\u0442\u043e \u0432 \u0434\u044a\u043b\u0433\u043e\u0441\u0440\u043e\u0447\u0435\u043d \u043f\u043b\u0430\u043d."
                  : climateLongTerm45 > 0 &&
                    climateLongTerm85 > 0
                    ? "\u0418 \u0434\u0432\u0430\u0442\u0430 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u044f \u043f\u043e\u043a\u0430\u0437\u0432\u0430\u0442 \u0443\u0432\u0435\u043b\u0438\u0447\u0435\u043d\u0438\u0435 \u043d\u0430 \u043f\u043e\u0434\u0445\u0440\u0430\u043d\u0432\u0430\u043d\u0435\u0442\u043e \u0432 \u0434\u044a\u043b\u0433\u043e\u0441\u0440\u043e\u0447\u0435\u043d \u043f\u043b\u0430\u043d."
                    : "\u0414\u0432\u0430\u0442\u0430 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u044f \u0434\u0430\u0432\u0430\u0442 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u0430 \u043f\u043e\u0441\u043e\u043a\u0430 \u043d\u0430 \u043f\u0440\u043e\u043c\u044f\u043d\u0430\u0442\u0430 \u0432 \u0434\u044a\u043b\u0433\u043e\u0441\u0440\u043e\u0447\u0435\u043d \u043f\u043b\u0430\u043d."
              )
            : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u0434\u044a\u043b\u0433\u043e\u0441\u0440\u043e\u0447\u043d\u043e \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435."
        );

  const climateUnavailableText =
    isWesternAegeanGwb
      ? "\u0417\u0430 \u0438\u0437\u0431\u0440\u0430\u043d\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e \u0432 \u0438\u0437\u043f\u043e\u043b\u0437\u0432\u0430\u043d\u0438\u0442\u0435 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438 \u043d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0430 \u043e\u0442\u0434\u0435\u043b\u043d\u0430 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0430 \u043f\u0440\u043e\u0433\u043d\u043e\u0437\u0430. \u0422\u0435\u043a\u0443\u0449\u0438\u044f\u0442 \u0440\u0435\u0441\u0443\u0440\u0441 \u0438 \u0432\u043e\u0434\u043d\u0438\u044f\u0442 \u0431\u0430\u043b\u0430\u043d\u0441 \u043d\u0435 \u0441\u0435 \u0438\u0437\u043f\u043e\u043b\u0437\u0432\u0430\u0442 \u043a\u0430\u0442\u043e \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0430 \u043f\u0440\u043e\u0433\u043d\u043e\u0437\u0430."
      : "\u041d\u044f\u043c\u0430 \u043d\u0430\u043b\u0438\u0447\u043d\u0430 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0430 \u043f\u0440\u043e\u0433\u043d\u043e\u0437\u0430 \u0437\u0430 \u0438\u0437\u0431\u0440\u0430\u043d\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e.";

  const significant =
    profile.significantPressure;

  const abstraction =
    profile.abstraction;

  const quantitative =
    profile.quantitativeRisk;

  const integrated =
    profile.integratedRisk;

  const danubeSection4ChemicalStatus =
    Array.isArray(
      danubeSection4?.chemical_status
    )
      ? (
          danubeSection4
            .chemical_status[2] ?? null
        )
      : (
          danubeSection4
            ?.chemical_status ?? null
        );

  const danubeChemicalStatus =
    danubeSection5
      ?.environmental_objectives
      ?.chemical_status ??
    danubeSection4ChemicalStatus ??
    null;

  const danubeQuantitativeStatus =
    danubeSection5
      ?.environmental_objectives
      ?.quantitative_status ?? null;

  const normalizedDanubeSection4 =
    danubeSection4
      ? {
          ...danubeSection4,

          chemical_status:
            danubeChemicalStatus,

          quantitative_status:
            danubeQuantitativeStatus,

          chemical_risk:
            danubeSection2
              ?.chemical_risk
              ?.risk_assessment ?? null,

          quantitative_risk:
            danubeSection2
              ?.quantitative_risk
              ?.risk_assessment ?? null,

          thresholds:
            Array.isArray(
              danubeSection4?.chemistry_thresholds
            )
              ? danubeSection4.chemistry_thresholds
              : [],

          trend_series: [],
        }
      : undefined;

  const normalizedWesternAegeanSection4 =
    westernAegeanSection4
      ? {
          ...westernAegeanSection4,

          comparison: {
            risk_2022_2027:
              westernAegeanSection4
                .chemical_risk,

            status_2022_2027:
              westernAegeanSection4
                .overall_status_purb3,

            status_2016_2021:
              westernAegeanSection4
                .overall_status_purb2,
          },

          water_balance:
            westernAegeanSection4
              .water_balance
              ? {
                  ...westernAegeanSection4
                    .water_balance,

                  available_resource_l_s:
                    westernAegeanSection4
                      .water_balance
                      .available_resource_lps,

                  permitted_abstraction_l_s:
                    westernAegeanSection4
                      .water_balance
                      .permitted_total_lps,

                  total_abstraction_l_s:
                    westernAegeanSection4
                      .water_balance
                      .permitted_total_lps,

                  free_resource_l_s:
                    westernAegeanSection4
                      .water_balance
                      .free_water_lps,

                  exploitation_index:
                    westernAegeanSection4
                      .water_balance
                      .derived_load_percent != null
                      ? Number(
                          westernAegeanSection4
                            .water_balance
                            .derived_load_percent
                        ) / 100
                      : undefined,

                  quantitative_status:
                    westernAegeanSection4
                      .quantitative_status,
                }
              : undefined,

          tests:
            westernAegeanSection4
              .chemical_tests,

          upward_trend:
            westernAegeanSection4
              .upward_trend === true
              ? "\u0434\u0430"
              : westernAegeanSection4
                  .upward_trend === false
                ? "\u043d\u0435"
                : null,

          drinking_monitoring:
            Array.isArray(
              westernAegeanSection4
                .chemical_monitoring
            )
              ? westernAegeanSection4
                  .chemical_monitoring
                  .filter(
                    (station: any) =>
                      station?.point_use === "DW" ||
                      station
                        ?.drinking_water_protection_zone === "X"
                  )
              : [],

          trend_series:
            Array.isArray(
              westernAegeanSection4
                .trend_series
            )
              ? westernAegeanSection4
                  .trend_series
              : [],
        }
      : undefined;

  const normalizedBlackSeaSection4 =
    blackSeaSection4
      ? {
          ...blackSeaSection4,

          comparison: {
            risk_2022_2027:
              blackSeaSection4.chemical_risk,

            status_2022_2027:
              blackSeaSection4
                .overall_status_purb3,

            status_2016_2021:
              blackSeaSection4
                .overall_status_purb2,
          },

          water_balance:
            blackSeaSection4.water_balance
              ? {
                  ...blackSeaSection4
                    .water_balance,

                  quantitative_status:
                    blackSeaSection4
                      .quantitative_status ??
                    blackSeaSection4
                      .water_balance
                      .status,
                }
              : undefined,

          tests:
            blackSeaSection4
              .chemical_tests,

          upward_trend:
            blackSeaSection4
              .upward_trend === true
              ? "\u0434\u0430"
              : blackSeaSection4
                  .upward_trend === false
                ? "\u043d\u0435"
                : null,

          drinking_monitoring:
            blackSeaChemicalMonitoring.filter(
              (station: any) =>
                station
                  ?.drinking_water_monitoring === true
            ),

          trend_series: [],
        }
      : undefined;

  const section4 =
    isDanubeGwb
      ? normalizedDanubeSection4
      : isWesternAegeanGwb
        ? normalizedWesternAegeanSection4
        : isBlackSeaGwb
          ? normalizedBlackSeaSection4
          : profile.section4;

  const section5 =
    isDanubeGwb
      ? danubeSection5
      : isWesternAegeanGwb
        ? westernAegeanSection5
        : isBlackSeaGwb
          ? blackSeaSection5
          : profile.section5;

  const section7 =
    isDanubeGwb
      ? danubeSection7
      : isWesternAegeanGwb
        ? westernAegeanSection7
        : isBlackSeaGwb
          ? blackSeaSection7
          : profile.section7;

  const section7Measures: any[] =
    Array.isArray(section7?.measures)
      ? section7.measures
      : [];

  const section7MeasureCount =
    section7Measures.length;

  const section7Categories: string[] =
    section7?.category_counts
      ? Object.keys(section7.category_counts)
      : [];

  const section7Summary =
    !section7
      ? "Официалната програма от мерки за това водно тяло все още не е обработена."
      : section7MeasureCount > 0
      ? `За това подземно водно тяло са предвидени ${section7MeasureCount} конкретни мерки за опазване и подобряване на състоянието му.`
      : "За това подземно водно тяло няма отделно посочени индивидуални мерки. Това не означава, че за района не се прилагат общи басейнови мерки.";

  const danubeEnvironmentalObjectives =
    isDanubeGwb
      ? section5?.environmental_objectives ?? null
      : null;

  const danubePlannedException =
    isDanubeGwb
      ? section5?.planned_exception ?? null
      : null;

  const danubeDrinkingObjectives =
    isDanubeGwb
      ? section5?.drinking_water_protection_objectives ?? null
      : null;

  const danubeObjective2027 =
    danubeEnvironmentalObjectives?.objective_2027 ?? null;

  const danubeObjectiveAfter2027 =
    danubeEnvironmentalObjectives?.objective_after_2027 ?? null;

  const danubeObjectiveAssessment =
    danubeEnvironmentalObjectives
      ?.assessment_of_goal_achievement ?? null;

  const danubeProblemIndicator =
    danubeEnvironmentalObjectives
      ?.parameter_exceeding_standard ?? null;

  const danubeExceptionBasis =
    danubePlannedException?.exception_basis ?? null;

  const danubeExceptionJustification =
    danubePlannedException?.justification ?? null;

  const danubeHasPlannedException =
    danubePlannedException?.has_planned_exception === true;

  const section5GoalCategory =
    isDanubeGwb
      ? (
          danubeHasPlannedException
            ? "exception_until_2027"
            : (
                String(
                  danubeEnvironmentalObjectives
                    ?.quantitative_status ?? ""
                ).toLowerCase() ===
                  "\u0434\u043e\u0431\u0440\u043e" &&
                String(
                  danubeEnvironmentalObjectives
                    ?.chemical_status ?? ""
                ).toLowerCase() ===
                  "\u0434\u043e\u0431\u0440\u043e"
                  ? "maintain_good_status"
                  : "restore_good_status"
              )
        )
      : (isWesternAegeanGwb
      ? (
          String(section5?.quantitative_status).toLowerCase() ===
            "\u0434\u043e\u0431\u0440\u043e" &&
          String(section5?.chemical_status).toLowerCase() ===
            "\u0434\u043e\u0431\u0440\u043e"
            ? "maintain_good_status"
            : String(section5?.goal_category ?? "")
        )
      : String(section5?.goal_category ?? ""));

  const section5GoalTone =
    section5GoalCategory === "goal_achieved" ||
    section5GoalCategory === "maintain_good_status"
      ? "good"
      : section5GoalCategory === "extended_after_2027" ||
        section5GoalCategory === "less_strict_goal" ||
        section5GoalCategory === "restore_good_status" ||
        section5GoalCategory === "exception_until_2027"
        ? "warn"
        : "neutral";

  const section5GoalTitle =
    isDanubeGwb
      ? (
          danubeHasPlannedException
            ? "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u0446\u0435\u043b \u0441 \u0438\u0437\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435 \u0434\u043e 2027 \u0433."
            : "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u0435\u043a\u043e\u043b\u043e\u0433\u0438\u0447\u043d\u0438 \u0446\u0435\u043b\u0438 \u0434\u043e 2027 \u0433."
        )
      : (isWesternAegeanGwb
      ? (
          section5?.objectives?.quantitative ||
          section5?.objectives?.chemical ||
          "\u041d\u044f\u043c\u0430 \u043d\u0430\u043b\u0438\u0447\u043d\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u0446\u0435\u043b"
        )
      : section5?.goal_label_bg ??
        "\u041d\u044f\u043c\u0430 \u043d\u0430\u043b\u0438\u0447\u043d\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u0446\u0435\u043b");

  const section5ProblemIndicators =
    isDanubeGwb
      ? (
          danubeProblemIndicator ??
          "\u041d\u044f\u043c\u0430 \u043f\u043e\u0441\u043e\u0447\u0435\u043d\u0438"
        )
      : (isWesternAegeanGwb
      ? (
          section5?.problem_indicators ??
          section5?.purb3?.chemical_deviation_indicators ??
          "\u041d\u044f\u043c\u0430 \u043f\u043e\u0441\u043e\u0447\u0435\u043d\u0438"
        )
      : section5?.purb3?.parameters_outside_standard ??
        "\u041d\u044f\u043c\u0430 \u043f\u043e\u0441\u043e\u0447\u0435\u043d\u0438");

  const section5GoalSummary =
    isDanubeGwb
      ? (
          [
            danubeObjective2027
              ? `\u0426\u0435\u043b\u0438 \u0434\u043e 2027 \u0433.: ${danubeObjective2027}`
              : null,

            danubeProblemIndicator
              ? `\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b \u0441 \u043e\u0442\u043a\u043b\u043e\u043d\u0435\u043d\u0438\u0435: ${danubeProblemIndicator}.`
              : null,

            danubeExceptionBasis
              ? `\u041e\u0441\u043d\u043e\u0432\u0430\u043d\u0438\u0435 \u0437\u0430 \u0438\u0437\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435\u0442\u043e: ${danubeExceptionBasis}`
              : null,
          ]
            .filter(Boolean)
            .join(" ")
        ) ||
        "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u0435\u043a\u043e\u043b\u043e\u0433\u0438\u0447\u043d\u0430 \u0446\u0435\u043b."
      : (isWesternAegeanGwb
      ? (
          section5GoalCategory ===
            "maintain_good_status"
            ? "\u0425\u0438\u043c\u0438\u0447\u043d\u043e\u0442\u043e \u0438 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u043e\u0442\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0441\u0430 \u043e\u0446\u0435\u043d\u0435\u043d\u0438 \u043a\u0430\u0442\u043e \u0434\u043e\u0431\u0440\u0438. \u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u0446\u0435\u043b \u0435 \u0437\u0430\u043f\u0430\u0437\u0432\u0430\u043d\u0435, \u043f\u043e\u0434\u0434\u044a\u0440\u0436\u0430\u043d\u0435 \u0438 \u043d\u0435\u0434\u043e\u043f\u0443\u0441\u043a\u0430\u043d\u0435 \u043d\u0430 \u0432\u043b\u043e\u0448\u0430\u0432\u0430\u043d\u0435. \u0421\u0440\u043e\u043a\u044a\u0442 \u0432 \u041f\u0423\u0420\u0411 \u0435 2027 \u0433."
            : "\u0417\u0430 \u0442\u043e\u0432\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e \u0438\u043c\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u0435\u043d\u0438 \u0446\u0435\u043b\u0438 \u0438 \u0441\u0440\u043e\u043a\u043e\u0432\u0435 \u0432 \u041f\u0423\u0420\u0411."
        )
      : section5GoalCategory === "goal_achieved"
        ? "\u0426\u0435\u043b\u0442\u0430 \u043e\u0442 \u043f\u0440\u0435\u0434\u0445\u043e\u0434\u043d\u0438\u044f \u043f\u043b\u0430\u043d \u0435 \u043f\u043e\u0441\u0442\u0438\u0433\u043d\u0430\u0442\u0430. \u0422\u0435\u043a\u0443\u0449\u0430\u0442\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u0446\u0435\u043b \u0435 \u0437\u0430\u043f\u0430\u0437\u0432\u0430\u043d\u0435 \u043d\u0430 \u0434\u043e\u0431\u0440\u043e\u0442\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435."
        : section5GoalCategory === "less_strict_goal"
          ? `\u041e\u043f\u0440\u0435\u0434\u0435\u043b\u0435\u043d\u0430 \u0435 \u043f\u043e-\u043c\u0430\u043b\u043a\u043e \u0441\u0442\u0440\u043e\u0433\u0430 \u0446\u0435\u043b. \u041f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438: ${section5ProblemIndicators}.`
          : section5GoalCategory === "extended_after_2027"
            ? `\u0414\u043e\u0431\u0440\u043e\u0442\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0442\u0440\u044f\u0431\u0432\u0430 \u0434\u0430 \u0431\u044a\u0434\u0435 \u043f\u043e\u0441\u0442\u0438\u0433\u043d\u0430\u0442\u043e \u0441\u043b\u0435\u0434 2027 \u0433. \u041f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438: ${section5ProblemIndicators}.`
            : section5GoalCategory === "restore_good_status"
              ? `\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u0446\u0435\u043b \u0435 \u043f\u043e\u0441\u0442\u0438\u0433\u0430\u043d\u0435 \u043d\u0430 \u0434\u043e\u0431\u0440\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435. \u041f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438: ${section5ProblemIndicators}.`
              : section5GoalCategory === "exception_until_2027"
                ? `\u0417\u0430 \u043f\u043e\u0441\u0442\u0438\u0433\u0430\u043d\u0435\u0442\u043e \u043d\u0430 \u0434\u043e\u0431\u0440\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0435 \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u043e \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e \u043e\u0431\u043e\u0441\u043d\u043e\u0432\u0430\u043d\u043e \u0438\u0437\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435. \u041f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438: ${section5ProblemIndicators}.`
                : section5GoalCategory === "maintain_good_status"
                  ? "\u0425\u0438\u043c\u0438\u0447\u043d\u043e\u0442\u043e \u0438 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u043e\u0442\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0441\u0430 \u043e\u0446\u0435\u043d\u0435\u043d\u0438 \u043a\u0430\u0442\u043e \u0434\u043e\u0431\u0440\u0438. \u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u0446\u0435\u043b \u0435 \u0437\u0430\u043f\u0430\u0437\u0432\u0430\u043d\u0435 \u043d\u0430 \u0434\u043e\u0431\u0440\u043e\u0442\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435."
                  : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u0435\u043a\u043e\u043b\u043e\u0433\u0438\u0447\u043d\u0430 \u0446\u0435\u043b.");

  const comparison =
    section4?.comparison;

  const danubeRegisterResource =
    danubeCurrentRegisters
      ?.current_resource ?? null;

  const danubeWaterBalance =
    danubeRegisterResource
      ? {
          natural_resource_l_s:
            danubeRegisterResource
              .natural_resource_l_s,

          ecosystem_requirement_l_s:
            danubeRegisterResource
              .ecological_requirement_l_s,

          available_resource_l_s:
            danubeRegisterResource
              .available_resource_l_s,

          permitted_abstraction_l_s:
            Number(
              danubeRegisterResource
                .permitted_drinking_domestic_l_s ?? 0
            ) +
            Number(
              danubeRegisterResource
                .permitted_other_uses_l_s ?? 0
            ),

          total_abstraction_l_s:
            Number(
              danubeRegisterResource
                .permitted_drinking_domestic_l_s ?? 0
            ) +
            Number(
              danubeRegisterResource
                .permitted_other_uses_l_s ?? 0
            ),

          free_resource_l_s:
            danubeRegisterResource
              .free_quantity_l_s,

          exploitation_index:
            danubeRegisterResource
                .exploitation_index_percent != null
              ? Number(
                  danubeRegisterResource
                    .exploitation_index_percent
                ) / 100
              : undefined,

          quantitative_status:
            normalizedDanubeSection4
              ?.quantitative_status,

          reference:
            danubeRegisterResource
              .reference_date ||
            "01.08.2026",

          source:
            danubeRegisterResource
              .source,
        }
      : danubeSection4
          ?.water_balance;

  const westernAegeanRegisterResource =
    westernAegeanCurrentRegisters
      ?.current_resource ?? null;

  const westernAegeanWaterBalance =
    westernAegeanRegisterResource
      ? {
          available_resource_l_s:
            westernAegeanRegisterResource
              .available_resource_lps,

          total_abstraction_l_s:
            westernAegeanRegisterResource
              .permitted_total_lps,

          permitted_abstraction_l_s:
            westernAegeanRegisterResource
              .permitted_total_lps,

          issued_permits_l_s:
            westernAegeanRegisterResource
              .issued_permits_lps,

          household_abstraction_l_s:
            westernAegeanRegisterResource
              .own_needs_wells_lps,

          free_resource_l_s:
            westernAegeanRegisterResource
              .free_water_lps,

          quantitative_status:
            westernAegeanSection4
              ?.quantitative_status,

          exploitation_index:
            westernAegeanRegisterResource
              .derived_load_percent != null
              ? Number(
                  westernAegeanRegisterResource
                    .derived_load_percent
                ) / 100
              : undefined,

          reference:
            westernAegeanRegisterResource
              .reference,

          source:
            westernAegeanRegisterResource
              .source,
        }
      : normalizedWesternAegeanSection4
          ?.water_balance;

  const waterBalance =
    isDanubeGwb
      ? danubeWaterBalance
      : isWesternAegeanGwb
        ? westernAegeanWaterBalance
        : isBlackSeaGwb
        ? (
            (
              blackSeaRegisterResource
                ? {
                    natural_resource_l_s:
                      blackSeaRegisterResource
                        .natural_resource_l_s,

                    ecosystem_requirement_l_s:
                      blackSeaRegisterResource
                        .ecosystem_requirement_l_s,

                    available_resource_l_s:
                      blackSeaRegisterResource
                        .available_resource_l_s,

                    total_abstraction_l_s:
                      Number(
                        blackSeaRegisterResource
                          .authorized_abstraction_l_s ?? 0
                      ) +
                      Number(
                        blackSeaRegisterResource
                          .household_abstraction_l_s ?? 0
                      ),

                    permitted_abstraction_l_s:
                      blackSeaRegisterResource
                        .authorized_abstraction_l_s,

                    household_abstraction_l_s:
                      blackSeaRegisterResource
                        .household_abstraction_l_s,

                    free_resource_l_s:
                      blackSeaRegisterResource
                        .free_resource_l_s,

                    exploitation_index:
                      blackSeaRegisterResource
                        .exploitation_index,
                  }
                : null
            ) ??
            section4?.water_balance ??
            (
              blackSeaCurrentResources
                ? {
                    available_resource_l_s:
                      blackSeaCurrentResources
                        .available_resource_l_s,

                    total_abstraction_l_s:
                      blackSeaCurrentResources
                        .permitted_abstraction_l_s,

                    permitted_abstraction_l_s:
                      blackSeaCurrentResources
                        .permitted_abstraction_l_s,

                    free_resource_l_s:
                      blackSeaCurrentResources
                        .free_resource_l_s,

                    natural_resource_l_s:
                      blackSeaCurrentResources
                        .natural_resource_l_s,

                    quantitative_status:
                      blackSeaGis
                        ?.quantitative_status,

                    exploitation_index:
                      blackSeaCurrentResources
                        .exploitation_index,
                  }
                : undefined
            )
          )
        : section4?.water_balance;

  const abstractionByUse =
    section4?.abstraction_by_use;

  const rawThresholds =
    Array.isArray(section4?.thresholds)
      ? section4.thresholds
      : [];

  const thresholds =
    rawThresholds
      .map((threshold: any) => ({
        ...threshold,

        indicator:
          threshold?.indicator ??
          threshold?.parameter ??
          null,

        threshold_value:
          threshold?.threshold_value ??
          threshold?.ps_value ??
          null,

        background_value:
          threshold?.background_value ??
          threshold?.fs_value ??
          null,

        quality_standard:
          threshold?.quality_standard ??
          threshold?.criterion_value ??
          null,
      }))
      .filter((threshold: any) => {
        const hasName =
          String(
            threshold?.indicator ?? ""
          ).trim().length > 0;

        const hasUnit =
          String(
            threshold?.unit ?? ""
          ).trim().length > 0;

        const hasAnyValue =
          threshold?.threshold_value != null ||
          threshold?.background_value != null ||
          threshold?.quality_standard != null ||
          threshold?.baseline_value != null ||
          threshold?.baseline_level != null ||
          threshold?.bn_value != null;

        const normalizedName =
          String(
            threshold?.indicator ?? ""
          )
            .trim()
            .toLowerCase();

        const normalizedUnit =
          String(
            threshold?.unit ?? ""
          )
            .trim()
            .toLowerCase();

        const isTableHeader =
          normalizedName ===
            "\u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b" ||
          normalizedUnit ===
            "\u0434\u0438\u043c\u0435\u043d\u0441\u0438\u044f";

        return (
          !isTableHeader &&
          hasName &&
          (
            hasUnit ||
            hasAnyValue
          )
        );
      });

  const trendSeries =
    Array.isArray(section4?.trend_series)
      ? section4.trend_series
      : [];

  const drinkingMonitoring =
    Array.isArray(section4?.drinking_monitoring)
      ? section4.drinking_monitoring
      : [];

  const exceedances =
    drinkingMonitoring.flatMap((station: any) =>
      Array.isArray(station?.indicators)
        ? station.indicators
            .filter(
              (indicator: any) =>
                indicator?.exceeds_standard === true
            )
            .map((indicator: any) => ({
              stationCode:
                station?.station_code ?? null,
              stationName:
                station?.station_name ?? "—",
              ...indicator,
            }))
        : []
    );

  const exceedanceStationCount =
    new Set(
      exceedances.map(
        (item: any) =>
          item?.stationCode ??
          item?.stationName
      )
    ).size;

  const exceedanceIndicatorCounts =
    exceedances.reduce(
      (
        counts: Record<string, number>,
        item: any
      ) => {
        const indicator =
          String(item?.indicator ?? "").trim();

        if (indicator) {
          counts[indicator] =
            (counts[indicator] ?? 0) + 1;
        }

        return counts;
      },
      {}
    );

  const mainExceedanceIndicators =
    Object.entries(
      exceedanceIndicatorCounts as Record<string, number>
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([indicator]) => indicator)
      .join(", ");

  const hasUpwardTrend =
    String(section4?.upward_trend)
      .toLowerCase() === "да";

  const multiGroundwaterMonitoringSummary =
    activeGroundwaterAssessments.length > 1
      ? (
          `\u0412 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430 \u0441\u0435 \u043f\u0440\u0438\u043f\u043e\u043a\u0440\u0438\u0432\u0430\u0442 ${activeGroundwaterAssessments.length} \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430. \u041c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u0438 \u0441\u0435 \u043e\u0442\u043d\u0430\u0441\u044f\u0442 \u043a\u044a\u043c \u0432\u0441\u044f\u043a\u043e \u041f\u0412\u0422 \u043f\u043e\u043e\u0442\u0434\u0435\u043b\u043d\u043e. ` +

          activeGroundwaterAssessments
            .map((item) => {
              const parts = [
                `${item.code}`,
                `\u0445\u0438\u043c\u0438\u0447\u043d\u0438 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435: ${item.chemicalMonitoring.length}`,
                `\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u0438 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435: ${item.quantitativeMonitoring.length}`,
              ];

              if (
                item.drinkingMonitoring.length > 0
              ) {
                parts.push(
                  `\u043f\u0438\u0442\u0435\u0439\u043d\u0438/\u0437\u0430\u0449\u0438\u0442\u043d\u0438 \u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435: ${item.drinkingMonitoring.length}`
                );
              }

              if (
                item.exceedanceStationCount > 0
              ) {
                parts.push(
                  `\u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435 \u0441 \u043e\u0442\u0447\u0435\u0442\u0435\u043d \u043f\u0440\u043e\u0431\u043b\u0435\u043c: ${item.exceedanceStationCount}`
                );
              }

              if (
                item.exceedanceIndicators.length > 0
              ) {
                parts.push(
                  `\u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438: ${item.exceedanceIndicators.join(", ")}`
                );
              }

              if (
                String(
                  item.upwardTrend || ""
                )
                  .trim()
                  .toLowerCase() ===
                "\u0434\u0430"
              ) {
                parts.push(
                  "\u043e\u0442\u0447\u0435\u0442\u0435\u043d\u0430 \u0435 \u0432\u044a\u0437\u0445\u043e\u0434\u044f\u0449\u0430 \u0442\u0435\u043d\u0434\u0435\u043d\u0446\u0438\u044f"
                );
              }

              return (
                parts.join(", ") +
                "."
              );
            })
            .join(" ")
        )
      : null;

  const monitoringSummary =
    multiGroundwaterMonitoringSummary ??
    (
    isDanubeGwb && normalizedDanubeSection4
      ? (
          `\u0417\u0430 \u0432\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e \u0441\u0430 \u043d\u0430\u043b\u0438\u0447\u043d\u0438 ${
            Array.isArray(
              danubeSection4?.chemical_monitoring
            )
              ? danubeSection4.chemical_monitoring.length
              : 0
          } \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u043f\u0443\u043d\u043a\u0442\u0430 \u0437\u0430 \u0445\u0438\u043c\u0438\u0447\u0435\u043d \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433 \u0438 ${
            Array.isArray(
              danubeSection4?.quantitative_monitoring
            )
              ? danubeSection4.quantitative_monitoring.length
              : 0
          } \u043f\u0443\u043d\u043a\u0442\u0430 \u0437\u0430 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433. ` +
          (
            danubeChemicalStatus
              ? `\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e\u0442\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0435 \u043e\u0446\u0435\u043d\u0435\u043d\u043e \u043a\u0430\u0442\u043e ${String(
                  danubeChemicalStatus
                ).toLowerCase()}. `
              : ""
          ) +
          (
            danubeQuantitativeStatus
              ? `\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u043e\u0442\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0435 \u043e\u0446\u0435\u043d\u0435\u043d\u043e \u043a\u0430\u0442\u043e ${String(
                  danubeQuantitativeStatus
                ).toLowerCase()}.`
              : ""
          )
        )
      : blackSeaSection4
      ? (
          blackSeaAffectedArea
            ? (
                `Официалната оценка отчита засегнати участъци и превишения в ${blackSeaAffectedStationCodes.length} мониторингови пункта. ` +
                (
                  blackSeaAffectedArea.status_deteriorating_indicators
                    ? `Проблемни показатели: ${blackSeaAffectedArea.status_deteriorating_indicators}. `
                    : ""
                ) +
                (
                  blackSeaSection4.upward_trend === true
                    ? "Отчетена е възходяща тенденция."
                    : blackSeaSection4.upward_trend === false
                      ? "Не е отчетена възходяща тенденция."
                      : "Няма публикувана оценка на тенденцията."
                )
              )
            : (
                `За водното тяло са посочени ${blackSeaChemicalMonitoring.length} химични и ${blackSeaQuantitativeMonitoring.length} количествени мониторингови пункта. ` +
                (
                  blackSeaSection4.upward_trend === true
                    ? "Отчетена е възходяща тенденция."
                    : "Няма отделно публикувана засегната площ с установени превишения."
                )
              )
        )
      : !section4
      ? blackSeaSection1
        ? (
            blackSeaLevelMonitoring.length > 0
              ? `Налични са ${blackSeaLevelMonitoring.length} официални пункта за наблюдение на водните нива. Подробните химични измервания, праговите стойности и тенденциите все още не са обработени.`
              : "Подробните данни от официалния химичен мониторинг все още не са обработени."
          )
        : "За това подземно водно тяло няма налични данни от Раздел 4."
      : exceedances.length > 0
        ? (
            `Официалният мониторинг показва превишения в ${exceedanceStationCount} мониторингови пункта. ` +
            (
              mainExceedanceIndicators
                ? `Основни проблемни показатели: ${mainExceedanceIndicators}. `
                : ""
            ) +
            (
              hasUpwardTrend
                ? "Отчетена е и възходяща тенденция."
                : "Не е отчетена обща възходяща тенденция."
            )
          )
        : (
            "В наличните официални мониторингови записи няма установени превишения. " +
            (
              hasUpwardTrend
                ? "Въпреки това е отчетена възходяща тенденция."
                : "Не е отчетена възходяща тенденция."
            )
          )
    );
  const normalizedAggregateChemicalStatus =
    String(
      aggregateChemicalStatus ?? ""
    )
      .trim()
      .toLowerCase();

  const hasValidAggregateChemicalStatus =
    [
      "\u0434\u043e\u0431\u0440\u043e",
      "\u043b\u043e\u0448\u043e",
      "\u0441\u043c\u0435\u0441\u0435\u043d\u043e",
      "\u043d\u0435\u043f\u044a\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438",
    ].includes(
      normalizedAggregateChemicalStatus
    );

  const selectedChemicalStatus =
    section4?.chemical_status ??
    (
      isBlackSeaGwb
        ? blackSeaGis?.chemical_status
        : undefined
    ) ??
    significant?.chemical_status ??
    null;

  const chemical =
    hasValidAggregateChemicalStatus
      ? aggregateChemicalStatus
      : (
          selectedChemicalStatus ??
          "\u043d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438"
        );

  const chemicalRisk =
    section4?.chemical_risk ??
    comparison?.risk_2022_2027 ??
    (
      isWesternAegeanGwb
        ? westernAegeanSection2
            ?.chemical_risk
            ?.purb3_risk
        : undefined
    ) ??
    (
      isBlackSeaGwb
        ? blackSeaChemicalRiskLabel
        : undefined
    ) ??
    (
      isBlackSeaGwb
        ? blackSeaDetailed?.purb3?.chemical_risk
        : undefined
    ) ??
    (
      isBlackSeaGwb
        ? blackSeaGis?.chemical_risk
        : undefined
    ) ??
    "\u041d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438";

  const pointPressurePercent =
    Number(
      profile.pointPressure
        ?.potential_impact_percent
    );

  const diffusePressurePercent =
    Number(
      profile.diffusePressure
        ?.potential_impact_percent
    );

  const hasPointPressure =
    (
      Number.isFinite(pointPressurePercent) &&
      pointPressurePercent > 0
    ) ||
    (
      isWesternAegeanGwb
        ? Number(
            westernAegeanSection2
              ?.point_source_count ?? 0
          ) > 0
        : isBlackSeaGwb
          ? blackSeaPointSourceCount > 0
          : false
    );

  const hasDiffusePressure =
    (
      Number.isFinite(diffusePressurePercent) &&
      diffusePressurePercent > 0
    ) ||
    (
      isWesternAegeanGwb
        ? Number(
            westernAegeanSection2
              ?.diffuse_source_count ?? 0
          ) > 0
        : isBlackSeaGwb
          ? blackSeaDiffuseSourceCount > 0
          : false
    );

  const significantPressureItems =
    Array.isArray(
      significant?.significant_pressures
    )
      ? significant.significant_pressures
      : [];

  const hasSignificantPressure =
    significantPressureItems.length > 0;

  const danubeChemicalRiskText =
    String(
      danubeSection2?.chemical_risk?.risk_assessment ?? ""
    ).toLowerCase();

  const danubeQuantitativeRiskText =
    String(
      danubeSection2?.quantitative_risk?.risk_assessment ?? ""
    ).toLowerCase();

  const danubePollutionSourceType =
    String(
      danubeSection2?.chemical_risk?.pollution_source_type ?? ""
    );

  const danubePollutionSourceTypeLower =
    danubePollutionSourceType.toLowerCase();

  const danubeHasPointSource =
    danubePollutionSourceTypeLower.includes("\u0442\u043e\u0447\u043a\u043e\u0432");

  const danubeHasDiffuseSource =
    danubePollutionSourceTypeLower.includes("\u0434\u0438\u0444\u0443\u0437");

  const danubePressureParameter =
    danubeSection2?.chemical_risk
      ?.parameters_exceeding_standard ?? null;

  const danubeSignificantPressure =
    Array.isArray(
      danubeSection2?.significant_pressure?.raw
    )
      ? danubeSection2.significant_pressure.raw[5] ?? null
      : null;

  const danubeHasRiskAssessment =
    isDanubeGwb &&
    (
      danubeChemicalRiskText.length > 0 ||
      danubeQuantitativeRiskText.length > 0
    );

  const danubeIsAtRisk =
    isDanubeGwb &&
    (
      danubeChemicalRiskText == "\u0432 \u0440\u0438\u0441\u043a" ||
      danubeChemicalRiskText == "\u0440\u0438\u0441\u043a"
    );

  const hasPressureInformation =
    Number.isFinite(pointPressurePercent) ||
    Number.isFinite(diffusePressurePercent) ||
    hasSignificantPressure ||
    Boolean(profile.pollutionRisk) ||
    danubeHasRiskAssessment;

  const pressureNeedsAttention =
    hasPointPressure ||
    hasDiffusePressure ||
    hasSignificantPressure ||
    danubeIsAtRisk;

  const westernAegeanChemicalRiskText =
    String(
      section4?.chemical_risk ??
      westernAegeanSection2
        ?.chemical_risk?.purb3_risk ??
      ""
    ).toLowerCase();

  const westernAegeanQuantRiskText =
    String(
      section4?.quantitative_risk ??
      westernAegeanSection2
        ?.quantitative_risk?.purb3_risk ??
      ""
    ).toLowerCase();

  const westernAegeanHasRiskAssessment =
    isWesternAegeanGwb &&
    (
      westernAegeanChemicalRiskText.length > 0 ||
      westernAegeanQuantRiskText.length > 0
    );

  const westernAegeanIsAtRisk =
    isWesternAegeanGwb &&
    (
      (
        westernAegeanChemicalRiskText.includes("\u0432 \u0440\u0438\u0441\u043a") &&
        !westernAegeanChemicalRiskText.includes("\u043d\u0435 \u0432 \u0440\u0438\u0441\u043a") &&
        !westernAegeanChemicalRiskText.includes("\u043d\u0435 \u0435 \u0432 \u0440\u0438\u0441\u043a")
      ) ||
      (
        westernAegeanQuantRiskText.includes("\u0432 \u0440\u0438\u0441\u043a") &&
        !westernAegeanQuantRiskText.includes("\u043d\u0435 \u0432 \u0440\u0438\u0441\u043a") &&
        !westernAegeanQuantRiskText.includes("\u043d\u0435 \u0435 \u0432 \u0440\u0438\u0441\u043a")
      )
    );

  const pressureSummaryTone =
    isWesternAegeanGwb
      ? (
          westernAegeanIsAtRisk
            ? "warn"
            : westernAegeanHasRiskAssessment
              ? "good"
              : "neutral"
        )
      : isDanubeGwb
        ? (
            danubeIsAtRisk
              ? "warn"
              : danubeHasRiskAssessment
                ? "good"
                : "neutral"
          )
        : pressureNeedsAttention
          ? "warn"
          : hasPressureInformation
            ? "good"
            : "neutral";

  const pressureSummaryTitle =
    isWesternAegeanGwb
      ? (
          westernAegeanIsAtRisk
            ? "\u0418\u043c\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0435\u043d \u0440\u0438\u0441\u043a \u0437\u0430 \u0432\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e"
            : westernAegeanHasRiskAssessment
              ? "\u0412\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e \u043d\u0435 \u0435 \u043e\u0446\u0435\u043d\u0435\u043d\u043e \u043a\u0430\u0442\u043e \u0432 \u0440\u0438\u0441\u043a"
              : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u043d\u0430 \u0440\u0438\u0441\u043a\u0430"
        )
      : isDanubeGwb
        ? (
            danubeIsAtRisk
              ? "\u0418\u043c\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0435\u043d \u0440\u0438\u0441\u043a \u0437\u0430 \u0432\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e"
              : danubeHasRiskAssessment
                ? "\u0412\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e \u043d\u0435 \u0435 \u043e\u0446\u0435\u043d\u0435\u043d\u043e \u043a\u0430\u0442\u043e \u0432 \u0440\u0438\u0441\u043a"
                : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u043d\u0430 \u0440\u0438\u0441\u043a\u0430"
          )
        : pressureNeedsAttention
        ? "\u0418\u043c\u0430 \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043d\u0430\u0442\u0438\u0441\u043a \u0432\u044a\u0440\u0445\u0443 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e\u0442\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e"
        : hasPressureInformation
          ? "\u041d\u0435 \u0435 \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0435\u043d \u0441\u044a\u0449\u0435\u0441\u0442\u0432\u0435\u043d \u043d\u0430\u0442\u0438\u0441\u043a \u0432 \u043f\u043e\u043a\u0430\u0437\u0430\u043d\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u0438"
          : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u043d\u0430 \u043d\u0430\u0442\u0438\u0441\u043a\u0430";

  const pressureTypes = [
    hasPointPressure
      ? "\u0442\u043e\u0447\u043a\u043e\u0432 \u043d\u0430\u0442\u0438\u0441\u043a"
      : null,
    hasDiffusePressure
      ? "\u0434\u0438\u0444\u0443\u0437\u0435\u043d \u043d\u0430\u0442\u0438\u0441\u043a"
      : null,
    hasSignificantPressure
      ? "\u0437\u043d\u0430\u0447\u0438\u043c \u043d\u0430\u0442\u0438\u0441\u043a"
      : null,
  ].filter(
    (item): item is string =>
      item !== null
  );

  const pressureSummaryText =
    isWesternAegeanGwb
      ? (
          westernAegeanHasRiskAssessment
            ? (
                westernAegeanIsAtRisk
                  ? "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0437\u0430 \u041f\u0423\u0420\u0411 \u043f\u043e\u0441\u043e\u0447\u0432\u0430 \u0440\u0438\u0441\u043a \u0437\u0430 \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435\u0442\u043e \u043d\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e. \u0422\u043e\u0432\u0430 \u043d\u0435 \u0434\u043e\u043a\u0430\u0437\u0432\u0430 \u043d\u0430\u0442\u0438\u0441\u043a \u0438\u043b\u0438 \u0437\u0430\u043c\u044a\u0440\u0441\u044f\u0432\u0430\u043d\u0435 \u0432 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0438\u044f \u0438\u043c\u043e\u0442."
                  : "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438\u0442\u0435 \u043e\u0446\u0435\u043d\u043a\u0438 \u0437\u0430 \u0445\u0438\u043c\u0438\u0447\u0435\u043d \u0438 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u0440\u0438\u0441\u043a \u043d\u0435 \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u044f\u0442 \u0442\u043e\u0432\u0430 \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e \u043a\u0430\u0442\u043e \u0432 \u0440\u0438\u0441\u043a. \u0417\u0430 \u0442\u043e\u0447\u043a\u043e\u0432 \u0438 \u0434\u0438\u0444\u0443\u0437\u0435\u043d \u043d\u0430\u0442\u0438\u0441\u043a \u043d\u0435 \u0441\u0435 \u0438\u0437\u0447\u0438\u0441\u043b\u044f\u0432\u0430 \u0438\u0437\u043c\u0438\u0441\u043b\u0435\u043d \u043f\u0440\u043e\u0446\u0435\u043d\u0442."
              )
            : "\u041b\u0438\u043f\u0441\u0432\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u0438\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044f \u0437\u0430 \u043d\u0430\u0434\u0435\u0436\u0434\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435."
        )
      : isDanubeGwb
        ? (
            danubeHasRiskAssessment
              ? (
                  danubeIsAtRisk
                    ? "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u043e\u043f\u0440\u0435\u0434\u0435\u043b\u044f \u0432\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e \u043a\u0430\u0442\u043e \u0432 \u0445\u0438\u043c\u0438\u0447\u0435\u043d \u0440\u0438\u0441\u043a. \u041f\u043e\u0441\u043e\u0447\u0435\u043d\u0438 \u0441\u0430 \u0434\u0438\u0444\u0443\u0437\u043d\u0438 \u0438 \u0442\u043e\u0447\u043a\u043e\u0432\u0438 \u0438\u0437\u0442\u043e\u0447\u043d\u0438\u0446\u0438 \u043d\u0430 \u0437\u0430\u043c\u044a\u0440\u0441\u044f\u0432\u0430\u043d\u0435. \u041e\u0446\u0435\u043d\u043a\u0430\u0442\u0430 \u0441\u0435 \u043e\u0442\u043d\u0430\u0441\u044f \u0437\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e, \u0430 \u043d\u0435 \u0434\u043e\u043a\u0430\u0437\u0432\u0430 \u0437\u0430\u043c\u044a\u0440\u0441\u044f\u0432\u0430\u043d\u0435 \u0432 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430."
                    : "\u0417\u0430 \u0432\u043e\u0434\u043d\u043e\u0442\u043e \u0442\u044f\u043b\u043e \u0438\u043c\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0437\u0430 \u0445\u0438\u043c\u0438\u0447\u0435\u043d \u0438 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u0440\u0438\u0441\u043a. \u041e\u0446\u0435\u043d\u043a\u0430\u0442\u0430 \u0435 \u0437\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e."
                )
              : "\u041b\u0438\u043f\u0441\u0432\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u0438\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044f \u0437\u0430 \u043d\u0430\u0434\u0435\u0436\u0434\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435."
          )
        : pressureNeedsAttention
        ? (
            "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438\u0442\u0435 \u0434\u0430\u043d\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0432\u0430\u0442 " +
            pressureTypes.join(", ") +
            ". \u0422\u043e\u0432\u0430 \u0435 \u043e\u0446\u0435\u043d\u043a\u0430 \u0437\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e, \u0430 \u043d\u0435 \u0434\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0441\u0442\u0432\u043e \u0437\u0430 \u0437\u0430\u043c\u044a\u0440\u0441\u044f\u0432\u0430\u043d\u0435 \u0432 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0438\u044f \u0438\u043c\u043e\u0442."
          )
        : hasPressureInformation
          ? "\u0412 \u043f\u043e\u043a\u0430\u0437\u0430\u043d\u0438\u0442\u0435 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438 \u043d\u0435 \u0441\u0435 \u043e\u0442\u043a\u0440\u043e\u044f\u0432\u0430 \u0441\u044a\u0449\u0435\u0441\u0442\u0432\u0435\u043d \u043d\u0430\u0442\u0438\u0441\u043a. \u041e\u0446\u0435\u043d\u043a\u0430\u0442\u0430 \u0441\u0435 \u043e\u0442\u043d\u0430\u0441\u044f \u0437\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u0442\u044f\u043b\u043e."
          : "\u041b\u0438\u043f\u0441\u0432\u0430\u0442 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043f\u0440\u043e\u0441\u0442\u043e \u0438 \u043d\u0430\u0434\u0435\u0436\u0434\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435.";

  const quantitativeStatus =
    waterBalance?.quantitative_status ??
    section4?.quantitative_status ??
    (
      isBlackSeaGwb
        ? blackSeaGis?.quantitative_status
        : undefined
    ) ??
    significant?.quantitative_status ??
    "\u041d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438";

  const quantRisk =
    (
      isDanubeGwb
        ? danubeSection2
            ?.quantitative_risk
            ?.risk_assessment
        : undefined
    ) ??
    section4?.quantitative_risk ??
    (
      isWesternAegeanGwb
        ? westernAegeanSection2
            ?.quantitative_risk
            ?.purb3_risk
        : undefined
    ) ??
    quantitative?.final_quantitative_risk_label_bg ??
    (
      isBlackSeaGwb
        ? blackSeaQuantitativeRiskLabel
        : undefined
    ) ??
    (
      isBlackSeaGwb
        ? blackSeaDetailed?.purb3?.quantitative_risk
        : undefined
    ) ??
    (
      isBlackSeaGwb
        ? blackSeaGis?.quantitative_risk
        : undefined
    ) ??
    "\u041d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438";

  const exploitation =
    waterBalance?.exploitation_index ??
    (
      isBlackSeaGwb
        ? blackSeaCurrentResources
            ?.exploitation_index
        : undefined
    ) ??
    (
      isBlackSeaGwb &&
      blackSeaSection2Quantitative
        ?.exploitation_percent != null
        ? Number(
            blackSeaSection2Quantitative
              .exploitation_percent
          ) / 100
        : undefined
    ) ??
    abstraction?.exploitation_index;

  const pollutants =
    (
      isDanubeGwb && danubeProblemIndicator
        ? danubeProblemIndicator
        : null
    ) ??
    section4?.pollutants ??
    blackSeaSection2Chemical?.parameters_and_impact ??
    blackSeaDetailed
      ?.chemical_assessment
      ?.exceedance_parameters ??
    integrated?.monitoring_2015_2020?.pollutants ??
    significant?.quality_parameters_outside_standard ??
    "Няма посочени";

  const formatNumber = (
    value: unknown,
    maximumFractionDigits = 2
  ) => {
    if (
      value === null ||
      value === undefined ||
      (
        typeof value === "string" &&
        value.trim() === ""
      )
    ) {
      return "\u2014";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
      return "—";
    }

    return number.toLocaleString("bg-BG", {
      maximumFractionDigits,
    });
  };

  const chemicalIndicatorDisplay =
    String(pollutants)
      .replace(/\bPO4\b/gi, "\u0444\u043e\u0441\u0444\u0430\u0442\u0438 (PO\u2084)")
      .replace(/\bNO3\b/gi, "\u043d\u0438\u0442\u0440\u0430\u0442\u0438 (NO\u2083)")
      .replace(/\bSO4\b/gi, "\u0441\u0443\u043b\u0444\u0430\u0442\u0438 (SO\u2084)");

  const chemicalIsMixed =
    String(chemical)
      .trim()
      .toLowerCase() ===
    "\u0441\u043c\u0435\u0441\u0435\u043d\u043e";

  const chemicalIsBad =
    String(chemical).toLowerCase() === "лошо";

  const chemicalRiskText =
    String(chemicalRisk).toLowerCase();

  const chemicalIsAtRisk =
    chemicalRiskText.includes("\u0432 \u0440\u0438\u0441\u043a") &&
    !chemicalRiskText.includes("\u043d\u0435 \u0432 \u0440\u0438\u0441\u043a") &&
    !chemicalRiskText.includes("\u043d\u0435 \u0435 \u0432 \u0440\u0438\u0441\u043a");

  const chemicalSummaryTone =
    chemicalIsMixed ||
    chemicalIsBad ||
    chemicalIsAtRisk ||
    hasUpwardTrend ||
    exceedances.length > 0
      ? "warn"
      : String(chemical)
          .toLowerCase() === "добро"
        ? "good"
        : "neutral";

  const chemicalSummaryTitle =
    chemicalIsMixed
      ? "\u0421\u043c\u0435\u0441\u0435\u043d\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u043d\u0430 \u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438\u0442\u0435 \u041f\u0412\u0422"
      : chemicalIsBad
      ? "Необходимо е внимание към качеството на водата"
      : chemicalIsAtRisk
        ? "Има риск за бъдещото химично състояние"
        : String(chemical)
            .toLowerCase() === "добро"
          ? "Химичното състояние е оценено като добро"
          : "Няма достатъчно данни за химична оценка";

  const chemicalSummaryText =
    chemicalIsMixed
      ? (
          `\u0412 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430 \u0441\u0435 \u043f\u0440\u0438\u043f\u043e\u043a\u0440\u0438\u0432\u0430\u0442 ${activeGroundwaterAssessments.length} \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430 \u0441 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435. ` +
          activeGroundwaterAssessments
            .filter(
              (item) =>
                String(
                  item.chemicalStatus || ""
                )
                  .trim()
                  .toLowerCase() ===
                "\u043b\u043e\u0448\u043e"
            )
            .map(
              (item) =>
                `\u041f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u043e \u041f\u0412\u0422: ${item.code}${
                  item.problemIndicators
                    ? ` \u2014 ${item.problemIndicators}`
                    : ""
                }.`
            )
            .join(" ") +
          " \u041e\u0446\u0435\u043d\u043a\u0430\u0442\u0430 \u0441\u043b\u0435\u0434\u0432\u0430 \u0434\u0430 \u0441\u0435 \u0440\u0430\u0437\u0433\u043b\u0435\u0436\u0434\u0430 \u043f\u043e\u043e\u0442\u0434\u0435\u043b\u043d\u043e \u0437\u0430 \u0432\u0441\u0435\u043a\u0438 \u0432\u043e\u0434\u043e\u043d\u043e\u0441\u0435\u043d \u0445\u043e\u0440\u0438\u0437\u043e\u043d\u0442."
        )
      : chemicalIsBad
      ? (
          "Подземното водно тяло е с лошо химично състояние" +
          (
            String(pollutants) !==
            "Няма посочени"
              ? `. \u041f\u0440\u0438\u0447\u0438\u043d\u0430 \u0441\u043f\u043e\u0440\u0435\u0434 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430: \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b \u0441 \u043e\u0442\u043a\u043b\u043e\u043d\u0435\u043d\u0438\u0435: ${chemicalIndicatorDisplay}.`
              : "."
          )
        )
      : chemicalIsAtRisk
        ? "Текущото състояние не е оценено като лошо, но има официално установен риск да не бъде постигнато или запазено добро химично състояние."
        : String(chemical)
            .toLowerCase() === "добро"
          ? (
              "Общата официална оценка е благоприятна." +
              (
                hasUpwardTrend
                  ? " Въпреки това е отчетена възходяща тенденция, която изисква наблюдение."
                  : ""
              )
            )
          : "Липсват достатъчно официални данни за ясно заключение.";



  const quantitativeIsBad =
    String(quantitativeStatus)
      .toLowerCase() === "лошо";

  const quantitativeRiskText =
    String(quantRisk).toLowerCase();

  const quantitativeIsAtRisk =
    quantitativeRiskText.includes("\u0432 \u0440\u0438\u0441\u043a") &&
    !quantitativeRiskText.includes("\u043d\u0435 \u0432 \u0440\u0438\u0441\u043a") &&
    !quantitativeRiskText.includes("\u043d\u0435 \u0435 \u0432 \u0440\u0438\u0441\u043a");

  const exploitationNumber =
    (exploitation == null || String(exploitation).trim() === ""
      ? Number.NaN
      : Number(exploitation));

  const exploitationIsHigh =
    Number.isFinite(exploitationNumber) &&
    exploitationNumber >= 0.75;

  const exploitationPercent =
    Number.isFinite(exploitationNumber)
      ? exploitationNumber * 100
      : null;

  const quantityLoad =
    exploitationPercent == null
      ? "неизвестно"
      : exploitationPercent >= 75
        ? "високо"
        : exploitationPercent >= 50
          ? "умерено"
          : "ниско";

  const quantitySummaryTone =
    quantitativeIsBad ||
    quantitativeIsAtRisk ||
    exploitationIsHigh
      ? "warn"
      : String(quantitativeStatus)
          .toLowerCase() === "добро"
        ? "good"
        : "neutral";

  const quantitySummaryTitle =
    quantitySummaryTone === "warn"
      ? "Необходимо е внимание към количествения ресурс"
      : quantitySummaryTone === "good"
        ? "Количественият ресурс е в добро състояние"
        : "Няма достатъчно данни за количествена оценка";

  const quantityStateText =
    String(quantitativeStatus)
      .toLowerCase() === "добро"
      ? "Количественото състояние е оценено като добро."
      : quantitativeIsBad
        ? "Количественото състояние е оценено като лошо."
        : "Няма достатъчно данни за количественото състояние.";

  const quantityRiskText =
    quantitativeIsAtRisk
      ? "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u043f\u043e\u043a\u0430\u0437\u0432\u0430 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u0440\u0438\u0441\u043a."
      : (
          quantitativeRiskText === "\u043d\u0435" ||
          quantitativeRiskText.includes("\u043d\u0435 \u0432 \u0440\u0438\u0441\u043a") ||
          quantitativeRiskText.includes("\u043d\u0435 \u0435 \u0432 \u0440\u0438\u0441\u043a")
        )
        ? "\u041d\u0435 \u0435 \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0435\u043d \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u0435\u043d \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u0440\u0438\u0441\u043a."
        : "\u041d\u044f\u043c\u0430 \u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u0438\u044f \u0440\u0438\u0441\u043a.";

  const quantityUseText =
    exploitationPercent == null
      ? "Няма изчислен експлоатационен индекс."
      : (
          `Използват се приблизително ${formatNumber(
            exploitationPercent,
            0
          )}% от разполагаемия ресурс, което показва ${quantityLoad} натоварване.`
        );

  const quantitySummaryText =
    `${quantityStateText} ${quantityRiskText} ${quantityUseText}`;

  const quantitySummaryColors = {
    good: {
      background: "#eef7f5",
      border: "#cfe5de",
      title: "#27644f",
    },
    warn: {
      background: "#fff7e5",
      border: "#ecd7a6",
      title: "#876018",
    },
    neutral: {
      background: "#f1f5f6",
      border: "#d7e1e3",
      title: "#476168",
    },
  }[quantitySummaryTone];
  // SONDI_CONCLUSION_NEUTRAL_V1

  const conclusionExplicitNoRisk = (value: unknown) =>
    [
      "\u043d\u0435 \u0432 \u0440\u0438\u0441\u043a",
      "\u043d\u0435 \u0435 \u0432 \u0440\u0438\u0441\u043a",
      "\u043d\u0435"
    ].includes(String(value ?? "").trim().toLowerCase());

  const conclusionHasPositiveEvidence =
    String(chemical).trim().toLowerCase() ===
      "\u0434\u043e\u0431\u0440\u043e" &&
    String(quantitativeStatus).trim().toLowerCase() ===
      "\u0434\u043e\u0431\u0440\u043e" &&
    conclusionExplicitNoRisk(chemicalRisk) &&
    conclusionExplicitNoRisk(quantRisk);

  const proConclusionTone =
    chemicalIsBad ||
    chemicalIsAtRisk ||
    exceedances.length > 0
      ? "bad"
      : chemicalIsMixed ||
          quantitativeIsBad ||
          quantitativeIsAtRisk ||
          exploitationIsHigh ||
          hasUpwardTrend
        ? "warn"
        : conclusionHasPositiveEvidence
          ? "good"
          : "neutral";



  
  const proConclusionTitle =
    chemicalIsMixed
      ? "\u0421\u043c\u0435\u0441\u0435\u043d\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435"
      : proConclusionTone === "bad"
        ? "\u041d\u0435\u043e\u0431\u0445\u043e\u0434\u0438\u043c\u043e \u0435 \u043f\u043e\u0432\u0438\u0448\u0435\u043d\u043e \u0432\u043d\u0438\u043c\u0430\u043d\u0438\u0435 \u043a\u044a\u043c \u043a\u0430\u0447\u0435\u0441\u0442\u0432\u043e\u0442\u043e"
        : proConclusionTone === "warn"
          ? "\u0418\u043c\u0430 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438, \u043a\u043e\u0438\u0442\u043e \u0442\u0440\u044f\u0431\u0432\u0430 \u0434\u0430 \u0441\u0435 \u043f\u0440\u043e\u0441\u043b\u0435\u0434\u044f\u0432\u0430\u0442"
          : proConclusionTone === "good"
            ? "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438\u0442\u0435 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438 \u0441\u0430 \u0431\u043b\u0430\u0433\u043e\u043f\u0440\u0438\u044f\u0442\u043d\u0438"
            : "\u041d\u0435\u0434\u043e\u0441\u0442\u0430\u0442\u044a\u0447\u043d\u043e \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438";




  const conclusionParts: string[] = [];

  if (chemicalIsMixed) {
    conclusionParts.push(
      `\u0412 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430 \u0441\u0435 \u043f\u0440\u0438\u043f\u043e\u043a\u0440\u0438\u0432\u0430\u0442 ${activeGroundwaterAssessments.length} \u041f\u0412\u0422 \u0441 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435`
    );
  } else if (chemicalIsBad) {
    conclusionParts.push(
      "Химичното състояние на водното тяло е оценено като лошо"
    );
  } else if (
    String(chemical).toLowerCase() === "добро"
  ) {
    conclusionParts.push(
      "Химичното състояние е оценено като добро"
    );
  }

  if (chemicalIsAtRisk) {
    conclusionParts.push(
      "водното тяло е определено в химичен риск"
    );
  }

  if (exceedances.length > 0) {
    conclusionParts.push(
      `установени са превишения в ${exceedanceStationCount} мониторингови пункта`
    );
  }

  if (mainExceedanceIndicators) {
    conclusionParts.push(
      `основните проблемни показатели са ${mainExceedanceIndicators}`
    );
  }

  if (hasUpwardTrend) {
    conclusionParts.push(
      "отчетена е възходяща тенденция"
    );
  }

  if (
    String(quantitativeStatus)
      .toLowerCase() === "добро"
  ) {
    conclusionParts.push(
      "количественото състояние е добро"
    );
  } else if (quantitativeIsBad) {
    conclusionParts.push(
      "количественото състояние е лошо"
    );
  }

  if (exploitationIsHigh) {
    conclusionParts.push(
      "експлоатационният индекс е висок"
    );
  }

  const proConclusionText =
    conclusionParts.length > 0
      ? `${conclusionParts.join(". ")}.`
      : "Няма достатъчно официални данни за общо заключение.";

  const proConclusionColors = {
    neutral: {
      background: "#f1f5f6",
      border: "#d7e1e3",
      title: "#476168",
    },
    good: {
      background: "#eaf7ef",
      border: "#bfe1cc",
      title: "#176a42",
    },
    warn: {
      background: "#fff7e5",
      border: "#ecd7a6",
      title: "#876018",
    },
    bad: {
      background: "#fff0f0",
      border: "#edc7c7",
      title: "#9c3030",
    },
  }[proConclusionTone];

  const nearbyOrdinaryWellCount1Km =
    spatial?.counts?.ordinaryWells?.km1 ?? 0;

  const nearbyOrdinaryWellCount3Km =
    spatial?.counts?.ordinaryWells?.km3 ?? 0;

  const nearbyOrdinaryWellCount5Km =
    spatial?.counts?.ordinaryWells?.km5 ?? 0;

  const nearestOrdinaryWell =
    spatial?.nearestOrdinaryWell ?? null;

  const nearestOrdinaryWellDistanceKm =
    nearestOrdinaryWell?.distanceKm ?? null;

  const nearestOrdinaryWellDepthRaw =
    nearestOrdinaryWell?.properties?.depth_m;

  const nearestOrdinaryWellDepth =
    nearestOrdinaryWellDepthRaw !== null &&
    nearestOrdinaryWellDepthRaw !== undefined &&
    String(nearestOrdinaryWellDepthRaw).trim() !== "" &&
    Number.isFinite(Number(nearestOrdinaryWellDepthRaw))
      ? Number(nearestOrdinaryWellDepthRaw)
      : null;

  const nearestOrdinaryWaterLevelRaw =
    nearestOrdinaryWell?.properties?.static_water_level_m;

  const nearestOrdinaryWaterLevel =
    nearestOrdinaryWaterLevelRaw !== null &&
    nearestOrdinaryWaterLevelRaw !== undefined &&
    String(nearestOrdinaryWaterLevelRaw).trim() !== "" &&
    Number.isFinite(Number(nearestOrdinaryWaterLevelRaw))
      ? Number(nearestOrdinaryWaterLevelRaw)
      : null;

  const nearestOrdinaryProperties =
    nearestOrdinaryWell?.properties ?? {};

  const nearestOrdinaryAverageFlow =
    nearestOrdinaryProperties?.average_flow_l_s;

  const nearestOrdinaryMaximumFlow =
    nearestOrdinaryProperties?.maximum_flow_l_s;

  const nearestOrdinaryDailyVolume =
    nearestOrdinaryProperties?.daily_volume_m3;

  const nearestOrdinaryAnnualVolume =
    nearestOrdinaryProperties?.annual_volume_m3;

  const nearestOrdinaryPermitNumber =
    nearestOrdinaryProperties?.permit_number;

  const nearestOrdinaryPermitEnd =
    nearestOrdinaryProperties?.end_date_resolved;

  const nearestOrdinaryPurpose =
    nearestOrdinaryProperties?.purpose;

  const nearestOrdinaryFacilityName =
    nearestOrdinaryProperties?.facility_name;

  const nearestOrdinaryFacilityGwb =
    String(
      nearestOrdinaryProperties?.canonical_code ||
      nearestOrdinaryProperties?.gwb_code ||
      ""
    ).trim().toUpperCase();

  const ordinaryStatistics =
    spatial?.ordinaryStatistics ?? null;

  const nearbyWellCount5Km =
    spatial?.counts?.wells?.km5 ?? 0;

  const nearbySpringCount5Km =
    spatial?.counts?.springs?.km5 ?? 0;

  const nearestWellDistanceKm =
    spatial?.nearestWell?.distanceKm ?? null;

  const nearestSpringDistanceKm =
    spatial?.nearestSpring?.distanceKm ?? null;

  const nearestFaultDistanceKm =
    spatial?.nearestFault?.distanceKm ?? null;

  const nearestWellDepthRaw =
    spatial?.nearestWell?.properties?.depth_m;

  const nearestWellDepth =
    nearestWellDepthRaw != null &&
    String(nearestWellDepthRaw).trim() !== "" &&
    Number.isFinite(Number(nearestWellDepthRaw)) &&
    Number(nearestWellDepthRaw) > 0
      ? Number(nearestWellDepthRaw)
      : null;

  const drillingHasCoordinates =
    Boolean(lat && lng);

  const drillingHasLocalEvidence =
    drillingHasCoordinates && (
      nearbyWellCount5Km > 0 ||
      nearbySpringCount5Km > 0 ||
      nearestFaultDistanceKm != null
    );

  const drillingHasResourceConcern =
    quantitativeIsBad ||
    quantitativeIsAtRisk ||
    exploitationIsHigh;

  const drillingHasQualityConcern =
    chemicalIsBad ||
    chemicalIsAtRisk ||
    exceedances.length > 0;

  const drillingPerspectiveTone =
    drillingHasResourceConcern ||
    drillingHasQualityConcern
      ? "warn"
      : geologyAvailable &&
        drillingHasLocalEvidence
        ? "good"
        : "neutral";

  const drillingPerspectiveTitle =
    drillingPerspectiveTone === "good"
      ? "Има основания за допълнително сондажно проучване"
      : drillingPerspectiveTone === "warn"
        ? "Проучването изисква внимание към установените рискове"
        : "Необходими са още локални данни за надеждна преценка";

  const drillingPerspectiveParts: string[] = [];

  if (geologyAvailable) {
    drillingPerspectiveParts.push(
      geologyAquiferType !== "Няма данни"
        ? `Официалните данни определят водоносната среда като ${geologyAquiferType}.`
        : "Налични са официални данни за геоложките и хидрогеоложките особености на водното тяло."
    );
  }

  if (nearbyWellCount5Km > 0) {
    drillingPerspectiveParts.push(
      `В радиус до 5 km са отчетени ${nearbyWellCount5Km} официални минерални водовземни сондажа.`
    );
  }

  if (nearbySpringCount5Km > 0) {
    drillingPerspectiveParts.push(
      `В същия район са отчетени ${nearbySpringCount5Km} минерални извора или каптажа.`
    );
  }

  if (nearestFaultDistanceKm != null) {
    drillingPerspectiveParts.push(
      `Най-близката известна разломна структура е на ${formatNumber(nearestFaultDistanceKm, 2)} km.`
    );
  }

  if (drillingHasResourceConcern) {
    drillingPerspectiveParts.push(
      "Количествените показатели или натоварването на ресурса изискват предварителна проверка."
    );
  }

  if (drillingHasQualityConcern) {
    drillingPerspectiveParts.push(
      "Има официални данни за проблеми или риск, свързани с качеството на водата."
    );
  }

  const drillingPerspectiveText =
    drillingPerspectiveParts.length > 0
      ? drillingPerspectiveParts.join(" ")
      : "За избраната точка няма достатъчно комбинирани официални и пространствени данни.";

  const drillingRecommendationTitle =
    !drillingHasCoordinates
      ? "Първо изберете точка от картата"
      : drillingHasResourceConcern
        ? "Проверете количествения ресурс преди планиране на сондаж"
        : drillingHasQualityConcern
          ? "Планирайте проучване с внимание към качеството на водата"
          : drillingHasLocalEvidence
            ? "Точката е подходяща за последващо локално проучване"
            : "Необходимо е допълнително локално проучване";

  const drillingRecommendationParts: string[] = [];

  if (drillingHasCoordinates) {
    drillingRecommendationParts.push(
      ""
    );
  }

  if (nearestOrdinaryWellDistanceKm != null) {
    drillingRecommendationParts.push(
      `Най-близкото регистрирано обикновено водовземно съоръжение е на ${formatNumber(nearestOrdinaryWellDistanceKm, 2)} km от избраната точка.`
    );
  }

  if (nearestOrdinaryWellDepth != null) {
    drillingRecommendationParts.push(
      `За него е посочена дълбочина ${formatNumber(nearestOrdinaryWellDepth, 1)} m.`
    );
  }

  if (nearestOrdinaryWaterLevel != null) {
    drillingRecommendationParts.push(
      `Регистрираното статично водно ниво е ${formatNumber(nearestOrdinaryWaterLevel, 1)} m. Това е установеното ниво на водата в съществуващото съоръжение, а не гарантирана дълбочина до вода за конкретния имот.`
    );
  }

  if (nearestOrdinaryAverageFlow != null) {
    drillingRecommendationParts.push(
      `\u0417\u0430 \u043d\u0430\u0439-\u0431\u043b\u0438\u0437\u043a\u043e\u0442\u043e \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u0430\u043d\u043e \u043e\u0431\u0438\u043a\u043d\u043e\u0432\u0435\u043d\u043e \u0432\u043e\u0434\u043e\u0432\u0437\u0435\u043c\u043d\u043e \u0441\u044a\u043e\u0440\u044a\u0436\u0435\u043d\u0438\u0435 \u0435 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d \u0441\u0440\u0435\u0434\u0435\u043d \u0434\u0435\u0431\u0438\u0442 ${formatNumber(
        nearestOrdinaryAverageFlow,
        2
      )} l/s.`
    );
  }

  if (nearestOrdinaryMaximumFlow != null) {
    drillingRecommendationParts.push(
      `\u041c\u0430\u043a\u0441\u0438\u043c\u0430\u043b\u043d\u0438\u044f\u0442 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d \u0434\u0435\u0431\u0438\u0442 \u043d\u0430 \u0441\u044a\u0449\u043e\u0442\u043e \u0441\u044a\u043e\u0440\u044a\u0436\u0435\u043d\u0438\u0435 \u0435 ${formatNumber(
        nearestOrdinaryMaximumFlow,
        2
      )} l/s. \u0422\u043e\u0432\u0430 \u0435 \u043c\u0435\u0441\u0442\u0435\u043d \u043e\u0440\u0438\u0435\u043d\u0442\u0438\u0440, \u0430 \u043d\u0435 \u043f\u0440\u043e\u0433\u043d\u043e\u0437\u0430 \u0437\u0430 \u0434\u0435\u0431\u0438\u0442\u0430 \u0432 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430.`
    );
  }

  if (
    nearestOrdinaryFacilityGwb &&
    nearestOrdinaryFacilityGwb !==
      String(profile.gwbCode || "")
        .trim()
        .toUpperCase()
  ) {
    drillingRecommendationParts.push(
      `\u0411\u043b\u0438\u0437\u043a\u043e\u0442\u043e \u0441\u044a\u043e\u0440\u044a\u0436\u0435\u043d\u0438\u0435 \u0435 \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u0430\u043d\u043e \u043a\u044a\u043c \u041f\u0412\u0422 ${nearestOrdinaryFacilityGwb}. \u0414\u0430\u043d\u043d\u0438\u0442\u0435 \u043c\u0443 \u0441\u0435 \u0438\u0437\u043f\u043e\u043b\u0437\u0432\u0430\u0442 \u0441\u0430\u043c\u043e \u043a\u0430\u0442\u043e \u043c\u0435\u0441\u0442\u0435\u043d \u043e\u0440\u0438\u0435\u043d\u0442\u0438\u0440 \u0438 \u043d\u0435 \u0441\u0435 \u0441\u043c\u0435\u0441\u0432\u0430\u0442 \u0441 \u0434\u0430\u043d\u043d\u0438\u0442\u0435 \u043d\u0430 \u0438\u0437\u0431\u0440\u0430\u043d\u043e\u0442\u043e \u041f\u0412\u0422.`
    );
  }

  if (nearestWellDistanceKm != null) {
    drillingRecommendationParts.push(
      `Най-близкият регистриран минерален водовземен сондаж е на ${formatNumber(nearestWellDistanceKm, 2)} km.`
    );
  }

  if (nearestWellDepth != null) {
    drillingRecommendationParts.push(
      `За този минерален сондаж е посочена дълбочина ${formatNumber(nearestWellDepth, 0)} m. Тази дълбочина се отнася за минерално съоръжение и не е ориентир за обикновен сондаж за вода.`
    );
  }

  if (drillingHasQualityConcern) {
    drillingRecommendationParts.push(
      "При реално водовземане качеството следва да бъде проверено чрез лабораторно изследване."
    );
  }

  if (
    blackSeaRegisterResource?.free_resource_l_s != null
  ) {
    drillingRecommendationParts.push(
      `По актуалния регистър${
        blackSeaRegisterPeriod
          ? ` към ${blackSeaRegisterPeriod}`
          : ""
      } свободният ресурс за цялото подземно водно тяло е ${
        formatNumber(
          blackSeaRegisterResource.free_resource_l_s
        )
      } l/s. Тази стойност не е прогноза за дебита на конкретния имот.`
    );
  }

  if (
    blackSeaOrdinaryPermits?.active_permit_count != null
  ) {
    drillingRecommendationParts.push(
      `За цялото подземно водно тяло са отчетени ${
        formatNumber(
          blackSeaOrdinaryPermits.active_permit_count,
          0
        )
      } действащи разрешителни за водовземане. Това не е броят на сондажите около избраната точка.`
    );
  }
  const drillingRecommendationText =
    drillingRecommendationParts.length > 0
      ? drillingRecommendationParts.join(" ")
      : "Не са налични достатъчно локални данни за практическа препоръка.";

  const professionalConclusionParts: string[] = [];

  if (
    activeGroundwaterAssessments.length > 1
  ) {
    if (
      aggregateChemicalStatus ===
      "\u0421\u043c\u0435\u0441\u0435\u043d\u043e"
    ) {
      professionalConclusionParts.push(
        `\u0412 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430 \u0441\u0435 \u043f\u0440\u0438\u043f\u043e\u043a\u0440\u0438\u0432\u0430\u0442 ${activeGroundwaterAssessments.length} \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430 \u0441 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435. \u041e\u0431\u0449\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0437\u0430 \u043a\u043e\u043e\u0440\u0434\u0438\u043d\u0430\u0442\u0430 \u0435 \u0441\u043c\u0435\u0441\u0435\u043d\u0430 \u0438 \u0441\u043b\u0435\u0434\u0432\u0430 \u0434\u0430 \u0441\u0435 \u0438\u043d\u0442\u0435\u0440\u043f\u0440\u0435\u0442\u0438\u0440\u0430 \u043f\u043e \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0438 \u0432\u043e\u0434\u043e\u043d\u043e\u0441\u043d\u0438 \u0445\u043e\u0440\u0438\u0437\u043e\u043d\u0442\u0438.`
      );

      for (
        const item of
        activeGroundwaterAssessments
      ) {
        professionalConclusionParts.push(
          `${item.code}: \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 ${item.chemicalStatus ?? "\u043d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438"}${
            item.problemIndicators
              ? `; \u043f\u0440\u043e\u0431\u043b\u0435\u043c\u0435\u043d \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b: ${item.problemIndicators}`
              : ""
          }.`
        );
      }
    }
  }

  if (profile.identity.nameBg) {
    professionalConclusionParts.push(
      `Анализираната точка попада в подземно водно тяло ${profile.identity.nameBg}.`
    );
  }

  if (geologyAvailable) {
    professionalConclusionParts.push(
      geologyHorizon !== "Няма данни"
        ? `Хидрогеоложкият хоризонт е ${geologyHorizon}.`
        : "За водното тяло са налични официални геоложки данни."
    );
  }

  if (String(quantitativeStatus).toLowerCase() === "добро") {
    professionalConclusionParts.push(
      "Количественото състояние е оценено като добро."
    );
  } else if (quantitativeIsBad) {
    professionalConclusionParts.push(
      "Количественото състояние е оценено като лошо."
    );
  }

  if (chemicalIsBad) {
    professionalConclusionParts.push(
      "Химичното състояние е оценено като лошо."
    );
  } else if (String(chemical).toLowerCase() === "добро") {
    professionalConclusionParts.push(
      "Химичното състояние е оценено като добро."
    );
  }

  if (chemicalIsAtRisk) {
    professionalConclusionParts.push(
      "Водното тяло е определено в химичен риск."
    );
  }

  if (exploitationPercent != null) {
    professionalConclusionParts.push(
      `Официалният експлоатационен индекс съответства на приблизително ${formatNumber(exploitationPercent, 0)}% използване на разполагаемия ресурс.`
    );
  }

  if (section7MeasureCount > 0) {
    professionalConclusionParts.push(
      `За водното тяло са предвидени ${section7MeasureCount} официални мерки.`
    );
  }

  if (
    blackSeaRegisterResource?.available_resource_l_s != null &&
    blackSeaRegisterResource?.free_resource_l_s != null
  ) {
    professionalConclusionParts.push(
      `По актуалния регистър${
        blackSeaRegisterPeriod
          ? ` към ${blackSeaRegisterPeriod}`
          : ""
      } разполагаемият ресурс е ${
        formatNumber(
          blackSeaRegisterResource.available_resource_l_s
        )
      } l/s, а свободният ресурс е ${
        formatNumber(
          blackSeaRegisterResource.free_resource_l_s
        )
      } l/s за цялото подземно водно тяло.`
    );
  }

  if (
    blackSeaOrdinaryPermits?.active_permit_count != null
  ) {
    professionalConclusionParts.push(
      `За водното тяло са отчетени ${
        formatNumber(
          blackSeaOrdinaryPermits.active_permit_count,
          0
        )
      } действащи разрешителни за водовземане.`
    );
  }

  if (
    Number(
      blackSeaMineralPermits?.active_permit_count ?? 0
    ) > 0
  ) {
    professionalConclusionParts.push(
      `В регистъра са отчетени ${
        formatNumber(
          blackSeaMineralPermits.active_permit_count,
          0
        )
      } действащи разрешителни за минерална вода, което само по себе си не доказва минерална вода в конкретния имот.`
    );
  }

  // PRO_FAULT_CONCLUSION_INLINE_V1
  if (faultSpatial) {
    const conclusionNearestGem =
      faultSpatial?.nearestGem ?? null;

    const conclusionNearestGemId =
      String(
        conclusionNearestGem
          ?.properties
          ?.catalog_id ??
        ""
      ).trim();

    const conclusionNearestGemDistanceKm =
      Number(
        conclusionNearestGem
          ?.distanceKm
      );

    const conclusionMrrbAtPoint =
      Array.isArray(
        faultSpatial?.mrrbAtPoint
      )
        ? faultSpatial.mrrbAtPoint
        : [];

    const conclusionMrrbNames =
      Array.from(
        new Set(
          conclusionMrrbAtPoint
            .map(
              (item: any) =>
                item
                  ?.properties
                  ?.mrrb_name
            )
            .filter(Boolean)
        )
      );

    const conclusionSameBgcs =
      conclusionMrrbAtPoint.some(
        (item: any) =>
          conclusionNearestGemId &&
          String(
            item
              ?.properties
              ?.bgcs ??
            ""
          )
            .trim()
            .toUpperCase() ===
          conclusionNearestGemId
            .toUpperCase()
      );

    const conclusionDistanceText =
      Number.isFinite(
        conclusionNearestGemDistanceKm
      )
        ? conclusionNearestGemDistanceKm < 1
          ? `${Math.round(
              conclusionNearestGemDistanceKm *
              1000
            )} m`
          : `${conclusionNearestGemDistanceKm.toFixed(
              2
            )} km`
        : null;

    if (
      conclusionMrrbAtPoint.length > 0
    ) {
      let faultSentence =
        "\u0410\u043d\u0430\u043b\u0438\u0437\u0438\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430 \u043f\u043e\u043f\u0430\u0434\u0430 \u0432 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e \u043a\u0430\u0440\u0442\u043e\u0433\u0440\u0430\u0444\u0438\u0440\u0430\u043d MRRB \u0431\u0443\u0444\u0435\u0440\u0438\u0440\u0430\u043d \u0440\u0430\u0437\u043b\u043e\u043c\u0435\u043d \u043a\u043e\u0440\u0438\u0434\u043e\u0440.";

      if (
        conclusionMrrbNames.length > 0
      ) {
        faultSentence +=
          " \u041a\u043e\u0440\u0438\u0434\u043e\u0440\u044a\u0442 \u0435 " +
          conclusionMrrbNames.join(", ") +
          ".";
      }

      if (
        conclusionNearestGemId &&
        conclusionDistanceText
      ) {
        faultSentence +=
          " \u041d\u0430\u0439-\u0431\u043b\u0438\u0437\u043a\u0430\u0442\u0430 GEM \u0430\u043a\u0442\u0438\u0432\u043d\u0430 \u0440\u0430\u0437\u043b\u043e\u043c\u043d\u0430 \u0433\u0435\u043e\u043c\u0435\u0442\u0440\u0438\u044f \u0435 " +
          conclusionNearestGemId +
          " \u043d\u0430 \u043e\u043a\u043e\u043b\u043e " +
          conclusionDistanceText +
          ".";

        if (conclusionSameBgcs) {
          faultSentence +=
            " \u041c\u0435\u0436\u0434\u0443 MRRB \u043a\u043e\u0440\u0438\u0434\u043e\u0440\u0430 \u0438 \u0442\u043e\u0437\u0438 GEM \u043a\u043e\u0434 \u0438\u043c\u0430 \u0432\u0430\u043b\u0438\u0434\u0438\u0440\u0430\u043d\u043e \u043a\u0430\u0442\u0430\u043b\u043e\u0433\u043e\u0432\u043e \u0441\u044a\u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0438\u0435.";
        }
      }

      faultSentence +=
        " \u0422\u043e\u0432\u0430 \u0435 \u0432\u0430\u0436\u0435\u043d \u0441\u0442\u0440\u0443\u043a\u0442\u0443\u0440\u0435\u043d \u0444\u0430\u043a\u0442\u043e\u0440 \u0437\u0430 \u043b\u043e\u043a\u0430\u043b\u043d\u0430\u0442\u0430 \u0445\u0438\u0434\u0440\u043e\u0433\u0435\u043e\u043b\u043e\u0436\u043a\u0430 \u043e\u0431\u0441\u0442\u0430\u043d\u043e\u0432\u043a\u0430, \u0442\u044a\u0439 \u043a\u0430\u0442\u043e \u0440\u0430\u0437\u043b\u043e\u043c\u043d\u0438\u0442\u0435 \u0438 \u0441\u044a\u043f\u044a\u0442\u0441\u0442\u0432\u0430\u0449\u0438\u0442\u0435 \u043f\u0443\u043a\u043d\u0430\u0442\u0438\u043d\u043d\u0438 \u0437\u043e\u043d\u0438 \u043c\u043e\u0433\u0430\u0442 \u0434\u0430 \u0441\u044a\u0437\u0434\u0430\u0432\u0430\u0442 \u0432\u0442\u043e\u0440\u0438\u0447\u043d\u0430 \u043f\u0440\u043e\u043f\u0443\u0441\u043a\u043b\u0438\u0432\u043e\u0441\u0442 \u0438 \u043f\u0440\u0435\u0434\u043f\u043e\u0447\u0438\u0442\u0430\u043d\u0438 \u043f\u044a\u0442\u0438\u0449\u0430 \u0437\u0430 \u0434\u0432\u0438\u0436\u0435\u043d\u0438\u0435 \u043d\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0432\u043e\u0434\u0438.";

      professionalConclusionParts.push(
        faultSentence
      );
    } else if (
      conclusionNearestGemId &&
      conclusionDistanceText
    ) {
      professionalConclusionParts.push(
        "\u041d\u0430\u0439-\u0431\u0438\u0437\u043a\u0430\u0442\u0430 GEM \u0430\u043a\u0442\u0438\u0432\u043d\u0430 \u0440\u0430\u0437\u043b\u043e\u043c\u043d\u0430 \u0433\u0435\u043e\u043c\u0435\u0442\u0440\u0438\u044f \u0435 " +
        conclusionNearestGemId +
        " \u043d\u0430 \u043e\u043a\u043e\u043b\u043e " +
        conclusionDistanceText +
        ". \u0422\u043e\u0447\u043a\u0430\u0442\u0430 \u043d\u0435 \u043f\u043e\u043f\u0430\u0434\u0430 \u0432 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u043e \u043a\u0430\u0440\u0442\u043e\u0433\u0440\u0430\u0444\u0438\u0440\u0430\u043d MRRB \u0440\u0430\u0437\u043b\u043e\u043c\u0435\u043d \u043a\u043e\u0440\u0438\u0434\u043e\u0440. \u0411\u043b\u0438\u0437\u043e\u0441\u0442\u0442\u0430 \u0434\u043e \u0440\u0430\u0437\u043b\u043e\u043c\u043d\u0430 \u0441\u0442\u0440\u0443\u043a\u0442\u0443\u0440\u0430 \u0435 \u0434\u043e\u043f\u044a\u043b\u043d\u0438\u0442\u0435\u043b\u0435\u043d \u0445\u0438\u0434\u0440\u043e\u0433\u0435\u043e\u043b\u043e\u0436\u043a\u0438 \u0444\u0430\u043a\u0442\u043e\u0440, \u0442\u044a\u0439 \u043a\u0430\u0442\u043e \u0440\u0430\u0437\u043b\u043e\u043c\u043d\u0438\u0442\u0435 \u0438 \u043f\u0443\u043a\u043d\u0430\u0442\u0438\u043d\u043d\u0438\u0442\u0435 \u0437\u043e\u043d\u0438 \u043c\u043e\u0433\u0430\u0442 \u0434\u0430 \u0432\u043b\u0438\u044f\u044f\u0442 \u0432\u044a\u0440\u0445\u0443 \u043b\u043e\u043a\u0430\u043b\u043d\u0430\u0442\u0430 \u043f\u0440\u043e\u043f\u0443\u0441\u043a\u043b\u0438\u0432\u043e\u0441\u0442 \u0438 \u0446\u0438\u0440\u043a\u0443\u043b\u0430\u0446\u0438\u044f\u0442\u0430 \u043d\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0432\u043e\u0434\u0438."
      );
    }
  }
  const professionalConclusionText =
    professionalConclusionParts.length > 0
      ? professionalConclusionParts.join(" ")
      : "Няма достатъчно официални данни за професионално заключение.";

  // WATER_RELIABILITY_V1
  // Common national evidence-confidence logic for BG1-BG4.
  // This measures the strength of the available evidence.
  // It is not a guarantee for water, depth or yield.
  const waterReliabilityHasDepthEvidence =
    ordinaryStatistics?.depthMin != null &&
    ordinaryStatistics?.depthMax != null;

  const waterReliabilityHasStaticEvidence =
    ordinaryStatistics?.staticLevelMin != null &&
    ordinaryStatistics?.staticLevelMax != null;

  const waterReliabilityHasLocalEvidence =
    nearbyOrdinaryWellCount5Km > 0 ||
    waterReliabilityHasDepthEvidence ||
    waterReliabilityHasStaticEvidence;

  let waterReliabilityScore = 0;
  const waterReliabilityReasons: string[] = [];

  if (nearbyOrdinaryWellCount1Km >= 2) {
    waterReliabilityScore += 4;
    waterReliabilityReasons.push(
      "Има няколко регистрирани обикновени водовземни съоръжения в радиус 1 km."
    );
  } else if (nearbyOrdinaryWellCount1Km === 1) {
    waterReliabilityScore += 3;
    waterReliabilityReasons.push(
      "Има регистрирано обикновено водовземно съоръжение в радиус 1 km."
    );
  } else if (nearbyOrdinaryWellCount3Km > 0) {
    waterReliabilityScore += 2;
    waterReliabilityReasons.push(
      "Има регистрирани обикновени водовземни съоръжения в радиус 3 km."
    );
  } else if (nearbyOrdinaryWellCount5Km > 0) {
    waterReliabilityScore += 1;
    waterReliabilityReasons.push(
      "Има регистрирани обикновени водовземни съоръжения в радиус 5 km."
    );
  }

  if (
    nearestOrdinaryWellDistanceKm != null &&
    nearestOrdinaryWellDistanceKm <= 1
  ) {
    waterReliabilityScore += 1;
  }

  if (waterReliabilityHasDepthEvidence) {
    waterReliabilityScore += 2;
    waterReliabilityReasons.push(
      "Налични са локални данни за дълбочини на съществуващи съоръжения."
    );
  }

  if (waterReliabilityHasStaticEvidence) {
    waterReliabilityScore += 1;
    waterReliabilityReasons.push(
      "Налични са данни за статични водни нива."
    );
  }

  if (geologyAvailable) {
    waterReliabilityScore += 2;
    waterReliabilityReasons.push(
      "За района има наличен геоложки и хидрогеоложки профил."
    );
  }

  if (
    nearestFaultDistanceKm != null &&
    nearestFaultDistanceKm <= 1
  ) {
    waterReliabilityScore += 1;
    waterReliabilityReasons.push(
      "В близост е картографирана разломна структура като допълнителен структурен фактор."
    );
  }

  let waterReliabilityLabel:
    | "Висока"
    | "Средна"
    | "Ниска"
    | "Недостатъчно локални данни";

  let waterReliabilityText = "";

  if (!waterReliabilityHasLocalEvidence) {
    waterReliabilityLabel =
      "Недостатъчно локални данни";
    waterReliabilityText =
      "Регионалната информация е налична, но липсват достатъчно близки регистрирани съоръжения или измервания, за да се даде надеждна локална оценка.";
  } else if (waterReliabilityScore >= 8) {
    waterReliabilityLabel = "Висока";
    waterReliabilityText =
      "Налични са няколко взаимно допълващи се локални и геоложки показателя за подземни води в района на избраната точка.";
  } else if (waterReliabilityScore >= 4) {
    waterReliabilityLabel = "Средна";
    waterReliabilityText =
      "Налични са положителни локални показатели, но доказателствената база не е достатъчно пълна за висока надеждност.";
  } else {
    waterReliabilityLabel = "Ниска";
    waterReliabilityText =
      "Наличните локални показатели са ограничени и оценката трябва да се приема с повишена несигурност.";
  }

  const waterReliabilityReasonText =
    waterReliabilityReasons
      .slice(0, 3)
      .join(" ");
  const finalCardColors = {
    good: {
      background: "#eef7f5",
      border: "#cfe5de",
      title: "#27644f",
    },
    warn: {
      background: "#fff7e5",
      border: "#ecd7a6",
      title: "#876018",
    },
    neutral: {
      background: "#f1f5f6",
      border: "#d7e1e3",
      title: "#476168",
    },
  };

  if (
    isMineralAreaAnalysis &&
    mineralWaterAreaProfile
  ) {
    return (
      <>
        <MineralAreaPrintReport
          profile={mineralWaterAreaProfile}
          geology={geology}
          faultSpatial={faultSpatial}
        />

        <ProClarityTracker
          userState={
            isAdmin
              ? "admin"
              : "registered"
          }
        />

        <main
          className="sondi-pro-screen"
          style={{
            minHeight: "100vh",
            background:
              "linear-gradient(180deg,#edf7f8 0,#f8fbfc 340px)",
            padding: "34px 18px 70px",
            color: "#20383f",
          }}
        >
          <div
            style={{
              maxWidth: 1180,
              margin: "0 auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent:
                  "space-between",
                alignItems: "center",
                gap: 16,
                flexWrap: "wrap",
                marginBottom: 22,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: ".12em",
                    color: "#16825c",
                  }}
                >
                  SONDI EXPERT
                </div>

                <h1
                  style={{
                    margin: "5px 0 0",
                    fontSize:
                      "clamp(26px,4vw,40px)",
                    color: "#103944",
                  }}
                >
                  Минерален потенциал на района
                </h1>
              </div>

              <Link
                href="/map"
                style={{
                  textDecoration: "none",
                  background: "#0d8055",
                  color: "#fff",
                  padding: "10px 15px",
                  borderRadius: 11,
                  fontWeight: 700,
                }}
              >
                ← Към картата
              </Link>
            </div>

            <MineralAreaAnalysisCard
              profile={mineralWaterAreaProfile}
              geology={geology}
              faultSpatial={faultSpatial}
            />
          </div>
        </main>
      </>
    );
  }

  if (
    isMineralAnalysis &&
    mineralWaterProfile
  ) {
    return (
      <>
        <MineralWaterPrintReport
          profile={mineralWaterProfile}
          geology={geology}
          faultSpatial={faultSpatial}
        />

        {!isPublicMineralAccess && (
          <ProClarityTracker
            userState={isAdmin ? "admin" : "registered"}
          />
        )}

        <main
          className="sondi-pro-screen"
          style={{
            minHeight: "100vh",
            background:
              "linear-gradient(180deg,#edf7f8 0,#f8fbfc 340px)",
            padding: "34px 18px 70px",
            color: "#20383f",
          }}
        >
          <div
            style={{
              maxWidth: 1180,
              margin: "0 auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent:
                  "space-between",
                alignItems: "center",
                gap: 16,
                flexWrap: "wrap",
                marginBottom: 22,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: ".12em",
                    color: "#16825c",
                  }}
                >{isPublicMineralAccess ? "SONDI FREE" : "SONDI EXPERT"}</div>

                <h1
                  style={{
                    margin: "5px 0 0",
                    fontSize:
                      "clamp(26px,4vw,40px)",
                    color: "#103944",
                  }}
                >
                  Подробен анализ на минерален водоизточник
                </h1>
              </div>

              <Link
                href="/map"
                style={{
                  textDecoration: "none",
                  background: "#0d8055",
                  color: "#fff",
                  padding: "10px 15px",
                  borderRadius: 11,
                  fontWeight: 700,
                }}
              >
                ← Към картата
              </Link>
            </div>

            <MineralWaterAnalysisCard
              profile={mineralWaterProfile}
              geology={geology}
              faultSpatial={faultSpatial}
            />
          </div>
        </main>
      </>
    );
  }


  // SONDI_EXPERT_LUNA_CONCLUSION_V1
  // SONDI_HYDRO_PRODUCTION_V2
  const useHydrogeologicalEngine = process.env.SONDI_HYDRO_ENABLED !== "0";

  let expertLunaConclusion: string | null = null;
  console.info("[SONDI_EXPERT_WATER] ROUTE_ENTERED_V2");

  if (
    process.env.SONDI_CLIENT_AI_ENABLED === "true" &&
    process.env.OPENAI_API_KEY &&
    hasExpertAccess &&
    !isPublicMineralAccess &&
    !isMineralAnalysis &&
    !isMineralAreaAnalysis &&
    hasValidCoordinates &&
    Math.abs(Number(lat)) <= 90 &&
    Math.abs(Number(lng)) <= 180
  ) {
    try {

      const lunaStartedAt = performance.now();

      if (
        isSondiLithologyLocationRegistered(
          Number(lat),
          Number(lng)
        )
      ) {

        const shared = await buildSondiLunaSharedContext(
          Number(lat),
          Number(lng)
        );

        const luna =
          useHydrogeologicalEngine ||
          shared.exactDocumentedIntervals.length > 0
            ? null
            : await getSondiLunaGeologicalAnalysis(
                shared.context
              );

        const geologicalParagraphs =
          luna?.regionalParagraphs ?? [];

        const geologicalDepths =
          luna?.depthInterpretations ?? [];

        console.info("[SONDI_EXPERT_WATER] GEOLOGY_READY", geologicalParagraphs.length, geologicalDepths.length);

        // Preserve the deterministic and geological fallback.
        // Leave time for the remainder of the EXPERT response.

        if(performance.now()-lunaStartedAt < 200000){

          const synthesisEngine = useHydrogeologicalEngine
            ? (
                await import(
                  "@/lib/sondi-luna-hydrogeological-analysis"
                )
              ).getSondiLunaHydrogeologicalAnalysis
            : getSondiLunaExpertSynthesis;

          console.info(
            "[SONDI_EXPERT_ENGINE]",
            useHydrogeologicalEngine
              ? "HYDRO_V2"
              : "LEGACY",
            "CONTEXT_MS=" +
              Math.round(performance.now()-lunaStartedAt)
          );

          const synthesis =
            await synthesisEngine({
              scientificContext: shared.context,

              latitude: Number(lat),
              longitude: Number(lng),

              official: {

                chemicalStatus: chemical,
                chemicalRisk,

                quantitativeStatus,
                quantitativeRisk: quantRisk,

                exploitationPercent:
                  Number.isFinite(exploitationPercent)
                    ? exploitationPercent
                    : null,

                monitoringSummary,

                groundwaterBodies:
                  activeGroundwaterAssessments.map(item=>({

                    code: item.code,
                    name: item.name,

                    chemicalStatus: item.chemicalStatus,
                    quantitativeStatus: item.quantitativeStatus,

                    chemicalRisk: item.chemicalRisk,
                    quantitativeRisk: item.quantitativeRisk,

                    problemIndicators: item.problemIndicators,
                    upwardTrend: item.upwardTrend,

                    chemicalMonitoringCount:
                      item.chemicalMonitoring.length,

                    quantitativeMonitoringCount:
                      item.quantitativeMonitoring.length,

                    exceedanceStationCount:
                      item.exceedanceStationCount,

                    exceedanceIndicators:
                      item.exceedanceIndicators

                  })),

                aquifer: {
                  type: geologyAquiferType,
                  waterType: geologyWaterType,
                  horizon: geologyHorizon,
                  pressureType: geologyPressureType,
                  lithology: geologyLithology
                },

                
nearbyFacilities: spatial ? {
  ordinaryWaterFacilities: {
    count1Km: nearbyOrdinaryWellCount1Km,
    count3Km: nearbyOrdinaryWellCount3Km,
    count5Km: nearbyOrdinaryWellCount5Km,
    nearestDistanceKm: nearestOrdinaryWellDistanceKm,
    nearestGroundwaterBody: nearestOrdinaryFacilityGwb || null,
    selectedGroundwaterBody: profile.gwbCode || null,
    statistics: ordinaryStatistics
  },
  mineralWaterFacilities: {
    wellCount5Km: nearbyWellCount5Km,
    springCount5Km: nearbySpringCount5Km,
    nearestWellDistanceKm,
    nearestWellDepthM: nearestWellDepth,
    nearestSpringDistanceKm
  }
} : null,

structuralEvidence: {
  nearestFaultDistanceKm
},


                
evidenceAvailability: {
  geologicalProfileAvailable: geologyAvailable,
  documentedOrdinaryWellDepths: waterReliabilityHasDepthEvidence,
  documentedStaticWaterLevels: waterReliabilityHasStaticEvidence
},


                chemicalSummary: chemicalSummaryText,
                quantitySummary: quantitySummaryText,

                drillingPerspective: drillingPerspectiveText,
                drillingRecommendations: drillingRecommendationParts,

                officialConclusion: professionalConclusionText,

                officialAssessmentTone: proConclusionTone

              },

              geological: {

                regionalParagraphs: geologicalParagraphs,

                conditionalDepthInterpretations:
                  geologicalDepths,

                exactBoreholeId:
                  shared.exactNationalBoreholeId,

                exactDocumentedIntervals:
                  shared.exactDocumentedIntervals.map(interval=>({
                    from_m: interval.from_m,
                    to_m: interval.to_m,
                    material: interval.material_bg,
                    source_ids: interval.source_ids
                  })),

                exactIntervalsHaveOverlap:
                  shared.exactIntervalsHaveOverlap,

                mappedGeology: {
                  status: shared.context.mapStatus,
                  unit: shared.context.mapUnit
                },

                regionalEvidence:
                  shared.context.regionalParagraphs,

                additionalRegionalEvidence:
                  shared.context.extraRegionalParagraphs,

                existingConditionalRows:
                  shared.context.existingConditionalRows,

                boreholeAnalogues:
                  shared.context.analogueContext,

                
spatialDescriptions: shared.context.spatialDescriptions,
nearbyDocumentaryResearch: shared.context.nearbyResearch,
geologicalSheetCandidates: shared.context.sheetCandidates,


              }

            });

          if(synthesis && synthesis.length > 0){

            expertLunaConclusion =
              synthesis.join("\n\n");

            console.info(
              "[SONDI_EXPERT_SYNTHESIS] SUCCESS"
            );

          }

        } else {

          console.warn(
            "[SONDI_EXPERT_SYNTHESIS] TIME_BUDGET_FALLBACK"
          );

        }

      }

    } catch (error) {

      console.warn(
        "[SONDI_EXPERT_LUNA] FALLBACK",
        error instanceof Error
          ? error.name
          : "UNKNOWN"
      );

    }
  }

  const expertFinalConclusionText =
    expertLunaConclusion?.trim() ||
    professionalConclusionText;

  // SONDI_EXPERT_LUNA_CONCLUSION_END

  const lunaAssistantOfficialToken =
    process.env.SONDI_LUNA_ASSISTANT_ENABLED === "1" &&
    user &&
    hasExpertAccess &&
    hasValidCoordinates
      ? signLunaOfficialContext({
          userId: user.id,
          analysisId: analysisId || null,
          latitude: Number(lat),
          longitude: Number(lng),
          conclusion: expertFinalConclusionText
        })
      : null;

  const drillingPerspectiveColors =
    finalCardColors[drillingPerspectiveTone];

  return (
    <>
      {lunaAssistantOfficialToken && (
        <span
          id="sondi-luna-official-context"
          data-token={lunaAssistantOfficialToken}
          hidden
          aria-hidden="true"
        />
      )}
      <ProClarityTracker
        userState={
          isAdmin ? "admin" : "registered"
        }
      />

      <ProPrintReport
        lat={lat}
        lng={lng}
        profile={profile}
        assessments={activeGroundwaterAssessments}
        faultSpatial={faultSpatial}
        spatial={spatial}
        surfaceWaterWetness={surfaceWaterWetness}
        exploitation={exploitation}
        quantitySummaryTitle={quantitySummaryTitle}
        quantitySummaryText={quantitySummaryText}
        chemicalSummaryTitle={chemicalSummaryTitle}
        chemicalSummaryText={chemicalSummaryText}
        monitoringSummary={monitoringSummary}
        drillingPerspectiveTitle={drillingPerspectiveTitle}
        drillingPerspectiveText={drillingPerspectiveText}
        drillingRecommendationTitle={drillingRecommendationTitle}
        drillingRecommendationParts={drillingRecommendationParts}
        professionalConclusionText={expertFinalConclusionText}
      />

      <main className="sondi-pro-screen" style={{
        minHeight: "100vh",
      background:
        "linear-gradient(180deg,#edf7f8 0,#f8fbfc 340px)",
      padding: "34px 18px 70px",
      color: "#20383f",
    }}>
      <div style={{
        maxWidth: 1180,
        margin: "0 auto",
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}>
          <div>
            <div style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: ".12em",
              color: "#16825c",
            }}>
              SONDI EXPERT
            </div>

            <h1 style={{
              margin: "5px 0 0",
              fontSize: "clamp(28px,4vw,44px)",
              color: "#103944",
            }}>
              Анализ на избрана точка
            </h1>
          </div>

          <Link
            href="/map"
            style={{
              textDecoration: "none",
              background: "#0d8055",
              color: "#fff",
              padding: "10px 15px",
              borderRadius: 11,
              fontWeight: 700,
            }}
          >
            ← Към картата
          </Link>
        </div>

        <section style={{
          marginTop: 24,
          background: "#103e49",
          borderRadius: 22,
          padding: "24px clamp(18px,4vw,34px)",
          color: "#fff",
        }}>
          <div style={{
            fontSize: 12,
            opacity: .72,
            fontWeight: 700,
          }}>
            АНАЛИЗИРАНА ТОЧКА
          </div>

          <div style={{
            marginTop: 8,
            fontSize: 26,
            fontWeight: 800,
          }}>
            {lat && lng
              ? `${lat}, ${lng}`
              : "Точката ще бъде подадена от картата"}
          </div>

          <div style={{
            marginTop: 16,
            fontSize: 12,
            opacity: .68,
          }}>
            Подземно водно тяло
          </div>

          <div style={{
            marginTop: 3,
            fontSize: 18,
            fontWeight: 700,
          }}>
            {profile.identity.nameBg ||
              "Наименование не е намерено"}
          </div>

          <div style={{
            marginTop: 5,
            opacity: .75,
            fontFamily: "monospace",
          }}>
            {profile.gwbCode}
          </div>

          {activeGroundwaterAssessments.length > 1 ? (
            <div style={{
              marginTop: 18,
              padding: "13px 14px",
              borderRadius: 12,
              background: "rgba(255,255,255,.08)",
              border: "1px solid rgba(255,255,255,.18)",
            }}>
              <div style={{
                fontSize: 12,
                fontWeight: 900,
              }}>
                {"\u041f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430"}
              </div>

              <div style={{
                marginTop: 6,
                fontSize: 13,
                lineHeight: 1.55,
                opacity: .92,
              }}>
                {`\u0412 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430 \u0441\u0435 \u043f\u0440\u0438\u043f\u043e\u043a\u0440\u0438\u0432\u0430\u0442 ${activeGroundwaterAssessments.length} \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430. \u0421\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435\u0442\u043e \u0441\u0435 \u043e\u0446\u0435\u043d\u044f\u0432\u0430 \u0437\u0430 \u0432\u0441\u044f\u043a\u043e \u0442\u044f\u043b\u043e \u043f\u043e\u043e\u0442\u0434\u0435\u043b\u043d\u043e.`}
              </div>

              <div style={{
                display: "grid",
                gap: 9,
                marginTop: 11,
              }}>
                {activeGroundwaterAssessments.map(
                  (item) => (
                    <div
                      key={item.code}
                      style={{
                        padding: "10px 11px",
                        borderRadius: 9,
                        background: "rgba(0,0,0,.14)",
                      }}
                    >
                      <div style={{
                        fontWeight: 800,
                        fontSize: 13,
                      }}>
                        {item.name}
                      </div>

                      <div style={{
                        marginTop: 2,
                        fontSize: 11,
                        fontFamily: "monospace",
                        opacity: .75,
                      }}>
                        {item.code}
                      </div>

                      <div style={{
                        marginTop: 7,
                        fontSize: 12,
                        lineHeight: 1.55,
                      }}>
                        {"\u0425\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435: "}
                        <strong>
                          {item.chemicalStatus ??
                            "\u041d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438"}
                        </strong>

                        <br />

                        {"\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435: "}
                        <strong>
                          {item.quantitativeStatus ??
                            "\u041d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438"}
                        </strong>

                        {item.problemIndicators ? (
                          <>
                            <br />
                            {"\u041f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438: "}
                            <strong>
                              {String(
                                item.problemIndicators
                              )}
                            </strong>
                          </>
                        ) : null}


                        {item.chemicalRisk ? (
                          <>
                            <br />
                            {"\u0425\u0438\u043c\u0438\u0447\u0435\u043d \u0440\u0438\u0441\u043a: "}
                            <strong>
                              {String(
                                item.chemicalRisk
                              )}
                            </strong>
                          </>
                        ) : null}

                        {item.upwardTrend ? (
                          <>
                            <br />
                            {"\u0412\u044a\u0437\u0445\u043e\u0434\u044f\u0449\u0430 \u0442\u0435\u043d\u0434\u0435\u043d\u0446\u0438\u044f: "}
                            <strong>
                              {String(
                                item.upwardTrend
                              )}
                            </strong>
                          </>
                        ) : null}
                      </div>
                    </div>
                  )
                )}
              </div>

              <div style={{
                marginTop: 11,
                padding: "9px 10px",
                borderRadius: 9,
                background: "rgba(255,255,255,.07)",
                border: "1px solid rgba(255,255,255,.13)",
                fontSize: 12,
                lineHeight: 1.55,
              }}>
                <strong>
                  {"\u041e\u0431\u0449\u0430 \u0438\u043d\u0442\u0435\u0440\u043f\u0440\u0435\u0442\u0430\u0446\u0438\u044f: "}
                </strong>

                {aggregateChemicalStatus ===
                "\u0421\u043c\u0435\u0441\u0435\u043d\u043e"
                  ? "\u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438\u0442\u0435 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430 \u0441\u0430 \u0441 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435. \u041d\u0435\u043e\u0431\u0445\u043e\u0434\u0438\u043c\u0430 \u0435 \u0434\u0438\u0444\u0435\u0440\u0435\u043d\u0446\u0438\u0440\u0430\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0441\u043f\u043e\u0440\u0435\u0434 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u0438\u044f \u0432\u043e\u0434\u043e\u043d\u043e\u0441\u0435\u043d \u0445\u043e\u0440\u0438\u0437\u043e\u043d\u0442."
                  : aggregateChemicalStatus ===
                    "\u041d\u0435\u043f\u044a\u043b\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                    ? "\u0437\u0430 \u0447\u0430\u0441\u0442 \u043e\u0442 \u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438\u0442\u0435 \u0442\u0435\u043b\u0430 \u043b\u0438\u043f\u0441\u0432\u0430 \u043f\u044a\u043b\u043d\u0430 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430."
                    : `\u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438\u0442\u0435 \u0442\u0435\u043b\u0430 \u0441\u0430 \u0441 \u0435\u0434\u043d\u0430\u043a\u0432\u0430 \u043e\u0431\u043e\u0431\u0449\u0435\u043d\u0430 \u0445\u0438\u043c\u0438\u0447\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430: ${aggregateChemicalStatus ?? "\u043d\u044f\u043c\u0430 \u0434\u0430\u043d\u043d\u0438"}.`}
              </div>
            </div>
          ) : null}

          {additionalGroundwaterProfiles.length > 0 ? (
            <div style={{
              marginTop: 18,
              paddingTop: 15,
              borderTop: "1px solid rgba(255,255,255,.18)",
            }}>
              <div style={{
                fontSize: 11,
                fontWeight: 800,
                opacity: .7,
                textTransform: "uppercase",
                letterSpacing: ".04em",
              }}>
                {"\u0414\u043e\u043f\u044a\u043b\u043d\u0438\u0442\u0435\u043b\u043d\u0438 \u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438 \u041f\u0412\u0422 / \u0445\u043e\u0440\u0438\u0437\u043e\u043d\u0442\u0438"}
              </div>

              <div style={{
                display: "grid",
                gap: 8,
                marginTop: 9,
              }}>
                {additionalGroundwaterProfiles.map(
                  (additionalProfile) => (
                    <div
                      key={additionalProfile.gwbCode}
                      style={{
                        padding: "9px 11px",
                        borderRadius: 10,
                        background: "rgba(255,255,255,.08)",
                        border: "1px solid rgba(255,255,255,.12)",
                      }}
                    >
                      <div style={{
                        fontSize: 13,
                        fontWeight: 700,
                      }}>
                        {additionalProfile.identity.nameBg ||
                          "\u041d\u0430\u0438\u043c\u0435\u043d\u043e\u0432\u0430\u043d\u0438\u0435\u0442\u043e \u043d\u0435 \u0435 \u043d\u0430\u043c\u0435\u0440\u0435\u043d\u043e"}
                      </div>

                      <div style={{
                        marginTop: 3,
                        opacity: .72,
                        fontSize: 12,
                        fontFamily: "monospace",
                      }}>
                        {additionalProfile.gwbCode}
                      </div>
                    </div>
                  )
                )}
              </div>

              <div style={{
                marginTop: 9,
                fontSize: 11,
                lineHeight: 1.45,
                opacity: .66,
              }}>
                {"\u041f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430 \u043c\u043e\u0433\u0430\u0442 \u0434\u0430 \u0441\u0435 \u043f\u0440\u0438\u043f\u043e\u043a\u0440\u0438\u0432\u0430\u0442 \u043f\u043b\u0430\u043d\u043e\u0432\u043e \u0432 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u0438 \u0445\u0438\u0434\u0440\u043e\u0433\u0435\u043e\u043b\u043e\u0436\u043a\u0438 \u043d\u0438\u0432\u0430. \u0414\u0430\u043d\u043d\u0438\u0442\u0435 \u0438\u043c \u0441\u0435 \u0437\u0430\u043f\u0430\u0437\u0432\u0430\u0442 \u043e\u0442\u0434\u0435\u043b\u043d\u043e."}
              </div>
            </div>
          ) : null}
        </section>

        <div style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(190px,1fr))",
          gap: 12,
          marginTop: 16,
        }}>
          <Status
            label="Химично състояние"
            help="Официална обща оценка за качеството на цялото подземно водно тяло. Не е лабораторен резултат за конкретен имот."
            value={chemical}
            tone={
              String(chemical).trim().toLowerCase() === "\u043b\u043e\u0448\u043e"
                ? "bad"
                : String(chemical).trim().toLowerCase() === "\u0434\u043e\u0431\u0440\u043e"
                  ? "good"
                  : "neutral"
            }
          />

          <Status
            label="Химичен риск"
            help="Показва дали има риск водното тяло да не постигне или запази добро химично състояние през периода на ПУРБ."
            value={chemicalRisk}
            tone={
              String(chemicalRisk)
                .toLowerCase()
                .includes("не в риск")
                ? "good"
                : String(chemicalRisk)
                    .toLowerCase()
                    .includes("в риск")
                  ? "bad"
                  : "neutral"
            }
          />

          <Status
            label="Количествено състояние"
            help="Оценява общия баланс между наличния подземен воден ресурс и водовземането. Не показва очаквания дебит в конкретната точка."
            value={quantitativeStatus}
            tone={
              String(quantitativeStatus).trim().toLowerCase() === "\u0434\u043e\u0431\u0440\u043e"
                ? "good"
                : String(quantitativeStatus).trim().toLowerCase() === "\u043b\u043e\u0448\u043e"
                  ? "warn"
                  : "neutral"
            }
          />

          <Status
            label="Количествен риск"
            help="Показва дали има риск водното тяло да не постигне или запази добро количествено състояние."
            value={quantRisk}
            tone={
              String(quantRisk)
                .toLowerCase()
                .includes("не в риск")
                ? "good"
                : String(quantRisk)
                    .toLowerCase()
                    .includes("в риск")
                  ? "bad"
                  : "neutral"
            }
          />

          <Status
            label="Експлоатационен индекс"
            help="Показва каква част от разполагаемия ресурс се използва. Например стойност 0,58 означава приблизително 58% използван ресурс."
            value={
              exploitation == null
                ? "Няма данни"
                : Number(exploitation)
                    .toLocaleString("bg-BG", {
                      maximumFractionDigits: 2,
                    })
            }
            tone={
              exploitation >= .75
                ? "bad"
                : exploitation >= .5
                  ? "warn"
                  : "neutral"
            }
          />
        </div>

        <div className="sondi-pro-grid" style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(340px,1fr))",
          gap: 16,
          marginTop: 26,
        }}>
          <Card
            title="1. Местоположение и подземно водно тяло"
            knowledgeHref="/knowledge/groundwater/groundwater-body"
            subtitle="Основна идентификация на анализираната точка."
          >
            <Row
              label="Координати"
              value={
                lat && lng
                  ? `${lat}, ${lng}`
                  : "Ще се подадат от картата"
              }
            />
            <Row
              label="ПВТ"
              value={profile.identity.nameBg}
            />
            <Row
              label="Код"
              value={profile.gwbCode}
            />
          </Card>

          {mineralWaterProfile && (
            <MineralWaterAnalysisCard
              profile={mineralWaterProfile}
              geology={geology}
              faultSpatial={faultSpatial}
            />
          )}

          <Card
            title="2. Геология и хидрогеология"
            knowledgeHref="/knowledge/geology"
            subtitle={
              geologyAvailable
                ? "Разбираема характеристика на водоносния хоризонт и геоложките условия."
                : "Все още няма налична официална геоложка характеристика."
            }
          >
            {geologyAvailable ? (
              <>
                <div style={{
                  padding: "15px 16px",
                  background: "#eef7f8",
                  border: "1px solid #d4e8e9",
                  borderRadius: 12,
                  color: "#194851",
                  fontSize: 14,
                  lineHeight: 1.6,
                }}>
                  <div style={{
                    fontWeight: 800,
                    marginBottom: 7,
                  }}>
                    Какъв е водоносният хоризонт?
                  </div>

                  <div>
                    {geologySummary}
                  </div>
                </div>

                <div style={{
                  marginTop: 12,
                }}>
                  <Row
                    label="Тип водоносен хоризонт"
                    value={String(geologyAquiferType)}
                  />

                  {geologyWaterType && (
                    <Row
                      label="Тип подземни води"
                      value={String(geologyWaterType)}
                    />
                  )}

                  {geologyHorizon && (
                    <Row
                      label="Хидрогеоложки хоризонт"
                      value={String(geologyHorizon)}
                    />
                  )}

                  {geologyPressureType && (
                    <Row
                      label="Характер на водите"
                      value={String(geologyPressureType)}
                    />
                  )}

                  {geologyAquiferThickness != null && (
                    <Row
                      label="Дебелина на водоносния пласт"
                      value={`${geologyAquiferThickness} m`}
                    />
                  )}
                </div>

                <details style={{
                  marginTop: 12,
                  border: "1px solid #e1e9eb",
                  borderRadius: 10,
                  background: "#fff",
                }}>
                  <summary style={{
                    padding: "11px 13px",
                    cursor: "pointer",
                    fontWeight: 700,
                    color: "#24545d",
                    fontSize: 13,
                  }}>
                    Виж подробните официални данни
                  </summary>

                  <div style={{
                    padding: "0 13px 12px",
                  }}>
                    {geologyLithology && (
                      <Row
                        label="Геоложки строеж"
                        value={String(geologyLithology)}
                      />
                    )}

                    {geology?.lithostratigraphic_units && (
                      <Row
                        label="Геоложки единици"
                        value={
                          String(
                            geology.lithostratigraphic_units
                          )
                        }
                      />
                    )}

                    {geology?.tectonic_unit && (
                      <Row
                        label="Тектонска единица"
                        value={
                          String(geology.tectonic_unit)
                        }
                      />
                    )}

                    {geology?.collector_type && (
                      <Row
                        label="Водоносен колектор"
                        value={
                          String(geology.collector_type)
                        }
                      />
                    )}

                    {geology?.recharge_cover_layers && (
                      <Row
                        label="Покриващи пластове"
                        value={
                          String(
                            geology.recharge_cover_layers
                          )
                        }
                      />
                    )}

                    {geology?.filtration_coefficient_m_day != null && (
                      <Row
                        label="Коефициент на филтрация"
                        value={
                          `${geology.filtration_coefficient_m_day} m/ден`
                        }
                      />
                    )}

                    {geology?.transmissivity_m2_day != null && (
                      <Row
                        label="Проводимост на пласта"
                        value={
                          `${geology.transmissivity_m2_day} m²/ден`
                        }
                      />
                    )}

                    {geology?.porosity_percent != null && (
                      <Row
                        label="Порестост"
                        value={
                          `${geology.porosity_percent}%`
                        }
                      />
                    )}

                    {geology?.infiltration_percent != null && (
                      <Row
                        label="Инфилтрация"
                        value={
                          `${geology.infiltration_percent}%`
                        }
                      />
                    )}

                    {geology?.vertical_horizons != null && (
                      <Row
                        label="Вертикални хоризонти"
                        value={
                          String(
                            geology.vertical_horizons
                          )
                        }
                      />
                    )}

                    {geology?.area_km2 != null && (
                      <Row
                        label="Площ на водното тяло"
                        value={
                          `${Number(
                            geology.area_km2
                          ).toFixed(2)} km²`
                        }
                      />
                    )}

                    {geology?.river_basin && (
                      <Row
                        label="Поречие"
                        value={
                          String(geology.river_basin)
                        }
                      />
                    )}

                    {geology?.location && (
                      <Row
                        label="Местоположение"
                        value={
                          String(geology.location)
                        }
                      />
                    )}

                    {geology?.settlements && (
                      <Row
                        label="Населени места"
                        value={
                          String(geology.settlements)
                        }
                      />
                    )}

                    {geology?.monitoring_count != null && (
                      <Row
                        label="Мониторингови пунктове"
                        value={
                          String(
                            geology.monitoring_count
                          )
                        }
                      />
                    )}

                    <div style={{
                      marginTop: 10,
                      color: "#667b82",
                      fontSize: 11,
                      lineHeight: 1.5,
                    }}>
                      Източник: {geology?.source}
                      {" "}
                      Данните се отнасят за цялото
                      подземно водно тяло.
                    </div>
                  </div>
                </details>
              </>
            ) : (
              <div style={{
                padding: 12,
                background: "#f5f8f9",
                borderRadius: 10,
                color: "#708187",
                fontSize: 13,
              }}>
                Няма налични официални геоложки данни.
              </div>
            )}

            {blackSeaGis?.isInsideProtectionZone && (
              <div style={{
                marginTop: 16,
                padding: "14px 15px",
                borderRadius: 12,
                border: "2px solid #d39b25",
                background: "#fff4d6",
                color: "#624508",
                fontSize: 13,
                lineHeight: 1.65,
              }}>
                <strong>
                  Избраната точка попада в официална
                  санитарно-охранителна зона
                </strong>

                {blackSeaGis?.protectionZonesAtPoint?.map(
                  (zone: any, index: number) => (
                    <div
                      key={
                        String(
                          zone.properties
                            ?.source_object_id ||
                          index
                        ) +
                        "-" +
                        String(
                          zone.properties
                            ?.protection_belt ||
                          ""
                        )
                      }
                      style={{ marginTop: 8 }}
                    >
                      <strong>
                        {zone.properties
                          ?.protection_belt ||
                          "Неуточнен пояс"}
                      </strong>

                      {zone.properties
                        ?.establishment_order
                        ? ` — ${zone.properties.establishment_order}`
                        : ""}

                      {zone.properties
                        ?.competent_authority
                        ? `; орган: ${zone.properties.competent_authority}`
                        : ""}
                    </div>
                  )
                )}

                <div style={{ marginTop: 9 }}>
                  Проверено по точните официални GIS
                  граници. Преди сондиране трябва да
                  се провери приложимият режим.
                </div>
              </div>
            )}

            {blackSeaAdditionalRegisters && (
              <div style={{
                marginTop: 16,
                padding: "14px 15px",
                borderRadius: 12,
                border: "1px solid #d4e8e9",
                background: "#f5faf9",
                color: "#194851",
                fontSize: 13,
                lineHeight: 1.6,
              }}>
                <div style={{
                  fontWeight: 800,
                  marginBottom: 8,
                }}>
                  Официални хидрогеоложки проучвания и защита
                </div>

                <Row
                  label="Регистрирани проучвания за водното тяло"
                  value={
                    blackSeaAdditionalRegisters
                      ?.investigation_count ?? 0
                  }
                />

                {officialInvestigationDepths.length > 0 && (
                  <Row
                    label="Проектни дълбочини на проучванията"
                    value={
                      `${Math.min(
                        ...officialInvestigationDepths
                      )} – ${Math.max(
                        ...officialInvestigationDepths
                      )} m`
                    }
                  />
                )}

                <Row
                  label="Регистрирани санитарно-охранителни зони"
                  value={
                    blackSeaAdditionalRegisters
                      ?.protection_zone_count ?? 0
                  }
                />

                {Number(
                  blackSeaAdditionalRegisters
                    ?.terminated_protection_zone_count ?? 0
                ) > 0 && (
                  <Row
                    label="Потвърдено прекратени зони"
                    value={
                      blackSeaAdditionalRegisters
                        .terminated_protection_zone_count
                    }
                  />
                )}

                {Number(
                  blackSeaAdditionalRegisters
                    ?.protection_zones_requiring_manual_verification_count ?? 0
                ) > 0 && (
                  <Row
                    label="Зони за допълнителна проверка"
                    value={
                      blackSeaAdditionalRegisters
                        .protection_zones_requiring_manual_verification_count
                    }
                  />
                )}

                {Array.isArray(
                  blackSeaAdditionalRegisters
                    ?.protection_zone_settlements
                ) &&
                  blackSeaAdditionalRegisters
                    .protection_zone_settlements.length > 0 && (
                    <Row
                      label="Населени места със зони"
                      value={
                        blackSeaAdditionalRegisters
                          .protection_zone_settlements
                          .slice(0, 6)
                          .join(", ")
                      }
                    />
                  )}

                {officialHydrogeologicalInvestigations.length > 0 ? (
                  <div style={{
                    marginTop: 14,
                    padding: "12px 13px",
                    borderRadius: 10,
                    background: "#eaf5ef",
                    border: "1px solid #cfe4d7",
                    color: "#244b39",
                    lineHeight: 1.65,
                  }}>
                    <strong>
                      Какво означават тези проучвания?
                    </strong>

                    <div style={{ marginTop: 7 }}>
                      За това подземно водно тяло има{" "}
                      {officialHydrogeologicalInvestigations.length}{" "}
                      официално регистрирани{" "}
                      {officialHydrogeologicalInvestigations.length === 1
                        ? "хидрогеоложко проучване"
                        : "хидрогеоложки проучвания"}.

                      {officialInvestigationDepths.length > 0 && (
                        <>
                          {" "}В тях са предвиждани проектни
                          дълбочини{" "}
                          {Math.min(
                            ...officialInvestigationDepths
                          ) === Math.max(
                            ...officialInvestigationDepths
                          )
                            ? `около ${Math.min(
                                ...officialInvestigationDepths
                              )} m`
                            : `между ${Math.min(
                                ...officialInvestigationDepths
                              )} и ${Math.max(
                                ...officialInvestigationDepths
                              )} m`}.
                        </>
                      )}

                      {" "}Тези данни показват как е проучван
                      същият водоносен хоризонт и служат като
                      предварителен ориентир, но не гарантират
                      вода или същата дълбочина в избрания имот.
                    </div>
                  </div>
                ) : (
                  <div style={{
                    marginTop: 14,
                    padding: "12px 13px",
                    borderRadius: 10,
                    background: "#f6f7f7",
                    color: "#52656b",
                    lineHeight: 1.65,
                  }}>
                    За това подземно водно тяло няма налични
                    регистрирани хидрогеоложки проучвания в
                    използвания допълнителен официален регистър.
                  </div>
                )}

                {Number(
                  blackSeaAdditionalRegisters
                    ?.protection_zone_count ?? 0
                ) > 0 && (
                  <div style={{
                    marginTop: 10,
                    padding: "12px 13px",
                    borderRadius: 10,
                    background: "#fff8e8",
                    border: "1px solid #f0dfaf",
                    color: "#70531c",
                    lineHeight: 1.65,
                  }}>
                    <strong>
                      Какво означават санитарните зони?
                    </strong>

                    <div style={{ marginTop: 7 }}>
                      За същото подземно водно тяло са
                      регистрирани{" "}
                      {
                        blackSeaAdditionalRegisters
                          .protection_zone_count
                      }{" "}
                      санитарно-охранителни{" "}
                      {Number(
                        blackSeaAdditionalRegisters
                          .protection_zone_count
                      ) === 1
                        ? "зона"
                        : "зони"}.

                      {" "}При планиране на сондаж трябва да
                      се провери приложимият режим. Данните
                      тук са за цялото водно тяло, а
                      избраната точка се проверява отделно
                      по официалните GIS граници на
                      санитарно-охранителните пояси.
                    </div>
                  </div>
                )}

                <div style={{
                  marginTop: 10,
                  color: "#60757a",
                  fontSize: 12,
                }}>
                  Проучванията са проектни данни, а не доказателство
                  за действащи сондажи. Санитарните зони са посочени
                  за цялото водно тяло; няма налични точни граници
                  за конкретния имот.
                </div>
              </div>
            )}
          </Card>

          {faultSpatial && lat && lng && (
            <Card
              title={"\u0032\u0041\u002e \u0420\u0430\u0437\u043b\u043e\u043c\u043d\u0430 \u0434\u0435\u0439\u043d\u043e\u0441\u0442"}
              knowledgeHref="/knowledge/groundwater/active-faults"
              subtitle={"\u0410\u043a\u0442\u0438\u0432\u043d\u0438 GEM \u0440\u0430\u0437\u043b\u043e\u043c\u0438 \u0438 MRRB \u0440\u0430\u0437\u043b\u043e\u043c\u043d\u0438 \u043a\u043e\u0440\u0438\u0434\u043e\u0440\u0438 \u043e\u043a\u043e\u043b\u043e \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430."}
            >
              <FaultActivityMap
                faultSpatial={faultSpatial}
                lat={Number(lat)}
                lng={Number(lng)}
              />
            </Card>
          )}

          {surfaceWaterWetness?.status === "OK" && (
            <Card
              title="Повърхностна вода и влажност"
              subtitle="Copernicus HRL Water and Wetness 2018 · 10 m · исторически повърхностен контекст."
            >
              <div
                style={{
                  display: "grid",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    background: "#eef7f7",
                    border: "1px solid #cfe5e5",
                  }}
                >
                  <strong>
                    Клас в избраната точка:
                  </strong>{" "}
                  {surfaceWaterWetness.point_class_bg ||
                    "няма класификация"}
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      padding: 12,
                      border: "1px solid #e3e8e8",
                      borderRadius: 10,
                    }}
                  >
                    <strong>Радиус 100 m</strong>
                    <br />
                    Вода или влажна повърхност:{" "}
                    {surfaceWaterWetness
                      .radius_100m
                      ?.water_or_wet_percent != null
                      ? `${surfaceWaterWetness.radius_100m.water_or_wet_percent}%`
                      : "няма данни"}
                  </div>

                  <div
                    style={{
                      padding: 12,
                      border: "1px solid #e3e8e8",
                      borderRadius: 10,
                    }}
                  >
                    <strong>Радиус 300 m</strong>
                    <br />
                    Вода или влажна повърхност:{" "}
                    {surfaceWaterWetness
                      .radius_300m
                      ?.water_or_wet_percent != null
                      ? `${surfaceWaterWetness.radius_300m.water_or_wet_percent}%`
                      : "няма данни"}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: "#52605d",
                  }}
                >
                  Данните описват появата на повърхностна
                  вода и влажни повърхности през периода
                  2012–2018. Те се използват само като
                  допълнителен повърхностен контекст и не
                  доказват наличие, дълбочина или дебит на
                  подземни води.
                </div>

                {(
                  surfaceWaterWetness.radius_100m &&
                  !surfaceWaterWetness.radius_100m
                    .coverage_complete
                ) ||
                (
                  surfaceWaterWetness.radius_300m &&
                  !surfaceWaterWetness.radius_300m
                    .coverage_complete
                ) ? (
                  <div
                    style={{
                      fontSize: 13,
                      color: "#8a5a00",
                    }}
                  >
                    Част от анализирания радиус е извън
                    наличното raster покритие и процентите
                    трябва да се разглеждат като непълни.
                  </div>
                ) : null}
              </div>
            </Card>
          )}

          <Card
            title="3. Количествен ресурс"
            knowledgeHref="/knowledge/resources/quantitative-resource"
            subtitle="Разбираемо обобщение на водния баланс и използването на ресурса."
          >
            <div style={{
              padding: 14,
              borderRadius: 12,
              background:
                quantitySummaryColors.background,
              border:
                `1px solid ${quantitySummaryColors.border}`,
              color: "#38535b",
                fontSize: 14,
              lineHeight: 1.65,
            }}>
              <div style={{
                fontWeight: 900,
                color: quantitySummaryColors.title,
                marginBottom: 6,
              }}>
                {quantitySummaryTitle}
              </div>

              {quantitySummaryText}
            </div>

            <div style={{
              marginTop: 12,
              padding: 11,
              borderRadius: 10,
              background: "#f5f8f9",
              color: "#61767c",
              fontSize: 12,
              lineHeight: 1.55,
            }}>
              Оценката е за цялото подземно водно
              тяло и не определя очаквания дебит
              в конкретния имот.
            </div>

            <details style={{
              marginTop: 14,
              border: "1px solid #dce8eb",
              borderRadius: 11,
              padding: 12,
              background: "#f8fbfc",
            }}>
              <summary style={{
                cursor: "pointer",
                fontWeight: 900,
                color: "#245663",
              }}>
                Виж подробните данни за ресурса
              </summary>

              <div style={{
                marginTop: 14,
                display: "grid",
                gap: 16,
              }}>
                <section>
                  <div style={{
                    fontWeight: 900,
                    marginBottom: 7,
                  }}>
                    Воден баланс
                  </div>

                  {blackSeaRegisterResource ? (
                    <>
                      <Row
                        label="Актуалност на официалния регистър"
                        value={
                          blackSeaRegisterPeriod ??
                          "Няма посочен период"
                        }
                      />

                      <Row
                        label="Естествен ресурс"
                        value={
                          blackSeaRegisterResource.natural_resource_l_s != null
                            ? `${formatNumber(
                                blackSeaRegisterResource.natural_resource_l_s
                              )} l/s`
                            : "Няма налични данни"
                        }
                      />

                      <Row
                        label="Ресурс за водните екосистеми"
                        value={
                          blackSeaRegisterResource.ecosystem_requirement_l_s != null
                            ? `${formatNumber(
                                blackSeaRegisterResource.ecosystem_requirement_l_s
                              )} l/s`
                            : "Няма налични данни"
                        }
                      />
                    </>
                  ) : null}
                  <Row
                    label="Разполагаем ресурс"
                    value={
                      waterBalance?.available_resource_l_s != null
                        ? `${formatNumber(
                            waterBalance.available_resource_l_s
                          )} l/s`
                        : abstraction?.available_resource_lps != null
                          ? `${formatNumber(
                              abstraction.available_resource_lps
                            )} l/s`
                          : "—"
                    }
                  />

                  <Row
                    label="Общо водовземане"
                    value={
                      waterBalance?.total_abstraction_m3_y != null
                        ? `${formatNumber(
                            waterBalance.total_abstraction_m3_y
                          )} m³/год.`
                        : abstraction?.permitted_total_lps != null
                          ? `${formatNumber(
                              abstraction.permitted_total_lps
                            )} l/s`
                          : "—"
                    }
                  />

                  <Row
                    label="Самоснабдяване на населението"
                    value={
                      waterBalance?.citizen_self_supply_m3_y != null
                        ? `${formatNumber(
                            waterBalance.citizen_self_supply_m3_y
                          )} m³/год.`
                        : "—"
                    }
                  />

                  {blackSeaRegisterResource ? (
                    <>
                      <Row
                        label="Разрешено водовземане"
                        value={
                          blackSeaRegisterResource.authorized_abstraction_l_s != null
                            ? `${formatNumber(
                                blackSeaRegisterResource.authorized_abstraction_l_s
                              )} l/s`
                            : "Няма налични данни"
                        }
                      />

                      <Row
                        label="Водовземане за собствени потребности"
                        value={
                          blackSeaRegisterResource.household_abstraction_l_s != null
                            ? `${formatNumber(
                                blackSeaRegisterResource.household_abstraction_l_s
                              )} l/s`
                            : "Няма налични данни"
                        }
                      />

                      <Row
                        label="Свободен ресурс"
                        value={
                          blackSeaRegisterResource.free_resource_l_s != null
                            ? `${formatNumber(
                                blackSeaRegisterResource.free_resource_l_s
                              )} l/s`
                            : "Няма налични данни"
                        }
                      />
                    </>
                  ) : null}
                  <Row
                    label="Количествено състояние"
                    value={quantitativeStatus}
                  />

                  <Row
                    label="Експлоатационен индекс"
                    value={
                      exploitation == null
                        ? "—"
                        : formatNumber(
                            exploitation,
                            3
                          )
                    }
                  />

                  <Row
                    label="Използван ресурс"
                    value={
                      exploitationPercent == null
                        ? "—"
                        : `${formatNumber(
                            exploitationPercent,
                            0
                          )}% — ${quantityLoad} натоварване`
                    }
                  />

                  <Row
                    label="Официален количествен риск"
                    value={quantRisk}
                  />

                  {blackSeaSection2Quantitative ? (
                    <>
                      <Row
                        label="Официална оценка на водовземането"
                        value={
                          blackSeaSection2Quantitative
                            .exploitation_assessment ??
                          "Няма налични данни"
                        }
                      />

                      <Row
                        label="Въздействие върху ресурса"
                        value={
                          blackSeaSection2Quantitative
                            .impact_assessment ??
                          "Няма налични данни"
                        }
                      />

                      <Row
                        label="Достоверност на количествената оценка"
                        value={
                          blackSeaSection2Quantitative
                            .confidence ??
                          "Няма налични данни"
                        }
                      />
                    </>
                  ) : null}
                </section>

                {abstractionByUse ? (
                  <section>
                    <div style={{
                      fontWeight: 900,
                      marginBottom: 7,
                    }}>
                      Водовземане по предназначение
                    </div>

                    <Row
                      label="Обществено водоснабдяване"
                      value={`${formatNumber(
                        abstractionByUse.public_water_supply_l_s
                      )} l/s`}
                    />
                    <Row
                      label="Земеделие"
                      value={`${formatNumber(
                        abstractionByUse.agriculture_l_s
                      )} l/s`}
                    />
                    <Row
                      label="Промишленост"
                      value={`${formatNumber(
                        abstractionByUse.industry_l_s
                      )} l/s`}
                    />
                    <Row
                      label="Аквакултури"
                      value={`${formatNumber(
                        abstractionByUse.aquaculture_l_s
                      )} l/s`}
                    />
                    <Row
                      label="Битово самоснабдяване"
                      value={`${formatNumber(
                        abstractionByUse.household_self_supply_l_s
                      )} l/s`}
                    />
                    <Row
                      label="Туризъм и рекреация"
                      value={`${formatNumber(
                        abstractionByUse.tourism_recreation_l_s
                      )} l/s`}
                    />
                    <Row
                      label="Други цели"
                      value={`${formatNumber(
                        abstractionByUse.other_l_s
                      )} l/s`}
                    />
                  </section>
                ) : null}
              </div>
            </details>
          </Card>
          <Card
            title="4. Натиск и риск от замърсяване"
            knowledgeHref="/knowledge/water-quality/chemical-risk"
            subtitle="Ясно заключение и подробни официални данни в падащо меню."
          >
            <div style={{
              padding: 14,
              borderRadius: 12,
              background:
                pressureSummaryTone === "warn"
                  ? "#fff4e5"
                  : pressureSummaryTone === "good"
                    ? "#eaf7ef"
                    : "#f1f5f6",
              border:
                pressureSummaryTone === "warn"
                  ? "1px solid #efc27b"
                  : pressureSummaryTone === "good"
                    ? "1px solid #aad8ba"
                    : "1px solid #d4dfe2",
            }}>
              <div style={{
                fontSize: 17,
                fontWeight: 800,
                color:
                  pressureSummaryTone === "warn"
                    ? "#8a4f00"
                    : pressureSummaryTone === "good"
                      ? "#25633a"
                      : "#45616a",
              }}>
                {pressureSummaryTitle}
              </div>

              <div style={{
                marginTop: 7,
                color: "#314d55",
                fontSize: 14,
                lineHeight: 1.6,
              }}>
                {pressureSummaryText}
              </div>
            </div>

            <details style={{
              marginTop: 14,
              borderTop: "1px solid #e1eaec",
              paddingTop: 12,
            }}>
              <summary style={{
                cursor: "pointer",
                color: "#245663",
                fontWeight: 800,
              }}>
                Виж подробните официални данни
              </summary>

              <div style={{ marginTop: 10 }}>
                <Row
                  label="Точков натиск"
                  value={
                    isDanubeGwb && danubeSection2
                      ? (
                          danubeHasPointSource
                            ? "\u041f\u043e\u0441\u043e\u0447\u0435\u043d \u0432 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430"
                            : "\u041d\u0435 \u0435 \u043f\u043e\u0441\u043e\u0447\u0435\u043d"
                        )
                      : blackSeaSection2
                      ? `${blackSeaPointSourceCount} потенциални източника`
                      : Number.isFinite(
                          pointPressurePercent
                        )
                        ? `${formatNumber(
                            pointPressurePercent
                          )}%`
                        : "Няма числова стойност"
                  }
                />

                <Row
                  label="Дифузен натиск"
                  value={
                    isDanubeGwb && danubeSection2
                      ? (
                          danubeHasDiffuseSource
                            ? "\u041f\u043e\u0441\u043e\u0447\u0435\u043d \u0432 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430"
                            : "\u041d\u0435 \u0435 \u043f\u043e\u0441\u043e\u0447\u0435\u043d"
                        )
                      : blackSeaSection2
                      ? `${blackSeaDiffuseSourceCount} потенциални източника`
                      : Number.isFinite(
                          diffusePressurePercent
                        )
                        ? `${formatNumber(
                            diffusePressurePercent
                          )}%`
                        : "Няма числова стойност"
                  }
                />

                <Row
                  label="Риск от замърсяване"
                  value={
                    isDanubeGwb && danubeSection2
                      ? (
                          danubeSection2
                            ?.chemical_risk
                            ?.risk_assessment ??
                          "\u041d\u044f\u043c\u0430 \u043d\u0430\u043b\u0438\u0447\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430"
                        )
                      : blackSeaSection2Chemical
                        ? blackSeaChemicalRiskLabel
                        : profile.pollutionRisk
                        ? "Налична официална оценка"
                        : "Няма налична оценка"
                  }
                />

                <Row
                  label="Значим натиск"
                  value={
                    (
                      isDanubeGwb && danubeSection2
                        ? danubeSignificantPressure
                        : blackSeaSection2Chemical
                            ?.significant_pressure
                    ) ??
                    (
                      hasSignificantPressure
                        ? significantPressureItems.join(", ")
                        : "Не е посочен"
                    )
                  }
                />

                {isDanubeGwb && danubeSection2 ? (
                  <>
                    <Row
                      label="\u0422\u0438\u043f \u0438\u0437\u0442\u043e\u0447\u043d\u0438\u0446\u0438 \u043d\u0430 \u0437\u0430\u043c\u044a\u0440\u0441\u044f\u0432\u0430\u043d\u0435"
                      value={
                        danubePollutionSourceType ||
                        "\u041d\u0435 \u0435 \u043f\u043e\u0441\u043e\u0447\u0435\u043d"
                      }
                    />

                    <Row
                      label="\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b \u0441 \u043e\u0442\u043a\u043b\u043e\u043d\u0435\u043d\u0438\u0435"
                      value={
                        danubePressureParameter ??
                        "\u041d\u0435 \u0435 \u043f\u043e\u0441\u043e\u0447\u0435\u043d"
                      }
                    />

                    <Row
                      label="\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u0440\u0438\u0441\u043a"
                      value={
                        danubeSection2
                          ?.quantitative_risk
                          ?.risk_assessment ??
                        "\u041d\u044f\u043c\u0430 \u043d\u0430\u043b\u0438\u0447\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430"
                      }
                    />
                  </>
                ) : null}

                {blackSeaSection2 ? (
                  <>
                    <Row
                      label="Потенциални източници общо"
                      value={
                        blackSeaSection2
                          .pollution_source_count ?? 0
                      }
                    />

                    <Row
                      label="Точкови източници"
                      value={blackSeaPointSourceCount}
                    />

                    <Row
                      label="Дифузни източници"
                      value={blackSeaDiffuseSourceCount}
                    />

                    <Row
                      label="Допринасящ натиск"
                      value={
                        blackSeaSection2Chemical
                          ?.contributing_pressure ??
                        "Не е посочен"
                      }
                    />

                    <Row
                      label="Висока и средно висока уязвимост"
                      value={
                        blackSeaSection2Vulnerability
                          ?.high_and_medium_high_percent != null
                          ? `${formatNumber(
                              blackSeaSection2Vulnerability
                                .high_and_medium_high_percent
                            )}% от водното тяло`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Морска интрузия"
                      value={
                        blackSeaMarineIntrusion
                          ? "Посочена в официалната оценка"
                          : "Не е посочена"
                      }
                    />

                    {blackSeaPollutionSources.length > 0 ? (
                      <details style={{
                        marginTop: 14,
                        borderTop: "1px solid #e1eaec",
                        paddingTop: 12,
                      }}>
                        <summary style={{
                          cursor: "pointer",
                          color: "#245663",
                          fontWeight: 800,
                        }}>
                          Виж потенциалните източници на натиск
                          {" "}
                          ({blackSeaPollutionSources.length})
                        </summary>

                        <div style={{
                          marginTop: 10,
                          display: "grid",
                          gap: 10,
                        }}>
                          {blackSeaPollutionSources.map(
                            (source: any, index: number) => (
                              <div
                                key={
                                  String(
                                    source?.source_row ??
                                    index
                                  )
                                }
                                style={{
                                  padding: 11,
                                  borderRadius: 9,
                                  background: "#f5f8f9",
                                  color: "#38535b",
                                  fontSize: 13,
                                  lineHeight: 1.55,
                                }}
                              >
                                <div style={{
                                  fontWeight: 800,
                                  marginBottom: 4,
                                }}>
                                  {
                                    source?.name ??
                                    "Ненаименуван източник"
                                  }
                                </div>

                                <div>
                                  Тип:
                                  {" "}
                                  {
                                    source?.source_type ??
                                    "Не е посочен"
                                  }
                                </div>

                                {source?.settlement ? (
                                  <div>
                                    Населено място:
                                    {" "}
                                    {source.settlement}
                                  </div>
                                ) : null}

                                {source?.municipality ? (
                                  <div>
                                    Община:
                                    {" "}
                                    {source.municipality}
                                  </div>
                                ) : null}

                                {source?.affected_area_percent != null ? (
                                  <div>
                                    Засегната площ:
                                    {" "}
                                    {
                                      formatNumber(
                                        source.affected_area_percent,
                                        2
                                      )
                                    }
                                    % от водното тяло
                                  </div>
                                ) : null}
                              </div>
                            )
                          )}

                          <div style={{
                            color: "#64777d",
                            fontSize: 12,
                            lineHeight: 1.55,
                          }}>
                            Източниците са отнесени към цялото
                            подземно водно тяло. Не представляват
                            доказателство за замърсяване или
                            конкретно разстояние до избрания имот.
                          </div>
                        </div>
                      </details>
                    ) : null}
                  </>
                ) : null}
              </div>
            </details>

            {blackSeaSection3 ? (
              <section style={{
                marginTop: 14,
                padding: "14px 15px",
                borderRadius: 12,
                background:
                  blackSeaIsNitrateVulnerable
                    ? "#fff4e5"
                    : "#eaf7ef",
                border:
                  blackSeaIsNitrateVulnerable
                    ? "1px solid #efcf98"
                    : "1px solid #c8e4d1",
              }}>
                <div style={{
                  fontWeight: 900,
                  color:
                    blackSeaIsNitrateVulnerable
                      ? "#8a4f00"
                      : "#25633a",
                  marginBottom: 7,
                }}>
                  {blackSeaIsNitrateVulnerable
                    ? "Водното тяло е нитратно уязвимо"
                    : "Водното тяло не е в актуалния списък на нитратно уязвимите"}
                </div>

                <div style={{
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: "#38535b",
                }}>
                  {blackSeaIsNitrateVulnerable
                    ? "Официално е определено като замърсено или застрашено от замърсяване с нитрати от земеделски източници."
                    : "Не присъства в актуалния официален списък на подземните водни тела, замърсени или застрашени от нитрати."}
                </div>

                <details style={{
                  marginTop: 11,
                  paddingTop: 9,
                  borderTop: "1px solid rgba(23,63,73,.12)",
                }}>
                  <summary style={{
                    cursor: "pointer",
                    color: "#173f49",
                    fontWeight: 800,
                  }}>
                    Виж официалните данни за нитратната уязвимост
                  </summary>

                  <div style={{
                    marginTop: 9,
                  }}>
                    <Row
                      label="Нитратна уязвимост 2024"
                      value={
                        blackSeaIsNitrateVulnerable
                          ? "Да"
                          : "Не"
                      }
                    />

                    <Row
                      label="Нитратна уязвимост 2019"
                      value={
                        blackSeaWasNitrateVulnerable2019
                          ? "Да"
                          : "Не"
                      }
                    />

                    <Row
                      label="Ново включено през 2024"
                      value={
                        blackSeaNitrateVulnerability
                          ?.newly_listed_2024
                          ? "Да"
                          : "Не"
                      }
                    />

                    <Row
                      label="Актуална заповед"
                      value={
                        blackSeaNitrateVulnerability
                          ?.current_record
                          ?.ministerial_order ??
                        "Не е приложима"
                      }
                    />

                    <Row
                      label="Дата на заповедта"
                      value={
                        blackSeaNitrateVulnerability
                          ?.current_record
                          ?.order_date ??
                        "Не е приложима"
                      }
                    />

                    <div style={{
                      marginTop: 9,
                      padding: "9px 10px",
                      background: "rgba(255,255,255,.72)",
                      borderRadius: 8,
                      color: "#60747b",
                      fontSize: 12,
                      lineHeight: 1.6,
                    }}>
                      Оценката е за подземното водно тяло.
                      Тя не доказва наличие на нитрати във
                      водата от конкретния имот.
                    </div>
                  </div>
                </details>
              </section>
            ) : null}
          </Card>

          <Card
            title="5. Химично състояние"
            knowledgeHref="/knowledge/water-quality/chemical-status"
            subtitle="Ясно заключение и подробни официални данни в падащо меню."
          >
            <div style={{
              padding: 14,
              borderRadius: 12,
              background:
                chemicalSummaryTone === "warn"
                  ? "#fff4e5"
                  : chemicalSummaryTone === "good"
                    ? "#eaf7ef"
                    : "#f1f5f6",
              border:
                chemicalSummaryTone === "warn"
                  ? "1px solid #efc27b"
                  : chemicalSummaryTone === "good"
                    ? "1px solid #aad8ba"
                    : "1px solid #d4dfe2",
            }}>
              <div style={{
                fontSize: 17,
                fontWeight: 800,
                color:
                  chemicalSummaryTone === "warn"
                    ? "#8a4f00"
                    : chemicalSummaryTone === "good"
                      ? "#25633a"
                      : "#45616a",
              }}>
                {chemicalSummaryTitle}
              </div>

              <div style={{
                marginTop: 7,
                color: "#314d55",
                fontSize: 14,
                lineHeight: 1.6,
              }}>
                {chemicalSummaryText}
              </div>

              <div style={{
                marginTop: 9,
                color: "#64777d",
                fontSize: 12,
                lineHeight: 1.5,
              }}>
                Оценката се отнася за цялото подземно
                водно тяло, а не за водна проба от
                конкретния имот.
              </div>
            </div>

            <details style={{
              marginTop: 14,
              borderTop: "1px solid #e1eaec",
              paddingTop: 12,
            }}>
              <summary style={{
                cursor: "pointer",
                color: "#245663",
                fontWeight: 800,
              }}>
                Виж подробните официални данни
              </summary>

              <div style={{ marginTop: 10 }}>
                <Row
                  label="Химично състояние"
                  value={chemical}
                />

                <Row
                  label="Химичен риск"
                  value={chemicalRisk}
                />

                <Row
                  label="Възходяща тенденция"
                  value={
                    section4?.upward_trend ?? "—"
                  }
                />

                <Row
                  label="Проблемни показатели"
                  value={String(pollutants)}
                />

                {blackSeaSection2Chemical ? (
                  <>
                    <Row
                      label="Достоверност на химичната оценка"
                      value={
                        blackSeaSection2Chemical.confidence ??
                        "Няма налични данни"
                      }
                    />

                    <Row
                      label="Основен източник на натиск"
                      value={
                        blackSeaSection2Chemical
                          .significant_pressure ??
                        "Не е посочен"
                      }
                    />

                    <Row
                      label="Допълнителни източници на натиск"
                      value={
                        blackSeaSection2Chemical
                          .contributing_pressure ??
                        "Не са посочени"
                      }
                    />

                    {blackSeaMarineIntrusion ? (
                      <div style={{
                        marginTop: 12,
                        padding: 11,
                        borderRadius: 9,
                        background: "#fff4e5",
                        border: "1px solid #efc27b",
                        color: "#825000",
                        fontSize: 13,
                        lineHeight: 1.55,
                      }}>
                        В официалната оценка е посочена
                        морска интрузия като възможен натиск
                        върху подземното водно тяло. Това не
                        доказва засоляване на конкретния имот.
                      </div>
                    ) : null}
                  </>
                ) : null}

                <Row
                  label="Риск ПУРБ 2"
                  value={
                    comparison?.risk_2016_2021 ??
                    "—"
                  }
                />

                <Row
                  label="Състояние ПУРБ 2"
                  value={
                    comparison?.status_2016_2021 ??
                    "—"
                  }
                />

                <Row
                  label="Риск ПУРБ 3"
                  value={
                    comparison?.risk_2022_2027 ??
                    blackSeaChemicalRiskLabel ??
                    "—"
                  }
                />

                <Row
                  label="Състояние ПУРБ 3"
                  value={
                    comparison?.status_2022_2027 ??
                    blackSeaGis?.chemical_status ??
                    "—"
                  }
                />

                {section4?.tests ? (
                  <details style={{
                    marginTop: 14,
                    borderTop:
                      "1px solid #e1eaec",
                    paddingTop: 12,
                  }}>
                    <summary style={{
                      cursor: "pointer",
                      color: "#245663",
                      fontWeight: 800,
                    }}>
                      Резултати от химичните тестове
                    </summary>

                    <div style={{ marginTop: 8 }}>
                      <Row
                        label="Обща оценка"
                        value={
                          section4.tests.general ??
                          "—"
                        }
                      />

                      <Row
                        label="Солен или замърсяващ интрузивен натиск"
                        value={
                          section4.tests
                            .saline_or_polluted_intrusion ??
                          "—"
                        }
                      />

                      <Row
                        label="Въздействие върху повърхностни води"
                        value={
                          section4.tests
                            .surface_water_impact ??
                          "—"
                        }
                      />

                      <Row
                        label="Зависими екосистеми"
                        value={
                          section4.tests
                            .groundwater_dependent_ecosystems ??
                          "—"
                        }
                      />

                      <Row
                        label="Влошаване на питейни води"
                        value={
                          section4.tests
                            .drinking_water_deterioration ??
                          "—"
                        }
                      />
                    </div>
                  </details>
                ) : null}
              </div>
            </details>
          </Card>

          <Card
            title="6. Мониторинг"
            knowledgeHref="/knowledge/monitoring/what-is-groundwater-monitoring"
            subtitle="Разбираемо обобщение на официалните данни за качеството на водата."
          >
            <section style={{
              marginTop: 0,
              padding: "18px 20px",
              borderRadius: 16,
              background:
                proConclusionColors.background,
              border:
                `1px solid ${proConclusionColors.border}`,
       }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                flexWrap: "wrap",
              }}>
                <div style={{
                  padding: "4px 8px",
                  borderRadius: 7,
                  background: "#0d8055",
                  color: "#fff",
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: ".08em",
                }}>
                  PRO
                </div>

                <div style={{
                  fontSize: 12,
                  fontWeight: 900,
                  color: proConclusionColors.title,
                  textTransform: "uppercase",
                  letterSpacing: ".05em",
                }}>
                  Общо заключение
                </div>
              </div>

              <h2 style={{
                margin: "10px 0 0",
                fontSize: 20,
                color: proConclusionColors.title,
              }}>
                {proConclusionTitle}
              </h2>

              <p style={{
                margin: "8px 0 0",
                color: "#334f56",
                fontSize: 14,
                lineHeight: 1.65,
              }}>
                {proConclusionText}
              </p>

              <p style={{
                margin: "9px 0 0",
                color: "#6b7d82",
                fontSize: 11,
                lineHeight: 1.5,
              }}>
                Заключението е автоматично обобщение на
                официалните данни за подземното водно тяло,
                а не оценка на водата в конкретния имот.
              </p>
            </section>

            <div style={{
              padding: 14,
              borderRadius: 12,
              background:
                exceedances.length > 0
                  ? "#fff1f1"
                  : "#eef7f5",
              border:
                exceedances.length > 0
                  ? "1px solid #efcaca"
                  : "1px solid #cfe5de",
              color:
                exceedances.length > 0
                  ? "#7d3030"
                  : "#365f55",
              fontSize: 14,
              lineHeight: 1.65,
            }}>
              <div style={{
                fontWeight: 900,
                marginBottom: 6,
              }}>
                {activeGroundwaterAssessments.length > 1
                  ? activeGroundwaterAssessments.some(
                      (item) =>
                        item.exceedanceStationCount > 0
                    )
                    ? "\u041c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u044a\u0442 \u043f\u043e\u043a\u0430\u0437\u0432\u0430 \u0440\u0430\u0437\u043b\u0438\u0447\u043d\u0438 \u0440\u0435\u0437\u0443\u043b\u0442\u0430\u0442\u0438 \u0437\u0430 \u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438\u0442\u0435 \u041f\u0412\u0422"
                    : "\u041d\u0430\u043b\u0438\u0447\u043d\u0438 \u0441\u0430 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043f\u0440\u0435\u0441\u0438\u0447\u0430\u0449\u0438\u0442\u0435 \u041f\u0412\u0422"
                  : blackSeaSection4
                  ? blackSeaAffectedArea
                    ? "Има официално установени проблемни показатели"
                    : "Налична е официална програма за мониторинг"
                  : section4
                    ? exceedances.length > 0
                      ? "Има данни за проблем с качеството"
                      : chemicalIsBad
                        ? "\u041e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u0445\u0438\u043c\u0438\u0447\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0435 \u043b\u043e\u0448\u0430"
                        : "\u041d\u044f\u043c\u0430 \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u0435\u043d\u0438 \u043f\u0440\u0435\u0432\u0438\u0448\u0435\u043d\u0438\u044f"
                    : blackSeaSection2
                      ? "Химичният мониторинг предстои да бъде добавен"
                      : "Няма налични данни от химичен мониторинг"}
              </div>

              {
                activeGroundwaterAssessments.length > 1
                  ? monitoringSummary
                  : chemicalIsBad &&
                    String(pollutants) !== "\u041d\u044f\u043c\u0430 \u043f\u043e\u0441\u043e\u0447\u0435\u043d\u0438"
                  ? (
                      monitoringSummary +
                      " \u0412 \u043f\u043e\u043a\u0430\u0437\u0430\u043d\u0438\u0442\u0435 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u0437\u0430\u043f\u0438\u0441\u0438 \u043d\u044f\u043c\u0430 \u043e\u0442\u0434\u0435\u043b\u043d\u043e \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u043e \u0447\u0438\u0441\u043b\u043e\u0432\u043e \u043f\u0440\u0435\u0432\u0438\u0448\u0435\u043d\u0438\u0435, \u043d\u043e \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0430\u0442\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u0437\u0430 \u0446\u044f\u043b\u043e\u0442\u043e \u041f\u0412\u0422 \u043e\u0441\u0442\u0430\u0432\u0430 \u043b\u043e\u0448\u043e \u0445\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435. \u041f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b \u0441 \u043e\u0442\u043a\u043b\u043e\u043d\u0435\u043d\u0438\u0435: " +
                      chemicalIndicatorDisplay +
                      "."
                    )
                  : monitoringSummary
              }
            </div>

            {activeGroundwaterAssessments.length > 1 ? (
              <div style={{
                marginTop: 12,
                display: "grid",
                gap: 9,
              }}>
                {activeGroundwaterAssessments.map(
                  (item) => (
                    <div
                      key={`monitoring-${item.code}`}
                      style={{
                        padding: "11px 12px",
                        borderRadius: 10,
                        background: "#f7fafb",
                        border: "1px solid #dce7ea",
                        fontSize: 12,
                        lineHeight: 1.55,
                      }}
                    >
                      <div style={{
                        fontWeight: 900,
                        fontSize: 13,
                        color: "#204951",
                      }}>
                        {item.name}
                      </div>

                      <div style={{
                        fontFamily: "monospace",
                        marginTop: 2,
                        color: "#64767c",
                      }}>
                        {item.code}
                      </div>

                      <div style={{ marginTop: 7 }}>
                        {"\u0425\u0438\u043c\u0438\u0447\u043d\u0438 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435: "}
                        <strong>
                          {item.chemicalMonitoring.length}
                        </strong>

                        <br />

                        {"\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d\u0438 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435: "}
                        <strong>
                          {item.quantitativeMonitoring.length}
                        </strong>

                        {item.drinkingMonitoring.length > 0 ? (
                          <>
                            <br />
                            {"\u041f\u0438\u0442\u0435\u0439\u043d\u0438/\u0437\u0430\u0449\u0438\u0442\u043d\u0438 \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433\u043e\u0432\u0438 \u043f\u0443\u043d\u043a\u0442\u043e\u0432\u0435: "}
                            <strong>
                              {item.drinkingMonitoring.length}
                            </strong>
                          </>
                        ) : null}

                        {item.trendSeries.length > 0 ? (
                          <>
                            <br />
                            {"\u0412\u0440\u0435\u043c\u0435\u0432\u0438 \u0441\u0435\u0440\u0438\u0438: "}
                            <strong>
                              {item.trendSeries.length}
                            </strong>
                          </>
                        ) : null}

                        {item.exceedanceStationCount > 0 ? (
                          <>
                            <br />
                            {"\u041f\u0443\u043d\u043a\u0442\u043e\u0432\u0435/\u0443\u0447\u0430\u0441\u0442\u044a\u0446\u0438 \u0441 \u043e\u0442\u0447\u0435\u0442\u0435\u043d \u043f\u0440\u043e\u0431\u043b\u0435\u043c: "}
                            <strong>
                              {item.exceedanceStationCount}
                            </strong>
                          </>
                        ) : null}

                        {item.exceedances.length > 0 ? (
                          <>
                            <br />
                            {"\u0411\u0440\u043e\u0439 \u0441\u0442\u0440\u0443\u043a\u0442\u0443\u0440\u0438\u0440\u0430\u043d\u0438 \u043f\u0440\u0435\u0432\u0438\u0448\u0435\u043d\u0438\u044f: "}
                            <strong>
                              {item.exceedances.length}
                            </strong>
                          </>
                        ) : null}

                        {item.exceedanceIndicators.length > 0 ? (
                          <>
                            <br />
                            {"\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438 \u0441 \u043e\u0442\u0447\u0435\u0442\u0435\u043d \u043f\u0440\u043e\u0431\u043b\u0435\u043c: "}
                            <strong>
                              {item.exceedanceIndicators.join(
                                ", "
                              )}
                            </strong>
                          </>
                        ) : null}

                        {String(item.upwardTrend || "")
                          .trim()
                          .toLowerCase() ===
                        "\u0434\u0430" ? (
                          <>
                            <br />
                            <strong>
                              {"\u041e\u0442\u0447\u0435\u0442\u0435\u043d\u0430 \u0435 \u0432\u044a\u0437\u0445\u043e\u0434\u044f\u0449\u0430 \u0442\u0435\u043d\u0434\u0435\u043d\u0446\u0438\u044f."}
                            </strong>
                          </>
                        ) : null}
                      </div>
                    </div>
                  )
                )}
              </div>
            ) : null}

            <div style={{
              marginTop: 12,
              padding: 11,
              borderRadius: 10,
              background: "#fff8e8",
              color: "#705a27",
              fontSize: 12,
              lineHeight: 1.55,
            }}>
              Данните се отнасят за цялото подземно
              водно тяло. Те не доказват автоматично
              същото качество на водата в конкретния
              имот.
            </div>

            <MonitoringBodyDetails
              assessments={activeGroundwaterAssessments}
              initialCode={normalizedGwbCode}
            />

            {blackSeaSection4 ? (
              <details style={{
                marginTop: 12,
                padding: "11px 12px",
                border: "1px solid #d9e5e7",
                borderRadius: 11,
                background: "#ffffff",
              }}>
                <summary style={{
                  cursor: "pointer",
                  fontWeight: 800,
                  color: "#204951",
                }}>
                  Официални мониторингови пунктове и оценки
                </summary>

                <div style={{
                  display: "grid",
                  gap: 12,
                  marginTop: 12,
                }}>
                  <section>
                    <Row
                      label="Пунктове за химичен мониторинг"
                      value={
                        String(
                          blackSeaChemicalMonitoring.length
                        )
                      }
                    />

                    <Row
                      label="Пунктове за количествен мониторинг"
                      value={
                        String(
                          blackSeaQuantitativeMonitoring.length
                        )
                      }
                    />

                    <Row
                      label="Пунктове със засегнати участъци"
                      value={
                        String(
                          blackSeaAffectedStationCodes.length
                        )
                      }
                    />

                    <Row
                      label="Достоверност на химичната оценка"
                      value={
                        blackSeaSection4.chemical_confidence ??
                        "Няма данни"
                      }
                    />

                    <Row
                      label="Достоверност на количествената оценка"
                      value={
                        blackSeaSection4.quantitative_confidence ??
                        "Няма данни"
                      }
                    />

                    <Row
                      label="Общо състояние ПУРБ 2016–2021"
                      value={
                        blackSeaSection4.overall_status_purb2 ??
                        "Няма данни"
                      }
                    />

                    <Row
                      label="Общо състояние ПУРБ 2022–2027"
                      value={
                        blackSeaSection4.overall_status_purb3 ??
                        "Няма данни"
                      }
                    />
                  </section>

                  {blackSeaAffectedArea ? (
                    <section style={{
                      padding: 11,
                      borderRadius: 9,
                      background: "#fff5ed",
                    }}>
                      <div style={{
                        fontWeight: 800,
                        marginBottom: 7,
                      }}>
                        Засегнати участъци и проблемни показатели
                      </div>

                      <Row
                        label="Показатели, влошаващи състоянието"
                        value={
                          blackSeaAffectedArea
                            .status_deteriorating_indicators ??
                          "Няма данни"
                        }
                      />

                      <Row
                        label="Засегната площ"
                        value={
                          blackSeaAffectedArea
                            .affected_area_percent ??
                          "Няма данни"
                        }
                      />

                      <Row
                        label="Кодове на засегнатите пунктове"
                        value={
                          blackSeaAffectedStationCodes.length > 0
                            ? blackSeaAffectedStationCodes.join(", ")
                            : "Няма публикувани кодове"
                        }
                      />

                      <div style={{
                        marginTop: 8,
                        fontSize: 12,
                        color: "#67757a",
                        lineHeight: 1.5,
                      }}>
                        Посочени са официално установени проблемни
                        показатели. Публикуваните приложения не съдържат
                        индивидуални числови лабораторни резултати за
                        всеки пункт.
                      </div>
                    </section>
                  ) : null}

                  {blackSeaChemicalMonitoring.length > 0 ? (
                    <details>
                      <summary style={{
                        cursor: "pointer",
                        fontWeight: 700,
                      }}>
                        Пунктове за химичен мониторинг
                        {" "}
                        ({blackSeaChemicalMonitoring.length})
                      </summary>

                      <div style={{
                        display: "grid",
                        gap: 8,
                        marginTop: 9,
                      }}>
                        {blackSeaChemicalMonitoring.map(
                          (station: any, index: number) => (
                            <div
                              key={
                                station?.station_code ??
                                `chemical-station-${index}`
                              }
                              style={{
                                padding: 10,
                                borderRadius: 9,
                                background: "#eef4f5",
                                fontSize: 12,
                                lineHeight: 1.5,
                              }}
                            >
                              <strong>
                                {station?.station_name ??
                                  "Мониторингов пункт"}
                              </strong>

                              <div>
                                Код: {station?.station_code ?? "—"}
                              </div>

                              <div>
                                Населено място:
                                {" "}
                                {station?.settlement ?? "—"}
                              </div>

                              <div>
                                Дълбочина:
                                {" "}
                                {station?.depth_m != null
                                  ? `${formatNumber(station.depth_m, 2)} m`
                                  : "Няма данни"}
                              </div>

                              <div>
                                Предназначение:
                                {" "}
                                {station?.use ?? "Няма данни"}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </details>
                  ) : null}

                  {blackSeaQuantitativeMonitoring.length > 0 ? (
                    <details>
                      <summary style={{
                        cursor: "pointer",
                        fontWeight: 700,
                      }}>
                        Пунктове за количествен мониторинг
                        {" "}
                        ({blackSeaQuantitativeMonitoring.length})
                      </summary>

                      <div style={{
                        display: "grid",
                        gap: 8,
                        marginTop: 9,
                      }}>
                        {blackSeaQuantitativeMonitoring.map(
                          (station: any, index: number) => (
                            <div
                              key={
                                station?.station_code ??
                                `quantitative-station-${index}`
                              }
                              style={{
                                padding: 10,
                                borderRadius: 9,
                                background: "#eef4f5",
                                fontSize: 12,
                                lineHeight: 1.5,
                              }}
                            >
                              <strong>
                                {station?.station_name ??
                                  "Мониторингов пункт"}
                              </strong>

                              <div>
                                Код: {station?.station_code ?? "—"}
                              </div>

                              <div>
                                Населено място:
                                {" "}
                                {station?.settlement ?? "—"}
                              </div>

                              <div>
                                Дълбочина:
                                {" "}
                                {station?.depth_m != null
                                  ? `${formatNumber(station.depth_m, 2)} m`
                                  : "Няма данни"}
                              </div>

                              <div>
                                Изпълнител:
                                {" "}
                                {station?.operator ?? "Няма данни"}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </details>
                  ) : null}

                  {blackSeaDrinkingAssessment ? (
                    <section>
                      <div style={{
                        fontWeight: 800,
                        marginBottom: 7,
                      }}>
                        Оценка на зоната за питейно водоснабдяване
                      </div>

                      <Row
                        label="Код на защитената зона"
                        value={
                          blackSeaDrinkingAssessment.zone_code ??
                          "Няма данни"
                        }
                      />

                      <Row
                        label="Химично състояние на защитената зона"
                        value={
                          blackSeaDrinkingAssessment.chemical_status ??
                          "Няма данни"
                        }
                      />

                      <Row
                        label="Количествено състояние на защитената зона"
                        value={
                          blackSeaDrinkingAssessment
                            .quantitative_status ??
                          "Няма данни"
                        }
                      />
                    </section>
                  ) : null}

                  {blackSeaSurfaceWaterLinks.length > 0 ? (
                    <section>
                      <div style={{
                        fontWeight: 800,
                        marginBottom: 7,
                      }}>
                        Свързани повърхностни водни тела
                      </div>

                      {blackSeaSurfaceWaterLinks.map(
                        (linkedBody: any, index: number) => (
                          <Row
                            key={
                              linkedBody?.code ??
                              `surface-water-${index}`
                            }
                            label={
                              linkedBody?.code ??
                              "Повърхностно водно тяло"
                            }
                            value={
                              linkedBody?.name ??
                              "Няма данни"
                            }
                          />
                        )
                      )}
                    </section>
                  ) : null}
                </div>
              </details>
            ) : null}
</Card>
          <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
          <Card
            title="7. Климатична устойчивост"
            knowledgeHref="/knowledge/water-quality/water-balance"
            subtitle="Прогнозна промяна на естествения ресурс на подземното водно тяло — PRO."
          >
            {climate &&
            (
              !isDanubeGwb ||
              climate?.has_published_rows === true
            ) ? (
              <>
                <div style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit,minmax(250px,1fr))",
                  gap: 14,
                }}>
                  <div style={{
                    padding: 14,
                    border: "1px solid #dce8eb",
                    borderRadius: 12,
                    background: "#f8fbfc",
                  }}>
                    <div style={{
                      fontWeight: 800,
                      color: "#123b46",
                      marginBottom: 6,
                    }}>
                      Сценарий RCP4.5
                    </div>

                    <Row
                      label={
                        isDanubeGwb
                          ? "\u041f\u0440\u043e\u043c\u044f\u043d\u0430 \u043d\u0430 \u043f\u043e\u0434\u0445\u0440\u0430\u043d\u0432\u0430\u043d\u0435\u0442\u043e"
                          : "2013\u20132042"
                      }
                      value={
                        isDanubeGwb
                          ? formatClimatePercent(
                              danubeClimateRecharge45
                            )
                          : formatClimatePercent(
                              climate.rcp45?.["2013_2042"]
                            )
                      }
                    />
                    <Row
                      label={
                        isDanubeGwb
                          ? "\u0411\u0440\u043e\u0439 \u043c\u043e\u0434\u0435\u043b\u043d\u0438 \u0442\u043e\u0447\u043a\u0438"
                          : "2021\u20132050"
                      }
                      value={
                        isDanubeGwb
                          ? danubeClimateRcp45.length
                          : formatClimatePercent(
                              climate.rcp45?.["2021_2050"]
                            )
                      }
                    />
                    <Row
                      label={
                        isDanubeGwb
                          ? "\u041f\u0440\u043e\u0433\u043d\u043e\u0437\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u043d\u0438\u0432\u043e"
                          : "2071\u20132100"
                      }
                      value={
                        isDanubeGwb &&
                        danubeProjectedLevel45Min != null &&
                        danubeProjectedLevel45Max != null
                          ? `${formatNumber(
                              danubeProjectedLevel45Min,
                              2
                            )} \u2013 ${formatNumber(
                              danubeProjectedLevel45Max,
                              2
                            )} m`
                          : formatClimatePercent(
                              climate.rcp45?.["2071_2100"]
                            )
                      }
                    />
                  </div>

                  <div style={{
                    padding: 14,
                    border: "1px solid #dce8eb",
                    borderRadius: 12,
                    background: "#f8fbfc",
                  }}>
                    <div style={{
                      fontWeight: 800,
                      color: "#123b46",
                      marginBottom: 6,
                    }}>
                      Сценарий RCP8.5
                    </div>

                    <Row
                      label={
                        isDanubeGwb
                          ? "\u041f\u0440\u043e\u043c\u044f\u043d\u0430 \u043d\u0430 \u043f\u043e\u0434\u0445\u0440\u0430\u043d\u0432\u0430\u043d\u0435\u0442\u043e"
                          : "2013\u20132042"
                      }
                      value={
                        isDanubeGwb
                          ? formatClimatePercent(
                              danubeClimateRecharge85
                            )
                          : formatClimatePercent(
                              climate.rcp85?.["2013_2042"]
                            )
                      }
                    />
                    <Row
                      label={
                        isDanubeGwb
                          ? "\u0411\u0440\u043e\u0439 \u043c\u043e\u0434\u0435\u043b\u043d\u0438 \u0442\u043e\u0447\u043a\u0438"
                          : "2021\u20132050"
                      }
                      value={
                        isDanubeGwb
                          ? danubeClimateRcp85.length
                          : formatClimatePercent(
                              climate.rcp85?.["2021_2050"]
                            )
                      }
                    />
                    <Row
                      label={
                        isDanubeGwb
                          ? "\u041f\u0440\u043e\u0433\u043d\u043e\u0437\u043d\u043e \u0432\u043e\u0434\u043d\u043e \u043d\u0438\u0432\u043e"
                          : "2071\u20132100"
                      }
                      value={
                        isDanubeGwb &&
                        danubeProjectedLevel85Min != null &&
                        danubeProjectedLevel85Max != null
                          ? `${formatNumber(
                              danubeProjectedLevel85Min,
                              2
                            )} \u2013 ${formatNumber(
                              danubeProjectedLevel85Max,
                              2
                            )} m`
                          : formatClimatePercent(
                              climate.rcp85?.["2071_2100"]
                            )
                      }
                    />
                  </div>
                </div>

                <div style={{
                  marginTop: 14,
                  padding: 13,
                  borderRadius: 11,
                  background: "#eef7f5",
                  color: "#385b53",
                  fontSize: 13,
                  lineHeight: 1.55,
                }}>
                  <strong>Дългосрочна тенденция:</strong>{" "}
                  {climateConclusion}
                </div>


                <div style={{
                  marginTop: 8,
                  color: "#7b8b90",
                  fontSize: 11,
                }}>
                  {isDanubeGwb
                    ? "\u0418\u0437\u0442\u043e\u0447\u043d\u0438\u043a: \u0411\u0430\u0441\u0435\u0439\u043d\u043e\u0432\u0430 \u0434\u0438\u0440\u0435\u043a\u0446\u0438\u044f \u201e\u0414\u0443\u043d\u0430\u0432\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d\u201c \u2014 \u043e\u0444\u0438\u0446\u0438\u0430\u043b\u043d\u0438 \u043a\u043b\u0438\u043c\u0430\u0442\u0438\u0447\u043d\u0438 \u0441\u0446\u0435\u043d\u0430\u0440\u0438\u0438."
                    : "\u0418\u0437\u0442\u043e\u0447\u043d\u0438\u043a: \u041f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0435 2.3.4.1 \u2014 \u0418\u0437\u0442\u043e\u0447\u043d\u043e\u0431\u0435\u043b\u043e\u043c\u043e\u0440\u0441\u043a\u0438 \u0440\u0430\u0439\u043e\u043d."}
                </div>
              </>
            ) : (
              <div style={{
                padding: 12,
                background: "#f5f8f9",
                borderRadius: 10,
                color: "#708187",
                fontSize: 13,
              }}>
                {climateUnavailableText}
              </div>
            )}
          </Card>

          <Card
            title="8. Екологични цели и срокове"
            knowledgeHref="/knowledge/water-quality/environmental-objectives-exemptions"
            subtitle="Официални цели, срокове и защита на питейните води."
          >
            {section5 ? (
              <>
                <div style={{
                  padding: 14,
                  borderRadius: 12,
                  background:
                    section5GoalTone === "warn"
                      ? "#fff4e5"
                      : section5GoalTone === "good"
                        ? "#eaf7ef"
                        : "#f1f5f6",
                  border:
                    section5GoalTone === "warn"
                      ? "1px solid #efc27b"
                      : section5GoalTone === "good"
                        ? "1px solid #aad8ba"
                        : "1px solid #d4dfe2",
                }}>
                  <div style={{
                    fontSize: 17,
                    fontWeight: 800,
                    color:
                      section5GoalTone === "warn"
                        ? "#8a4f00"
                        : section5GoalTone === "good"
                          ? "#25633a"
                          : "#45616a",
                  }}>
                    {section5GoalTitle}
                  </div>

                  <div style={{
                    marginTop: 7,
                    color: "#314d55",
                    fontSize: 14,
                    lineHeight: 1.6,
                  }}>
                    {section5GoalSummary}
                  </div>
                </div>
                {section7 ? (
                  <div style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 12,
                    background:
                      section7MeasureCount > 0
                        ? "#eef7f5"
                        : "#f5f8f9",
                    border:
                      section7MeasureCount > 0
                        ? "1px solid #c9e4dc"
                        : "1px solid #dce5e8",
                  }}>
                    <div style={{
                      fontSize: 15,
                      fontWeight: 800,
                      color: "#245663",
                    }}>
                      Предвидени мерки за водното тяло
                    </div>

                    <div style={{
                      marginTop: 7,
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: "#40585f",
                    }}>
                      {section7Summary}
                    </div>

                    {section7Categories.length > 0 ? (
                      <div style={{
                        marginTop: 9,
                        fontSize: 12,
                        lineHeight: 1.6,
                        color: "#587078",
                      }}>
                        <strong>Основни направления:</strong>{" "}
                        {section7Categories.join(", ")}.
                      </div>
                    ) : null}

                    {section7MeasureCount > 0 ? (
                      <details style={{
                        marginTop: 12,
                        paddingTop: 10,
                        borderTop: "1px solid #d8e8e3",
                      }}>
                        <summary style={{
                          cursor: "pointer",
                          color: "#245663",
                          fontWeight: 800,
                          fontSize: 13,
                        }}>
                          Виж предвидените мерки
                          {" "}({section7MeasureCount})
                        </summary>

                        <div style={{
                          display: "grid",
                          gap: 10,
                          marginTop: 12,
                        }}>
                          {section7Measures.map(
                            (measure: any, index: number) => (
                              <div
                                key={
                                  `${measure.action_code ?? measure.measure_code ?? "measure"}-${index}`
                                }
                                style={{
                                  padding: 12,
                                  borderRadius: 10,
                                  background: "#fff",
                                  border: "1px solid #e0e9e7",
                                }}
                              >
                                <div style={{
                                  fontSize: 13,
                                  fontWeight: 800,
                                  color: "#274b54",
                                  lineHeight: 1.5,
                                }}>
                                  {measure.action_name ??
                                    measure.measure_name ??
                                    "Официална мярка"}
                                </div>

                                {measure.category_label_bg ? (
                                  <div style={{
                                    marginTop: 6,
                                    color: "#567079",
                                    fontSize: 12,
                                  }}>
                                    <strong>Направление:</strong>{" "}
                                    {measure.category_label_bg}
                                  </div>
                                ) : null}

                                {measure.responsible_authority ? (
                                  <div style={{
                                    marginTop: 5,
                                    color: "#567079",
                                    fontSize: 12,
                                  }}>
                                    <strong>Отговорен:</strong>{" "}
                                    {measure.responsible_authority}
                                  </div>
                                ) : null}

                                {measure.municipality ? (
                                  <div style={{
                                    marginTop: 5,
                                    color: "#567079",
                                    fontSize: 12,
                                  }}>
                                    <strong>Община:</strong>{" "}
                                    {measure.municipality}
                                  </div>
                                ) : null}

                                {measure.environmental_contribution ? (
                                  <div style={{
                                    marginTop: 7,
                                    color: "#47645d",
                                    fontSize: 12,
                                    lineHeight: 1.55,
                                  }}>
                                    <strong>Очакван ефект:</strong>{" "}
                                    {measure.environmental_contribution}
                                  </div>
                                ) : null}
                              </div>
                            )
                          )}
                        </div>

                        <div style={{
                          marginTop: 10,
                          color: "#72848a",
                          fontSize: 11,
                          lineHeight: 1.5,
                        }}>
                          Източник: ПУРБ 2022–2027,
                          Раздел 7 — Програма от мерки.
                        </div>
                      </details>
                    ) : null}
                  </div>
                ) : null}

                <details style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: "1px solid #e1eaec",
                }}>
                  <summary style={{
                    cursor: "pointer",
                    color: "#245663",
                    fontWeight: 800,
                  }}>
                    Виж официалните цели и срокове
                  </summary>

                  <div style={{ marginTop: 10 }}>
                    <Row
                      label="Състояние ПУРБ 2"
                      value={section5.purb2?.chemical_status ?? "—"}
                    />

                    <Row
                      label="Цел ПУРБ 2"
                      value={section5.purb2?.objective ?? "—"}
                    />

                    <Row
                      label="Състояние ПУРБ 3"
                      value={section5.purb3?.chemical_status ?? "—"}
                    />

                    <Row
                      label="Проблемни показатели"
                      value={section5ProblemIndicators}
                    />

                    <Row
                      label="Цел ПУРБ 3"
                      value={section5.purb3?.objective ?? "—"}
                    />

                    <Row
                      label="Срок"
                      value={
                        section5.purb3?.target_period_label_bg ??
                        section5.deadline?.label_bg ??
                        section5.purb3?.target_year ??
                        section5.exception_detail?.target_year_or_type ??
                        "Не е приложим"
                      }
                    />

                    <Row
                      label="Изключение"
                      value={
                        section5.purb3?.exception ??
                        "Няма приложено изключение"
                      }
                    />

                    {section5.exception_detail ? (
                      <>
                        <Row
                          label="Правно основание"
                          value={
                            section5.exception_detail.legal_basis ??
                            "—"
                          }
                        />

                        <div style={{
                          marginTop: 10,
                          padding: 12,
                          borderRadius: 10,
                          background: "#f5f8f9",
                          color: "#435b62",
                          fontSize: 13,
                          lineHeight: 1.65,
                        }}>
                          <strong>
                            Официална обосновка:
                          </strong>{" "}
                          {section5.exception_detail.justification ??
                            "Няма налична обосновка."}
                        </div>
                      </>
                    ) : null}

                    {section5.drinking_water_objective ? (
                      <>
                        <Row
                          label="Защитена питейна зона"
                          value={
                            section5.drinking_water_objective.zone_code ??
                            "—"
                          }
                        />

                        <Row
                          label="Цел за питейните води"
                          value={
                            section5.drinking_water_objective.objective ??
                            "—"
                          }
                        />
                      </>
                    ) : null}
                  </div>
                </details>

                <div style={{
                  marginTop: 12,
                  padding: 11,
                  borderRadius: 10,
                  background: "#eef7f5",
                  color: "#47645d",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}>
                  Данните се отнасят за цялото подземно
                  водно тяло, а не за конкретен имот.
                </div>
              </>
            ) : (
              <div style={{
                padding: 12,
                borderRadius: 10,
                background: "#f5f8f9",
                color: "#708187",
                fontSize: 13,
              }}>
                Няма налични данни от Раздел 5.
              </div>
            )}

            {blackSeaSection3 ? (
              <section style={{
                marginTop: 14,
                padding: "14px 15px",
                borderRadius: 12,
                background:
                  blackSeaIsDrinkingProtectionZone
                    ? "#edf7fb"
                    : "#f3f6f7",
                border:
                  blackSeaIsDrinkingProtectionZone
                    ? "1px solid #c5e1eb"
                    : "1px solid #dce5e8",
              }}>
                <div style={{
                  fontWeight: 900,
                  color:
                    blackSeaIsDrinkingProtectionZone
                      ? "#17627c"
                      : "#45616a",
                  marginBottom: 7,
                }}>
                  {blackSeaIsDrinkingProtectionZone
                    ? "Водното тяло е определено за питейно водоснабдяване"
                    : "Водното тяло не е включено в регистъра на питейните зони"}
                </div>

                <div style={{
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: "#38535b",
                }}>
                  {blackSeaIsDrinkingProtectionZone
                    ? "За това подземно водно тяло е определена официална зона за защита на води, предназначени за питейно-битово водоснабдяване."
                    : "В официалния регистър по Раздел 3 няма отделен запис за питейна защитена зона на това подземно водно тяло."}
                </div>

                <details style={{
                  marginTop: 11,
                  paddingTop: 9,
                  borderTop: "1px solid rgba(23,63,73,.12)",
                }}>
                  <summary style={{
                    cursor: "pointer",
                    color: "#173f49",
                    fontWeight: 800,
                  }}>
                    Виж официалните данни за питейната зона
                  </summary>

                  <div style={{
                    marginTop: 9,
                  }}>
                    <Row
                      label="Определена питейна зона"
                      value={
                        blackSeaIsDrinkingProtectionZone
                          ? "Да"
                          : "Не"
                      }
                    />

                    <Row
                      label="Код на питейната зона"
                      value={
                        blackSeaDrinkingProtection
                          ?.zone
                          ?.zone_code ??
                        "Няма наличен код"
                      }
                    />

                    <Row
                      label="Площ на водното тяло"
                      value={
                        blackSeaDrinkingProtection
                          ?.zone
                          ?.groundwater_body_area_km2 != null
                          ? `${formatNumber(
                              blackSeaDrinkingProtection
                                .zone
                                .groundwater_body_area_km2
                            )} km²`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Тип актуализация"
                      value={
                        blackSeaDrinkingProtection
                          ?.zone
                          ?.update_type ??
                        "Няма налични данни"
                      }
                    />

                    <div style={{
                      marginTop: 9,
                      padding: "9px 10px",
                      background: "rgba(255,255,255,.75)",
                      borderRadius: 8,
                      color: "#60747b",
                      fontSize: 12,
                      lineHeight: 1.6,
                    }}>
                      Данните са за водното тяло.
                      Не потвърждават, че конкретният имот
                      попада в санитарно-охранителна зона.
                    </div>
                  </div>
                </details>
              </section>
            ) : null}
          </Card>
          </div>
          <Card
            title="9. Какво има около точката"
            knowledgeHref="/knowledge/practice/property-conclusions"
            subtitle="Официални сондажи, извори и мониторингови пунктове около избраните координати."
          >
            {spatial ? (
              <>
                <div style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit,minmax(220px,1fr))",
                  gap: 12,
                }}>
                  <div style={{
                    padding: 14,
                    borderRadius: 12,
                    background: "#f8fbfc",
                    border: "1px solid #dce8eb",
                  }}>
                    <strong>
                      Минерални сондажи около точката
                    </strong>

                    <Row
                      label="до 1 km"
                      value={spatial.counts.wells.km1}
                    />
                    <Row
                      label="до 5 km"
                      value={spatial.counts.wells.km5}
                    />
                    <Row
                      label="до 10 km"
                      value={spatial.counts.wells.km10}
                    />
                  </div>

                  <div style={{
                    padding: 14,
                    borderRadius: 12,
                    background: "#f8fbfc",
                    border: "1px solid #dce8eb",
                  }}>
                    <strong>
                      Минерални извори и каптажи
                    </strong>

                    <Row
                      label="до 1 km"
                      value={spatial.counts.springs.km1}
                    />
                    <Row
                      label="до 5 km"
                      value={spatial.counts.springs.km5}
                    />
                    <Row
                      label="до 10 km"
                      value={spatial.counts.springs.km10}
                    />
                  </div>

                  <div style={{
                    padding: 14,
                    borderRadius: 12,
                    background: "#f8fbfc",
                    border: "1px solid #dce8eb",
                  }}>
                    <strong>
                      Обикновени водовземни съоръжения
                    </strong>

                    <Row
                      label="до 1 km"
                      value={nearbyOrdinaryWellCount1Km}
                    />
                    <Row
                      label="до 3 km"
                      value={nearbyOrdinaryWellCount3Km}
                    />
                    <Row
                      label="до 5 km"
                      value={nearbyOrdinaryWellCount5Km}
                    />
                  </div>
                </div>
{spatial.nearestWell && (
                  <div style={{
                    marginTop: 14,
                    padding: 14,
                    borderRadius: 12,
                    background: "#eef7f5",
                  }}>
                    <strong>
                      Най-близък минерален водовземен сондаж
                    </strong>

                    <Row
                      label="Обект"
                      value={
                        spatial.nearestWell
                          .properties.facility ||
                        "—"
                      }
                    />

                    <Row
                      label="Разстояние"
                      value={
                        spatial.nearestWell
                          .distanceKm.toFixed(2) +
                        " km"
                      }
                    />

                    <Row
                      label="Дълбочина"
                      value={
                        spatial.nearestWell
                          .properties.depth_m
                          ? spatial.nearestWell
                              .properties.depth_m +
                            " m"
                          : "—"
                      }
                    />

                    <Row
                      label="Температура"
                      value={
                        spatial.nearestWell
                          .properties.temperature_c
                          ? spatial.nearestWell
                              .properties.temperature_c +
                            " °C"
                          : "—"
                      }
                    />

                    <Row
                      label="Находище"
                      value={
                        spatial.nearestWell
                          .properties.deposit ||
                        "—"
                      }
                    />

                    {spatial.nearestWell.properties
                      .technical_possible_flow_l_s != null &&
                      String(
                        spatial.nearestWell.properties
                          .technical_possible_flow_l_s
                      ).trim() !== "" && (
                      <Row
                        label="Технически възможен дебит"
                        value={
                          String(
                            spatial.nearestWell.properties
                              .technical_possible_flow_l_s
                          ) + " l/s"
                        }
                      />
                    )}

                    {spatial.nearestWell.properties
                      .ownership_regime && (
                      <Row
                        label="Собственост"
                        value={
                          spatial.nearestWell.properties
                            .ownership_regime ===
                          "exclusive_state_property"
                            ? "Изключителна държавна собственост"
                            : spatial.nearestWell.properties
                                .ownership_regime ===
                              "public_municipal_property"
                              ? "Публична общинска собственост"
                              : String(
                                  spatial.nearestWell.properties
                                    .ownership_regime
                                )
                        }
                      />
                    )}

                    {spatial.nearestWell.properties
                      .bddr_permit_reference
                      ?.permit_number && (
                      <Row
                        label="Разрешително"
                        value={
                          String(
                            spatial.nearestWell.properties
                              .bddr_permit_reference
                              .permit_number
                          )
                        }
                      />
                    )}

                    {spatial.nearestWell.properties
                      .bddr_permit_reference
                      ?.end_date_raw && (
                      <Row
                        label="Срок на разрешителното"
                        value={
                          String(
                            spatial.nearestWell.properties
                              .bddr_permit_reference
                              .end_date_raw
                          ).slice(0, 10)
                        }
                      />
                    )}
                  </div>
                )}

                {spatial.nearestSpring && (
                  <div style={{
                    marginTop: 12,
                    padding: 14,
                    borderRadius: 12,
                    background: "#eef6fa",
                  }}>
                    <strong>
                      Най-близък минерален извор / каптаж
                    </strong>

                    <Row
                      label="Обект"
                      value={
                        spatial.nearestSpring
                          .properties.facility ||
                        "—"
                      }
                    />

                    <Row
                      label="Разстояние"
                      value={
                        spatial.nearestSpring
                          .distanceKm.toFixed(2) +
                        " km"
                      }
                    />

                    <Row
                      label="Находище"
                      value={
                        spatial.nearestSpring
                          .properties.deposit ||
                        "—"
                      }
                    />
                  </div>
                )}

                {spatial.nearestFault && (
                  <div style={{
                    marginTop: 12,
                    padding: 14,
                    borderRadius: 12,
                    background: "#fff6f1",
                    border: "1px solid #efd8ca",
                  }}>
                    <strong>
                      Най-близък активен разлом
                    </strong>

                    <Row
                      label="Разстояние"
                      value={
                        spatial.nearestFault
                          .distanceKm < 1
                          ? Math.round(
                              spatial.nearestFault
                                .distanceKm * 1000
                            ) + " m"
                          : spatial.nearestFault
                              .distanceKm.toFixed(2) +
                            " km"
                      }
                    />

                    <Row
                      label="Код"
                      value={
                        spatial.nearestFault
                          .properties.catalog_id ||
                        "—"
                      }
                    />

                    <Row
                      label="Каталог"
                      value={
                        spatial.nearestFault
                          .properties.catalog_name ||
                        "—"
                      }
                    />

                    <Row
                      label="Тип движение"
                      value={
                        spatial.nearestFault
                          .properties.slip_type ||
                        "—"
                      }
                    />

                    <Row
                      label="Качество на данните"
                      value={
                        spatial.nearestFault
                          .properties.epistemic_quality ||
                        "—"
                      }
                    />

                    <div style={{
                      marginTop: 10,
                      fontSize: 12,
                      lineHeight: 1.55,
                      color: "#715342",
                    }}>
                      Близостта до активен разлом
                      показва наличие на значима
                      структурна зона. Това може да
                      е важно за движението на
                      подземните води, но само по
                      себе си не доказва наличие
                      или дебит на вода в конкретната
                      точка.
                    </div>
                  </div>
                )}

                {spatial.nearestMappedMonitoring && (
                  <div style={{
                    marginTop: 12,
                    padding: 14,
                    borderRadius: 12,
                    background: "#f5f0fb",
                  }}>
                    <strong>
                      Най-близък минерален мониторингов сондаж
                    </strong>

                    <Row
                      label="Обект"
                      value={
                        spatial.nearestMappedMonitoring
                          .properties.facility ||
                        "—"
                      }
                    />

                    <Row
                      label="Разстояние"
                      value={
                        spatial.nearestMappedMonitoring
                          .distanceKm.toFixed(2) +
                        " km"
                      }
                    />

                    <Row
                      label="Дълбочина"
                      value={
                        spatial.nearestMappedMonitoring
                          .properties.depth_m != null
                          ? spatial.nearestMappedMonitoring
                              .properties.depth_m +
                            " m"
                          : "—"
                      }
                    />

                    <Row
                      label="Минерално находище"
                      value={
                        spatial.nearestMappedMonitoring
                          .properties.deposit ||
                        "—"
                      }
                    />

                    <div style={{
                      marginTop: 9,
                      color: "#62556f",
                      fontSize: 12,
                      lineHeight: 1.55,
                    }}>
                      Това съоръжение наблюдава минерално
                      находище и не е обикновен сондаж
                      за подземна вода.
                    </div>
                  </div>
                )}

                {spatial.nearestOfficialMonitoring && (
                  <div style={{
                    marginTop: 12,
                    padding: 14,
                    borderRadius: 12,
                    background: "#f4f1fb",
                  }}>
                    <strong>
                      Най-близък количествен мониторингов пункт
                    </strong>

                    <Row
                      label="Пункт"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .properties.station_no ||
                        "—"
                      }
                    />

                    <Row
                      label="Местоположение"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .properties.location ||
                        "—"
                      }
                    />

                    <Row
                      label="Разстояние"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .distanceKm.toFixed(2) +
                        " km"
                      }
                    />

                    <Row
                      label="Дълбочина"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .properties.depth_m != null
                          ? spatial
                              .nearestOfficialMonitoring
                              .properties.depth_m +
                            " m"
                          : "—"
                      }
                    />

                    <Row
                      label="Отчетено ниво 2019"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .properties.level_2019_cm != null
                          ? spatial
                              .nearestOfficialMonitoring
                              .properties.level_2019_cm +
                            " cm"
                          : "—"
                      }
                    />

                    <Row
                      label="Отчетено ниво 2020"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .properties.level_2020_cm != null
                          ? spatial
                              .nearestOfficialMonitoring
                              .properties.level_2020_cm +
                            " cm"
                          : "—"
                      }
                    />

                    <Row
                      label="ПВТ на пункта"
                      value={
                        spatial
                          .nearestOfficialMonitoring
                          .properties.gwb_code ||
                        "—"
                      }
                    />
                  </div>
                )}

                <div style={{
                  marginTop: 10,
                  color: "#708187",
                  fontSize: 11,
                  lineHeight: 1.5,
                }}>
                  Пространственият анализ използва
                  408 официално картографирани
                  водовземни и мониторингови
                  съоръжения и 107 пункта от
                  количествения мониторинг.
                </div>
              </>
            ) : (
              <div style={{
                padding: 12,
                background: "#f5f8f9",
                borderRadius: 10,
                color: "#708187",
              }}>
                За този анализ са необходими
                координати на избрана точка.
              </div>
            )}
          </Card>

          <Card
            title="10. Сондажна перспектива"
            knowledgeHref="/knowledge/exploration/combined-methods"
            subtitle="Разбираема оценка на наличните геоложки, ресурсни и локални данни."
          >
            <div style={{
              padding: 15,
              borderRadius: 12,
              background:
                drillingPerspectiveColors.background,
              border:
                `1px solid ${drillingPerspectiveColors.border}`,
              color: "#38535b",
              fontSize: 14,
              lineHeight: 1.65,
            }}>
              <div style={{
                fontWeight: 900,
                color: drillingPerspectiveColors.title,
                marginBottom: 7,
              }}>
                {drillingPerspectiveTitle}
              </div>

              {drillingPerspectiveText}
            </div>

            <details style={{
              marginTop: 12,
              padding: "12px 14px",
              border: "1px solid #dce8eb",
              borderRadius: 12,
            }}>
              <summary style={{
                cursor: "pointer",
                color: "#173f49",
                fontWeight: 800,
              }}>
                Виж използваните данни за перспективата
              </summary>

              <div style={{ marginTop: 10 }}>
                <Row
                  label="Водоносна среда"
                  value={geologyAquiferType}
                />

                <Row
                  label="Хидрогеоложки хоризонт"
                  value={geologyHorizon}
                />

                <Row
                  label="Количествено състояние"
                  value={quantitativeStatus}
                />

                <Row
                  label="Химично състояние"
                  value={chemical}
                />

                <Row
                  label="Сондажи до 5 km"
                  value={
                    drillingHasCoordinates
                      ? nearbyWellCount5Km
                      : "Няма избрана точка"
                  }
                />

                <Row
                  label="Извори до 5 km"
                  value={
                    drillingHasCoordinates
                      ? nearbySpringCount5Km
                      : "Няма избрана точка"
                  }
                />

                <Row
                  label="Най-близък разлом"
                  value={
                    nearestFaultDistanceKm != null
                      ? `${formatNumber(nearestFaultDistanceKm, 2)} km`
                      : "Няма налични данни"
                  }
                />
              </div>
            </details>

            <div style={{
              marginTop: 12,
              padding: "10px 12px",
              borderRadius: 10,
              background: "#f5f8f9",
              color: "#64767b",
              fontSize: 12,
              lineHeight: 1.55,
            }}>
              Оценката не доказва наличие на вода, дълбочина
              или дебит в конкретния имот.
            </div>
          </Card>

          <Card
            title="11. Препоръка за сондаж"
            subtitle="Практическа интерпретация на официалните и пространствените данни."
          >
            <div style={{
              padding: 15,
              borderRadius: 12,
              background:
                drillingHasResourceConcern ||
                drillingHasQualityConcern
                  ? "#fff7e5"
                  : "#eef7f5",
              border:
                drillingHasResourceConcern ||
                drillingHasQualityConcern
                  ? "1px solid #ecd7a6"
                  : "1px solid #cfe5de",
              color: "#38535b",
              fontSize: 14,
              lineHeight: 1.65,
            }}>
              <div style={{
                fontWeight: 900,
                color:
                  drillingHasResourceConcern ||
                  drillingHasQualityConcern
                    ? "#876018"
                    : "#27644f",
                marginBottom: 7,
              }}>
                {drillingRecommendationTitle}
              </div>

              {drillingRecommendationText}
            </div>

            {drillingHasCoordinates ? (
              <>
                <details style={{
                  marginTop: 12,
                  padding: "12px 14px",
                  border: "1px solid #dce8eb",
                  borderRadius: 12,
                }}>
                  <summary style={{
                    cursor: "pointer",
                    color: "#173f49",
                    fontWeight: 800,
                  }}>
                    Виж основанията за препоръката
                  </summary>

                  <div style={{ marginTop: 10 }}>
                    <Row
                      label="Обикновени съоръжения до 1 km"
                      value={nearbyOrdinaryWellCount1Km}
                    />

                    <Row
                      label="Обикновени съоръжения до 3 km"
                      value={nearbyOrdinaryWellCount3Km}
                    />

                    <Row
                      label="Обикновени съоръжения до 5 km"
                      value={nearbyOrdinaryWellCount5Km}
                    />

                    {blackSeaCurrentRegisters ? (
                      <>
                        <Row
                          label="Действащи разрешителни за цялото ПВТ"
                          value={
                            blackSeaOrdinaryPermits?.active_permit_count ??
                            0
                          }
                        />

                        <Row
                          label="Разрешен годишен лимит за ПВТ"
                          value={
                            blackSeaOrdinaryPermits?.active_annual_limit_m3_year != null
                              ? `${formatNumber(
                                  blackSeaOrdinaryPermits.active_annual_limit_m3_year,
                                  0
                                )} m³/год.`
                              : "Няма налични данни"
                          }
                        />

                        <Row
                          label="Свободен ресурс за цялото ПВТ"
                          value={
                            blackSeaRegisterResource?.free_resource_l_s != null
                              ? `${formatNumber(
                                  blackSeaRegisterResource.free_resource_l_s
                                )} l/s`
                              : "Няма налични данни"
                          }
                        />

                        <Row
                          label="Действащи минерални разрешителни за ПВТ"
                          value={
                            blackSeaMineralPermits?.active_permit_count ??
                            0
                          }
                        />

                        <div style={{
                          marginTop: 8,
                          marginBottom: 12,
                          padding: "9px 11px",
                          borderRadius: 9,
                          background: "#f2f7f8",
                          color: "#64757b",
                          fontSize: 12,
                          lineHeight: 1.55,
                        }}>
                          Разрешителните се отнасят за цялото подземно
                          водно тяло. Те не показват броя на сондажите
                          около конкретния имот и не доказват наличие
                          на минерална вода в избраната точка.
                        </div>
                      </>
                    ) : null}
                    <Row
                      label="Най-близко обикновено съоръжение"
                      value={
                        nearestOrdinaryWellDistanceKm != null
                          ? `${formatNumber(
                              nearestOrdinaryWellDistanceKm,
                              2
                            )} km`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Вид на обикновеното съоръжение"
                      value={
                        nearestOrdinaryWell?.properties
                          ?.display_category ===
                        "Ordinary groundwater abstraction facility"
                          ? "Обикновено водовземно съоръжение"
                          : nearestOrdinaryWell?.properties
                              ?.display_category ??
                            "Няма налични данни"
                      }
                    />

                    <Row
                      label="Населено място"
                      value={
                        nearestOrdinaryWell?.properties
                          ?.settlement ??
                        "Няма налични данни"
                      }
                    />

                    <Row
                      label="Дълбочина на обикновеното съоръжение"
                      value={
                        nearestOrdinaryWellDepth != null
                          ? `${formatNumber(
                              nearestOrdinaryWellDepth,
                              1
                            )} m`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Статично водно ниво"
                      value={
                        nearestOrdinaryWaterLevel != null
                          ? `${formatNumber(
                              nearestOrdinaryWaterLevel,
                              1
                            )} m`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label={"\u0421\u0440\u0435\u0434\u0435\u043d \u0434\u0435\u0431\u0438\u0442 \u043d\u0430 \u0431\u043b\u0438\u0437\u043a\u043e\u0442\u043e \u0441\u044a\u043e\u0440\u044a\u0436\u0435\u043d\u0438\u0435"}
                      value={
                        nearestOrdinaryAverageFlow != null
                          ? `${formatNumber(
                              nearestOrdinaryAverageFlow,
                              2
                            )} l/s`
                          : "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label={"\u041c\u0430\u043a\u0441\u0438\u043c\u0430\u043b\u0435\u043d \u0434\u0435\u0431\u0438\u0442"}
                      value={
                        nearestOrdinaryMaximumFlow != null
                          ? `${formatNumber(
                              nearestOrdinaryMaximumFlow,
                              2
                            )} l/s`
                          : "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label={"\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043d \u0434\u043d\u0435\u0432\u0435\u043d \u043e\u0431\u0435\u043c"}
                      value={
                        nearestOrdinaryDailyVolume != null
                          ? `${formatNumber(
                              nearestOrdinaryDailyVolume,
                              1
                            )} m\u00b3/\u0434\u0435\u043d`
                          : "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label={"\u0420\u0430\u0437\u0440\u0435\u0448\u0435\u043d \u0433\u043e\u0434\u0438\u0448\u0435\u043d \u043e\u0431\u0435\u043c"}
                      value={
                        nearestOrdinaryAnnualVolume != null
                          ? `${formatNumber(
                              nearestOrdinaryAnnualVolume,
                              0
                            )} m\u00b3/\u0433\u043e\u0434.`
                          : "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label={"\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u0435\u043b\u043d\u043e"}
                      value={
                        nearestOrdinaryPermitNumber
                          ? `\u2116 ${String(
                              nearestOrdinaryPermitNumber
                            )}${
                              nearestOrdinaryPermitEnd
                                ? `, \u0434\u043e ${String(
                                    nearestOrdinaryPermitEnd
                                  )}`
                                : ""
                            }`
                          : "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label={"\u041f\u0440\u0435\u0434\u043d\u0430\u0437\u043d\u0430\u0447\u0435\u043d\u0438\u0435"}
                      value={
                        nearestOrdinaryPurpose ||
                        "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label={"\u041f\u0412\u0422 \u043d\u0430 \u0431\u043b\u0438\u0437\u043a\u043e\u0442\u043e \u0441\u044a\u043e\u0440\u044a\u0436\u0435\u043d\u0438\u0435"}
                      value={
                        nearestOrdinaryFacilityGwb ||
                        "\u041d\u044f\u043c\u0430 \u043f\u0443\u0431\u043b\u0438\u043a\u0443\u0432\u0430\u043d\u0438 \u0434\u0430\u043d\u043d\u0438"
                      }
                    />

                    <Row
                      label="Диапазон на дълбочините до 5 km"
                      value={
                        ordinaryStatistics?.depthMin != null &&
                        ordinaryStatistics?.depthMax != null
                          ? `${formatNumber(
                              ordinaryStatistics.depthMin,
                              1
                            )} - ${formatNumber(
                              ordinaryStatistics.depthMax,
                              1
                            )} m`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Статични водни нива до 5 km"
                      value={
                        ordinaryStatistics?.staticLevelMin != null &&
                        ordinaryStatistics?.staticLevelMax != null
                          ? `${formatNumber(
                              ordinaryStatistics.staticLevelMin,
                              1
                            )} - ${formatNumber(
                              ordinaryStatistics.staticLevelMax,
                              1
                            )} m`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Най-близък минерален сондаж"
                      value={
                        nearestWellDistanceKm != null
                          ? `${formatNumber(nearestWellDistanceKm, 2)} km`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Дълбочина на минералния сондаж"
                      value={
                        nearestWellDepth != null
                          ? `${formatNumber(nearestWellDepth, 0)} m`
                          : "Няма официално посочена дълбочина"
                      }
                    />

                    <Row
                      label="Най-близък минерален извор"
                      value={
                        nearestSpringDistanceKm != null
                          ? `${formatNumber(nearestSpringDistanceKm, 2)} km`
                          : "Няма налични данни"
                      }
                    />

                    <Row
                      label="Натоварване на ресурса"
                      value={quantityLoad}
                    />

                    <Row
                      label="Химичен риск"
                      value={chemicalRisk}
                    />
                  </div>
                </details>


              </>
            ) : (
              <div style={{
                marginTop: 12,
                padding: 12,
                background: "#f5f8f9",
                borderRadius: 10,
                color: "#708187",
                fontSize: 13,
              }}>
                За локална препоръка първо изберете
                точка от картата.
              </div>
            )}

            {nearestWellDepth != null && (
              <div style={{
                marginTop: 12,
                padding: "10px 12px",
                borderRadius: 10,
                background: "#f5f8f9",
                color: "#64767b",
                fontSize: 12,
                lineHeight: 1.55,
              }}>
                Посочената дълбочина се отнася за минерален
                регистриран сондаж и не представлява
                прогноза за конкретния имот.
              </div>
            )}
          </Card>



          <Card
            title={"\u0031\u0032\u002e \u0417\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435"}
            subtitle="Обобщение на официалните данни за ресурса, качеството и локалната ситуация."
          >
            <div style={{
              padding: 15,
              borderRadius: 12,
              background:
                proConclusionColors.background,
              border:
                `1px solid ${proConclusionColors.border}`,
              color: "#38535b",
              fontSize: 14,
              lineHeight: 1.7,
            }}>
              <div style={{
                fontWeight: 900,
                color: proConclusionColors.title,
                marginBottom: 7,
              }}>
                {proConclusionTitle}
              </div>

                            {/* SONDI_EXPERT_LEGACY_RELIABILITY_CARD_REMOVED */}
<div style={{whiteSpace:"pre-line"}}>
                {expertFinalConclusionText}
              </div>
            </div>

            <details style={{
              marginTop: 12,
              padding: "12px 14px",
              border: "1px solid #dce8eb",
              borderRadius: 12,
            }}>
              <summary style={{
                cursor: "pointer",
                color: "#173f49",
                fontWeight: 800,
              }}>
                Виж обобщените официални показатели
              </summary>

              <div style={{ marginTop: 10 }}>
                <Row
                  label="Подземно водно тяло"
                  value={profile.identity.nameBg}
                />

                <Row
                  label="Код на водното тяло"
                  value={profile.gwbCode}
                />

                <Row
                  label="Химично състояние"
                  value={chemical}
                />

                <Row
                  label="Химичен риск"
                  value={chemicalRisk}
                />

                <Row
                  label="Количествено състояние"
                  value={quantitativeStatus}
                />

                <Row
                  label="Количествен риск"
                  value={quantRisk}
                />

                <Row
                  label="Използване на ресурса"
                  value={
                    exploitationPercent != null
                      ? `${formatNumber(exploitationPercent, 0)}%`
                      : "Няма налични данни"
                  }
                />

                <Row
                  label="Проблемни показатели"
                  value={pollutants}
                />

                <Row
                  label="Официални мерки"
                  value={
                    section7
                      ? section7MeasureCount
                      : "Още няма обработени данни"
                  }
                />
              </div>
            </details>

            <div style={{
              marginTop: 12,
              padding: "10px 12px",
              borderRadius: 10,
              background: "#f5f8f9",
              color: "#64767b",
              fontSize: 12,
              lineHeight: 1.55,
            }}>
              Заключението обобщава наличната официална
              информация и не замества проучване на място.
            </div>
          </Card>

          {lat && lng && (
            <Card
              title={""}
              knowledgeHref="/knowledge"
            >
              <div
                style={{
                  position: "relative",
                  height: "100%",
                  minHeight: 620,
                  margin: -20,
                  overflow: "hidden",
                  borderRadius: 18,
                  background:
                    "linear-gradient(180deg,#dceee8 0%,#edf5f2 62%,#d6c092 62%,#b89a68 100%)",
                }}
              >
                <svg
                  viewBox="0 0 420 360"
                  width="100%"
                  height="100%"
                  role="img"
                  aria-label={"\u0421\u043e\u043d\u0434\u0430\u0436\u043d\u0430 \u0443\u0441\u0442\u0430\u043d\u043e\u0432\u043a\u0430"}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                >
                  <rect
                    x="0"
                    y="0"
                    width="420"
                    height="225"
                    fill="#dceee8"
                  />

                  <rect
                    x="0"
                    y="225"
                    width="420"
                    height="135"
                    fill="#c5aa78"
                  />

                  <path
                    d="M0 250 C90 225,170 270,260 240 C330 217,380 230,420 220 L420 360 L0 360 Z"
                    fill="#ad8b57"
                  />

                  <rect
                    x="65"
                    y="195"
                    width="190"
                    height="42"
                    rx="8"
                    fill="#23483e"
                  />

                  <rect
                    x="87"
                    y="151"
                    width="74"
                    height="46"
                    rx="5"
                    fill="#3f7b69"
                  />

                  <rect
                    x="101"
                    y="163"
                    width="25"
                    height="14"
                    rx="3"
                    fill="#d9eee7"
                  />

                  <circle
                    cx="100"
                    cy="244"
                    r="25"
                    fill="#273b37"
                  />

                  <circle
                    cx="218"
                    cy="244"
                    r="25"
                    fill="#273b37"
                  />

                  <circle
                    cx="100"
                    cy="244"
                    r="11"
                    fill="#647872"
                  />

                  <circle
                    cx="218"
                    cy="244"
                    r="11"
                    fill="#647872"
                  />

                  <line
                    x1="180"
                    y1="195"
                    x2="260"
                    y2="55"
                    stroke="#173f32"
                    strokeWidth="11"
                  />

                  <line
                    x1="260"
                    y1="55"
                    x2="302"
                    y2="195"
                    stroke="#173f32"
                    strokeWidth="11"
                  />

                  <line
                    x1="260"
                    y1="55"
                    x2="260"
                    y2="305"
                    stroke="#536e65"
                    strokeWidth="5"
                  />

                  <line
                    x1="260"
                    y1="305"
                    x2="260"
                    y2="360"
                    stroke="#173f32"
                    strokeWidth="7"
                  />

                  <path
                    d="M249 305 L271 305 L260 327 Z"
                    fill="#173f32"
                  />

                  <circle
                    cx="340"
                    cy="58"
                    r="26"
                    fill="#f4d37a"
                    opacity="0.9"
                  />
                </svg>

                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg,rgba(8,35,29,.08) 0%,rgba(8,35,29,.18) 40%,rgba(8,35,29,.80) 100%)",
                  }}
                />

                <div
                  style={{
                    position: "absolute",
                    left: 22,
                    right: 22,
                    bottom: 22,
                    zIndex: 2,
                  }}
                >
                  <div
                    style={{
                      color: "#ffffff",
                      fontSize: 23,
                      lineHeight: 1.15,
                      fontWeight: 900,
                      marginBottom: 8,
                      textShadow:
                        "0 2px 8px rgba(0,0,0,.28)",
                    }}
                  >
                    {"\u041f\u0440\u0435\u043f\u043e\u0440\u044a\u043a\u0438 \u0437\u0430 \u0441\u043e\u043d\u0434\u0438\u0440\u0430\u043d\u0435"}
                  </div>

                  <div
                    style={{
                      color: "rgba(255,255,255,.88)",
                      fontSize: 13,
                      lineHeight: 1.5,
                      marginBottom: 14,
                      maxWidth: 360,
                    }}
                  >
                    {"\u0414\u044a\u043b\u0431\u043e\u0447\u0438\u043d\u0430, \u0433\u0435\u043e\u043b\u043e\u0436\u043a\u0430 \u0441\u0440\u0435\u0434\u0430, \u043a\u043e\u043d\u0441\u0442\u0440\u0443\u043a\u0446\u0438\u044f \u0438 \u0440\u0438\u0441\u043a\u043e\u0432\u0435 \u0437\u0430 \u0438\u0437\u0431\u0440\u0430\u043d\u0430\u0442\u0430 \u0442\u043e\u0447\u043a\u0430."}
                  </div>

                  <Link
                    href={`/geology/report?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&gwb=${encodeURIComponent(profile.gwbCode)}${groundwaterCodes.length > 1 ? `&gwbs=${encodeURIComponent(
                  groundwaterCodes
                    .filter(
                      (code) =>
                        code !==
                        profile.gwbCode.toUpperCase()
                    )
                    .join(",")
                )}` : ""}${analysisId ? `&analysis_id=${encodeURIComponent(analysisId)}` : ""}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                      minHeight: 52,
                      padding: "14px 18px",
                      borderRadius: 12,
                      background: "#ffffff",
                      color: "#173f32",
                      textDecoration: "none",
                      textAlign: "center",
                      fontSize: 15,
                      fontWeight: 900,
                      boxShadow:
                        "0 8px 22px rgba(0,0,0,.18)",
                    }}
                  >
                    {"\u0412\u0438\u0436 \u043f\u0440\u0435\u043f\u043e\u0440\u044a\u043a\u0438\u0442\u0435 \u0437\u0430 \u0441\u043e\u043d\u0434\u0438\u0440\u0430\u043d\u0435 \u2192"}
                  </Link>
                </div>
              </div>
            </Card>
          )}

        </div>

        <div style={{
          marginTop: 26,
          padding: 16,
          borderRadius: 14,
          border: "1px solid #ead9a8",
          background: "#fff8e6",
          color: "#665422",
          fontSize: 13,
          lineHeight: 1.6,
        }}>
          <strong>Важно:</strong>{" "}
          Регионалните данни за подземното водно
          тяло не доказват сами по себе си
          наличието, дълбочината, дебита или
          качеството на вода в конкретната точка.
          Сондажната препоръка ще използва и
          локалните данни около избраните координати.
        </div>
      </div>
    </main>
    </>
  );
}
