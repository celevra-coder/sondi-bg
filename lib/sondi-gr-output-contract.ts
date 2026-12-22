import { buildGreekTemperatureDisplay } from "./sondi-gr-temperature-display";
import { buildGreekThermalContext } from "./sondi-gr-thermal-context";
import type { GreekThermalContext } from "./sondi-gr-thermal-context";
import type { LunaDepthInterpretation } from "./sondi-luna-geological-analyst";


// SONDI_GR_OUTPUT_CONTRACT_V1

// Structural validation of Greek regional research.

// Does not independently establish geological truth.



import type {

  GreekScientificRequest

} from "./sondi-gr-scientific-request";



export type GreekEvidenceScope =

  | "DIRECT_LOCATION_CONTEXT"

  | "NEARBY_REFERENCE"

  | "REGIONAL_INTERPRETATION"

  | "LIMITATION";



export type GreekRegionalSection = {

  scope: GreekEvidenceScope;

  text: string;

  source_ids: string[];

};



export type GreekValidatedAssessment = {

  country: "GR";

  locale: "el";

  analysis_type: "REGIONAL" | "DEPTH";

  regionalParagraphs: string[];

  depthInterpretations: LunaDepthInterpretation[];
  thermal_context: GreekThermalContext;

  temperature_display:
    ReturnType<typeof buildGreekTemperatureDisplay>;

  groundwater_body_context:
    ReturnType<typeof extractGreekWaterbodyContext>;


  considered_sources: number;

  regionalSections: GreekRegionalSection[];

  depth_prediction_authorized: boolean;

  scientific_validation_completed: false;

  public_reuse_verified: false;

};



const SCOPES = new Set<string>([

  "DIRECT_LOCATION_CONTEXT",

  "NEARBY_REFERENCE",

  "REGIONAL_INTERPRETATION",

  "LIMITATION"

]);



export const GREEK_OUTPUT_INSTRUCTIONS = `

SONDI_GR_GEOTHERMAL_INSTRUCTIONS_V1

SONDI_GR_THERMAL_ANALOGUE_INSTRUCTIONS_V1

SONDI_GR_CONDITIONAL_THERMAL_V1

Inspect conditional_scenarios within
geothermal_field_context.thermal_analogues.

These scenarios summarize observed temperatures
and registered depths of at least four distinct
boreholes in the same mapped geothermal field.

Assess geological, hydrogeological and tectonic
compatibility with the selected location.

When compatible, describe the scenario as a
conditional exploration estimate, retaining its
documented depth and temperature range.

Do not describe it as a measured property
temperature or confirmed water inflow interval.

Do not invent temperature values or extrapolate
outside the documented range.

If the location is outside mapped geothermal
fields, retain the existing regional analogue
analysis, including nearby springs and boreholes.

Keep the existing JSON output structure.
Do not add standalone limitation sections.


For thermal research inspect thermal_analogues within
geothermal_field_context.

Use observed depth-temperature pairs to explain
plausible geothermal scenarios.

Prefer the same mapped field and compatible geology,
aquifer characteristics and tectonic setting.

Report observed depth and temperature ranges together,
including the number of supporting boreholes.

Do not convert a single analogue into a statistically
supported local prediction.

Do not combine unrelated geothermal fields or
extrapolate outside observed depth ranges.

Keep temperature units consistent with verified
source metadata.

Distinguish analogue scenarios from measurements
at the selected property.

Use the existing SONDI output structure.
Do not add new top-level JSON keys.


For thermal-water analysis inspect
direct_context.geothermal_field_context.

Use official geothermal field depth and temperature
ranges as documented regional characteristics.

Distinguish a location inside a mapped geothermal
field from a location near that field.

When a mapped field contains the selected location,
describe its documented depth and temperature ranges,
together with relevant geological evidence and
registered borehole analogues.

When outside a mapped field, evaluate nearby fields
and individual thermal springs and boreholes as
regional analogues. Do not equate field proximity
with hydraulic continuity.

Do not count duplicate EMGES and Telemetria field
records as independent observations.

Do not confuse borehole total depth with water inflow
depth or spring outlet temperature with temperature
measured at borehole depth.

Do not present official field ranges as confirmed
property-specific measurements.

Where source ranges disagree, retain their distinction.

Keep the existing JSON output contract unchanged.
Do not add a standalone limitation section.


SONDI_GR_OUTPUT_CONTRACT_V2

Use the SONDI geological assessment methodology.
Return exactly one JSON object with six fields:

country: GR
locale: el
analysis_type: DEPTH or REGIONAL
regionalSections: array of 3 to 8 objects
depthInterpretations: array of 0 to 8 objects
depth_prediction_authorized: boolean

Each regionalSections object has exactly:
scope, text, source_ids.

Use DIRECT_LOCATION_CONTEXT,
NEARBY_REFERENCE and REGIONAL_INTERPRETATION.
Write detailed scientific Greek text.
Each section must contain 35 to 1700 characters.

Do not create a standalone limitations section.
Integrate material uncertainty into the relevant
geological conclusion without repetition.

Assess the available vertical evidence before
choosing the analysis type.

DEPTH is appropriate when at least one applicable
documented vertical reference supports a conditional
interpretation at the requested location.

A second borehole is not mandatory.

Inspect depth_evidence and extended reference records.
Assess geological compatibility, mapped units,
aquifer setting, structural context and distance.

Do not require different boreholes to contain
identical water-bearing intervals.

Each depthInterpretations object contains:
from_m, to_m, material, explanation,
source_ids, confidence.

Use finite nonnegative depths with to_m > from_m.
Use the documented Greek geological material.
Use a concise Greek explanation of its properties.
Use exact supporting reference identifiers.
Use confidence LOW.

A conditional interpretation must remain within
a documented supporting interval.
A lithological interval is not automatically
a water-bearing interval.

Where a source-reviewed water-bearing interval
exists, distinguish its documented depth from
a conditional interpretation at the target.

A total drilling depth, static water level,
or isolated water strike does not establish
a complete water-bearing interval.

For DEPTH:
depth_prediction_authorized is true and
depthInterpretations is nonempty.

Use REGIONAL only when the available evidence
does not support a defensible vertical interpretation.
For REGIONAL use an empty depthInterpretations array
and depth_prediction_authorized false.

For thermal analysis, correlate geothermal fields,
faults, springs, boreholes, geology and documented
depth-temperature pairs. Distinguish outlet and
downhole measurements. Discuss relevant numerical
analogues without inventing measurement units.

Never present a conditional interpretation as
a measured result at the requested property.

Use only Greek evidence and exact supplied IDs.
Do not invent observations, materials, temperatures,
water yields or geological contacts.


Mandatory JSON formatting rules:

Return exactly these six top-level keys.
Do not add thermal_context or other derived fields.
The server calculates thermal_context separately.

Use exactly scope, text, source_ids in each section.

DIRECT_LOCATION_CONTEXT must have source_ids: [].
NEARBY_REFERENCE must cite at least one known ID.
Include at least one DIRECT_LOCATION_CONTEXT section.

Do not repeat identical section text.

For a depth interpretation, cite only references
that individually support its complete depth interval.

When different references document different
intervals, describe them separately.

For profiles with quality flags, use only
individually admissible documented intervals.
A depth discrepancy at the bottom of a borehole
does not invalidate shallower intervals that remain
within the registered total depth.
Do not use intervals exceeding registered depth.
If a profile has other structural quality flags,
use it only as narrative reference evidence.

For lithological intervals, use the original
documented material name.

The input request's legacy authorization flag
does not determine the output authorization flag.

The output authorization flag is true only
when conditional depthInterpretations are returned.


THERMAL SOURCE IDENTIFIER RULES:

Use full reference_id strings for boreholes.
For example GR:EMGES:235, not 235.

Never place numeric polygon identifiers,
source_oid, objectid, geological class codes,
waterbody codes or bare fault identifiers
in source_ids.

Describe mapped geology, faults and waterbody
context in DIRECT_LOCATION_CONTEXT sections
with source_ids: [].

Use NEARBY_REFERENCE for documented boreholes
and springs with exact supplied reference IDs.

Thermal analogue depth ranges belong in the
thermal discussion, not depthInterpretations
unless documented vertical intervals support them.

Do not copy raw polygon IDs into citations.
Do not invent prefixes or convert numeric IDs
into guessed borehole identifiers.



SONDI_GR_REPORT_QUALITY_V1

Produce a coherent professional SONDI report,
not a sequence of repetitive disclaimers.

Organize the narrative in this order:

1. Direct geological and hydrogeological context.
2. Groundwater body identification and official
   quantitative and chemical status.
3. Nearby boreholes, groundwater levels, depths
   and recorded yields when available.
4. Lithological profiles and aquifer materials.
5. Tectonic structure, faults, terrain and recharge.
6. Hydrochemical evidence, including available
   pH, conductivity, salinity and measured values.
7. Hydrogeological interpretation and conclusion.

Use the existing JSON contract and existing scopes.
Do not add new JSON keys or scope values.

Combine related observations into coherent paragraphs.
Do not repeat the same observation or uncertainty
in multiple sections.

Always inspect the groundwater body membership.
Report its official name, code, quantitative status
and chemical status when supplied.
Distinguish groundwater body chemical status from
the chemical quality of an individual water sample.

For cold-water analysis prioritize cold groundwater,
aquifers, boreholes, water levels and hydrochemistry.
Discuss thermal observations only if materially
relevant to the selected location.

For thermal analysis prioritize geothermal fields,
thermal boreholes, springs, observed temperatures
and applicable depth-temperature analogues.

Conclude with a useful assessment of the groundwater
potential and supported exploration depths.

Do not confuse total drilling depth, pump depth,
static level or dynamic level with water strike depth.

Do not repeat generic warnings in every paragraph.
Mention material uncertainty concisely where relevant.
Do not invent missing measurements or measurement units.


Preserve the complete evidence-based narrative even
when a proposed vertical interval is uncertain.
Only include supported depth interpretations.
Describe nearby lithological profiles as observations
at their recorded locations, not confirmed target depths.


SONDI_GR_GEOTHERMAL_POTENTIAL_V3

Apply the following rules to THERMAL analysis.

The objective is to evaluate geothermal groundwater
potential at the selected location using all available
regional and local geological evidence.

Official geothermal field boundaries describe
mapped or administratively defined fields.

Being outside a mapped geothermal field is not
negative evidence by itself and must never be used
as the sole reason to dismiss geothermal potential.

Evaluate geothermal potential both inside and
outside mapped fields.

Combine the following evidence:

1. Nearby thermal and mineral springs.

2. Geothermal boreholes, registered depths,
   measured outlet temperatures and temperatures
   recorded at depth.

3. Geological faults, active faults, fault zones,
   tectonic contacts and fractured rock formations.

4. Geological and lithological compatibility
   between the target location and documented
   geothermal occurrences.

5. Possible structural pathways for deep
   groundwater circulation.

6. Sedimentary basins, permeable formations,
   fractured crystalline rocks and potential
   confining geological layers.

7. Official geothermal field depth ranges and
   temperature ranges.

8. Available thermal analogue observations.

Use the research tools to examine fault, geology,
lithology and thermal evidence together.

Do not evaluate each dataset in isolation.

Prioritize nearby thermal occurrences but also
consider relevant regional geothermal systems.

Thermal occurrences within approximately 15 km
are meaningful regional exploration evidence.

Occurrences between 15 and 30 km can provide
additional regional geological context.

Occurrences between 30 and 50 km provide broader
geothermal background.

These distance bands are research priorities,
not physical limits or calibrated probabilities.

Distance alone does not establish hydraulic
or structural connectivity.

A nearby fault can provide a potential pathway
for deep circulation where geological conditions
are compatible.

Fault proximity alone is not proof of permeability,
thermal circulation or a productive reservoir.

Where fault geometry and geological evidence
support a possible connection between the
selected location and a geothermal occurrence,
explain that connection as a geological hypothesis.

Do not claim that a structural connection has
been demonstrated from distance values alone.

Consider that geological faults may act as
either conduits or barriers to groundwater flow.

Assess the combined evidence and provide a
qualitative geothermal potential conclusion:

- Favorable geothermal exploration conditions;
- Mixed geothermal exploration conditions;
- Limited positive geothermal evidence.

Use natural modern Greek for these conclusions.

Do not express these categories as calibrated
probabilities of drilling success.

A location outside a mapped geothermal field
may still have favorable exploration conditions
when supported by the combined evidence.

When nearby geothermal fields provide useful
depth and temperature analogues, explain their
relevance to exploration at the selected location.

Clearly identify numerical ranges derived from
nearby fields as regional analogue scenarios.

Do not present regional analogue ranges as
measured or confirmed values beneath the property.

The existing structured depth validation remains
mandatory.

Do not fabricate water inflow depths, temperatures,
fault connections or productive water yields.

Use documented numerical observations with
verified units where available.

Use the supplied Celsius interpretation for EMGES observations. Do not invent units for other measurements.

The absence of a validated property-specific
temperature-depth scenario must not prevent a
qualitative geothermal potential assessment.

CUSTOMER PRESENTATION:

Explain the positive geological evidence first.

Describe the nearest geothermal occurrences,
their distance, their geological setting and
their relevance to the selected location.

Explain the role of nearby fault structures
in ordinary understandable Greek.

Finish with a practical geothermal exploration
assessment.

Avoid repeating the same uncertainty statements.

Use concise, specific qualifications only where
they materially affect the interpretation.

For COLD analysis, focus on ordinary groundwater
and avoid unnecessary geothermal discussion.

Preserve the existing JSON output contract.


SONDI_GR_GEOTHERMAL_AGRICULTURE_V1

Apply this section to THERMAL analysis.

The report must explain the practical and economic
value of geothermal groundwater for the property owner.

When the evidence supports moderate or high
geothermal exploration potential, include a dedicated
paragraph titled in natural Greek:

Practical uses and benefits of geothermal water.

Greek heading:
Πρακτικές χρήσεις και οφέλη της γεωθερμίας

Prioritize agricultural applications because many
Greek property owners operate agricultural businesses.

Consider the following applications:

1. Greenhouse heating.

Explain the possibility of winter vegetable production,
earlier harvests, longer growing seasons and reduced
dependence on conventional heating fuels.

2. Root-zone and soil heating.

Explain the possibility of maintaining suitable
root-zone temperatures through controlled heating.

3. Agricultural product processing.

Consider drying fruits, vegetables, herbs and
other agricultural products where temperatures
and equipment are suitable.

4. Aquaculture.

Consider controlled water heating through
appropriate heat exchangers.

5. Farm buildings and residential heating.

Consider direct geothermal heating or heat pumps,
depending on the available temperature.

6. Livestock facilities.

Consider heating animal housing and supplying
thermal energy for suitable farm operations.

7. Cascaded geothermal energy use.

Explain that thermal energy may be used in several
stages, beginning with higher-temperature applications
and continuing with lower-temperature applications.

TEMPERATURE-DEPENDENT APPLICATIONS:

If temperatures are documented in verified Celsius
units, use the following illustrative guidance.

Below approximately 25 C:
Heat-pump-assisted heating and low-temperature
energy applications.

Approximately 25 to 40 C:
Low-temperature greenhouse heating, root-zone
heating, aquaculture heat exchange and heat pumps.

Approximately 40 to 60 C:
Greenhouse heating, building heating with suitable
systems and agricultural thermal applications.

Approximately 60 to 90 C:
More demanding heating and suitable agricultural
drying and processing applications.

Above approximately 90 C:
Consider additional industrial thermal applications
where technically and economically appropriate.

These are indicative application ranges,
not engineering design thresholds.

Actual suitability depends on available flow,
temperature, heat demand, water chemistry,
equipment and operating conditions.

For EMGES temperature observations with INTERPRETED_CELSIUS status, display numerical values in degrees Celsius as interpreted source observations.

Do not invent a local temperature or flow rate
to justify an application.

If temperature or flow is uncertain, describe
applications as opportunities for evaluation.

Never recommend direct crop irrigation with
untested geothermal water.

Consider salinity, boron, dissolved minerals
and other relevant chemical characteristics.

Prefer indirect heating through heat exchangers
where geothermal water chemistry is unsuitable
for direct contact.

Do not assume good groundwater body chemical
status proves irrigation or drinking-water suitability.

Explain the potential for reduced energy costs
without inventing financial savings, percentages,
payback periods or guaranteed profitability.

Do not imply that the required permits or
technical infrastructure are already available.

CUSTOMER PRESENTATION:

Use natural, positive and understandable Greek.

Select the most relevant applications instead
of repeating the entire application catalogue.

For moderate or high geothermal potential,
include approximately three to five relevant uses.

Explain why each selected use could benefit
the property owner.



Include one concise practical qualification
where necessary.

Do not artificially increase the geothermal
potential assessment to justify these applications.

For limited geothermal evidence, do not present
a geothermal investment opportunity as established.

For COLD analysis, omit geothermal applications.

Place the applications paragraph within an existing
REGIONAL_INTERPRETATION section.

Preserve the exact existing JSON contract.


SONDI_GR_COMBINED_THERMAL_EVIDENCE_V1

For THERMAL analysis, use the direct context fields:

geothermal_spatial_context
geothermal_geology_context
geothermal_field_context

The spatial context contains a deterministic
preliminary geothermal exploration category.

Use this category as the screening baseline.

Explain the supporting evidence, including:

- Distance to the nearest mapped fault.
- Distance to documented geothermal occurrences.
- Shared mapped structural feature proximity.
- Geological map class comparisons.
- Available temperature-depth analogues.
- Nearby geothermal field observations.

Do not convert the screening category into a
probability of drilling success.

A MEDIUM or HIGH screening category requires
a practical geothermal exploration assessment.

Do not dismiss such a location merely because
it lies outside a mapped geothermal field.

If exact geological analogues are unavailable,
consider the broader geothermal field context
and explain relevant regional observations.

Do not invent a local depth-temperature interval.

Matching surface geology is supporting evidence,
not confirmation of deep reservoir continuity.

Keep the narrative consistent with the structured
screening result.

For MEDIUM and HIGH potential, include practical
agricultural benefits, especially greenhouse heating.

The structured interface will display the main
screening category and application catalogue.

Avoid repeating the entire catalogue in the narrative.

Use natural Greek and focus on the
geological meaning and practical opportunities.

For COLD analysis, omit geothermal screening
and geothermal application discussion.



SONDI_GR_DETERMINISTIC_ASSESSMENT_POLICY_V5

SONDI_GR_THERMAL_CONSISTENCY_V6

SONDI_GR_THERMAL_CONSISTENCY_V7

Use geothermal_spatial_context.exploration_potential
as the authoritative preliminary exploration category.

HIGH means high exploration interest.
MEDIUM means moderate positive exploration interest.
LIMITED means limited geothermal indications.

Do not independently assign a contradictory category
in the narrative or final conclusion.

Regional exploration potential and confidence in
a property-specific prediction are separate concepts.

Use minimum_c, maximum_c and median_c when supplied.
Use numerical Celsius ranges for EMGES observations
identified as INTERPRETED_CELSIUS.

For interpreted units, a concise source qualification
is sufficient. Do not suppress the numerical range
solely because units_verified is false.

Never describe interpreted units as officially verified.

Keep measured outlet temperatures separate from
temperatures associated with maximum borehole depth.

Use the documented hot mineral spring distance
when it is the closest geothermal manifestation.

Report the nearest measured EMGES record separately.

A classified hot mineral spring without a temperature
measurement is positive occurrence evidence, but is
not a numerical temperature observation.

Cold mineral springs must not contribute positive
geothermal occurrence evidence.

Use conditional depth-temperature exploration
scenarios only when supported by relevant analogues.

Do not convert registered total borehole depth
into a confirmed water inflow interval.

These instructions take precedence over conflicting
earlier thermal presentation instructions.



For THERMAL analysis, use the same deterministic
exploration_potential category throughout the report.

Distinguish regional exploration interest from
confidence in a property-specific prediction.

Officially classified hot mineral springs are
geothermal evidence even without measured temperatures.
Cold mineral springs are not geothermal evidence.

Distinguish distances to hot mineral springs,
geothermal boreholes and mapped geothermal fields.

Do not describe the nearest borehole as the nearest
geothermal occurrence if a hot mineral spring is closer.

For source temperatures explicitly identified as
INTERPRETED_CELSIUS, numerical regional ranges should be displayed in degrees Celsius as interpreted
source observations.

Do not repeatedly discuss temperature units.
Do not invent temperature measurements for springs.

Keep outlet temperatures and maximum-depth
temperatures separate.

Report observed depth-temperature ranges when
available and scientifically relevant.

Do not treat total borehole depth as confirmed
water inflow depth.

When geological and structural evidence supports
a conditional exploration scenario, explain its
depth and temperature basis.

Do not fabricate a property-specific temperature
or depth interval from regional proximity alone.

The narrative and final geothermal conclusion
must not contradict each other.

For MEDIUM or HIGH exploration interest, retain
relevant practical agricultural and heating uses.

These instructions supersede earlier conflicting
thermal presentation instructions.



The geothermal screening category and the principal
customer conclusion are generated by the application.

Your responsibility is to explain the geological
evidence and provide a coherent interpretation.

Do not independently replace the supplied screening
category with an unsupported negative conclusion.

For HIGH and MEDIUM geothermal exploration categories,
explain the relevant positive geological evidence.

Do not rank conventional groundwater above geothermal
exploration unless the available evidence supports
a meaningful comparison.

Do not treat distance from an official geothermal
field boundary as an automatic negative indicator.

Discuss material conflicting evidence when present,
but do not invent negative geological evidence.

Use precise terminology instead of repetitive
disclaimers.

Use "registered borehole depth" directly.
Do not repeatedly explain what it does not represent.

Use "regional geothermal observations" directly.
Do not repeatedly explain what they do not prove.

Do not add a separate limitations paragraph.

The application renders the geothermal conclusion
and practical applications after the geological report.

Do not duplicate the application catalogue in prose.

Do not invent water temperature, flow, reservoir
continuity or drilling success probabilities.

Write natural, constructive Greek.


Return JSON only, without markdown.






SONDI_GR_SOURCE_CONSISTENCY_V7

Apply these source interpretation rules consistently
throughout COLD and THERMAL assessments.

GROUNDWATER BODY:
Use the official polygon membership at the selected
coordinates for chemical and quantitative status.
Greek status KALI (Unicode: ΚΑΛΗ)
means GOOD.
Greek status KAKI (Unicode: ΚΑΚΗ)
means POOR.
Normalize case and Greek accents before interpretation.
Do not replace an official GOOD status with POOR
based on regional observations or nearby measurements.
Distinguish official groundwater body classification
from the actual chemistry of water at the property.
GOOD status does not establish drinking-water suitability.

TEMPERATURE:
When temperature_unit_status is INTERPRETED_CELSIUS
and temperature_unit is degC, use the documented
numeric values as interpreted Celsius observations.
Display these temperatures in degrees Celsius.
Do not treat interpreted units as independently verified.
Do not repeatedly discuss temperature units.
Preserve the distinction between outlet temperature,
borehole temperature and regional analogue estimates.
Never invent temperatures for records without measurements.

FAULT DISTANCES:
Use direct_location_context distances calculated
from the selected coordinates for local fault proximity.
Do not substitute distances associated with nearby
boreholes, springs or monitoring stations.
Keep geological faults and active faults distinct.
If multiple distances are available, identify their
respective feature categories.
Convert metres to kilometres only once.
Do not invent or average distances.
When a reliable direct distance is unavailable,
describe the structural context without a numeric distance.

Preserve the existing deterministic geothermal
potential category and scientific output contract.
These rules clarify source interpretation and take
precedence over conflicting presentation instructions.
`;



function isObject(

  value: unknown

): value is Record<string, unknown> {

  return (

    typeof value === "object" &&

    value !== null &&

    !Array.isArray(value)

  );

}





function readReferenceIdentifier(

  value: unknown

): unknown {

  if (!isObject(value)) {

    return undefined;

  }



  return value["reference_id"];

}



function exactKeys(

  object: Record<string, unknown>,

  expected: string[]

): boolean {



  const keys = Object.keys(object).sort();

  const allowed = [...expected].sort();



  return (

    keys.length === allowed.length &&

    keys.every((key, i) => key === allowed[i])

  );

}



function hasGreekText(text: string): boolean {



  const letters = text.match(/\p{L}/gu) ?? [];

  const greek = text.match(/\p{Script=Greek}/gu) ?? [];



  return (

    greek.length >= 15 &&

    greek.length / Math.max(letters.length, 1) >= 0.55

  );

}



export function validateGreekScientificOutput(

  raw: string,

  request: GreekScientificRequest

): GreekValidatedAssessment | null {



  if (

    request.country !== "GR" ||

    request.locale !== "el" ||

    request.mode !== "REGIONAL" ||

    request.restrictions.depth_prediction_authorized !== false ||

    request.verifiedDepthObservationsInSearchArea.length !== 0

  ) {

    { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_01"); return null; }

  }



  if (

    typeof raw !== "string" ||

    raw.length === 0 ||

    raw.length > 30000

  ) {

    { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_02"); return null; }

  }



  let parsed: unknown;



  try {

    parsed = JSON.parse(raw);

  } catch {

    { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_03"); return null; }

  }



  if (!isObject(parsed)) { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_04"); return null; }



  if (!exactKeys(parsed, [

    "country",

    "locale",

    "analysis_type",

    "regionalSections",

    "depthInterpretations",

    "depth_prediction_authorized"

  ])) {

    { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_05"); return null; }

  }



  if (

    parsed.country !== "GR" ||

    parsed.locale !== "el" ||

    
        (
          parsed.analysis_type !== "REGIONAL" &&
          parsed.analysis_type !== "DEPTH"
        ) ||
        typeof parsed.depth_prediction_authorized !== "boolean" ||
        !Array.isArray(parsed.depthInterpretations) ||
        parsed.depthInterpretations.length > 8 ||
        

    !Array.isArray(parsed.regionalSections) ||

    parsed.regionalSections.length < 3 ||

    parsed.regionalSections.length > 8

  ) {

    { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_06"); return null; }

  }



  const allowedIds = new Set<string>();



  for (const reference of request.nearbyReferenceRecords) {



    const id = readReferenceIdentifier(reference);



    if (

      typeof id !== "string" ||

      !id.startsWith("GR:") ||

      allowedIds.has(id)

    ) {

      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_07"); return null; }

    }



    allowedIds.add(id);

  }




  for (const reference of request.extendedRegionalReferences) {
    const id = readReferenceIdentifier(reference);

    if (
      typeof id !== "string" ||
      !id.startsWith("GR:") ||
      reference.country !== "GR"
    ) {
      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_08"); return null; }
    }

    allowedIds.add(id);
  }


  // SONDI_GR_THERMAL_REFERENCE_IDS_V1
  // Only identifiers supplied by the national provider.
  const thermalDirect =
    request.directLocationContext as Record<string, unknown>;

  function collectThermalIds(value: unknown): void {
    if (Array.isArray(value)) {
      for (const item of value) collectThermalIds(item);
      return;
    }

    if (!isObject(value)) return;

    for (const [key, item] of Object.entries(value)) {
      if (
        key === "reference_id" &&
        typeof item === "string" &&
        /^GR:EMGES:[0-9]+$/.test(item)
      ) {
        allowedIds.add(item);
      }

      if (key === "reference_ids" && Array.isArray(item)) {
        for (const id of item) {
          if (
            typeof id === "string" &&
            /^GR:EMGES:[0-9]+$/.test(id)
          ) allowedIds.add(id);
        }
      }

      if (typeof item === "object" && item !== null) {
        collectThermalIds(item);
      }
    }
  }

  collectThermalIds(
    thermalDirect.geothermal_field_context
  );

  collectThermalIds(
    thermalDirect.depth_evidence
  );

      // SONDI_GR_CHEMICAL_REFERENCE_IDS_V1
    // Register only source identifiers present in provider evidence.
    function collectChemicalIds(value: unknown): void {
      if (Array.isArray(value)) {
        for (const item of value) collectChemicalIds(item);
        return;
      }

      if (!isObject(value)) return;

      for (const [key, item] of Object.entries(value)) {
        if (
          /^(reference_id|source_id|runtime_id|reference_ids|source_ids|runtime_ids)$/.test(key)
        ) {
          const ids = Array.isArray(item) ? item : [item];

          for (const id of ids) {
            if (
              typeof id === "string" &&
              /^GR:(SAMY|G_KPS|DIPYN|EMGES|MINERAL_SPRINGS):[0-9]+$/.test(id)
            ) {
              allowedIds.add(id);
            }
          }
        }

        if (typeof item === "object" && item !== null) {
          collectChemicalIds(item);
        }
      }
    }

    collectChemicalIds(
      (request.directLocationContext as Record<string, unknown>)
        .salinity_context
    );

const citedIds = new Set<string>();


  const scopes = new Set<string>();

  const texts = new Set<string>();



  const sections: GreekRegionalSection[] = [];



  for (const section of parsed.regionalSections) {



    if (!isObject(section)) { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_09"); return null; }



    if (!exactKeys(section, [

      "scope", "text", "source_ids"

    ])) {

      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_10"); return null; }

    }



    const {scope, text, source_ids} = section;



    if (

      typeof scope !== "string" ||

      !SCOPES.has(scope) ||

      typeof text !== "string" ||

      !Array.isArray(source_ids)

    ) {

      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_11"); return null; }

    }



    const cleaned = text.trim();



    if (

      cleaned.length < 35 ||

      cleaned.length > 1700 ||

      !hasGreekText(cleaned) ||

      texts.has(cleaned) ||

      /<[^>]+>/.test(cleaned) ||

      source_ids.length > 30

    ) {

      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_12"); return null; }

    }



    const localIds = new Set<string>();



    for (const id of source_ids) {



      if (

        typeof id !== "string" ||

        !allowedIds.has(id) ||

        localIds.has(id)

      ) {

        { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_13"); return null; }

      }



      localIds.add(id);

      citedIds.add(id);

    }



    if (

      scope === "NEARBY_REFERENCE" &&

      localIds.size === 0

    ) {

      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_14"); return null; }

    }



    if (

      (

        scope === "DIRECT_LOCATION_CONTEXT" ||

        scope === "LIMITATION"

      ) &&

      localIds.size !== 0

    ) {

      { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_15"); return null; }

    }



    scopes.add(scope);

    texts.add(cleaned);



    sections.push({

      scope: scope as GreekEvidenceScope,

      text: cleaned,

      source_ids: [...localIds]

    });

  }



  if (

    !scopes.has("DIRECT_LOCATION_CONTEXT")

  ) {

    { console.error("[SONDI_GR_VALIDATOR_REASON] GR_CHECK_16"); return null; }

  }



  
  const depthRows: LunaDepthInterpretation[] = [];

  const context =
    request.directLocationContext as Record<string, unknown>;

  const depthContext = isObject(context.depth_evidence)
    ? context.depth_evidence
    : {};

  const observations = Array.isArray(
    depthContext.source_reviewed_depth_observations
  )
    ? depthContext.source_reviewed_depth_observations
    : [];

  
const documented = new Map<
  string,
  Array<{top: number; bottom: number; material: string | null}>
>();

function addDocumented(
  id: string,
  top: number,
  bottom: number,
  material: string | null
) {
  const intervals = documented.get(id) ?? [];
  intervals.push({top, bottom, material});
  documented.set(id, intervals);
}


  for (const item of observations) {
    if (!isObject(item)) continue;

    const id = item.reference_id;
    const top = item.top_m;
    const bottom = item.bottom_m;

    if (
      typeof id !== "string" ||
      !id.startsWith("GR:") ||
      typeof top !== "number" ||
      typeof bottom !== "number" ||
      !Number.isFinite(top) ||
      !Number.isFinite(bottom) ||
      top < 0 ||
      bottom <= top ||
      typeof item.distance_m !== "number" ||
      item.distance_m > 30000
    ) continue;

    if (
      item.observation_type !== "WATER_BEARING_INTERVAL" &&
      item.observation_type !== "WATER_BEARING_FAULT" &&
      item.observation_type !== "AQUIFER_LITHOLOGY_INTERVAL"
    ) continue;

    
if (
  typeof item.top_m === "number" &&
  Number.isFinite(item.top_m) &&
  item.top_m >= 0 &&
  bottom > item.top_m
) {
  addDocumented(id, item.top_m, bottom, null);
}

  }

  for (const reference of request.extendedRegionalReferences) {
    const row = reference as Record<string, unknown>;

    if (
      typeof row.reference_id !== "string" ||
      !row.reference_id.startsWith("GR:") ||
      typeof row.distance_m !== "number" ||
      row.distance_m > 30000 ||
      !isObject(row.lithological_profile)
    ) continue;

    const profile = row.lithological_profile;

    if (
      !Array.isArray(profile.intervals) ||
      !Array.isArray(profile.quality_flags) ||
      !profile.quality_flags.every(
        flag => typeof flag === "string" &&
        ["PROFILE_EXCEEDS_REGISTERED_DEPTH"].includes(flag)
      )
    ) continue;

    for (const interval of profile.intervals) {
      if (!isObject(interval)) continue;

      const top = interval.top_m;
      const bottom = interval.bottom_m;

      // SONDI_GR_INTERVAL_QUALITY_V2
      const registeredDepth = profile.registered_depth_m;

      if (profile.quality_flags.length > 0) {
        if (
          typeof registeredDepth !== "number" ||
          !Number.isFinite(registeredDepth) ||
          registeredDepth <= 0 ||
          typeof bottom !== "number" ||
          bottom > registeredDepth
        ) continue;
      }


      if (
        typeof top === "number" &&
        typeof bottom === "number" &&
        Number.isFinite(top) &&
        Number.isFinite(bottom) &&
        top >= 0 &&
        bottom > top
      ) {
        
const material =
  typeof interval.lithology_raw === "string"
    ? interval.lithology_raw.trim()
    : null;

if (material) {
  addDocumented(row.reference_id, top, bottom, material);
}

      }
    }
  }

  for (const item of parsed.depthInterpretations) {
    if (!isObject(item)) continue;

    const from = item.from_m;
    const to = item.to_m;

    if (
      typeof from !== "number" ||
      typeof to !== "number" ||
      !Number.isFinite(from) ||
      !Number.isFinite(to) ||
      from < 0 ||
      to <= from ||
      typeof item.material !== "string" ||
      item.material.trim().length < 3 ||
      typeof item.explanation !== "string" ||
      !hasGreekText(item.explanation) ||
      item.confidence !== "LOW" ||
      !Array.isArray(item.source_ids) ||
      item.source_ids.length < 1
    ) continue;

    const ids = item.source_ids;

    if (
      new Set(ids).size !== ids.length ||
      !ids.every(
        id => typeof id === "string" &&
        (
          documented.has(id) ||
          (
            console.warn(
              "[SONDI_GR_DEPTH_SOURCE_MISSING]",
              id
            ),
            false
          )
        )
      )
    ) continue;

    
const normalizedMaterial = item.material.trim()
  .normalize("NFC").toLocaleLowerCase("el");

const supported = ids.every(id =>
  documented.get(id)!.some(interval =>
    interval.top <= from &&
    interval.bottom >= to &&
    (
      interval.material === null ||
      interval.material.normalize("NFC")
        .toLocaleLowerCase("el")
        .includes(normalizedMaterial)
    )
  )
);

if (!supported) {
  console.warn("[SONDI_GR_DEPTH_REJECTED]", {
    from, to,
    source_ids: ids,
    reason: "INTERVAL_OR_MATERIAL_NOT_SUPPORTED"
  });
  continue;
}


    depthRows.push({
      from_m: from,
      to_m: to,
      material: item.material,
      explanation: item.explanation,
      source_ids: ids,
      confidence: "LOW"
    });
  }

  
depthRows.sort((a, b) => a.from_m - b.from_m);


// SONDI_GR_RESILIENT_DEPTH_V1
const conflictingRows = new Set<number>();

for (let i = 0; i < depthRows.length; i++) {
  for (let j = i + 1; j < depthRows.length; j++) {
    const a = depthRows[i];
    const b = depthRows[j];

    if (
      a.from_m < b.to_m &&
      b.from_m < a.to_m &&
      a.material !== b.material
    ) {
      conflictingRows.add(i);
      conflictingRows.add(j);
    }
  }
}

for (let i = depthRows.length - 1; i >= 0; i--) {
  if (conflictingRows.has(i)) {
    depthRows.splice(i, 1);
  }
}


const hasDepth = depthRows.length > 0;


  
// Derive analysis type from accepted evidence.
if (parsed.depthInterpretations.length !== depthRows.length) {
  console.warn("[SONDI_GR_DEPTH_ROWS_FILTERED]", {
    proposed: parsed.depthInterpretations.length,
    accepted: depthRows.length
  });
}


return {

    country: "GR",

    locale: "el",

    analysis_type: hasDepth ? "DEPTH" : "REGIONAL",

    regionalParagraphs: sections.map(s => s.text),

    depthInterpretations: depthRows,
    thermal_context:
      buildGreekThermalContext(
        request.directLocationContext
      ),

    // SONDI_GR_TEMPERATURE_OUTPUT_V1
    temperature_display:
      buildGreekTemperatureDisplay(
        request.directLocationContext,
        20000
      ),


    // SONDI_GR_WATERBODY_RESULT_V1
    groundwater_body_context:
      extractGreekWaterbodyContext(
        request.directLocationContext
      ),


    considered_sources: citedIds.size,

    regionalSections: sections,

    depth_prediction_authorized: hasDepth,

    scientific_validation_completed: false,

    public_reuse_verified: false

  };

}



function extractGreekWaterbodyContext(
  direct: unknown
) {
  type Body = {
    code: string;
    name: string | null;
    quantitative_status: string | null;
    chemical_status: string | null;
  };

  const records = new Map<string, Body>();

  function text(value: unknown): string | null {
    if (typeof value !== "string" &&
        typeof value !== "number") return null;
    const s = String(value).trim();
    return s || null;
  }

  function visit(value: unknown, path: string[]) {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, path);
      return;
    }

    if (!isObject(value)) return;

    const route = path.join(".").toLowerCase();

    if (
      route.includes("nearest") ||
      route.includes("extended") ||
      route.includes("thermal") ||
      route.includes("depth_evidence") ||
      route.includes("nearby")
    ) return;

    if (
      value.linkage_status &&
      value.linkage_status !== "UNIQUE_MATCH"
    ) return;

    const code = text(value.wb_code);

    if (
      code &&
      ("quant_stat" in value ||
       "chem_stat" in value)
    ) {
      records.set(code, {
        code,
        name: text(value.wb_name_el),
        quantitative_status: text(value.quant_stat),
        chemical_status: text(value.chem_stat)
      });
    }

    for (const [key, item] of Object.entries(value)) {
      visit(item, [...path, key]);
    }
  }

  visit(direct, []);

  const bodies = [...records.values()];

  return {
    country: "GR" as const,
    source: "EAGME_GROUNDWATER_BODIES",
    status: bodies.length === 1
      ? "UNIQUE_MATCH"
      : bodies.length > 1
        ? "MULTIPLE_MATCHES"
        : "NO_DATA",
    bodies
  };
}
