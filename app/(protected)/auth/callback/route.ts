import {
  isSafeSondiAuthReturn,
  isPrivateForumChatReturn,
  decodeSondiAuthReturnCookie
} from "@/lib/sondi-safe-auth-return";

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);

  // SONDI_ANDROID_OAUTH_V1

  const androidMode =
    requestUrl.searchParams.get("android");

  const androidState =
    requestUrl.searchParams.get("android_state") || "";

  if (androidMode === "1") {

    const authCode =
      requestUrl.searchParams.get("code") || "";

    if (
      !/^[a-f0-9]{64}$/.test(androidState) ||
      !/^[a-zA-Z0-9_-]{1,2048}$/.test(authCode)
    ) {
      return new NextResponse(
        "Google authentication was not completed.",
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer"
          }
        }
      );
    }

    const redirect =
      new URL("bg.sondi.app://auth/callback");

    redirect.searchParams.set("code", authCode);
    redirect.searchParams.set("state", androidState);

    return new NextResponse(null, {
      status: 302,
      headers: {
        Location: redirect.toString(),
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer"
      }
    });
  }

  if (androidMode === "complete") {

    const storedState =
      request.cookies.get(
        "sondi_android_auth_state"
      )?.value;

    if (
      !storedState ||
      !/^[a-f0-9]{64}$/.test(androidState) ||
      storedState !== androidState
    ) {
      return new NextResponse(
        "Invalid Android authentication state.",
        {
          status: 403,
          headers: {
            "Cache-Control": "no-store"
          }
        }
      );
    }
  }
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
    androidMode === "complete"
      ? "/mobile?tab=profile"
      :
    (
      isSafeSondiAuthReturn(nextParam)
        ? nextParam
        : decodeSondiAuthReturnCookie(nextCookie)
    ) ||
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

  if (androidMode === "complete") {
    response.cookies.set(
      "sondi_android_auth_state",
      "",
      { path: "/", maxAge: 0, secure: true }
    );

    response.headers.set(
      "Cache-Control",
      "no-store"
    );

    response.headers.set(
      "Referrer-Policy",
      "no-referrer"
    );
  }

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

        const mobileReturn =
          safeNext === "/mobile" ||
          safeNext.startsWith("/mobile?");

        if (
          adminRow &&
          !mobileReturn &&
          !isPrivateForumChatReturn(safeNext)
        ) {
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
