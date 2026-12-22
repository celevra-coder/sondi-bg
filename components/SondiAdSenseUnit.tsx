"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

function isWaterRoute(pathname: string) {
  return (
    pathname === "/water" ||
    pathname.startsWith("/water/")
  );
}

type Props = {
  publisher: string;
  slot: string;
  className?: string;
};

export default function SondiAdSenseUnit({
  publisher,
  slot,
  className = "",
}: Props) {

  const unit =
    useRef<HTMLModElement>(null);

  const requested =
    useRef(false);

  const [ready, setReady] =
    useState(false);

  useEffect(() => {

    if (
      isWaterRoute(window.location.pathname) ||
      process.env.NODE_ENV !== "production" ||
      !["sondi.bg", "www.sondi.bg"]
        .includes(window.location.hostname)
    ) return;

    if (
      publisher !== "ca-pub-9282527731238854" ||
      !/^[0-9]{5,20}$/.test(slot)
    ) return;

    let active = true;
    let registered = false;

    async function prepare() {

      if (registered || !active || isWaterRoute(window.location.pathname)) return;

      const script =
        document.getElementById(
          "sondi-adsense-script"
        );

      if (!script) return;

      registered = true;

      try {

        const response = await fetch(
          "/api/adsense-eligibility",
          {
            credentials: "same-origin",
            cache: "no-store",
          }
        );

        if (!response.ok || !active) return;

        const data = await response.json();

        if (
          !active ||
          isWaterRoute(window.location.pathname) ||
          data.eligible !== true
        ) return;

        const host = window as unknown as {
          googlefc?: {
            callbackQueue?: Array<
              Record<string, () => void>
            >;
          };
        };

        host.googlefc =
          host.googlefc || {};

        host.googlefc.callbackQueue =
          host.googlefc.callbackQueue || [];

        // Wait until Google's CMP has resolved
        // the applicable consent decision.
        // Google handles the resulting ad treatment.

        host.googlefc.callbackQueue.push({

          CONSENT_DATA_READY: () => {

            if (active && !isWaterRoute(window.location.pathname)) {
              setReady(true);
            }

          },

        });

      } catch {

        // Do not request advertisements
        // when eligibility is unavailable.

      }

    }

    void prepare();

    const observer =
      new MutationObserver(() => {
        void prepare();
      });

    observer.observe(document.head, {
      childList: true,
    });

    return () => {

      active = false;

      observer.disconnect();

    };

  }, [publisher, slot]);

  useEffect(() => {

    if (!ready || !unit.current) return;

    let active = true;

    const element = unit.current;

    function requestAdvertisement() {

      if (
        !active ||
        isWaterRoute(window.location.pathname) ||
        requested.current ||
        !element.isConnected ||
        element.clientWidth <= 0 ||
        element.getClientRects().length === 0
      ) return;

      if (
        !document.getElementById(
          "sondi-adsense-script"
        )
      ) return;

      if (
        element.hasAttribute(
          "data-adsbygoogle-status"
        )
      ) {

        requested.current = true;
        return;

      }

      try {

        const host = window as unknown as {
          adsbygoogle?: {
            push: (
              item: Record<string, never>
            ) => unknown;
          };
        };

        const queue =
          host.adsbygoogle ??
          ([] as Record<string, never>[]);

        host.adsbygoogle = queue;

        requested.current = true;

        queue.push({});

      } catch {

        // Never retry automatically after
        // submitting an advertisement request.

      }

    }

    const observer =
      new ResizeObserver(
        requestAdvertisement
      );

    observer.observe(element);

    requestAdvertisement();

    return () => {

      active = false;

      observer.disconnect();

    };

  }, [ready]);

  if (!ready) return null;

  return (

    <aside

      aria-label="Реклама"

      className={
        "my-5 min-w-0 overflow-hidden " +
        className
      }

    >

      <ins

        ref={unit}

        className="adsbygoogle"

        style={{
          display: "block",
        }}

        data-ad-client={publisher}

        data-ad-slot={slot}

        data-ad-format="auto"

        data-full-width-responsive="true"

      />

    </aside>

  );
}