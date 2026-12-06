import "server-only";

import OpenAI from "openai";
import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase-admin";
import { createClient } from "@/lib/supabase-server";

type Operation =
  | "persona_generation"
  | "topic_generation"
  | "comment_generation"
  | "message_draft";

type EditorialRequest = {
  operation: Operation;
  instructions: string;
  input: string;
  personaId?: string;
};

const editorialRules = `
You create content for the SONDI.BG editorial team.
All virtual editorial characters must remain clearly
identified as virtual editorial participants.
Public forum author labels provide this disclosure.
For labeled forum topics and comments, do not repeat
the label as a routine introduction in the body.
Never deny or conceal editorial identity.
Never impersonate real users or invent genuine
customer testimonials, drilling results or personal
experiences presented as verified facts.
Hypothetical examples must be identified as such.
Do not invent geological measurements or guarantees.
Return material for editorial review.
Do not publish content or send messages.
`;

export async function runEditorialAI(
  request: EditorialRequest
) {
  const auth = await createClient();

  const { data: { user }, error: authError } =
    await auth.auth.getUser();

  if (authError || !user) {
    throw new Error("EDITORIAL_AUTH_REQUIRED");
  }

  const db = createAdminClient();

  const verified = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) {
    throw new Error("EDITORIAL_ADMIN_REQUIRED");
  }

  const { data: cfg, error: settingsError } = await db
    .from("forum_editorial_settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (settingsError || !cfg) {
    throw new Error("EDITORIAL_SETTINGS_UNAVAILABLE");
  }

  const budget = Number(cfg.daily_ai_budget_eur);
  const inputPrice = Number(cfg.ai_input_price_usd);
  const outputPrice = Number(cfg.ai_output_price_usd);
  const exchangeRate = Number(cfg.ai_usd_to_eur);
  const multiplier = Number(cfg.ai_reservation_multiplier);
  const maxInput = Number(cfg.ai_max_input_tokens);
  const maxOutput = Number(cfg.ai_max_output_tokens);
  const model = String(cfg.ai_model);

  if (!Number.isFinite(budget) || budget <= 0) {
    throw new Error("EDITORIAL_BUDGET_DISABLED");
  }

  if (
    !Number.isFinite(inputPrice) || inputPrice <= 0 ||
    !Number.isFinite(outputPrice) || outputPrice <= 0 ||
    !Number.isFinite(exchangeRate) || exchangeRate <= 0 ||
    !Number.isFinite(multiplier) || multiplier < 1 ||
    !Number.isInteger(maxInput) || maxInput < 100 ||
    maxInput > 64000 ||
    !Number.isInteger(maxOutput) || maxOutput < 100 ||
    maxOutput > 16000
  ) {
    throw new Error("EDITORIAL_INVALID_AI_CONFIGURATION");
  }

  if (model !== "gpt-6-luna") {
    throw new Error("EDITORIAL_MODEL_NOT_VALIDATED");
  }

  if (
    !request.input ||
    request.input.length > 20000 ||
    request.instructions.length > 8000
  ) {
    throw new Error("EDITORIAL_INPUT_TOO_LARGE");
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("EDITORIAL_API_KEY_MISSING");
  }

  const client = new OpenAI({
    apiKey,
    timeout: 45000,
    maxRetries: 0
  });

  const instructions =
    editorialRules + "\n" + request.instructions;

  const calculateCost = (
    inputTokens: number,
    outputTokens: number
  ) => (
    (
      inputTokens * inputPrice +
      outputTokens * outputPrice
    ) / 1000000
  ) * exchangeRate;

  const requestId = randomUUID();

  const reservation = Math.ceil(
    calculateCost(maxInput, maxOutput) *
    multiplier * 100000000
  ) / 100000000;

  const reserved = await db.rpc(
    "forum_editorial_reserve_ai",
    {
      p_request_id: requestId,
      p_operation: request.operation,
      p_model: model,
      p_reserved_cost_eur: reservation,
      p_persona_id: request.personaId ?? null
    }
  );

  if (reserved.error || reserved.data !== true) {
    throw new Error("EDITORIAL_BUDGET_LIMIT");
  }

  let inputTokens = 0;
  let outputTokens = 0;
  let estimatedCost: number | null = null;
  let finalized = false;
  let generationStarted = false;

  async function finalize(
    status: "completed" | "failed",
    errorCode: string | null
  ) {
    const result = await db.rpc(
      "forum_editorial_complete_ai",
      {
        p_request_id: requestId,
        p_status: status,
        p_input_tokens: inputTokens,
        p_output_tokens: outputTokens,
        p_estimated_cost_eur: estimatedCost,
        p_generated_items: 0,
        p_error_code: errorCode
      }
    );

    if (result.error || result.data !== true) {
      throw new Error("EDITORIAL_ACCOUNTING_FAILED");
    }

    finalized = true;
  }

  try {
    const counted = await client.responses.inputTokens.count({
      model,
      instructions,
      input: request.input
    });

    inputTokens = counted.input_tokens;

    if (
      !Number.isInteger(inputTokens) ||
      inputTokens < 0 ||
      inputTokens > maxInput
    ) {
      throw new Error("EDITORIAL_INPUT_TOKEN_LIMIT");
    }

    generationStarted = true;

    const response = await client.responses.create({
      model,
      instructions,
      input: request.input,
      max_output_tokens: maxOutput,
      service_tier: "default",
      store: false
    });

    if (response.usage) {
      inputTokens = response.usage.input_tokens;
      outputTokens = response.usage.output_tokens;

      estimatedCost = calculateCost(
        inputTokens,
        outputTokens
      );
    }

    if (!response.usage) {
      throw new Error("EDITORIAL_USAGE_UNAVAILABLE");
    }

    if (
      inputTokens > maxInput ||
      outputTokens > maxOutput ||
      estimatedCost === null ||
      estimatedCost > reservation
    ) {
      throw new Error("EDITORIAL_RESERVATION_EXCEEDED");
    }

    if (response.status !== "completed") {
      throw new Error("EDITORIAL_INCOMPLETE_RESPONSE");
    }

    const text = (response.output_text || "").trim();

    if (!text) {
      throw new Error("EDITORIAL_EMPTY_RESPONSE");
    }

    await finalize("completed", null);

    return {
      requestId,
      model,
      text,
      inputTokens,
      outputTokens,
      estimatedCostEur: estimatedCost
    };

  } catch {
    if (!finalized) {
      if (!generationStarted) {
        estimatedCost = null;
      }

      await finalize(
        "failed",
        "EDITORIAL_REQUEST_FAILED"
      );
    }

    throw new Error("EDITORIAL_GENERATION_FAILED");
  }
}