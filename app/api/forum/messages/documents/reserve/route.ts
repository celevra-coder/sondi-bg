import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  PRIVATE_DOCUMENT_BUCKET,
  documentFilename,
  validDocumentSize,
  privateDocumentUuid
} from "@/lib/sondi-private-document-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const filename =
    documentFilename(input?.filename);

  const recipient = input?.recipient_id;
  const size = input?.file_size;

  if (
    !filename ||
    !validDocumentSize(size) ||
    typeof recipient !== "string" ||
    !privateDocumentUuid.test(recipient) ||
    recipient.toLowerCase() === user.id.toLowerCase()
  ) {

    return reply({
      ok: false,
      error: "Неподдържан документ или размер над 20 MB."
    }, 400);

  }

  const admin = createAdminClient();

  const rate = await admin.rpc(
    "forum_reserve_media_upload",
    { p_user_id: user.id }
  );

  if (rate.error || rate.data !== true) {

    return reply({
      ok: false,
      error: "Достигнат е лимитът за качване."
    }, 429);

  }

  const reserved = await admin.rpc(
    "forum_reserve_private_document",
    {
      p_user_id: user.id,
      p_recipient_id: recipient,
      p_filename: filename.name,
      p_extension: filename.extension,
      p_file_size: size
    }
  );

  if (
    reserved.error ||
    reserved.data?.ok !== true
  ) {

    const quota =
      reserved.error?.message?.includes("STORAGE_QUOTA");

    return reply({
      ok: false,
      error: quota
        ? "Достигната е квотата за документи."
        : "Документът не може да бъде подготвен."
    }, 409);

  }

  const id =
    String(reserved.data.attachment_id ?? "");

  const path =
    String(reserved.data.storage_path ?? "");

  if (
    !privateDocumentUuid.test(id) ||
    path !== `${user.id}/${id}.bin`
  ) {
    return reply({ ok: false }, 500);
  }

  const signed = await admin.storage
    .from(PRIVATE_DOCUMENT_BUCKET)
    .createSignedUploadUrl(path, {
      upsert: false
    });

  if (signed.error || !signed.data?.token) {

    await admin
      .from("forum_private_attachments")
      .delete()
      .eq("id", id)
      .eq("uploader_id", user.id)
      .is("message_id", null);

    return reply({
      ok: false,
      error: "Качването не може да започне."
    }, 502);

  }

  return reply({
    ok: true,
    attachment_id: id,
    storage_path: path,
    upload_token: signed.data.token
  });

}