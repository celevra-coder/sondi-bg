
// SONDI_SHARED_RESEARCH_RUNTIME_V1

import type OpenAI from "openai";

export type SharedResearchResult = {
  status: string;
  output_text: string | null;
};

export async function executeSharedResearchCycle(
  client: OpenAI,
  model: string,
  history: unknown[],
  cycleTools: OpenAI.Responses.Tool[],
  cycleInstructions: string,
  executeTool: (
    call: OpenAI.Responses.ResponseFunctionToolCall
  ) => Promise<void>,
  finalize: (
    response: OpenAI.Responses.Response,
    round: number
  ) => Promise<SharedResearchResult | null>
): Promise<SharedResearchResult> {
    let executedCalls = 0;

    for (let round = 0; round < 15; round++) {
      const roundStart = Date.now();
      if(process.env.NODE_ENV !== "production")
        console.info("[SONDI_LUNA_RESEARCH] ROUND_START=" + (round + 1));
      const response = await client.responses.create({
        model,
        instructions: cycleInstructions,
        input: history as OpenAI.Responses.ResponseInput,
        tools: cycleTools,
        tool_choice: round === 0 ? "required" :
                     round === 14 ? "none" : "auto",
        include: ["reasoning.encrypted_content"],
        max_output_tokens: 20000,
        store: false
      });

      if(process.env.NODE_ENV !== "production")
        console.info("[SONDI_LUNA_RESEARCH] ROUND_END=" + (round + 1) +
          " ELAPSED_MS=" + (Date.now() - roundStart) +
          " STATUS=" + response.status);

      if (response.status !== "completed") {
        const details = response.incomplete_details;
        console.error(
          "[SONDI_LUNA_RESEARCH] INCOMPLETE_DIAGNOSTIC",
          "ROUND=" + (round + 1),
          "STATUS=" + response.status,
          "REASON=" + (details?.reason ?? "UNKNOWN"),
          "OUTPUT_TOKENS=" + (response.usage?.output_tokens ?? "UNKNOWN"),
          "INPUT_TOKENS=" + (response.usage?.input_tokens ?? "UNKNOWN"),
          "OUTPUT_ITEMS=" + (response.output?.length ?? 0)
        );
        throw new Error("LUNA_RESEARCH_INCOMPLETE");
      }

      history.push(...response.output);

      const calls = response.output.filter(
        item => item.type === "function_call"
      );

      if (!calls.length) {
        if (process.env.NODE_ENV !== "production") {
          console.info("[SONDI_LUNA_RESEARCH] FINAL_RESPONSE TOOLS_USED=" + executedCalls);
        }
        if (!response.output_text?.trim()) {
          throw new Error("LUNA_RESEARCH_NO_FINAL_TEXT");
        }


        const accepted = await finalize(response, round);

        if (accepted === null) {
          continue;
        }

        return accepted;

      }

      if (round === 14) {
        throw new Error("LUNA_RESEARCH_UNFINISHED_CALLS");
      }

      for (const call of calls) {
        executedCalls++;
        if (process.env.NODE_ENV !== "production") {
          console.info("[SONDI_LUNA_RESEARCH] TOOL_CALL", call.name);
        }

        if (executedCalls > 60) {
            // Every Responses API function call needs a corresponding
            // function_call_output. Stop additional research gracefully
            // instead of discarding already collected evidence.
            history.push({
              type: "function_call_output",
              call_id: call.call_id,
              output: JSON.stringify({
                error: "RESEARCH_TOOL_BUDGET_REACHED",
                executed_tool_limit: 60,
                instruction:
                  "Do not request further tools. Complete the geological analysis using the evidence already collected. Preserve all evidence and depth-validation restrictions."
              })
            });

            if (process.env.NODE_ENV !== "production") {
              console.info(
                "[SONDI_LUNA_RESEARCH] TOOL_BUDGET_EXHAUSTED"
              );
            }

            continue;
          }

        await executeTool(call);
      }
    }

    throw new Error("LUNA_RESEARCH_NO_FINAL_RESPONSE");
}
