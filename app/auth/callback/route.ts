import { isSafeSondiAuthReturn } from "@/lib/sondi-safe-auth-return";

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code =
    requestUrl.searchParams.get("code");

  const nextParam =
    requestUrl.searchParams.get("next");

  const nextCookie =
    request.cookies.get(
      "sondi_auth_next"
    )?.value;

  const accountTypeCookie =
    request.cookies.get(
      "sondi_account_type"
    )?.value;

  const next =
    nextParam ||
    nextCookie ||
    "/explore";

  const safeNext =
    isSafeSondiAuthReturn(next)
      ? next
      : "/explore";

  let response =
    NextResponse.redirect(
      new URL(
        safeNext,
        request.url
      )
    );

  response.cookies.set(
    "sondi_auth_next",
    "",
    {
      path: "/",
      maxAge: 0,
    }
  );

  response.cookies.set(
    "sondi_account_type",
    "",
    {
      path: "/",
      maxAge: 0,
    }
  );

  if (code) {
    const supabase =
      createServerClient(
        process.env
          .NEXT_PUBLIC_SUPABASE_URL!,
        process.env
          .NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() {
              return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
              cookiesToSet.forEach(
                ({
                  name,
                  value,
                  options,
                }) => {
                  response.cookies.set(
                    name,
                    value,
                    options
                  );
                }
              );
            },
          },
        }
      );

    const { error } =
      await supabase.auth
        .exchangeCodeForSession(code);

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: adminRow } =
          await supabase
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (adminRow) {
          response.headers.set(
            "location",
            new URL(
              "/admin/services",
              request.url
            ).toString()
          );
        }

        await supabase
          .from("user_profiles")
          .upsert(
            {
              user_id: user.id,
              account_type: "both",
            },
            {
              onConflict: "user_id",
            }
          );
      }
    }
  }

  return response;
}
