import "server-only";
import { createAdminClient } from "@/lib/supabase-admin";

export async function isSondiFreeAccessEnabled(): Promise<boolean> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("sondi_access_settings")
    .select("free_access_enabled")
    .eq("id", 1)
    .single();

  if (error || !data) {
    throw new Error("SONDI_ACCESS_SETTINGS_UNAVAILABLE");
  }

  return data.free_access_enabled === true;
}