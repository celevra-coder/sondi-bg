import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  PRIVATE_DOCUMENT_BUCKET,
  validateDocumentBytes,
  validDocumentSize,
  privateDocumentUuid
} from "@/lib/sondi-private-document-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function reply(
  data: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
      new URL(request.url).origin
  ) {
    return reply({ ok: false }, 403);
  }

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > 8192
  ) {
    return reply({ ok: false }, 413);
  }

  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) {
    return reply({ ok: false }, 401);
  }

  const input =
    await request.json().catch(() => null);

  const id = input?.attachment_id;

  if (
    typeof id !== "string" ||
    !privateDocumentUuid.test(id)
  ) {
    return reply({ ok: false }, 400);
  }

  const admin = createAdminClient();

  const found = await admin
    .from("forum_private_attachments")
    .select(
      "id,uploader_id,recipient_id,storage_path,file_size,file_extension,verified_at,expires_at"
    )
    .eq("id", id)
    .eq("uploader_id", user.id)
    .eq("attachment_kind", "document")
    .is("message_id", null)
    .maybeSingle();

  const row = found.data;

  if (
    found.error ||
    !row ||
    row.storage_path !== `${user.id}/${id}.bin` ||
    !validDocumentSize(row.file_size) ||
    Date.parse(row.expires_at) <= Date.now()
  ) {
    return reply({ ok: false }, 404);
  }

  if (row.verified_at) {
    return reply({
      ok: true,
      attachment_id: id
    });
  }

  const blocks = await admin
    .from("forum_private_blocks")
    .select("blocker_id")
    .or(
      "and(blocker_id.eq." + user.id +
      ",blocked_id.eq." + row.recipient_id + ")," +
      "and(blocker_id.eq." + row.recipient_id +
      ",blocked_id.eq." + user.id + ")"
    )
    .limit(1);

  if (blocks.error || blocks.data?.length) {
    return reply({ ok: false }, 403);
  }

  const stored = await admin.storage
    .from(PRIVATE_DOCUMENT_BUCKET)
    .download(row.storage_path);

  if (stored.error || !stored.data) {

    return reply({
      ok: false,
      error: "Документът още не е качен."
    }, 409);

  }

  let valid = false;

  if (stored.data.size === row.file_size) {

    try {

      const bytes = Buffer.from(
        await stored.data.arrayBuffer()
      );

      valid = validateDocumentBytes(
        bytes,
        row.file_extension
      );

    } catch {
      valid = false;
    }

  }

  if (!valid) {

    await admin
      .from("forum_private_attachments")
      .delete()
      .eq("id", id)
      .eq("uploader_id", user.id)
      .is("message_id", null)
      .is("verified_at", null);

    return reply({
      ok: false,
      error: "Съдържанието не отговаря на файловия формат."
    }, 422);

  }

  const updated = await admin
    .from("forum_private_attachments")
    .update({
      verified_at: new Date().toISOString()
    })
    .eq("id", id)
    .eq("uploader_id", user.id)
    .eq("attachment_kind", "document")
    .is("message_id", null)
    .is("verified_at", null)
    .gt("expires_at", new Date().toISOString())
    .select("id")
    .maybeSingle();

  if (updated.error || !updated.data) {

    const existing = await admin
      .from("forum_private_attachments")
      .select("id,verified_at")
      .eq("id", id)
      .eq("uploader_id", user.id)
      .eq("attachment_kind", "document")
      .is("message_id", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (
      existing.error ||
      !existing.data?.verified_at
    ) {

      return reply({
        ok: false,
        error: "Проверката не може да бъде завършена."
      }, 409);

    }

  }

  return reply({
    ok: true,
    attachment_id: id
  });

}