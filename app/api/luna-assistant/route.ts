import "server-only";

import {
  readLunaOfficialContext
} from "@/lib/sondi-luna-assistant-official-context";

import {
  decodeLunaMessage
} from "@/lib/sondi-luna-assistant-message";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  runSondiLunaAssistant,
  type LunaAssistantActivity,
  type LunaAssistantMessage
} from "@/lib/sondi-luna-assistant-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

function enabled() {
  return process.env.SONDI_LUNA_ASSISTANT_ENABLED === "1";
}

function validOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) return false;

  if (process.env.NODE_ENV !== "production") {
    return origin === new URL(request.url).origin;
  }

  return [
    "https://www.sondi.bg",
    "https://sondi.bg"
  ].includes(origin);
}

async function currentUser() {
  const supabase = await createClient();

  const { data, error } =
    await supabase.auth.getUser();

  if (error || !data.user) return null;

  return data.user;
}

function publicAccess(data: any) {
  return {
    allowed: data?.allowed === true,
    access_type: data?.access_type ?? null,
    unlimited: data?.unlimited === true,
    question_limit: data?.question_limit ?? null,
    questions_used: data?.questions_used ?? null,
    questions_remaining: data?.questions_remaining ?? null,
    reason: data?.reason ?? null
  };
}

async function getAccess(
  userId: string,
  analysisId: string | null
) {
  const admin = createAdminClient();

  const result = await admin.rpc(
    "luna_assistant_access",
    {
      p_user_id: userId,
      p_analysis_id: analysisId
    }
  );

  if (result.error) throw result.error;

  return publicAccess(result.data);
}

export async function GET(request: Request) {
  try {
    if (!enabled()) {
      return reply({
        success: false,
        error: "assistant_disabled"
      }, 503);
    }

    const user = await currentUser();

    if (!user) {
      return reply({
        success: false,
        error: "authentication_required"
      }, 401);
    }

    const admin = createAdminClient();
    const url = new URL(request.url);

    const conversationId =
      url.searchParams.get("conversation_id");

    const analysisId =
      url.searchParams.get("analysis_id");

    if (conversationId && !isUuid(conversationId)) {
      return reply({
        success: false,
        error: "invalid_conversation_id"
      }, 400);
    }

    if (analysisId && !isUuid(analysisId)) {
      return reply({
        success: false,
        error: "invalid_analysis_id"
      }, 400);
    }

    if (conversationId) {
      const conversation = await admin
        .from("luna_assistant_conversations")
        .select(
          "id,analysis_id,latitude,longitude,title,archived,created_at,updated_at"
        )
        .eq("id", conversationId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (conversation.error) {
        throw conversation.error;
      }

      if (!conversation.data) {
        return reply({
          success: false,
          error: "conversation_not_found"
        }, 404);
      }

      const rawPage = Number(
        url.searchParams.get("page") || "0"
      );

      const page =
        Number.isSafeInteger(rawPage) &&
        rawPage >= 0 &&
        rawPage <= 10000
          ? rawPage
          : 0;

      const size = 50;

      const turns = await admin
        .from("luna_assistant_turns")
        .select(
          "id,request_id,question,answer,status,created_at,completed_at"
        )
        .eq("conversation_id", conversationId)
        .eq("user_id", user.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(page * size, page * size + size);

      if (turns.error) throw turns.error;

      const access = await getAccess(
        user.id,
        conversation.data.analysis_id
      );

      const rows = turns.data || [];

      return reply({
        success: true,
        conversation: conversation.data,
        turns: rows.slice(0, size).reverse(),
        has_more: rows.length > size,
        access
      });
    }

    let query = admin
      .from("luna_assistant_conversations")
      .select(
        "id,analysis_id,latitude,longitude,title,archived,created_at,updated_at"
      )
      .eq("user_id", user.id)
      .eq("archived", false);

    if (analysisId) {
      query = query.eq("analysis_id", analysisId);
    }

    const conversations = await query
      .order("updated_at", { ascending: false })
      .limit(100);

    if (conversations.error) {
      throw conversations.error;
    }

    return reply({
      success: true,
      access: await getAccess(
        user.id,
        analysisId || null
      ),
      conversations: conversations.data || []
    });

  } catch (error) {
    console.error("[LUNA_ASSISTANT_GET]", error);

    return reply({
      success: false,
      error: "assistant_read_failed"
    }, 500);
  }
}

async function processAssistantPost(
  request: Request,
  onActivity?: (activity: LunaAssistantActivity) => void
) {

  let userId: string | null = null;
  let reservedTurnId: string | null = null;

  try {
    if (!enabled()) {
      return reply({
        success: false,
        error: "assistant_disabled"
      }, 503);
    }

    if (!validOrigin(request)) {
      return reply({
        success: false,
        error: "invalid_origin"
      }, 403);
    }

    const user = await currentUser();

    if (!user) {
      return reply({
        success: false,
        error: "authentication_required"
      }, 401);
    }

    userId = user.id;

    const raw = await request.text();

    if (raw.length > 120000) {
      return reply({
        success: false,
        error: "request_too_large"
      }, 413);
    }

    let body: any;

    try {
      body = JSON.parse(raw);
    } catch {
      return reply({
        success: false,
        error: "invalid_json"
      }, 400);
    }

    const conversationId = body?.conversation_id;
    const requestId = body?.request_id;
    const analysisId = body?.analysis_id ?? null;

    const question =
      typeof body?.question === "string"
        ? body.question.trim()
        : "";

    if (
      !isUuid(conversationId) ||
      !isUuid(requestId) ||
      (analysisId !== null && !isUuid(analysisId)) ||
      !question ||
      question.length > 6000
    ) {
      return reply({
        success: false,
        error: "invalid_request"
      }, 400);
    }

    const latitude =
      typeof body?.latitude === "number" &&
      Number.isFinite(body.latitude)
        ? body.latitude
        : null;

    const longitude =
      typeof body?.longitude === "number" &&
      Number.isFinite(body.longitude)
        ? body.longitude
        : null;

    const admin = createAdminClient();

    // All ownership, quota and coordinate checks
    // are performed atomically in PostgreSQL.
    const reserved = await admin.rpc(
      "luna_assistant_reserve_turn",
      {
        p_user_id: user.id,
        p_conversation_id: conversationId,
        p_request_id: requestId,
        p_analysis_id: analysisId,
        p_latitude: latitude,
        p_longitude: longitude,
        p_question: question
      }
    );

    if (reserved.error) {
      const message =
        String(reserved.error.message || "");

      if (
        /ANALYSIS_NOT_OWNED|ANALYSIS_ACCESS_REVOKED|CONVERSATION_LOCATION_MISMATCH|CONVERSATION_ARCHIVED|REQUEST_ID_MISMATCH|INVALID_LOCATION/i
          .test(message)
      ) {
        return reply({
          success: false,
          error: "invalid_conversation_or_location"
        }, 403);
      }

      throw reserved.error;
    }

    const reservation = reserved.data;

    if (reservation?.duplicate === true) {
      if (reservation.status === "completed") {
        return reply({
          success: true,
          duplicate: true,
          answer: reservation.answer,
          turn_id: reservation.turn_id,
          conversation_id: conversationId,
          access: await getAccess(user.id, analysisId)
        });
      }

      return reply({
        success: false,
        error: reservation.status === "pending"
          ? "request_in_progress"
          : "request_failed_retry_with_new_id"
      }, 409);
    }

    if (reservation?.reserved !== true) {

      const reason =
        reservation?.reason || "paid_access_required";

      return reply({
        success: false,
        error: reason,
        access: publicAccess(reservation)
      }, reason === "request_in_progress" ? 409 : 403);
    }

    // The final available question is still valid
    // even if the remaining quota has become zero.
    reservedTurnId = reservation.turn_id;

    if (!isUuid(reservedTurnId)) {
      throw new Error("INVALID_RESERVED_TURN_ID");
    }

    const historyResult = await admin
      .from("luna_assistant_turns")
      .select("question,answer,created_at")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(20);

    if (historyResult.error) {
      throw historyResult.error;
    }

    const history: LunaAssistantMessage[] = [];

    for (const turn of (
      historyResult.data || []
    ).reverse()) {
      history.push({
        role: "user",
        content: turn.question
      });

      history.push({
        role: "assistant",
        content: decodeLunaMessage(turn.answer).text
      });
    }

    const accessType = reservation.access_type;

    if (
      accessType !== "single" &&
      accessType !== "subscription" &&
      accessType !== "admin" && accessType !== "public_free"
    ) {
      throw new Error("INVALID_RESERVED_ACCESS_TYPE");
    }

    const reservedLatitude = reservation.latitude;
    const reservedLongitude = reservation.longitude;

    const location =
      typeof reservedLatitude === "number" &&
      typeof reservedLongitude === "number" &&
      Number.isFinite(reservedLatitude) &&
      Number.isFinite(reservedLongitude) &&
      reservedLatitude >= 40 &&
      reservedLatitude <= 45 &&
      reservedLongitude >= 20 &&
      reservedLongitude <= 30
        ? {
            latitude: reservedLatitude,
            longitude: reservedLongitude
          }
        : null;

    if (
      !location &&
      (
        reservedLatitude !== null ||
        reservedLongitude !== null ||
        accessType === "single" ||
        analysisId !== null
      )
    ) {
      throw new Error("INVALID_RESERVED_LOCATION");
    }

    const officialAnalysis = location
      ? readLunaOfficialContext(
          body?.official_context_token,
          {
            userId: user.id,
            analysisId,
            latitude: location.latitude,
            longitude: location.longitude
          }
        )
      : undefined;

    const result = await runSondiLunaAssistant({
      onActivity,
      officialAnalysis,
      location,
      accessType,
      question,
      history
    });

    const completed = await admin.rpc(
      "luna_assistant_complete_turn",
      {
        p_user_id: user.id,
        p_turn_id: reservedTurnId,
        p_answer: result.answer,
        p_model: result.model,
        p_input_tokens: result.usage.inputTokens,
        p_cached_input_tokens:
          result.usage.cachedInputTokens,
        p_output_tokens: result.usage.outputTokens,
        p_model_requests: result.usage.modelRequests
      }
    );

    if (completed.error) throw completed.error;

    if (completed.data?.completed !== true) {
      reservedTurnId = null;

      return reply({
        success: false,
        error:
          completed.data?.reason || "completion_rejected"
      }, 403);
    }

    const turnId = reservedTurnId;
    reservedTurnId = null;

    return reply({
      success: true,
      answer: completed.data.answer,
      conversation_id: conversationId,
      turn_id: turnId,
      access: await getAccess(user.id, analysisId)
    });

  } catch (error) {

    if (userId && isUuid(reservedTurnId)) {
      try {
        const admin = createAdminClient();

        const released = await admin.rpc(
          "luna_assistant_fail_turn",
          {
            p_user_id: userId,
            p_turn_id: reservedTurnId
          }
        );

        if (released.error) {
          console.error(
            "[LUNA_ASSISTANT_RELEASE]",
            released.error
          );
        }
      } catch {
        console.error("[LUNA_ASSISTANT_RELEASE_FAILED]");
      }
    }

    console.error("[LUNA_ASSISTANT_POST]", error);

    return reply({
      success: false,
      error: "assistant_processing_failed"
    }, 500);
  }
}

export async function POST(request: Request) {

  // Preserve the existing JSON API for ordinary clients.
  if (
    request.headers.get("X-Sondi-Luna-Stream") !== "1" ||
    !enabled() ||
    !validOrigin(request)
  ) {
    return processAssistantPost(request);
  }

  const encoder = new TextEncoder();
  let disconnected = false;

  const stream = new ReadableStream<Uint8Array>({

    async start(controller) {

      function emit(event: unknown) {

        if (disconnected) return;

        try {
          controller.enqueue(
            encoder.encode(
              JSON.stringify(event) + "\n"
            )
          );
        } catch {
          disconnected = true;
        }
      }

      try {

        // Authentication, reservation, AI execution,
        // payment recheck and persistence remain inside
        // the existing protected POST implementation.
        const response = await processAssistantPost(
          request,
          activity => emit({
            type: "activity",
            activity
          })
        );

        const data = await response.json();

        // Emit the answer only after successful persistence.
        emit({
          type: "result",
          status: response.status,
          data
        });

      } catch {

        emit({
          type: "result",
          status: 500,
          data: {
            success: false,
            error: "assistant_processing_failed"
          }
        });

      } finally {

        if (!disconnected) {
          try {
            controller.close();
          } catch {
            disconnected = true;
          }
        }
      }
    },

    cancel() {
      // Do not duplicate or restart the AI request.
      disconnected = true;
    }
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no"
    }
  });
}
