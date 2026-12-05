"use server";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { revalidatePath } from "next/cache";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function reviewEditorialReport(
  reportId: string,
  status: string,
  note: string
): Promise<{ ok: boolean }> {

  if (
    !UUID.test(reportId) ||
    !["resolved", "dismissed"].includes(status) ||
    note.length > 2000
  ) {
    return { ok: false };
  }

  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) return { ok: false };

  const permission =
    await supabase.rpc("forum_is_admin");

  if (
    permission.error ||
    permission.data !== true
  ) {
    return { ok: false };
  }

  const admin = createAdminClient();

  const result = await admin
    .from("forum_editorial_message_reports")
    .update({
      status,
      moderator_note: note.trim(),
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString()
    })
    .eq("id", reportId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (result.error || !result.data) {
    return { ok: false };
  }

  revalidatePath("/forum/admin/private-reports");

  return { ok: true };
}