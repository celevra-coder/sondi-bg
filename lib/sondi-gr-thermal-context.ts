
// SONDI_GR_THERMAL_CONTEXT_V1

export type GreekThermalReference = {
  reference_id: string;
  distance_m: number;
  registered_depth_m: number | null;
  temperature_raw: number;
  temperature_c: number;
  temperature_unit: "degC";
  temperature_unit_status:
    "VERIFIED_CELSIUS" | "INTERPRETED_CELSIUS";
  units_verified: boolean;
};

export type GreekThermalGroup = {
  scope: string;
  count: number;
  minimum_raw: number | null;
  maximum_raw: number | null;
  median_raw: number | null;
  minimum_c: number | null;
  maximum_c: number | null;
  median_c: number | null;
  temperature_unit: "degC";
  temperature_unit_status:
    "VERIFIED_CELSIUS" | "INTERPRETED_CELSIUS";
  units_verified: boolean;
  references: GreekThermalReference[];
};

export type GreekThermalContext = {
  country: "GR";
  scope: "NEARBY_OBSERVATIONS";
  search_radius_m: 50000;
  local_temperature_prediction: null;
  groups: GreekThermalGroup[];
};

function object(value: unknown):
  value is Record<string, unknown> {
  return typeof value === "object" &&
    value !== null &&
    !Array.isArray(value);
}

function numeric(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) return null;

  if (
    typeof value === "string" &&
    !value.trim()
  ) return null;

  const n = Number(value);

  return Number.isFinite(n) ? n : null;
}

function buildGreekThermalContextBase(
  directContext: unknown
): GreekThermalContext {

  const result: GreekThermalContext = {
    country: "GR",
    scope: "NEARBY_OBSERVATIONS",
    search_radius_m: 50000,
    local_temperature_prediction: null,
    groups: []
  };

  if (!object(directContext)) return result;

  const context = directContext.depth_evidence;

  if (
    !object(context) ||
    context.country !== "GR" ||
    !Array.isArray(context.thermal_observations)
  ) return result;

  const definitions = [
    {
      scope: "SPRING_OUTLET",
      type: "geothermal_springs",
      field: "outlet_temperature_raw"
    },
    {
      scope: "BOREHOLE_OUTLET",
      type: "geothermal_boreholes",
      field: "outlet_temperature_raw"
    },
    {
      scope: "BOREHOLE_DEEP",
      type: "geothermal_boreholes",
      field: "deep_temperature_raw"
    },
    {
      scope: "WELL_OUTLET",
      type: "geothermal_wells",
      field: "outlet_temperature_raw"
    }
  ];

  for (const definition of definitions) {

    const references: GreekThermalReference[] = [];
    const seen = new Set<string>();

    for (const row of context.thermal_observations) {

      if (!object(row)) continue;

      if (
        row.measurement_scope !== definition.type ||
        typeof row.reference_id !== "string" ||
        !row.reference_id.startsWith("GR:EMGES:") ||
        seen.has(row.reference_id)
      ) continue;

      const distance = numeric(row.distance_m);
      const temperature = numeric(row[definition.field]);
      const depth = numeric(row.registered_depth_m);

      if (
        distance === null ||
        distance < 0 ||
        distance > 50000 ||
        temperature === null ||
        temperature < -5 ||
        temperature > 350
      ) continue;

      references.push({
        reference_id: row.reference_id,
        distance_m: distance,
        registered_depth_m:
          depth !== null && depth > 0 ? depth : null,
        temperature_raw: temperature,
        temperature_c: temperature,
        temperature_unit: "degC",
        temperature_unit_status:
          row.units_verified === true ||
          row.units_verified === 1
            ? "VERIFIED_CELSIUS"
            : "INTERPRETED_CELSIUS",
        units_verified:
          row.units_verified === true ||
          row.units_verified === 1
      });

      seen.add(row.reference_id);
    }

    references.sort(
      (a, b) => a.distance_m - b.distance_m
    );

    const values = references.map(
      row => row.temperature_raw
    ).sort((a, b) => a - b);

    const count = values.length;

    if (!count) continue;

    const middle = Math.floor(count / 2);

    const median = count % 2
      ? values[middle]
      : (values[middle - 1] + values[middle]) / 2;

    result.groups.push({
      scope: definition.scope,
      count,
      minimum_raw: values[0],
      maximum_raw: values[count - 1],
      median_raw: median,
      minimum_c: values[0],
      maximum_c: values[count - 1],
      median_c: median,
      temperature_unit: "degC",
      temperature_unit_status:
        references.every(row => row.units_verified)
          ? "VERIFIED_CELSIUS"
          : "INTERPRETED_CELSIUS",
      units_verified: references.every(
        row => row.units_verified
      ),
      references
    });
  }

  return result;
}


// SONDI_GR_GEOTHERMAL_RESULT_V1

function buildGreekThermalContextBeforeSpatialV193(
    ...args: Parameters<typeof buildGreekThermalContextBase>
) {
    const base = buildGreekThermalContextBase(...args);

    const direct = args[0] as unknown as
        Record<string, unknown> | null;

    const fieldContext =
        direct?.geothermal_field_context;

    return {
        ...base,
        geothermal_field_context:
            fieldContext &&
            typeof fieldContext === "object" &&
            (fieldContext as Record<string, unknown>).country === "GR"
                ? fieldContext
                : null
    };
}


// SONDI_GR_SPATIAL_THERMAL_RESULT_V1

function buildGreekThermalContextBeforeConclusionV1100(
    ...args: Parameters<typeof buildGreekThermalContextBeforeSpatialV193>
) {
    const base = buildGreekThermalContextBeforeSpatialV193(...args);

    const direct = args[0] as unknown as
        Record<string, unknown> | null | undefined;

    return {
        ...base,
        geothermal_spatial_context:
            direct?.geothermal_spatial_context ?? null,
        geothermal_geology_context:
            direct?.geothermal_geology_context ?? null
    };
}


// SONDI_GR_DETERMINISTIC_CONCLUSION_V1

export function buildGreekThermalContext(
    ...args: Parameters<
        typeof buildGreekThermalContextBeforeConclusionV1100
    >
) {

    const base =
        buildGreekThermalContextBeforeConclusionV1100(...args);

    const direct = args[0] as unknown as
        Record<string, unknown> | null | undefined;

    const spatial = direct?.geothermal_spatial_context as
        Record<string, unknown> | undefined;

    const geology = direct?.geothermal_geology_context as
        Record<string, unknown> | undefined;

    const category = spatial?.exploration_potential;

    const descriptions = {
        HIGH: {
            title_el:
                "Υψηλό γεωθερμικό δυναμικό διερεύνησης",

            conclusion_el:
                "Η περιοχή παρουσιάζει ευνοϊκές γεωλογικές " +
                "και γεωθερμικές ενδείξεις και αποτελεί " +
                "περιοχή υψηλού ενδιαφέροντος για " +
                "τη διερεύνηση θερμών υπόγειων υδάτων."
        },

        MEDIUM: {
            title_el:
                "Μέτριο γεωθερμικό δυναμικό διερεύνησης",

            conclusion_el:
                "Η περιοχή παρουσιάζει θετικές γεωθερμικές " +
                "ενδείξεις και αποτελεί ενδιαφέρουσα ζώνη " +
                "για περαιτέρω διερεύνηση θερμών " +
                "υπόγειων υδάτων."
        },

        LIMITED: {
            title_el:
                "Περιορισμένες γεωθερμικές ενδείξεις",

            conclusion_el:
                "Οι διαθέσιμες γεωθερμικές καταγραφές " +
                "παρέχουν περιορισμένες ενδείξεις για " +
                "τη συγκεκριμένη θέση."
        }
    } as const;

    if (
        category !== "HIGH" &&
        category !== "MEDIUM" &&
        category !== "LIMITED"
    ) {
        return {
            ...base,
            geothermal_conclusion: null
        };
    }

    const evidence: string[] = [];

    function positive(value: unknown): number | null {

        if (
            value === null ||
            value === undefined ||
            value === ""
        ) return null;

        const n = Number(value);

        return Number.isFinite(n) && n >= 0
            ? n
            : null;
    }

    function distance(value: number): string {

        return value < 1000
            ? value.toFixed(0) + " m"
            : (value / 1000).toFixed(2) + " km";
    }

    const fault = positive(
        spatial?.nearest_mapped_fault_m
    );

    const thermalDistance = positive(
        spatial?.nearest_documented_geothermal_record_m
    );

    const hotSpringDistance = positive(
        spatial?.nearest_hot_mineral_spring_m
    );

    const measuredEmgesDistance = positive(
        spatial?.nearest_measured_emges_record_m
    );

    const count = positive(
        spatial?.documented_geothermal_records_15km
    );

    const shared = positive(
        spatial?.unique_shared_thermal_reference_count
    );

    const matches = positive(
        geology?.matching_geological_records
    );

    if (thermalDistance !== null) {

        evidence.push(
            "Η πλησιέστερη καταγεγραμμένη γεωθερμική " +
            "εμφάνιση βρίσκεται σε απόσταση " +
            distance(thermalDistance) + "."
        );
    }

    if (hotSpringDistance !== null) {
        evidence.push(
            "Η πλησιέστερη θερμή μεταλλική πηγή " +
            "βρίσκεται σε απόσταση " +
            distance(hotSpringDistance) + "."
        );
    }

    if (measuredEmgesDistance !== null) {
        evidence.push(
            "Η πλησιέστερη γεωθερμική καταγραφή " +
            "με θερμοκρασιακά δεδομένα βρίσκεται " +
            "σε απόσταση " +
            distance(measuredEmgesDistance) + "."
        );
    }

    if (fault !== null) {

        evidence.push(
            "Το πλησιέστερο χαρτογραφημένο ρήγμα " +
            "βρίσκεται σε απόσταση " +
            distance(fault) + "."
        );
    }

    if (count !== null && count > 0) {

        evidence.push(
            "Σε ακτίνα 15 km υπάρχουν " +
            count +
            " καταγεγραμμένες γεωθερμικές εμφανίσεις."
        );
    }

    if (shared !== null && shared > 0) {

        evidence.push(
            "Η χωρική ανάλυση εντοπίζει " +
            shared +
            " γεωθερμικές καταγραφές κοντά σε " +
            "κοινές χαρτογραφημένες δομές."
        );
    }

    if (matches !== null && matches > 0) {

        evidence.push(
            "Η γεωλογική σύγκριση εντοπίζει " +
            matches +
            " καταγραφές με αντίστοιχες " +
            "χαρτογραφημένες γεωλογικές κατηγορίες."
        );
    }

    const applications =
        category === "HIGH" || category === "MEDIUM"
            ? [
                {
                    title_el: "Θέρμανση θερμοκηπίων",
                    benefit_el:
                        "Παράταση της καλλιεργητικής " +
                        "περιόδου και δυνατότητα μείωσης " +
                        "του ενεργειακού κόστους."
                },
                {
                    title_el:
                        "Θέρμανση εδάφους και ριζών",
                    benefit_el:
                        "Υποστήριξη της ανάπτυξης των " +
                        "φυτών κατά τους ψυχρούς μήνες."
                },
                {
                    title_el:
                        "Ξήρανση και επεξεργασία προϊόντων",
                    benefit_el:
                        "Αξιοποίηση της διαθέσιμης " +
                        "θερμότητας στην αγροτική παραγωγή."
                },
                {
                    title_el:
                        "Θέρμανση αγροτικών εγκαταστάσεων",
                    benefit_el:
                        "Δυνατότητα περιορισμού της χρήσης " +
                        "συμβατικών καυσίμων."
                },
                {
                    title_el:
                        "Θέρμανση κατοικιών",
                    benefit_el:
                        "Αξιοποίηση γεωθερμικής ενέργειας " +
                        "με κατάλληλο σύστημα θέρμανσης."
                }
            ]
            : [];

    return {

        ...base,

        geothermal_conclusion: {

            schema_version:
                "SONDI_GR_GEOTHERMAL_CONCLUSION_V1",

            country: "GR",

            category,

            ...descriptions[category],

            evidence_el: evidence,

            practical_applications: applications,

            applications_intro_el:
                "Η αξιοποίηση ενός κατάλληλου " +
                "γεωθερμικού πόρου μπορεί να προσφέρει " +
                "τις ακόλουθες δυνατότητες:",

            applications_note_el:
                "Οι κατάλληλες εφαρμογές εξαρτώνται " +
                "από τη θερμοκρασία, την παροχή και " +
                "τη χημική σύσταση του νερού.",

            assessment_scope:
                "PRELIMINARY_GEOTHERMAL_EXPLORATION",

            calibrated_success_probability: null
        }
    };
}
