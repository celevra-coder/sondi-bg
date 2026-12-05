import { NextResponse } from "next/server";
import sharp from "sharp";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  documentFilename,
  validDocumentSize,
  validateDocumentBytes,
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
    headers: { "Cache-Control": "private, no-store" }
  });
}

function fail(status = 400) {
  return reply({
    ok: false,
    error: "Файлът не може да бъде подготвен или изпратен."
  }, status);
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) return fail(403);

  const type =
    request.headers.get("content-type") ?? "";

  const imageUpload =
    type.toLowerCase().startsWith("multipart/form-data;");

  const length = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    length > (
      imageUpload ? 3211264 : 8192
    )
  ) return fail(413);

  if (
    !imageUpload &&
    !type.toLowerCase().startsWith("application/json")
  ) return fail(415);

  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) return fail(401);

  const admin = createAdminClient();

  async function allowed(id: string) {

    if (!privateDocumentUuid.test(id)) {
      return false;
    }

    const own = await supabase
      .from("forum_editorial_conversations")
      .select("id,user_id,persona_id,status")
      .eq("id", id)
      .eq("user_id", user!.id)
      .maybeSingle();

    if (own.error) return false;

    let conversation = own.data;
    let operator = false;

    if (!conversation) {

      const permission =
        await supabase.rpc("forum_is_admin");

      if (
        permission.error ||
        permission.data !== true
      ) return false;

      const selected = await admin
        .from("forum_editorial_conversations")
        .select("id,user_id,persona_id,status")
        .eq("id", id)
        .maybeSingle();

      if (selected.error || !selected.data) {
        return false;
      }

      conversation = selected.data;
      operator = true;
    }

    if (
      !conversation ||
      conversation.status !== "open"
    ) return false;

    const [settings, persona] =
      await Promise.all([

        admin.from("forum_editorial_settings")
          .select("enabled,private_messages_enabled")
          .eq("id", 1)
          .maybeSingle(),

        admin.from("forum_editorial_personas")
          .select("enabled,private_messages_enabled")
          .eq("id", conversation.persona_id)
          .maybeSingle()
      ]);

    if (
      settings.error ||
      settings.data?.enabled !== true ||
      settings.data?.private_messages_enabled !== true ||
      persona.error ||
      persona.data?.enabled !== true ||
      persona.data?.private_messages_enabled !== true
    ) return false;

    if (operator) {

      const block = await admin
        .from("forum_editorial_user_blocks")
        .select("persona_id")
        .eq("user_id", conversation.user_id)
        .eq("persona_id", conversation.persona_id)
        .maybeSingle();

      return !block.error && !block.data;
    }

    const block = await supabase.rpc(
      "forum_editorial_is_user_blocked",
      { p_conversation_id: id }
    );

    return !block.error && block.data === false;
  }

  async function rateAllowed() {
    const rate = await admin.rpc(
      "forum_reserve_media_upload",
      { p_user_id: user!.id }
    );

    return !rate.error && rate.data === true;
  }

  async function removePending(id: string) {
    await admin
      .from("forum_editorial_attachments")
      .delete()
      .eq("id", id)
      .eq("uploader_id", user!.id)
      .is("message_id", null);
  }

  const expiration = () =>
    new Date(Date.now() + 3 * 3600000).toISOString();

  if (imageUpload) {

    const form =
      await request.formData().catch(() => null);

    const file = form?.get("file");
    const conversation = form?.get("conversation_id");

    if (
      typeof conversation !== "string" ||
      !(file instanceof File) ||
      file.size < 1 ||
      file.size > 3145728 ||
      !["image/jpeg","image/png","image/webp"]
        .includes(file.type)
    ) return fail();

    if (!(await allowed(conversation))) return fail(403);
    if (!(await rateAllowed())) return fail(429);

    let converted;

    try {

      const image = sharp(
        Buffer.from(await file.arrayBuffer()),
        {
          limitInputPixels: 25000000,
          failOn: "error",
          animated: false
        }
      );

      const meta = await image.metadata();

      if (
        !meta.format ||
        !["jpeg","png","webp"].includes(meta.format) ||
        (meta.pages ?? 1) > 1
      ) return fail(422);

      converted = await image
        .rotate()
        .resize({
          width: 2000,
          height: 2000,
          fit: "inside",
          withoutEnlargement: true
        })
        .webp({ quality: 78 })
        .toBuffer({ resolveWithObject: true });

      if (converted.data.length > 2097152) {

        converted = await sharp(converted.data)
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true
          })
          .webp({ quality: 65 })
          .toBuffer({ resolveWithObject: true });
      }

    } catch {
      return fail(422);
    }

    if (
      converted.data.length < 1 ||
      converted.data.length > 2097152
    ) return fail(413);

    const id = crypto.randomUUID();
    const path = `${user.id}/${id}.webp`;

    const reserved = await admin
      .from("forum_editorial_attachments")
      .insert({
        id,
        conversation_id: conversation,
        uploader_id: user.id,
        attachment_kind: "image",
        storage_path: path,
        file_size: converted.data.length,
        width: converted.info.width,
        height: converted.info.height,
        expires_at: expiration()
      });

    if (reserved.error) return fail(409);

    const uploaded = await admin.storage
      .from("forum-editorial-images")
      .upload(path, converted.data, {
        contentType: "image/webp",
        cacheControl: "0",
        upsert: false
      });

    if (uploaded.error) {
      await removePending(id);
      return fail(502);
    }

    const verified = await admin
      .from("forum_editorial_attachments")
      .update({
        verified_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("uploader_id", user.id)
      .is("message_id", null)
      .select("id")
      .maybeSingle();

    if (verified.error || !verified.data) {
      await removePending(id);
      return fail(409);
    }

    return reply({
      ok: true,
      attachment_id: id
    });
  }

  const input =
    await request.json().catch(() => null);

  if (!input || typeof input !== "object") {
    return fail();
  }

  if (input.action === "reserve") {

    const filename = documentFilename(input.filename);
    const conversation = input.conversation_id;

    if (
      !filename ||
      !validDocumentSize(input.file_size) ||
      typeof conversation !== "string"
    ) return fail();

    if (!(await allowed(conversation))) return fail(403);
    if (!(await rateAllowed())) return fail(429);

    const id = crypto.randomUUID();
    const path = `${user.id}/${id}.bin`;

    const reserved = await admin
      .from("forum_editorial_attachments")
      .insert({
        id,
        conversation_id: conversation,
        uploader_id: user.id,
        attachment_kind: "document",
        storage_path: path,
        original_filename: filename.name,
        file_extension: filename.extension,
        file_size: input.file_size,
        expires_at: expiration()
      });

    if (reserved.error) return fail(409);

    const signed = await admin.storage
      .from("forum-editorial-documents")
      .createSignedUploadUrl(path, {
        upsert: false
      });

    if (signed.error || !signed.data?.token) {
      await removePending(id);
      return fail(502);
    }

    return reply({
      ok: true,
      attachment_id: id,
      storage_path: path,
      upload_token: signed.data.token
    });
  }

  if (input.action === "complete") {

    const id = input.attachment_id;

    if (
      typeof id !== "string" ||
      !privateDocumentUuid.test(id)
    ) return fail();

    const found = await admin
      .from("forum_editorial_attachments")
      .select(
        "id,conversation_id,storage_path,file_size,file_extension,verified_at,expires_at"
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
    ) return fail(404);

    if (!(await allowed(row.conversation_id))) {
      return fail(403);
    }

    if (row.verified_at) {
      return reply({ ok: true, attachment_id: id });
    }

    const stored = await admin.storage
      .from("forum-editorial-documents")
      .download(row.storage_path);

    if (stored.error || !stored.data) {
      return fail(409);
    }

    let valid = false;

    if (stored.data.size === row.file_size) {

      try {

        valid = validateDocumentBytes(
          Buffer.from(await stored.data.arrayBuffer()),
          row.file_extension
        );

      } catch {
        valid = false;
      }
    }

    if (!valid) {
      await removePending(id);
      return fail(422);
    }

    const updated = await admin
      .from("forum_editorial_attachments")
      .update({
        verified_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("uploader_id", user.id)
      .is("message_id", null)
      .gt("expires_at", new Date().toISOString())
      .select("id")
      .maybeSingle();

    if (updated.error || !updated.data) {
      return fail(409);
    }

    return reply({
      ok: true,
      attachment_id: id
    });
  }

  return fail();
}