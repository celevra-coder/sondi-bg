import "server-only";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export async function getAvatarAdmin() {

  const auth = await createClient();

  const { data: { user }, error } =
    await auth.auth.getUser();

  if (error || !user) return null;

  const db = createAdminClient();

  const verified = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) {
    return null;
  }

  return db;
}