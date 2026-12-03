import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase-server";

import {
  getGooglePlayEntitlements,
} from "@/lib/sondi-google-play-entitlements";

export const isSondiAdvertisingEligible = cache(
  async (): Promise<boolean> => {
    try {

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      if (
        !user &&
        authError.name === "AuthSessionMissingError"
      ) {
        return true;
      }

      return false;
    }

    if (!user) {
      return true;
    }

    const now = new Date().toISOString();

    const [admin, timeAccess, balance] = await Promise.all([
      supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle(),

      supabase
        .from("expert_time_access")
        .select("expires_at")
        .eq("user_id", user.id)
        .lte("starts_at", now)
        .gt("expires_at", now)
        .limit(1)
        .maybeSingle(),

      supabase
        .from("expert_balance_lots")
        .select("remaining_cents")
        .eq("user_id", user.id)
        .gt("remaining_cents", 0)
        .limit(1)
        .maybeSingle(),
    ]);

    if (admin.error || timeAccess.error || balance.error) {
      return false;
    }

    // SONDI_GOOGLE_PLAY_ADSENSE_ACCESS_V1

    const protectedUser = Boolean(
      admin.data || timeAccess.data || balance.data
    );

    if (protectedUser) {
      return false;
    }

    const googlePlayAccess =
      await getGooglePlayEntitlements(user.id);

    return !googlePlayAccess.unlimited;


    } catch {
      return false;
    }
  }
);