

// SONDI_GR_ANALYSIS_PIPELINE_V1

// National entry point into the shared SONDI research engine.

// Internal research only. No public deployment authorization.



import type OpenAI from "openai";



import type {

  GreekProviderResult

} from "./sondi-gr-provider";



import {

  prepareGreekScientificRequest

} from "./sondi-gr-scientific-request";



import {

  runGreekResearchAdapter

} from "./sondi-gr-research-adapter";



import {

  GREEK_OUTPUT_INSTRUCTIONS,

  validateGreekScientificOutput

} from "./sondi-gr-output-contract";



import type {

  GreekValidatedAssessment

} from "./sondi-gr-output-contract";



// SONDI_GR_ANALYSIS_FOCUS_V1

export type GreekAnalysisFocus =
  "COLD" | "THERMAL";

export function parseGreekAnalysisFocus(
  value: unknown
): GreekAnalysisFocus {
  if (value === undefined || value === "COLD") {
    return "COLD";
  }

  if (value === "THERMAL") {
    return "THERMAL";
  }

  throw new Error("GR_INVALID_ANALYSIS_FOCUS");
}

export function greekFocusInstructions(
  focus: GreekAnalysisFocus
): string {
  if (focus === "THERMAL") {
    return [
      "Provide detailed site-centered analysis of thermal and mineral waters.",
      "Examine geothermal fields, thermal boreholes and springs.",
      "Read relevant extended reference records and thermal domains.",
      "Distinguish outlet temperatures from downhole temperatures.",
      "Correlate geothermal observations with geological units, faults, terrain and hydrogeological setting.",
      "Evaluate documented geothermal depth-temperature pairs, geological compatibility, geothermal field membership and structural setting. Provide detailed numerical reference comparisons and conditional geological depth interpretations where supported. Do not invent local temperature measurements or yields.",
      "Distinguish regional indications from direct location evidence.",
      "Follow the shared customer report policy and preserve material geological uncertainty."
    ].join("\n");
  }

  return [
    "Provide detailed site-centered analysis of non-thermal groundwater.",
    "Examine aquifers, groundwater bodies and geological context.",
    "Read relevant lithological and hydrogeological reference records.",
    "Integrate water levels, hydrochemistry, lithological profiles, source-reviewed water strikes, aquifer materials, faults, terrain and drainage.",



    "Distinguish static levels, dynamic levels and total drilling depths.",
    "Do not interpret lithological intervals as verified water intervals.",
    "Actively assess conditional depth interpretations using the SONDI methodology. One applicable documented vertical reference can support a conditional DEPTH result. Evaluate geological compatibility and use documented interval bounds. Do not infer unsupported yields.",
    "Follow the shared customer report policy and preserve material geological uncertainty."
  ].join("\n");
}

export type GreekAnalysisResult = {
  analysis_focus: GreekAnalysisFocus;

  country: "GR";

  locale: "el";

  coordinate: {

    latitude: number;

    longitude: number;

  };

  assessment: GreekValidatedAssessment;

  evidence_hash: string;

  research_status: string;

  tool_usage: Awaited<

    ReturnType<typeof runGreekResearchAdapter>

  >["tool_usage"];

  scientific_validation_completed: false;

  public_integration_ready: false;

};



export async function analyzeGreekLocation(

  client: OpenAI,

  model: string,

  latitude: number,

  longitude: number,

  providerResult: GreekProviderResult,
  analysisFocus: GreekAnalysisFocus = "COLD"

): Promise<GreekAnalysisResult> {



  if (

    typeof model !== "string" ||

    !model.trim()

  ) {

    throw new Error("GR_ANALYSIS_MODEL_REQUIRED");

  }



  if (

    providerResult.country !== "GR" ||

    providerResult.status !== "OK"

  ) {

    throw new Error("GR_ANALYSIS_PROVIDER_REQUIRED");

  }



  const focus = parseGreekAnalysisFocus(analysisFocus);

  const request = prepareGreekScientificRequest(

    latitude,

    longitude,

    providerResult

  );



  const result = await runGreekResearchAdapter(

    client,

    model,

    request,

    GREEK_OUTPUT_INSTRUCTIONS +
      "\n\n" + greekFocusInstructions(focus),
    text =>

      validateGreekScientificOutput(

        text,

        request

      ) !== null

  );



  if (

    result.country !== "GR" ||

    result.status !== "completed" ||

    typeof result.output_text !== "string"

  ) {

    throw new Error("GR_ANALYSIS_INCOMPLETE");

  }



  const assessment = validateGreekScientificOutput(

    result.output_text,

    request

  );



  if (!assessment) {

    throw new Error("GR_ANALYSIS_INVALID_OUTPUT");

  }



  return {
    country: "GR",
    locale: "el",
    analysis_focus: focus,

    coordinate: {

      latitude,

      longitude

    },

    assessment,

    evidence_hash: result.evidence_hash,

    research_status: result.status,

    tool_usage: result.tool_usage,

    scientific_validation_completed: false,

    public_integration_ready: false

  };

}

