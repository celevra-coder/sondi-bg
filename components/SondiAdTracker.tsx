"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";

type EventType = "impression" | "click";

export default function SondiAdTracker({
  token,
  children,
}: {
  token: string | null;
  children: ReactNode;
}) {

  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {

    const host = root.current;

    if (!host || !token) return;

    const image =
      host.querySelector("img");

    const link =
      host.querySelector("a[href]");

    if (!image || !link) return;

    let ratio = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    let impressionSent = false;
    let clickSent = false;

    function send(event: EventType) {

      void fetch("/api/advertising/event", {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          event,
        }),
      }).catch(() => {
        // Tracking failure must never affect navigation.
      });
    }

    function clearTimer() {

      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }

    }

    function visible() {

      return (
        document.visibilityState === "visible" &&
        ratio >= 0.5 &&
        image!.complete &&
        image!.naturalWidth > 0 &&
        image!.getClientRects().length > 0
      );

    }

    function evaluate() {

      if (impressionSent || !visible()) {
        clearTimer();
        return;
      }

      if (timer !== null) return;

      timer = setTimeout(() => {

        timer = null;

        if (
          !impressionSent &&
          visible()
        ) {

          impressionSent = true;

          send("impression");

        }

      }, 1000);
    }

    function onClick(event: Event) {

      if (
        !event.isTrusted ||
        clickSent ||
        document.visibilityState !== "visible"
      ) return;

      clickSent = true;

      send("click");

    }

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {

              for (const entry of entries) {

                ratio = entry.isIntersecting
                  ? entry.intersectionRatio
                  : 0;

              }

              evaluate();

            },
            {
              threshold: [0, 0.5, 1],
            }
          )
        : null;

    observer?.observe(image);

    image.addEventListener("load", evaluate);

    image.addEventListener("error", clearTimer);

    link.addEventListener("click", onClick);

    document.addEventListener(
      "visibilitychange",
      evaluate
    );

    evaluate();

    return () => {

      clearTimer();

      observer?.disconnect();

      image.removeEventListener(
        "load",
        evaluate
      );

      image.removeEventListener(
        "error",
        clearTimer
      );

      link.removeEventListener(
        "click",
        onClick
      );

      document.removeEventListener(
        "visibilitychange",
        evaluate
      );

    };

  }, [token]);

  return (
    <div ref={root} className="contents">
      {children}
    </div>
  );
}