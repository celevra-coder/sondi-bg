
// SONDI_GR_RESEARCH_TOOLS_V1
// Country-specific evidence tools for the existing research cycle.

import type OpenAI from "openai";

import {
  createGreekEvidenceCatalog
} from "./sondi-gr-evidence-catalog";

import type {
  GreekEvidenceDomain
} from "./sondi-gr-evidence-catalog";

import type {
  GreekScientificRequest
} from "./sondi-gr-scientific-request";

const DOMAINS = [
  "geology",
  "lithology",
  "waterbody",
  "faults",
  "karst",
  "thermal",
  "hydrochemistry",
  "coastline",
  "terrain_hydrography"
] as const;

export const GREEK_RESEARCH_TOOLS:
  OpenAI.Responses.Tool[] = [
  {
    type: "function",
    name: "gr_list_references",
    description:
      "List Greek reference observations for this request.",
    strict: true,
    parameters: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "gr_read_direct_context",
    description:
      "Read mapped scientific context at the target coordinates.",
    strict: true,
    parameters: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "gr_read_reference",
    description:
      "Read metadata and available extended evidence of one " +
      "nearby Greek reference, including lithological profiles, " +
      "hydrogeological descriptions, water levels and thermal data.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" }
      },
      required: ["id"],
      additionalProperties: false
    }
  },
  {
    type: "function",
    name: "gr_read_scientific_domain",
    description:
      "Read a scientific domain for an exact reference ID. " +
      "Nearby observations do not prove conditions at the target.",
    strict: true,
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        domain: {
          type: "string",
          enum: [...DOMAINS]
        }
      },
      required: ["id", "domain"],
      additionalProperties: false
    }
  }
];

export function createGreekResearchTools(
  request: GreekScientificRequest
) {

  const catalog = createGreekEvidenceCatalog(request);

  let executed = 0;
  let outputCharacters = 0;

  const maxCalls = 14;
  const maxSingleOutput = 60000;
  const maxTotalOutput = 180000;

  function execute(name: string, rawArguments: string): string {

    if (executed >= maxCalls) {
      return JSON.stringify({
        error: "RESEARCH_TOOL_BUDGET_REACHED"
      });
    }

    executed++;

    try {

      if (rawArguments.length > 4096) {
        throw new Error("GR_TOOL_ARGUMENTS_TOO_LARGE");
      }

      const parsed: unknown = JSON.parse(rawArguments);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        throw new Error("GR_TOOL_INVALID_ARGUMENTS");
      }

      const args = parsed as Record<string, unknown>;

      function requireKeys(keys: string[]) {

        const actual = Object.keys(args).sort();

        if (
          JSON.stringify(actual) !==
          JSON.stringify([...keys].sort())
        ) {
          throw new Error("GR_TOOL_INVALID_ARGUMENTS");
        }
      }

      function referenceId(): string {

        if (
          typeof args.id !== "string" ||
          !args.id.startsWith("GR:")
        ) {
          throw new Error("GR_TOOL_INVALID_REFERENCE_ID");
        }

        return args.id;
      }

      let result: unknown;

      switch (name) {

        case "gr_list_references":
          requireKeys([]);
          result = {
            nearby: catalog.listReferences(),
            extended: catalog.listExtendedReferences()
          };
          break;

        case "gr_read_direct_context":
          requireKeys([]);
          result = catalog.readDirectContext();
          break;

        case "gr_read_reference":
          requireKeys(["id"]);
          result = catalog.readReference(referenceId());
          break;

        case "gr_read_scientific_domain":

          requireKeys(["id", "domain"]);

          if (
            typeof args.domain !== "string" ||
            !DOMAINS.includes(
              args.domain as GreekEvidenceDomain
            )
          ) {
            throw new Error("GR_TOOL_INVALID_DOMAIN");
          }

          result = catalog.readDomain(
            referenceId(),
            args.domain as GreekEvidenceDomain
          );

          break;

        default:
          throw new Error("GR_TOOL_UNKNOWN_NAME");
      }

      const serialized = JSON.stringify({
        country: "GR",
        evidence_hash: catalog.evidenceHash,
        result
      });

      if (serialized.length > maxSingleOutput) {
        throw new Error("GR_TOOL_OUTPUT_TOO_LARGE");
      }

      if (
        outputCharacters + serialized.length >
        maxTotalOutput
      ) {
        throw new Error("GR_TOOL_OUTPUT_BUDGET_REACHED");
      }

      outputCharacters += serialized.length;

      return serialized;

    } catch (error) {

      return JSON.stringify({
        country: "GR",
        error: error instanceof Error
          ? error.message
          : "GR_TOOL_FAILURE"
      });
    }
  }

  return {
    tools: JSON.parse(
      JSON.stringify(GREEK_RESEARCH_TOOLS)
    ) as OpenAI.Responses.Tool[],
    evidenceHash: catalog.evidenceHash,
    initialRequest: catalog.initialRequest,
    execute,
    usage: () => ({
      executed,
      outputCharacters,
      maxCalls,
      maxSingleOutput,
      maxTotalOutput
    })
  };
}
