"use server";

import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import {
  requireAdvertisingAdmin,
  writeAdvertisingAudit,
} from "@/lib/sondi-advertising-admin";

const PAGE = "/admin/advertising?tab=creatives";
const BUCKET = "sondi-ad-banners";

const MAX_UPLOAD = 750 * 1024;
const MAX_OUTPUT = 2 * 1024 * 1024;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function field(
  data: FormData,
  key: string,
  maximum = 200
) {
  const value = data.get(key);

  return typeof value === "string"
    ? value.trim().slice(0, maximum)
    : "";
}

function fail(message: string): never {
  redirect(
    PAGE + "&error=" +
      encodeURIComponent(message)
  );
}

function done(message: string): never {
  revalidatePath("/admin/advertising");
  revalidatePath("/forum", "layout");

  redirect(
    PAGE + "&success=" +
      encodeURIComponent(message)
  );
}

function validId(value: string) {
  if (!UUID.test(value)) {
    fail("Невалиден идентификатор.");
  }

  return value;
}

function safeDestination(value: string) {

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    fail("Въведете валиден HTTPS адрес.");
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !url.hostname ||
    url.href.length > 2048
  ) {
    fail("Разрешени са само валидни HTTPS адреси.");
  }

  return url.href;
}

async function prepareBanner(file: File) {

  if (
    file.size < 1 ||
    file.size > MAX_UPLOAD
  ) {
    throw new Error("INVALID_FILE_SIZE");
  }

  const bytes = Buffer.from(
    await file.arrayBuffer()
  );

  const source = sharp(bytes, {
    limitInputPixels: 25000000,
    failOn: "error",
  });

  const metadata = await source.metadata();

  if (
    !["jpeg", "png", "webp"].includes(
      metadata.format ?? ""
    ) ||
    (metadata.pages ?? 1) !== 1
  ) {
    throw new Error("INVALID_IMAGE_FORMAT");
  }

  const converted = await source
    .rotate()
    .resize({
      width: 2000,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality: 85,
      effort: 4,
    })
    .toBuffer({
      resolveWithObject: true,
    });

  if (
    converted.data.length > MAX_OUTPUT ||
    converted.info.width < 100 ||
    converted.info.height < 50
  ) {
    throw new Error("INVALID_IMAGE_DIMENSIONS");
  }

  return converted;
}

export async function uploadAdvertisingBanner(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const campaignId =
    validId(field(data, "campaign_id", 36));

  const name = field(data, "name", 160);

  const destination = safeDestination(
    field(data, "destination_url", 2048)
  );

  const altText =
    field(data, "alt_text", 300);

  if (!name) {
    fail("Въведете име на банера.");
  }

  const file = data.get("banner");

  if (!(file instanceof File)) {
    fail("Изберете рекламно изображение.");
  }

  if (
    file.size < 1 ||
    file.size > MAX_UPLOAD
  ) {
    fail("Изображението трябва да е до 750 KB.");
  }

  const campaign = await context.admin
    .from("sondi_ad_campaigns")
    .select("id,status")
    .eq("id", campaignId)
    .maybeSingle();

  if (
    campaign.error ||
    !campaign.data ||
    campaign.data.status === "archived"
  ) {
    fail("Кампанията не е достъпна.");
  }

  let image: Awaited<
    ReturnType<typeof prepareBanner>
  >;

  try {

    image = await prepareBanner(file);

  } catch {

    fail(
      "Изображението е невалидно. Използвайте JPG, PNG или WebP, минимум 100 × 50 px."
    );

  }

  const creativeId = randomUUID();

  const storagePath =
    campaignId + "/" + creativeId + ".webp";

  const upload = await context.admin.storage
    .from(BUCKET)
    .upload(storagePath, image.data, {
      contentType: "image/webp",
      cacheControl: "900",
      upsert: false,
    });

  if (upload.error) {
    fail("Банерът не може да бъде качен.");
  }

  const inserted = await context.admin
    .from("sondi_ad_creatives")
    .insert({
      id: creativeId,
      campaign_id: campaignId,
      name,
      storage_path: storagePath,
      mime_type: "image/webp",
      file_size: image.data.length,
      width: image.info.width,
      height: image.info.height,
      destination_url: destination,
      alt_text: altText,

      // A new banner always starts disabled.
      is_enabled: false,
    })
    .select("id")
    .single();

  if (inserted.error || !inserted.data) {

    // Check an ambiguous insert response before
    // removing the uploaded object.

    const existing = await context.admin
      .from("sondi_ad_creatives")
      .select("id")
      .eq("id", creativeId)
      .maybeSingle();

    if (!existing.error && !existing.data) {

      await context.admin.storage
        .from(BUCKET)
        .remove([storagePath]);

    }

    fail("Банерът не може да бъде регистриран.");
  }

  await writeAdvertisingAudit(
    context,
    "creative",
    creativeId,
    "create",
    {
      campaign_id: campaignId,
      width: image.info.width,
      height: image.info.height,
      file_size: image.data.length,
    }
  );

  done(
    "Банерът е качен. Изберете рекламните позиции и го активирайте."
  );
}

export async function saveAdvertisingBanner(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const id =
    validId(field(data, "id", 36));

  const name = field(data, "name", 160);

  if (!name) {
    fail("Въведете име на банера.");
  }

  const enabled =
    data.get("is_enabled") === "on";

  if (enabled) {

    const targets = await context.admin
      .from("sondi_ad_campaign_targets")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("creative_id", id)
      .eq("is_enabled", true);

    if (targets.error || !targets.count) {
      fail("Добавете поне една рекламна позиция.");
    }

  }

  const values = {
    name,
    destination_url: safeDestination(
      field(data, "destination_url", 2048)
    ),
    alt_text: field(data, "alt_text", 300),
    is_enabled: enabled,
  };

  const result = await context.admin
    .from("sondi_ad_creatives")
    .update(values)
    .eq("id", id)
    .select("id")
    .single();

  if (result.error || !result.data) {
    fail("Банерът не може да бъде записан.");
  }

  await writeAdvertisingAudit(
    context,
    "creative",
    id,
    "update",
    {
      is_enabled: enabled,
    }
  );

  done("Настройките на банера са записани.");
}

export async function addAdvertisingTarget(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const creativeId =
    validId(field(data, "creative_id", 36));

  const placementId =
    validId(field(data, "placement_id", 36));

  const rawCategory =
    field(data, "forum_category_id", 36);

  const categoryId =
    rawCategory
      ? validId(rawCategory)
      : null;

  const [creative, placement] =
    await Promise.all([

      context.admin
        .from("sondi_ad_creatives")
        .select("id")
        .eq("id", creativeId)
        .maybeSingle(),

      context.admin
        .from("sondi_ad_placements")
        .select("id,surface")
        .eq("id", placementId)
        .maybeSingle(),

    ]);

  if (
    creative.error ||
    placement.error ||
    !creative.data ||
    !placement.data
  ) {
    fail("Банерът или позицията не съществува.");
  }

  if (categoryId) {

    if (
      !["forum_category", "forum_topic"].includes(
        placement.data.surface
      )
    ) {
      fail(
        "Регионалното насочване е достъпно за категории и дискусии."
      );
    }

    const category = await context.admin
      .from("forum_categories")
      .select("id,parent_id,is_active")
      .eq("id", categoryId)
      .eq("is_active", true)
      .maybeSingle();

    if (category.error || !category.data) {
      fail("Категорията не е активна.");
    }

    if (category.data.parent_id) {

      const parent = await context.admin
        .from("forum_categories")
        .select("id")
        .eq("id", category.data.parent_id)
        .eq("is_active", true)
        .maybeSingle();

      if (parent.error || !parent.data) {
        fail("Основната категория не е активна.");
      }

    }

  }

  let existingQuery = context.admin
    .from("sondi_ad_campaign_targets")
    .select("id")
    .eq("creative_id", creativeId)
    .eq("placement_id", placementId);

  existingQuery = categoryId
    ? existingQuery.eq(
        "forum_category_id",
        categoryId
      )
    : existingQuery.is(
        "forum_category_id",
        null
      );

  const existing =
    await existingQuery.maybeSingle();

  if (existing.error) {
    fail("Насочването не може да бъде проверено.");
  }

  if (existing.data) {
    fail("Това насочване вече съществува.");
  }

  const inserted = await context.admin
    .from("sondi_ad_campaign_targets")
    .insert({
      creative_id: creativeId,
      placement_id: placementId,
      forum_category_id: categoryId,
      is_enabled: true,
    })
    .select("id")
    .single();

  if (inserted.error || !inserted.data) {
    fail("Рекламното насочване не може да бъде добавено.");
  }

  await writeAdvertisingAudit(
    context,
    "target",
    inserted.data.id,
    "create",
    {
      creative_id: creativeId,
      placement_id: placementId,
      forum_category_id: categoryId,
    }
  );

  done("Рекламното насочване е добавено.");
}

export async function changeAdvertisingTarget(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const id =
    validId(field(data, "id", 36));

  const operation =
    field(data, "operation", 20);

  if (
    !["enable", "disable", "remove"].includes(
      operation
    )
  ) {
    fail("Невалидна операция.");
  }

  const table = context.admin
    .from("sondi_ad_campaign_targets");

  const result = operation === "remove"

    ? await table
        .delete()
        .eq("id", id)
        .select("id")
        .single()

    : await table
        .update({
          is_enabled: operation === "enable",
        })
        .eq("id", id)
        .select("id")
        .single();

  if (result.error || !result.data) {
    fail("Насочването не може да бъде променено.");
  }

  await writeAdvertisingAudit(
    context,
    "target",
    id,
    operation
  );

  done("Рекламното насочване е обновено.");
}