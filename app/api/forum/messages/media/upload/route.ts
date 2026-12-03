import { NextResponse } from "next/server";
import sharp from "sharp";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const BUCKET = "forum-private-images";
const MAX_INPUT = 3 * 1024 * 1024;
const MAX_OUTPUT = 2 * 1024 * 1024;
const MAX_REQUEST = MAX_INPUT + 65536;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function result(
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

function reject(message: string, status = 400) {
  return result({ ok: false, error: message }, status);
}

export async function POST(request: Request) {

  if (
    request.headers.get("origin") !==
    new URL(request.url).origin
  ) {
    return reject("Невалиден източник.", 403);
  }

  if (
    !request.headers.get("content-type")
      ?.toLowerCase()
      .startsWith("multipart/form-data;")
  ) {
    return reject("Невалиден формат.", 415);
  }

  const size = Number(
    request.headers.get("content-length")
  );

  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > MAX_REQUEST
  ) {
    return reject("Снимката е прекалено голяма.", 413);
  }

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    return reject("Необходим е вход в профила.", 401);
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return reject("Невалидна снимка.");
  }

  const file = form.get("file");
  const recipient = form.get("recipient_id");

  if (
    typeof recipient !== "string" ||
    !uuidPattern.test(recipient) ||
    recipient.toLowerCase() === user.id.toLowerCase()
  ) {
    return reject("Невалиден получател.");
  }

  if (
    !(file instanceof File) ||
    file.size < 1 ||
    file.size > MAX_INPUT ||
    ![
      "image/jpeg",
      "image/png",
      "image/webp"
    ].includes(file.type)
  ) {
    return reject("Избери снимка във формат JPG, PNG или WebP.");
  }

  const admin = createAdminClient();

  const [senderProfile, recipientProfile] =
    await Promise.all([

      admin
        .from("forum_profiles")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle(),

      admin
        .from("forum_profiles")
        .select("user_id")
        .eq("user_id", recipient)
        .maybeSingle()

    ]);

  if (
    senderProfile.error ||
    recipientProfile.error ||
    !senderProfile.data ||
    !recipientProfile.data
  ) {
    return reject("Разговорът не е достъпен.", 403);
  }

  const blocks = await admin
    .from("forum_private_blocks")
    .select("blocker_id")
    .or(
      "and(blocker_id.eq." + user.id +
      ",blocked_id.eq." + recipient + ")," +
      "and(blocker_id.eq." + recipient +
      ",blocked_id.eq." + user.id + ")"
    )
    .limit(1);

  if (blocks.error || blocks.data?.length) {
    return reject("Изпращането не е достъпно.", 403);
  }

  // Reuse the existing server-side media request limiter.

  const rate = await admin.rpc(
    "forum_reserve_media_upload",
    {
      p_user_id: user.id
    }
  );

  if (rate.error || rate.data === false) {
    return reject(
      "Качваш прекалено много снимки. Опитай по-късно.",
      429
    );
  }

  let output: Buffer;
  let width: number;
  let height: number;

  try {

    const input = Buffer.from(
      await file.arrayBuffer()
    );

    const image = sharp(input, {
      limitInputPixels: 25000000,
      failOn: "error",
      animated: false
    });

    const metadata = await image.metadata();

    if (
      !metadata.format ||
      !["jpeg", "png", "webp"].includes(metadata.format) ||
      !metadata.width ||
      !metadata.height ||
      (metadata.pages ?? 1) > 1
    ) {
      throw new Error("INVALID_IMAGE");
    }

    const converted = await image
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: "inside",
        withoutEnlargement: true
      })
      .webp({
        quality: 82,
        effort: 4
      })
      .toBuffer({
        resolveWithObject: true
      });

    output = converted.data;
    width = converted.info.width;
    height = converted.info.height;

    if (output.length > MAX_OUTPUT) {

      const smaller = await sharp(output)
        .resize({
          width: 1600,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true
        })
        .webp({ quality: 70 })
        .toBuffer({
          resolveWithObject: true
        });

      output = smaller.data;
      width = smaller.info.width;
      height = smaller.info.height;

    }

    if (
      output.length < 1 ||
      output.length > MAX_OUTPUT
    ) {
      throw new Error("IMAGE_SIZE_LIMIT");
    }

  } catch {

    return reject(
      "Снимката не може да бъде обработена.",
      422
    );

  }

  const reservation = await admin.rpc(
    "forum_reserve_private_image",
    {
      p_user_id: user.id,
      p_recipient_id: recipient,
      p_file_size: output.length,
      p_width: width,
      p_height: height
    }
  );

  if (
    reservation.error ||
    reservation.data?.ok !== true
  ) {

    const message =
      reservation.error?.message ?? "";

    if (message.includes("STORAGE_QUOTA")) {
      return reject(
        "Достигната е квотата за лични снимки.",
        409
      );
    }

    if (
      message.includes("RATE_LIMIT") ||
      message.includes("PENDING_IMAGE_LIMIT")
    ) {
      return reject(
        "Има прекалено много подготвени снимки.",
        429
      );
    }

    return reject("Снимката не може да бъде прикачена.", 409);

  }

  const attachmentId =
    String(reservation.data.attachment_id ?? "");

  const storagePath =
    String(reservation.data.storage_path ?? "");

  if (
    !uuidPattern.test(attachmentId) ||
    storagePath !==
      user.id + "/" + attachmentId + ".webp"
  ) {
    return reject("Невалидно хранилище.", 500);
  }

  const upload = await admin.storage
    .from(BUCKET)
    .upload(storagePath, output, {
      contentType: "image/webp",
      cacheControl: "0",
      upsert: false
    });

  if (upload.error) {

    // Remove only the unused reservation.
    // Its delete trigger queues storage cleanup.

    await admin
      .from("forum_private_attachments")
      .delete()
      .eq("id", attachmentId)
      .eq("uploader_id", user.id)
      .is("message_id", null);

    return reject("Снимката не можа да бъде качена.", 502);

  }

  return result({
    ok: true,
    attachment_id: attachmentId,
    width,
    height,
    file_size: output.length
  });

}