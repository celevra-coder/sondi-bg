import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

function respond(
  eligible: boolean,
  userType: "guest" | "registered" | "unknown"
) {
  return NextResponse.json(
    {
      eligible,
      userType
    },
    {
      headers: {
        "Cache-Control":
          "private, no-store, max-age=0",
        "Vary": "Cookie"
      }
    }
  );
}

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError) {
      if (
        !user &&
        authError.name === "AuthSessionMissingError"
      ) {
        return respond(true, "guest");
      }

      return respond(false, "unknown");
    }

    if (!user) {
      return respond(true, "guest");
    }

    const {
      data: adminRow,
      error: adminError
    } = await createAdminClient()
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) {
      return respond(false, "unknown");
    }

    if (adminRow) {
      return respond(false, "registered");
    }

    const permission = await supabase.rpc("forum_is_admin");

    if (permission.error || permission.data !== false) {
      return respond(false, "unknown");
    }

    return respond(true, "registered");

  } catch {
    return respond(false, "unknown");
  }
}