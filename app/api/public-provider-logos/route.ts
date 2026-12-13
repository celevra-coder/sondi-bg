import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = {
    "Cache-Control": "private, no-store",
  };

  try {
    const publicClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );

    const { data: publicRows, error: publicError } =
      await publicClient.rpc(
        "get_public_service_providers"
      );

    if (publicError) {
      return NextResponse.json(
        { logos: {} },
        { status: 503, headers }
      );
    }

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    const publicProviders = (
      (publicRows || []) as Array<{
        id: string;
        logo_path: string | null;
      }>
    ).filter(
      item =>
        typeof item.id === "string" &&
        uuidPattern.test(item.id) &&
        typeof item.logo_path === "string" &&
        item.logo_path.length > 0
    );

    if (!publicProviders.length) {
      return NextResponse.json(
        { logos: {} },
        { headers }
      );
    }

    const admin = createAdminClient();

    const publicPaths = new Map(
      publicProviders.map(
        item => [item.id, item.logo_path]
      )
    );

    const { data: approvedRows, error: approvedError } =
      await admin
        .from("service_providers")
        .select("id, owner_id, logo_path, status")
        .eq("status", "approved")
        .in(
          "id",
          [...publicPaths.keys()]
        );

    if (approvedError) {
      return NextResponse.json(
        { logos: {} },
        { status: 503, headers }
      );
    }

    const eligible = (approvedRows || []).filter(
      item => {
        if (
          typeof item.logo_path !== "string" ||
          typeof item.owner_id !== "string" ||
          !uuidPattern.test(item.owner_id) ||
          publicPaths.get(item.id) !== item.logo_path
        ) {
          return false;
        }

        const segments = item.logo_path.split("/");

        return (
          segments.length === 4 &&
          segments[0] === item.owner_id &&
          segments[1] === item.id &&
          segments[2] === "logo" &&
          /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(
            segments[3]
          )
        );
      }
    );

    const entries = await Promise.all(
      eligible.map(async item => {
        const { data, error } =
          await admin.storage
            .from("provider-media")
            .createSignedUrl(
              item.logo_path,
              3600
            );

        return [
          item.id,
          error ? "" : data?.signedUrl || ""
        ] as const;
      })
    );

    const logos = Object.fromEntries(
      entries.filter(([, url]) => Boolean(url))
    );

    return NextResponse.json(
      { logos },
      { headers }
    );

  } catch {
    return NextResponse.json(
      { logos: {} },
      { status: 503, headers }
    );
  }
}
