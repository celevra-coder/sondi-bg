import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

import {
  forumUuidPattern,
} from "@/lib/sondi-forum-media";

import {
  processForumMediaCleanup,
} from "@/lib/sondi-forum-media-cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function result(
  ok: boolean,
  message: string,
  status = 200
) {
  return NextResponse.json(
    ok
      ? { ok: true, message }
      : { ok: false, error: message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return result(false, "Невалидна заявка.", 403);
  }

  if (
    !request.headers.get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return result(false, "Невалиден формат.", 415);
  }

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 4096
  ) {
    return result(false, "Невалидна заявка.", 400);
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return result(
      false,
      "Необходима е регистрация.",
      401
    );
  }

  let body: Record<string, unknown>;

  try {
    const raw = await request.text();

    if (Buffer.byteLength(raw, "utf8") > 4096) {
      return result(false, "Невалиден размер.", 413);
    }

    body = JSON.parse(raw);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      throw new Error("INVALID_BODY");
    }
  } catch {
    return result(false, "Невалидна заявка.", 400);
  }

  const admin = createAdminClient();

  const kind = body.kind;

  if (kind === "avatar") {

    const { error } = await admin
      .from("forum_profiles")
      .update({ avatar_storage_path: null })
      .eq("user_id", user.id);

    if (error) {
      return result(
        false,
        "Аватарът не може да бъде премахнат.",
        503
      );
    }

  } else if (kind === "attachment") {

    const id = body.id;

    if (
      typeof id !== "string" ||
      !forumUuidPattern.test(id)
    ) {
      return result(
        false,
        "Невалидна снимка.",
        400
      );
    }

    const { data: removed, error } =
      await admin
        .from("forum_attachments")
        .delete()
        .eq("id", id)
        .eq("uploader_id", user.id)
        .select("id")
        .maybeSingle();

    if (error) {
      return result(
        false,
        "Снимката не може да бъде премахната.",
        503
      );
    }

    if (!removed) {
      return result(
        false,
        "Снимката не е достъпна.",
        404
      );
    }

  } else {

    return result(
      false,
      "Невалиден тип изображение.",
      400
    );
  }

  await processForumMediaCleanup(3)
    .catch(() => null);

  return result(
    true,
    "Изображението е премахнато."
  );
}