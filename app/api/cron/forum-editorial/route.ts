import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request): boolean {

  const secret = process.env.CRON_SECRET;

  if (!secret) return false;

  const actual = Buffer.from(
    request.headers.get("authorization") ?? ""
  );

  const expected = Buffer.from(
    `Bearer ${secret}`
  );

  return (
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

function json(data: object, status = 200) {

  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store"
    }
  });
}

const temporaryErrors = new Set([
  "GLOBAL_DAILY_LIMIT_REACHED",
  "PERSONA_DAILY_LIMIT_REACHED",
  "EDITORIAL_PERSONA_DISABLED",
  "PERSONA_MANUAL_MODE",
  "DRAFT_NOT_DUE",
  "DRAFT_ALREADY_PUBLISHED",
  "APPROVED_DRAFT_REQUIRED"
]);

const terminalErrors = new Set([
  "TARGET_TOPIC_UNAVAILABLE",
  "INVALID_REPLY_TARGET",
  "INVALID_TOPIC_DRAFT",
  "INVALID_COMMENT_DRAFT",
  "INVALID_CONTENT_TYPE",
  "DRAFT_NOT_FOUND"
]);

export async function GET(request: Request) {

  if (!authorized(request)) {
    return json({
      ok: false,
      error: "UNAUTHORIZED"
    }, 401);
  }

  try {

    const db = createAdminClient();

    const settings = await db
      .from("forum_editorial_settings")
      .select("enabled,automation_enabled")
      .eq("id", 1)
      .single();

    if (settings.error || !settings.data) {
      return json({
        ok: false,
        error: "SETTINGS_UNAVAILABLE"
      }, 503);
    }

    if (
      settings.data.enabled !== true ||
      settings.data.automation_enabled !== true
    ) {
      return json({
        ok: true,
        status: "DISABLED",
        published: 0
      });
    }

    const personas = await db
      .from("forum_editorial_personas")
      .select("id")
      .eq("enabled", true)
      .eq("public_identity", "virtual_editorial")
      .in("operation_mode", [
        "semi_automatic",
        "automatic"
      ]);

    if (personas.error) {
      return json({
        ok: false,
        error: "PERSONAS_UNAVAILABLE"
      }, 503);
    }

    const personaIds =
      (personas.data ?? []).map(row => row.id);

    if (!personaIds.length) {
      return json({
        ok: true,
        status: "NO_ACTIVE_PERSONAS",
        published: 0
      });
    }

    const now = new Date().toISOString();

    const drafts = await db
      .from("forum_editorial_drafts")
      .select("id,scheduled_at")
      .eq("status", "approved")
      .is("published_at", null)
      .not("scheduled_at", "is", null)
      .lte("scheduled_at", now)
      .in("persona_id", personaIds)
      .order("scheduled_at", {
        ascending: true
      })
      .order("id", {
        ascending: true
      })
      .limit(100);

    if (drafts.error) {
      return json({
        ok: false,
        error: "DRAFTS_UNAVAILABLE"
      }, 503);
    }

    let published = 0;
    let deferred = 0;
    let cancelled = 0;
    let errors = 0;
    let stopped = false;

    const started = Date.now();

    for (const draft of drafts.data ?? []) {

      if (
        Date.now() - started > 40000 ||
        published >= 20
      ) {
        break;
      }

      const response = await db.rpc(
        "forum_editorial_publish_draft",
        {
          p_draft_id: draft.id,
          p_mode: "scheduled",
          p_admin_id: null
        }
      );

      if (!response.error && response.data?.ok === true) {

        published++;

        const topicId =
          response.data.topic_id;

        if (typeof topicId === "string") {
          revalidatePath(
            "/forum/topic/" + topicId
          );
        }

        continue;
      }

      const code =
        response.error?.message ??
        "PUBLICATION_FAILED";

      if (
        code === "EDITORIAL_PUBLICATION_DISABLED" ||
        code === "EDITORIAL_AUTOMATION_DISABLED"
      ) {
        stopped = true;
        break;
      }

      if (temporaryErrors.has(code)) {
        deferred++;
        continue;
      }

      if (terminalErrors.has(code)) {

        const update = await db
          .from("forum_editorial_drafts")
          .update({
            scheduled_at: null,
            last_error: code,
            updated_at: new Date().toISOString()
          })
          .eq("id", draft.id)
          .eq("status", "approved")
          .is("published_at", null)
          .eq("scheduled_at", draft.scheduled_at)
          .select("id");

        if (update.error) {
          errors++;
        } else if (update.data?.length) {
          cancelled++;
        }

        continue;
      }

      errors++;

      console.error(
        "EDITORIAL_SCHEDULER_PUBLICATION_FAILED",
        response.error?.code ?? "UNKNOWN"
      );

      // Unexpected errors are not retried repeatedly
      // within the same invocation.

      break;
    }

    if (published || cancelled) {

      revalidatePath("/forum");

      revalidatePath(
        "/forum/category/[slug]",
        "page"
      );

      revalidatePath(
        "/admin/forum-personas"
      );
    }

    return json({
      ok: errors === 0,
      status: stopped ? "STOPPED" : "COMPLETED",
      published,
      deferred,
      cancelled,
      errors
    }, errors ? 503 : 200);

  } catch {

    return json({
      ok: false,
      error: "SCHEDULER_FAILED"
    }, 503);

  }
}