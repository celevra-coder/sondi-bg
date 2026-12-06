import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(
  authenticated: boolean,
  admin: boolean,
  status = 200
) {
  return NextResponse.json(
    { authenticated, admin },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "Vary": "Cookie",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (!user) {
      if (
        error &&
        error.name !== "AuthSessionMissingError" &&
        error.status !== 401 &&
        error.status !== 403
      ) {
        return reply(false, false, 503);
      }

      return reply(false, false);
    }

    if (error) {
      return reply(false, false, 503);
    }

    const {
      data: adminRow,
      error: adminError,
    } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) {
      return reply(false, false, 503);
    }

    return reply(true, Boolean(adminRow));
  } catch {
    return reply(false, false, 503);
  }
}
