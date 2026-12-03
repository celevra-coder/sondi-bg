import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";

const PUBLISHER = "ca-pub-9282527731238854";

export async function getManagedAdSenseSettings() {

  const disabled = {
    enabled: false,
    publisher: PUBLISHER,
  };

  // Google approval and production activation
  // are separate from the administrator switch.

  if (
    process.env.SONDI_ADSENSE_APPROVED !== "1" ||
    process.env.SONDI_ADSENSE_MANAGED_ENABLED !== "1"
  ) {
    return disabled;
  }

  try {

    const admin = createAdminClient();

    const result = await admin
      .from("sondi_ad_settings")
      .select(
        "advertising_enabled,adsense_enabled,adsense_publisher_id"
      )
      .eq("id", 1)
      .maybeSingle();

    if (
      result.error ||
      !result.data ||
      result.data.advertising_enabled !== true ||
      result.data.adsense_enabled !== true ||
      result.data.adsense_publisher_id !== PUBLISHER
    ) {
      return disabled;
    }

    return {
      enabled: true,
      publisher: PUBLISHER,
    };

  } catch {

    return disabled;

  }
}