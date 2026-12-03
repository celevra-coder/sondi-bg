import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

export async function requireAdvertisingAdmin() {

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {

    redirect(
      "/admin/login"
    );

  }

  const admin = createAdminClient();

  const verified = await admin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) {

    redirect("/");

  }

  return {
    user,
    admin,
  };
}

export async function writeAdvertisingAudit(
  context: Awaited<
    ReturnType<typeof requireAdvertisingAdmin>
  >,
  entityType: string,
  entityId: string,
  action: string,
  details: Record<string, unknown> = {}
) {

  const result = await context.admin
    .from("sondi_ad_admin_log")
    .insert({
      admin_id: context.user.id,
      entity_type: entityType,
      entity_id: entityId,
      action,
      details,
    });

  if (result.error) {
    console.error(
      "SONDI_AD_ADMIN_AUDIT_FAILED",
      result.error.code
    );
  }
}