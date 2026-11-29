import "server-only";
import { getSharedLithologyProfile } from "./sondi-shared-lithology-profile";
import { resolveNationalEvidence } from "./sondi-national-evidence-engine";
import { getNationalBoreholeIndex } from "./sondi-national-borehole-index";
import { isNationalDocumentedLithologyInterval } from "./sondi-national-evidence-categories";
import { getNationalInterimConditionalWindows } from "./sondi-national-interim-policy";
import { getNationalAutomaticPredictedIntervals } from "./sondi-national-automatic-intervals";
import { getVratsaRegionReport } from "./vratsa-region-report";
import { getSondiRegionalReport } from "./sondi-regional-report";
import type { getSondiLunaGeologicalAnalysis } from "./sondi-luna-geological-analyst";

// SONDI_LUNA_SHARED_CONTEXT_V1
// Extracted from the existing depth-structure reader.
// No AI request, authorization or geological prediction here.

export async function buildSondiLunaSharedContext(
  lat: number,
  lng: number
) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
      Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new Error("Invalid geological coordinates");
  }

  const profile = await getSharedLithologyProfile(lat, lng);

  const pernikShallowClient = profile.target_national_depth_model.some(
    item => typeof item.region_id === "string" &&
      item.region_id.startsWith("PER-M-")
  );

  const sondiRegionalCards = getSondiRegionalReport(lat, lng);

const vratsaReportCards = [
    ...getVratsaRegionReport(
      profile.target_spatial_depth_model[0]?.zone.zone_id,
      profile.target_spatial_depth_model[0]?.target.municipality
    ),
    ...sondiRegionalCards,
  ];

  // SONDI_UNIFIED_REGIONAL_CARDS_63CB
  // Presentation only: preserve all original research cards.
  const regionalCardsForDisplay = (() => {
    const cards = [...vratsaReportCards];

    // A single reader-friendly regional description for Sofia.
    // Source cards and their records remain unchanged.
    const sofiaCards = cards.filter(card =>
      card.id.startsWith("SOF-CITY") &&
      (
        /геоложки единици|скални материали|регионална геоложка характеристика/i
          .test(card.title)
      )
    );

    if (sofiaCards.length > 0) {
      const combined = {
        ...sofiaCards[0],
        id: "SOF-CITY-reader-overview",
        title: "Регионален геоложки анализ — София-град",
        informationType: "Геоложки строеж и значение за сондирането",
        paragraphs: [
          "В района на София се срещат различни по възраст, произход и състав геоложки образувания. Софийската котловина е изградена от по-млади седиментни наслаги, под които в различните части на района се установяват по-стари седиментни, магмени и вулканогенно-седиментни скални комплекси.",
          "В повърхностните и близките до повърхността части са разпространени кватернерни наслаги, свързани с речни долини, склонови процеси и натрупване на материали от околните планински райони. Те включват пясъци, чакъли, глини и на места по-едри скални късове. Съставът и дебелината им се променят според местоположението.",
          "В котловината са разпространени и по-стари неогенски седименти. Те могат да включват редуване на глини, пясъци и чакълести материали. Тези различия са важни при сондиране, защото отделните пластове могат да имат различна твърдост, устойчивост и способност да пропускат вода.",
          "В някои части на района се срещат по-стари скални комплекси, включително магмени и вулканогенно-седиментни скали. Те обикновено имат различно поведение при пробиване в сравнение с по-рохкавите седиментни наслаги. Особено значение имат степента на изветряне, напукаността и наличието на раздробени скални зони.",
          "На отделни места се установяват и специфични инженерно-геоложки условия — техногенни насипи, блатни глини, торфени материали, свлачищни терени и участъци с нарушен естествен скален строеж. Тези особености могат да повлияят върху устойчивостта на сондажа и необходимостта от укрепване.",
          "Практическо значение за сондирането: Геоложкият строеж на София е разнообразен и не може да бъде представен с една обща последователност от пластове за цялата община. В една част могат да преобладават пясъци и чакъли, в друга — глини и уплътнени седименти, а на по-голяма дълбочина могат да се срещнат твърди скални комплекси. Затова прогнозата по дълбочини трябва да отчита местоположението и наличните сондажни сведения."
        ],
        sources: Array.from(new Set(
          sofiaCards.flatMap(card => card.sources)
        ))
      };

      return [
        combined,
        ...cards.filter(card =>
          !sofiaCards.includes(card) &&
          !(
            card.id.startsWith("SOF-CITY") &&
            /регионална геоложка характеристика/i.test(card.title)
          )
        )
      ];
    }



    const unitsIndex = cards.findIndex(card =>
      card.title.includes("???????? ???????")
    );
    const materialsIndex = cards.findIndex(card =>
      card.title.includes("?????? ?????????")
    );

    if (unitsIndex >= 0 && materialsIndex >= 0 &&
        unitsIndex !== materialsIndex) {
      const units = cards[unitsIndex];
      const materials = cards[materialsIndex];

      const merged = {
        ...units,
        id: units.id + "-combined",
        title: "???????? ??????? ? ?????? ????????? ? ????????",
        informationType: "?????????? ???????? ? ????????????? ?????????",
        paragraphs: Array.from(new Set([
          ...units.paragraphs,
          ...materials.paragraphs
        ].filter(text => text.trim().length > 0))),
        sources: Array.from(new Set([
          ...units.sources,
          ...materials.sources
        ]))
      };

      const first = Math.min(unitsIndex, materialsIndex);
      const second = Math.max(unitsIndex, materialsIndex);

      cards.splice(second, 1);
      cards.splice(first, 1, merged);
    }

    return cards.filter(card =>
      !(card.id.startsWith("SOF-CITY") &&
        card.title.includes("?????????? ???????? ??????????????"))
    );
  })();

const exactNationalBorehole = getNationalBoreholeIndex().find(
    hole =>
      (
        (
          hole.origin === "NATIONAL" &&
          hole.coordinate_status === "OFFICIAL_EXACT"
        ) ||
        (
          // SONDI_PERNIK_EXACT_CLIENT_70CM
          // Permit only the four documented Stomana boreholes
          // at their recorded coordinates, never nearby land.
          pernikShallowClient &&
          hole.origin === "REGIONAL" &&
          hole.coordinate_status === "REGIONAL_DOCUMENTED" &&
          /^PERNIK_STOMANA_MK[1-4]$/.test(hole.id)
        )
      ) &&
      hole.latitude !== null &&
      hole.longitude !== null &&
      Math.abs(hole.latitude - lat) <= 0.000001 &&
      Math.abs(hole.longitude - lng) <= 0.000001
  );

  const exactIntervalsCandidate = (
    exactNationalBorehole?.intervals ?? []
  )
    // SONDI_NATIONAL_EVIDENCE_SHARED_CONTRACT_V1
    .filter(interval =>
      (
        (exactNationalBorehole?.origin === "NATIONAL" &&
         (
           isNationalDocumentedLithologyInterval(interval) ||
           (interval.evidence_level === "borehole_exact" &&
            ["NUMERIC_BOUNDARIES_FROM_SOURCE_TRANSCRIPTION",
             "PUBLISHED_NUMERIC"].includes(interval.interval_status ?? "") &&
            interval.from_m !== null && interval.from_m >= 0 &&
            interval.source_ids.length > 0 &&
            isNationalDocumentedLithologyInterval({
              ...interval,
              evidence_level: "documented_borehole_interval",
              interval_status: "PUBLISHED_NUMERIC_BOUNDARIES"
            }))
         )) ||
        (
          pernikShallowClient &&
          exactNationalBorehole?.origin === "REGIONAL" &&
          /^PERNIK_STOMANA_MK[1-4]$/.test(
            exactNationalBorehole.id
          ) &&
          interval.evidence_level === "regional_documented_interval"
        )
      ) &&
      // SONDI_SHARED_DOCUMENTED_INTERVAL_STATUS_V2
      (
        exactNationalBorehole?.origin === "NATIONAL" ||
        interval.interval_status === null
      ) &&
      interval.from_m !== null &&
      interval.to_m !== null &&
      Number.isFinite(interval.from_m) &&
      Number.isFinite(interval.to_m) &&
      interval.to_m > interval.from_m &&
      interval.material_bg.trim().length > 0
    )
    .sort((a, b) =>
      (a.from_m ?? 0) - (b.from_m ?? 0)
    );

  // Conflicting overlapping logs are not silently merged.
  const exactIntervalsHaveOverlap =
    exactIntervalsCandidate.some((interval, index) =>
      index > 0 &&
      interval.from_m! <
        exactIntervalsCandidate[index - 1].to_m! - 0.001
    );

  const exactDocumentedIntervals =
    exactIntervalsCandidate;

  const nationalEvidence = resolveNationalEvidence(lat, lng);
  const automaticPredictedIntervals =
    getNationalAutomaticPredictedIntervals(lat, lng);

const interimConditionalWindows = exactDocumentedIntervals.length > 0
    ? []
    : getNationalInterimConditionalWindows(lat,lng).filter(window =>
      !automaticPredictedIntervals.some(existing =>
        existing.from_m < window.to_m && existing.to_m > window.from_m
      )
    );
  const interimConditionalRows = interimConditionalWindows.map(window=>({
    intervalFromM:window.from_m,
    intervalToM:window.to_m,
    depth:"≈ " + window.from_m.toLocaleString("bg-BG") +
      "–" + window.to_m.toLocaleString("bg-BG") + " м",
    material:window.material,
    description:
      "Условна интерпретация на вероятния материал в този дълбочинен обхват " +
      "от съгласувани наблюдения в близки геореферирани обекти. " +
      "Посочените граници са обхват на съвпадащите референтни наблюдения, " +
      "а не измерени контакти или доказан пласт под избраната точка.",
    evidenceNote:
      "Независими документирани източници: " +
      window.independent_controls +
      (window.map_comparison === "MAP_UNKNOWN"
        ? ". Картографското съвпадение остава непотвърдено."
        : ". Картографската единица е съвместима."),
    confidence:"Ниска увереност",
    analogueCount:window.independent_controls
  }));

const regionalAISelected = regionalCardsForDisplay
    .filter(card =>
      Array.isArray(card.paragraphs) &&
      card.paragraphs.some(p => typeof p === "string" && p.trim()) &&
      !card.informationType?.startsWith("SONDI_DEPTH_REFERENCE_") &&
      !card.informationType?.startsWith("SONDI_REGIONAL_BOREHOLE_ANALOGUE_") &&
      !card.id.endsWith("-reference-intervals") &&
      !card.id.endsWith("-well-depths") &&
      !/сондажен аналог|сондажни материали/i.test(card.title)
    )
    .slice()
    .sort((a, b) => {
      const rank = (id: string) =>
        id.endsWith("-reader-overview") ? 0 :
        id.endsWith("-automatic-overview") ||
        id.endsWith("-location-driven-overview") ? 1 :
        id.endsWith("-overview") ? 2 : 3;
      return rank(a.id) - rank(b.id);
    })[0];

  const regionalAIResearch = nationalEvidence.research_catalog_context;

  const context: Parameters<typeof getSondiLunaGeologicalAnalysis>[0] =
{
    latitude: lat,
    longitude: lng,
    existingConditionalRows: interimConditionalRows.map(row=>({depth:row.depth,material:row.material,evidence:row.evidenceNote})),
    regionalParagraphs: regionalAISelected?.paragraphs ?? [],
    extraRegionalParagraphs: regionalCardsForDisplay
      .filter(card => card.informationType === "Регионални геоложки доказателства")
      .flatMap(card => card.paragraphs)
      .filter((p): p is string => typeof p === "string")
      .slice(0, 3),
    mapStatus: nationalEvidence.geology?.status ?? "UNAVAILABLE",
    mapUnit: nationalEvidence.geology?.unit?.name_bg ?? null,
    spatialDescriptions: regionalAIResearch.spatial_descriptions,
    nearbyResearch: regionalAIResearch.nearby_research_cells.map(cell => ({
      distanceKm: cell.distance_km,
      scope: cell.evidence_level,
      sources: cell.sources.map(source => source.text),
    })),
    analogueContext: profile.exact_coordinate_analogues
      .filter(a => a.distance_km !== null && a.distance_km <= 20)
      .slice(0,10)
      .map(a => ({
        borehole_id:a.borehole_id,
        distance_km:a.distance_km,
        coordinate_quality:a.coordinate_quality,
        analogue_score:a.analogue_score,
        selection_reasons_bg:a.selection_reasons_bg,
        geology:a.geology,
        terrain_context:a.terrain_context,
        fault_context:a.fault_context,
        groundwater_body_context:a.groundwater_body_context
      })),
    sheetCandidates: regionalAIResearch.broad_sheet_candidates.map(candidate => ({
      name: candidate.name,
      materials: candidate.materials,
      scope: candidate.evidence_level,
    })),
  };

  return {
    context,
    exactDocumentedIntervals,
    exactNationalBoreholeId: exactNationalBorehole?.id ?? null,
    exactIntervalsHaveOverlap,
  };
}
