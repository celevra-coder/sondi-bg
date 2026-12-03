"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import {
  requireAdvertisingAdmin,
  writeAdvertisingAudit,
} from "@/lib/sondi-advertising-admin";

const PAGE = "/admin/advertising";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function field(
  data: FormData,
  key: string,
  max = 200
) {

  const value = data.get(key);

  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, max);
}

function checked(
  data: FormData,
  key: string
) {

  return data.get(key) === "on";
}

function fail(message: string): never {

  redirect(
    PAGE + "?error=" +
      encodeURIComponent(message)
  );

}

function done(message: string): never {

  revalidatePath(PAGE);
  revalidatePath("/forum", "layout");

  redirect(
    PAGE + "?success=" +
      encodeURIComponent(message)
  );
}

function validId(id: string) {

  if (!UUID.test(id)) {
    fail("Невалиден идентификатор.");
  }

  return id;
}

function safeWebsite(
  value: string
): string | null {

  if (!value) return null;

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
    !url.hostname
  ) {
    fail("Разрешени са само HTTPS адреси.");
  }

  return url.href;
}

function parseDate(value: string) {

  if (!value) return null;

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    fail("Невалидна дата.");
  }

  const date = new Date(
    value + "T00:00:00.000Z"
  );

  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    fail("Невалидна дата.");
  }

  return date.toISOString();
}

export async function saveAdvertisingSettings(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const enabled =
    checked(data, "advertising_enabled");

  const direct =
    checked(data, "direct_ads_enabled");

  const publisher =
    field(data, "adsense_publisher_id", 40);

  if (
    publisher &&
    !/^ca-pub-[0-9]{16}$/.test(publisher)
  ) {
    fail("Невалиден AdSense Publisher ID.");
  }

  const values = {
    advertising_enabled: enabled,
    direct_ads_enabled: direct,

    // Activation is blocked until the advertising
    // consent integration is completed.

    adsense_enabled: false,

    adsense_publisher_id: publisher || null,
  };

  const result = await context.admin
    .from("sondi_ad_settings")
    .update(values)
    .eq("id", 1);

  if (result.error) {
    fail("Настройките не могат да бъдат записани.");
  }

  await writeAdvertisingAudit(
    context,
    "settings",
    "1",
    "update",
    values
  );

  done("Рекламните настройки са записани.");
}

export async function saveAdvertiser(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const id = field(data, "id", 36);

  const name = field(data, "name");

  if (name.length < 2) {
    fail("Въведете име на рекламодателя.");
  }

  const email =
    field(data, "contact_email", 254);

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    fail("Невалиден имейл адрес.");
  }

  const values = {
    name,
    contact_name:
      field(data, "contact_name") || null,
    contact_email:
      email || null,
    contact_phone:
      field(data, "contact_phone", 80) || null,
    website_url:
      safeWebsite(
        field(data, "website_url", 2048)
      ),
    internal_notes:
      field(data, "internal_notes", 10000),
    is_active:
      checked(data, "is_active"),
  };

  const table = context.admin
    .from("sondi_advertisers");

  const result = id

    ? await table
        .update(values)
        .eq("id", validId(id))
        .select("id")
        .single()

    : await table
        .insert(values)
        .select("id")
        .single();

  if (result.error || !result.data) {
    fail("Рекламодателят не може да бъде записан.");
  }

  await writeAdvertisingAudit(
    context,
    "advertiser",
    result.data.id,
    id ? "update" : "create",
    {
      is_active: values.is_active,
    }
  );

  done("Рекламодателят е записан.");
}

export async function saveAdCampaign(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const id =
    field(data, "id", 36);

  const advertiserId =
    validId(
      field(data, "advertiser_id", 36)
    );

  const name = field(data, "name");

  const status =
    field(data, "status", 30);

  const priority =
    Number(field(data, "priority", 10));

  if (name.length < 2) {
    fail("Въведете име на кампанията.");
  }

  if (
    ![
      "draft",
      "active",
      "paused",
      "completed",
      "archived",
    ].includes(status)
  ) {
    fail("Невалиден статус.");
  }

  if (
    !Number.isInteger(priority) ||
    priority < 1 ||
    priority > 1000
  ) {
    fail("Приоритетът трябва да бъде от 1 до 1000.");
  }

  const advertiser = await context.admin
    .from("sondi_advertisers")
    .select("id,is_active")
    .eq("id", advertiserId)
    .maybeSingle();

  if (
    advertiser.error ||
    !advertiser.data
  ) {
    fail("Рекламодателят не съществува.");
  }

  if (
    status === "active" &&
    !advertiser.data.is_active
  ) {
    fail("Рекламодателят е деактивиран.");
  }

  const startsAt =
    parseDate(
      field(data, "starts_at", 10)
    );

  const endsAt =
    parseDate(
      field(data, "ends_at", 10)
    );

  if (
    startsAt &&
    endsAt &&
    endsAt <= startsAt
  ) {
    fail("Крайната дата трябва да бъде след началната.");
  }

  const values = {
    advertiser_id: advertiserId,
    name,
    status,
    priority,
    starts_at: startsAt,
    ends_at: endsAt,
    internal_notes:
      field(data, "internal_notes", 10000),
  };

  const table = context.admin
    .from("sondi_ad_campaigns");

  const result = id

    ? await table
        .update(values)
        .eq("id", validId(id))
        .select("id")
        .single()

    : await table
        .insert(values)
        .select("id")
        .single();

  if (result.error || !result.data) {
    fail("Кампанията не може да бъде записана.");
  }

  await writeAdvertisingAudit(
    context,
    "campaign",
    result.data.id,
    id ? "update" : "create",
    {
      status,
      priority,
      starts_at: startsAt,
      ends_at: endsAt,
    }
  );

  done("Кампанията е записана.");
}

export async function saveAdPlacement(
  data: FormData
) {

  const context =
    await requireAdvertisingAdmin();

  const id =
    validId(
      field(data, "id", 36)
    );

  const mode =
    field(data, "mode", 20);

  const slotId =
    field(data, "adsense_slot_id", 20);

  if (
    ![
      "off",
      "direct",
      "adsense",
      "auto",
    ].includes(mode)
  ) {
    fail("Невалиден рекламен режим.");
  }

  if (
    slotId &&
    !/^[0-9]{5,20}$/.test(slotId)
  ) {
    fail("Невалиден AdSense Slot ID.");
  }

  const values = {
    mode,
    adsense_slot_id: slotId || null,
    is_enabled:
      mode !== "off" &&
      checked(data, "is_enabled"),
  };

  const result = await context.admin
    .from("sondi_ad_placements")
    .update(values)
    .eq("id", id)
    .select("id")
    .single();

  if (result.error || !result.data) {
    fail("Рекламната позиция не може да бъде записана.");
  }

  await writeAdvertisingAudit(
    context,
    "placement",
    id,
    "update",
    values
  );

  done("Рекламната позиция е записана.");
}