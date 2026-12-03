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

  const bridge = (host as any).SondiNativePush;

  if (!bridge) return;

  if (host.location.pathname === "/mobile") {

    await new Promise<void>((resolve, reject) => {

      const timeout = setTimeout(() => {
        reject(new Error("MOBILE_PUSH_LOGOUT_TIMEOUT"));
      }, 25000);

      host.dispatchEvent(
        new CustomEvent("sondi-mobile-before-logout", {
          detail: {
            complete: (ok: boolean) => {

              clearTimeout(timeout);

              if (ok) resolve();
              else reject(new Error("MOBILE_PUSH_LOGOUT_FAILED"));
            }
          }
        })
      );
    });

    return;
  }

  // A legacy top-level page has no mobile React listener.
  // Clear the native recipient binding directly.

  await new Promise<void>((resolve, reject) => {

    const requestId = crypto.randomUUID();

    const cleanup = () => {
      clearTimeout(timer);
      bridge.removeEventListener("message", receive);
    };

    const receive = (event: MessageEvent) => {

      try {

        const data = JSON.parse(event.data);

        if (data.requestId !== requestId) return;

        cleanup();

        if (data.ok === true) resolve();
        else reject(new Error("NATIVE_CLEAR_FAILED"));

      } catch {
        // Ignore invalid messages.
      }
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("NATIVE_CLEAR_TIMEOUT"));
    }, 5000);

    bridge.addEventListener("message", receive);

    try {

      bridge.postMessage(JSON.stringify({
        type: "clear",
        requestId
      }));

    } catch (error) {

      cleanup();
      reject(error);
    }
  });
}