"use client";

import { createClient } from "@/lib/supabase-browser";
import { isSafeSondiAuthReturn } from "@/lib/sondi-safe-auth-return";

type AndroidAuthBridge = {
  open: (url: string, state: string) => void;
};

function nativeBridge(): AndroidAuthBridge | undefined {

  return (
    window as Window & {
      SondiAndroidAuth?: AndroidAuthBridge;
    }
  ).SondiAndroidAuth;
}

export async function startAndroidGoogleLogin(returnTo = "/mobile?tab=profile"): Promise<boolean> {

  const bridge = nativeBridge();

  if (!bridge) return false;

  if (window.location.origin !== "https://www.sondi.bg") {
    throw new Error("ANDROID_AUTH_PRODUCTION_REQUIRED");
  }

  const bytes = crypto.getRandomValues(
    new Uint8Array(32)
  );

  const state = Array.from(bytes)
    .map(value => value.toString(16).padStart(2, "0"))
    .join("");

  const supabase = createClient();

  const callback = new URL(
    "https://www.sondi.bg/auth/callback"
  );

  callback.searchParams.set("android", "1");
  callback.searchParams.set("android_state", state);

  const { data, error } =
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callback.toString(),
        skipBrowserRedirect: true
      }
    });

  if (error || !data.url) {
    throw new Error("ANDROID_GOOGLE_LOGIN_FAILED");
  }

  document.cookie =
    "sondi_android_auth_state=" + state +
    "; path=/; max-age=600; secure; samesite=lax";

  document.cookie =
    "sondi_auth_next=" +
    encodeURIComponent(isSafeSondiAuthReturn(returnTo) ? returnTo : "/mobile?tab=profile") +
    "; path=/; max-age=600; secure; samesite=lax";

  bridge.open(data.url, state);

  return true;
}