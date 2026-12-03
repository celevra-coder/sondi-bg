import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

export type DirectAdvertisement = {

  mode: "direct";

  placement_id: string;
  placement_key: string;

  campaign_id: string;
  creative_id: string;

  advertiser_name: string;
  alt_text: string;

  image_url: string;
  destination_url: string;

  width: number;
  height: number;

  format: string;

};

export type AdSenseAdvertisement = {

  mode: "adsense";

  placement_id: string;
  placement_key: string;

  publisher_id: string;
  slot_id: string;

  width: number;
  height: number;

  format: string;

};

export type ResolvedAdvertisement =
  | DirectAdvertisement
  | AdSenseAdvertisement
  | { mode: "off" };

const OFF = { mode: "off" } as const;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const storagePattern =
  /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i;

function validDestination(value: unknown): string | null {

  if (
    typeof value !== "string" ||
    value.length > 2048
  ) return null;

  try {

    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !url.hostname
    ) return null;

    return url.href;

  } catch {

    return null;

  }
}

export async function resolveSondiAdvertisement(

  placementKey: string,

  categorySlug?: string | null

): Promise<ResolvedAdvertisement> {

  if (
    !/^[a-z0-9_]{3,80}$/.test(placementKey)
  ) return OFF;

  if (
    categorySlug &&
    !/^[a-z0-9-]{1,100}$/.test(categorySlug)
  ) return OFF;

  try {

    const admin = createAdminClient();

    const resolved = await admin.rpc(

      "sondi_resolve_advertisement",

      {
        p_placement_key: placementKey,
        p_category_slug: categorySlug ?? null,
      }

    );

    if (
      resolved.error ||
      !resolved.data ||
      typeof resolved.data !== "object"
    ) return OFF;

    const ad = resolved.data;

    if (ad.mode === "off") return OFF;

    if (
      typeof ad.placement_id !== "string" ||
      !uuidPattern.test(ad.placement_id) ||
      ad.placement_key !== placementKey
    ) return OFF;

    if (
      !Number.isInteger(ad.width) ||
      !Number.isInteger(ad.height) ||
      ad.width < 100 ||
      ad.width > 2000 ||
      ad.height < 50 ||
      ad.height > 1200
    ) return OFF;

    if (ad.mode === "adsense") {

      if (
        typeof ad.publisher_id !== "string" ||
        !/^ca-pub-[0-9]{16}$/.test(ad.publisher_id) ||
        typeof ad.slot_id !== "string" ||
        !/^[0-9]{5,20}$/.test(ad.slot_id)
      ) return OFF;

      return {

        mode: "adsense",

        placement_id: ad.placement_id,
        placement_key: placementKey,

        publisher_id: ad.publisher_id,
        slot_id: ad.slot_id,

        width: ad.width,
        height: ad.height,
        format: String(ad.format ?? "responsive"),

      };
    }

    if (
      ad.mode !== "direct" ||
      typeof ad.creative_id !== "string" ||
      !uuidPattern.test(ad.creative_id) ||
      typeof ad.campaign_id !== "string" ||
      !uuidPattern.test(ad.campaign_id)
    ) return OFF;

    const creative = await admin
      .from("sondi_ad_creatives")
      .select(
        "id,campaign_id,storage_path,destination_url,alt_text,width,height"
      )
      .eq("id", ad.creative_id)
      .eq("campaign_id", ad.campaign_id)
      .eq("is_enabled", true)
      .maybeSingle();

    if (creative.error || !creative.data) {
      return OFF;
    }

    const item = creative.data;

    if (
      typeof item.storage_path !== "string" ||
      !storagePattern.test(item.storage_path)
    ) return OFF;

    const destination =
      validDestination(item.destination_url);

    if (!destination) return OFF;

    const signed = await admin.storage
      .from("sondi-ad-banners")
      .createSignedUrl(
        item.storage_path,
        900
      );

    if (
      signed.error ||
      !signed.data?.signedUrl
    ) return OFF;

    const imageUrl = new URL(
      signed.data.signedUrl
    );

    if (imageUrl.protocol !== "https:") {
      return OFF;
    }

    return {

      mode: "direct",

      placement_id: ad.placement_id,
      placement_key: placementKey,

      campaign_id: ad.campaign_id,
      creative_id: ad.creative_id,

      advertiser_name:
        String(ad.advertiser_name ?? "").slice(0,200),

      alt_text:
        String(item.alt_text ?? "").slice(0,300),

      image_url: imageUrl.href,

      destination_url: destination,

      width: ad.width,
      height: ad.height,

      format: String(ad.format ?? "responsive"),

    };

  } catch {

    // Advertising must never break the host page.

    return OFF;

  }
}