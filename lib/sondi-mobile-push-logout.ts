"use client";

export async function prepareMobilePushLogout(): Promise<void> {

  if (typeof window === "undefined") return;

  let host: Window;

  try {
    host = window.top || window;

    if (host.location.origin !== window.location.origin) {
      return;
    }
  } catch {
    return;
  }

  if (!(host as any).SondiNativePush) return;

  await new Promise<void>((resolve, reject) => {

    const timeout = setTimeout(() => {
      reject(new Error("MOBILE_PUSH_LOGOUT_TIMEOUT"));
    }, 25000);

    host.dispatchEvent(
      new CustomEvent("sondi-mobile-before-logout", {
        detail: {
          complete: (ok: boolean) => {

            clearTimeout(timeout);

            if (ok) {
              resolve();
            } else {
              reject(
                new Error("MOBILE_PUSH_LOGOUT_FAILED")
              );
            }
          }
        }
      })
    );
  });
}