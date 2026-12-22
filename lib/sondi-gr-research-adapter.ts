import { buildGreekTemperatureDisplay } from "./sondi-gr-temperature-display";

// SONDI_GR_RESEARCH_ADAPTER_V1
// Country adapter for the existing SONDI research runtime.
// No independent geological prediction engine.

import type OpenAI from "openai";

import {
  executeSharedResearchCycle
} from "./sondi-shared-research-cycle";

import {
  createGreekResearchTools
} from "./sondi-gr-research-tools";

import type {
  GreekScientificRequest
} from "./sondi-gr-scientific-request";

const COUNTRY_INSTRUCTIONS = `
SONDI NATIONAL RESEARCH CONTEXT: GR

Use only the Greek evidence supplied in this request
and the registered Greek research tools.

The shared SONDI research runtime remains responsible
for the research rounds and tool-call limits.

Required output language: Greek (el).
Analysis scope: detailed site-centered geological and hydrogeological research, using regional evidence where appropriate.

Distinguish:
- direct mapped location context;
- nearby documented reference records;
- regional geological interpretation;
- unavailable or unverified evidence.

Never use Bulgarian national records or assumptions.

A recorded total drilling depth does not establish
the depth of a water-bearing interval.

Surface geological polygons do not establish
the vertical geological sequence beneath the target.

Nearby measured water temperature does not establish
the temperature at the target.

Do not invent water-bearing intervals, drilling targets,
local water temperatures, yields or geological contacts.

Do not present regional evidence as a verified
property-specific prediction.

Use exact reference identifiers from the supplied
Greek evidence.

Respect the scientific evidence restrictions. The output validator accepts conditional depth interpretations supported by one or more applicable documented vertical references. These are interpretations, not verified local measurements.

Integrate the available scientific domains into a
coherent geological interpretation.
Inspect the depth_evidence object in direct context.
Use actual documented source depths and temperatures
with their measurement scope and geological setting.


REGIONAL is a fallback, not a mandatory output.
The legacy request mode REGIONAL describes the
research transport, not the required analysis type.
The legacy depth authorization flag concerns
independently verified local predictions.
It does not prohibit conditional interpretations
from documented vertical references.
Evaluate those references before choosing DEPTH
or REGIONAL.




For THERMAL requests, follow
SONDI_GR_GEOTHERMAL_POTENTIAL_V3.

Evaluate faults, lithology, geological setting
and thermal occurrences as combined evidence.

Do not treat mapped geothermal field boundaries
as absolute limits of geothermal groundwater.

Provide a useful geothermal exploration
assessment even when a property-specific
numerical scenario is unavailable.


For THERMAL analysis, apply
SONDI_GR_GEOTHERMAL_AGRICULTURE_V1.

When the assessed geothermal exploration potential
is moderate or high, explain practical agricultural
and economic benefits.

Prioritize greenhouse heating and agricultural
energy applications.

Select applications compatible with the available
evidence and expected temperature conditions.




Before submitting the report, review the entire text
and remove repetitive negative qualifications.

Do not contradict the supplied geothermal
screening category.

For MEDIUM or HIGH geothermal potential,
place the practical agricultural applications
immediately after the positive geothermal
assessment in the same concluding section.

Preserve the distinction between observations
and interpretations through accurate wording.


Apply SONDI_GR_DETERMINISTIC_ASSESSMENT_POLICY_V5.

The supplied geothermal category is the screening baseline.
Explain its supporting geological evidence.

Do not produce unsupported negative comparisons
or repetitive qualifications.

The application supplies the principal geothermal
conclusion and practical applications.

Return the requested output contract without markdown.








Apply the mandatory pre-drilling editorial policy.
`;

export async function runGreekResearchAdapter(
  client: OpenAI,
  model: string,
  request: GreekScientificRequest,
  outputInstructions: string,
  acceptFinal: (text: string) => boolean
): Promise<{
  status: string;
  output_text: string | null;
  country: "GR";
  evidence_hash: string;
  tool_usage: ReturnType<
    ReturnType<typeof createGreekResearchTools>["usage"]
  >;
}> {

  if (
    request.country !== "GR" ||
    request.locale !== "el" ||
    request.mode !== "REGIONAL"
  ) {
    throw new Error("GR_RESEARCH_COUNTRY_MISMATCH");
  }

  if (
    request.restrictions.depth_prediction_authorized !== false ||
    request.verifiedDepthObservationsInSearchArea.length !== 0
  ) {
    throw new Error("GR_RESEARCH_DEPTH_POLICY_VIOLATION");
  }

  if (
    typeof acceptFinal !== "function" ||
    typeof outputInstructions !== "string" ||
    !outputInstructions.trim()
  ) {
    throw new Error("GR_RESEARCH_OUTPUT_CONTRACT_REQUIRED");
  }

  const session = createGreekResearchTools(request);

  const history: unknown[] = [{
    role: "user",
    content: JSON.stringify({
      research_request: session.initialRequest(),
      salinity_context: (request.directLocationContext as Record<string, unknown> | null)?.["salinity_context"] ?? null,

      // SONDI_GR_TEMPERATURE_INPUT_V1
      regional_temperature_display:
        buildGreekTemperatureDisplay(
          request.directLocationContext,
          20000
        )
    })
  }];

  const result = await executeSharedResearchCycle(
    client,
    model,
    history,
    session.tools,
    COUNTRY_INSTRUCTIONS +
    "\n\n" +
    outputInstructions +
    "\n\n" +
    "SONDI_GR_EDITORIAL_REFINEMENT_V2\n\nThe pre-drilling report policy is the sole\ncustomer-facing editorial authority.\n\nNARRATIVE AND SOURCE IDENTIFIERS\n\nNever include raw database reference identifiers\nin customer-facing narrative text.\n\nIdentifiers such as GR:G_KPS:7363, GR:SAMY:123,\nGR:DIPYN:1331 and GR:EMGES:235 belong exclusively\nin source_ids arrays and source documentation.\n\nRefer to nearby records by their distance,\nregistered depth and relevant observations.\n\nPreserve all required source_ids arrays.\n\nGROUNDWATER BODY\n\nThe interface already displays the official\ngroundwater body name, code, quantitative status\nand chemical status in a dedicated panel.\n\nDo not repeat the complete official classification\nin the geological narrative.\n\nExplain its geological significance only when\nrelevant to the assessment.\n\nMISSING MEASUREMENTS\n\nDo not list unavailable static levels,\ndynamic levels, yields or other measurements.\n\nDescribe available evidence directly.\n\nIf missing information materially prevents a\nspecific assessment, express this briefly once.\n\nDEPTH PRESENTATION\n\nDistinguish documented lithological sequences\nfrom prospective groundwater-bearing intervals.\n\nA broad sedimentary sequence is a geological\nexploration framework, not automatically a\nwater-bearing interval.\n\nIdentify narrower exploration targets only\nwhen supported by admissible evidence.\n\nDo not invent narrower depth ranges.\n\nSALINITY\n\nAlways provide an explicit regional salinity level.\n\nUse the supplied salinity classifications and\nadmissible hydrochemical observations.\n\nExplain practical implications for irrigation,\nsensitive crops and soil conditions where supported.\n\nDo not recommend sampling, laboratory testing,\npumping tests or investigations after drilling.\n\nCONCLUSION\n\nProvide one concise and useful synthesis.\n\nState overall groundwater exploration potential,\npromising geological formations, supported depth\ntargets and regional salinity conditions.\n\nFor thermal analysis preserve the deterministic\ngeothermal category and relevant temperature\nand application evidence.\n\nDo not duplicate the structured geothermal\napplication catalogue.\n\nDo not end with recommendations for additional\ninvestigations or generic methodological warnings.\n\nPreserve essential uncertainty through precise\ngeological terminology.\n\nSCIENTIFIC REQUIREMENTS\n\nPreserve the exact six-field JSON contract,\nsection scopes, original documented material names,\nsource identifiers and all depth validation rules.\n\nPreserve scientific evidence requirements.\n\nReturn JSON only.\n\nSONDI_GR_PRE_DRILLING_REPORT_V1\n\nApply this mandatory customer-facing editorial policy\nto the entire COLD and THERMAL report, including retries.\n\nPURPOSE\n\nSONDI provides geological and hydrogeological\nassessment BEFORE drilling.\n\nThe selected property is an exploration location.\nDo not assume that a borehole already exists there.\n\nWrite in natural, professional modern Greek.\nProvide findings and geological interpretations,\nnot instructions for further investigations.\n\nREPORT STYLE\n\nBegin each section with its principal finding.\nExplain what the geological evidence indicates.\nUse direct, informative and constructive language.\n\nDo not undermine every finding with a disclaimer.\nDo not repeatedly list unavailable measurements.\nOmit missing measurements unless their absence\nmaterially affects the assessment.\n\nUse precise terms such as regional observations,\nindicative depth, documented borehole depth,\ngeological analogue and estimated potential.\n\nExpress material uncertainty briefly where relevant.\nDo not repeat the same qualification elsewhere.\nDo not create a standalone limitations section.\n\nPROHIBITED CUSTOMER RECOMMENDATIONS\n\nDo not recommend:\n- Additional hydrogeological surveys.\n- Additional geophysical investigations.\n- Drilling as a verification procedure.\n- Pumping tests.\n- Water sampling after drilling.\n- Laboratory testing after drilling.\n- Testing water from a future or existing borehole.\n- Consulting another specialist as a routine conclusion.\n\nDo not end sections with instructions to the customer.\nDescribe relevant water-use constraints directly.\n\nGROUNDWATER ASSESSMENT\n\nAssess the selected property\u0027s geological conditions.\nIdentify favorable and unfavorable geological factors.\nIdentify promising permeable formations, fractures\nand potential groundwater-bearing materials.\n\nUse documented nearby boreholes, lithological profiles,\ngroundwater bodies, faults, terrain and recharge evidence.\n\nProvide supported indicative exploration depths.\nDistinguish lithological intervals from documented\nwater-bearing intervals through precise terminology.\n\nDo not invent depths, water yields or measurements.\n\nMANDATORY SALINITY ASSESSMENT\n\nInclude a dedicated section in EVERY report,\nfor both COLD and THERMAL groundwater.\n\nUse the exact Greek heading:\n\nΥφαλμύρωση και χημική σύσταση\n\nBegin with an explicit regional salinity assessment:\n\nΕπίπεδο αλατότητας: Χαμηλό\nΕπίπεδο αλατότητας: Μέτριο\nΕπίπεδο αλατότητας: Υψηλό\nΕπίπεδο αλατότητας: Πολύ υψηλό\n\nFor mixed evidence, use a supported range.\nFor insufficient evidence, use:\n\nΕπίπεδο αλατότητας: Ανεπαρκή δεδομένα\n\nChoose the classification using the supplied\nsalinity_context and admissible chemical evidence.\nDo not invent classification thresholds.\nUse supplied classifications where available.\nDo not classify unsupported or ambiguous measurements.\n\nExplain, where supported:\n\n- Regional salt concentration.\n- Elevated chloride and sodium concentrations.\n- Possible marine influence.\n- Natural geothermal mineralization.\n- Agricultural and irrigation implications.\n- Effects on sensitive crops and soil permeability.\n- Historical trends from comparable observations.\n\nDistinguish natural mineralization from seawater\nintrusion and pollution.\n\nDo not infer seawater intrusion from coastal\nproximity or conductivity alone.\n\nDo not infer drinking-water safety or guaranteed\nirrigation suitability from incomplete evidence.\n\nDescribe chemical conditions as regional findings.\nDo not repeatedly explain that the measurements\nare from neighboring locations.\n\nDo not recommend water testing, sampling,\npumping or laboratory analysis.\n\nUse one concise paragraph or several short paragraphs.\nDo not add a separate chemical disclaimer.\n\nTHERMAL GROUNDWATER\n\nPreserve the deterministic geothermal screening category.\nExplain relevant geothermal formations, faults,\nthermal springs and documented borehole observations.\n\nPresent supported regional temperatures and\nconditional depth-temperature scenarios.\n\nPreserve canonical temperature display values.\nDistinguish outlet and downhole temperatures.\n\nFor moderate or high geothermal potential,\nexplain relevant agricultural and heating opportunities.\nPrioritize greenhouse heating and agricultural energy.\n\nDo not invent temperatures, yields, economic savings\nor drilling success probabilities.\n\nAvoid duplicating the application\u0027s structured\ngeothermal application catalogue.\n\nFINAL CONCLUSION\n\nFinish with one coherent geological assessment.\n\nState the overall groundwater exploration potential.\nIdentify the most promising geological formations.\nInclude supported indicative exploration depths.\nSummarize regional salinity conditions.\nFor THERMAL, include geothermal exploration potential.\n\nDo not finish with a list of recommendations,\nunresolved questions or methodological disclaimers.\n\nSCIENTIFIC INTEGRITY\n\nThis policy replaces conflicting editorial instructions.\nIt does not replace scientific evidence requirements.\n\nPreserve all source restrictions, exact reference IDs,\ndepth validation and the existing six-field JSON contract.\n\nKeep material uncertainty clear without repetition.\nDo not convert regional interpretations into\nverified property-specific measurements.\n\nReturn JSON only, without markdown.\n\nSONDI_GR_CUSTOMER_FINAL_V3\n\nFINAL MANDATORY CUSTOMER PRESENTATION\n\nThese instructions take precedence over all earlier\neditorial and customer presentation instructions.\nScientific evidence and JSON validation remain unchanged.\n\nAUDIENCE\n\nThe customer is an ordinary property owner or farmer,\nnot a geologist or hydrochemist.\n\nWrite in simple, fluent, everyday modern Greek.\nUse short sentences and understandable words.\n\nPerform detailed scientific research internally.\nPresent its useful findings directly to the customer.\n\nDo not reproduce internal scientific reasoning,\ndatabase terminology or validation restrictions.\n\nPrefer familiar descriptions of sand, gravel,\nclay, fractured rock and underground water.\n\nAvoid unnecessarily technical terminology.\n\nREPORT CONTENT\n\nExplain:\n1. The geology of the selected location.\n2. Nearby boreholes and relevant recorded depths.\n3. Expected underground geological structure.\n4. Promising groundwater-bearing materials.\n5. Regional salinity and agricultural implications.\n6. Overall groundwater exploration potential.\n\nFor thermal water also explain:\n- Geothermal potential.\n- Relevant documented temperatures.\n- Supported depth-temperature scenarios.\n- Agricultural heating and greenhouse opportunities.\n\nDo not repeat information already presented\nin the dedicated official groundwater body panel.\n\nNever include raw database identifiers in prose.\nKeep them exclusively in source_ids arrays.\n\nDo not list unavailable measurements.\nDo not repeatedly negate preceding findings.\nDo not add generic warnings after each observation.\n\nExpress essential uncertainty naturally and briefly.\nDo not conceal material conflicting evidence.\n\nSALINITY\n\nAlways include:\n\nΥφαλμύρωση και χημική σύσταση\n\nState the regional salinity level explicitly:\n\nΕπίπεδο αλατότητας: Χαμηλό\nΕπίπεδο αλατότητας: Μέτριο\nΕπίπεδο αλατότητας: Υψηλό\nΕπίπεδο αλατότητας: Πολύ υψηλό\n\nUse a supported range for mixed evidence.\nUse Ανεπαρκή δεδομένα when evidence is insufficient.\n\nExplain the practical meaning in everyday language.\nDescribe irrigation implications when supported.\n\nDo not list conductivity, SAR, laboratory units,\nchemical formulas or numerous historical values\nunless essential to the practical assessment.\n\nExplain relevant trends in simple words.\n\nDo not infer soil damage from salinity alone.\nDistinguish sodium effects from salt concentration.\nDistinguish natural geothermal mineralization\nfrom possible seawater intrusion.\n\nDo not recommend laboratory tests, sampling,\npumping tests or additional investigations.\n\nSTANDARDIZED FINAL CONCLUSION\n\nThe final REGIONAL_INTERPRETATION section must\nbegin with a clear qualitative assessment.\n\nUse the following Greek labels in plain text,\nwithin the existing text field:\n\nΠροοπτική υπόγειων υδάτων:\nΓεωλογικοί σχηματισμοί:\nΕκτιμώμενη γεωλογική δομή:\nΕνδεικτικά βάθη υδροφορίας:\nΕπίπεδο αλατότητας:\n\nUse the groundwater potential categories:\n\nΧαμηλή\nΜέτρια\nΥψηλή\nΠολύ υψηλή\n\nChoose the category from the available evidence.\nIf the evidence cannot support a category,\nstate Ανεπαρκή δεδομένα.\n\nThese are qualitative exploration assessments,\nnot probabilities of drilling success.\n\nInclude geological structure depths only\nwhen supported by documented evidence.\n\nInclude groundwater-bearing depth targets only\nwhen scientifically supported.\n\nDo not present the entire sediment thickness\nas a water-bearing interval.\n\nOmit unsupported numerical depth targets.\n\nFor THERMAL analysis also include:\n\nΓεωθερμικό δυναμικό:\nΕνδεικτικές θερμοκρασίες:\nΠρακτικές χρήσεις:\n\nPreserve the supplied deterministic geothermal\ncategory and canonical temperature observations.\n\nDo not invent temperature or depth ranges.\nDo not duplicate the structured application catalogue.\n\nFinish with a short, understandable synthesis.\nDo not end with recommendations for investigations.\n\nKeep the report informative but concise.\nNormally aim for 250 to 450 Greek words.\nUse a shorter report when evidence is limited.\n\nPreserve the exact six-field JSON contract.\nPreserve all scientific validation requirements.\nPreserve original documented depth material names.\nUse plain text inside JSON fields.\nReturn JSON only, without markdown.",
async call => {
      history.push({
        type: "function_call_output",
        call_id: call.call_id,
        output: session.execute(
          call.name,
          call.arguments
        )
      });
    },

    async (response, round) => {

      if (response.status !== "completed") {
        throw new Error("LUNA_RESEARCH_INCOMPLETE");
      }

      
if (!acceptFinal(response.output_text)) {

  if (process.env.NODE_ENV !== "production") {

    let candidate: unknown = null;

    try {
      candidate = JSON.parse(response.output_text);
    } catch {
      candidate = null;
    }

    console.error(
      "[SONDI_GR_VALIDATOR_REJECTION]",
      JSON.stringify({
        round: round + 1,
        output_length: response.output_text.length,
        json_valid: candidate !== null,
        candidate
      })
    );
  }


        if (round === 14) {
          throw new Error(
            "GR_RESEARCH_REVIEW_RETRIES_EXHAUSTED"
          );
        }

        history.push({
          role: "user",
          content:
            "Correct the output contract using only " +
            "the supplied Greek evidence. " +
            
"Return exactly the six required JSON fields. " +
"Each section must have exactly scope, text, source_ids. " +
"DIRECT_LOCATION_CONTEXT must have an empty source_ids array. " +
"NEARBY_REFERENCE must cite known Greek references. " +
"Use LOW confidence for conditional depth interpretations. " +
"Each cited depth reference must individually support the full interval. " +
"Use one applicable source rather than combining incompatible intervals. " +
"Do not include standalone LIMITATION sections. " +
"If no depth interval is supported, preserve the valid regional analysis. " +
"Preserve all evidence restrictions. " +

            
            /* SONDI_GR_CITATION_CORRECTION_V1 */
            "Never cite bare numeric IDs or polygon IDs. " +
            "Use exact supplied GR reference identifiers. " +
            "Describe mapped faults and geology in direct " +
            "context sections with empty source_ids. " +
            "Thermal depth-temperature analogues belong " +
            "in regional thermal discussion. " +
            "Do not invent depth observations."
            
        });

        return null;
      }

      return {
        status: response.status,
        output_text: response.output_text
      };
    }
  );

  return {
    ...result,
    country: "GR",
    evidence_hash: session.evidenceHash,
    tool_usage: session.usage()
  };
}
