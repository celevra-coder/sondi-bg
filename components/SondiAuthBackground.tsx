"use client";

import { useEffect, useState } from "react";

/* SONDI_RESPONSIVE_AUTH_BACKGROUND_V1 */

export default function SondiAuthBackground() {

  const [videoEnabled, setVideoEnabled] =
    useState(false);

  useEffect(() => {

    const query = window.matchMedia(
      "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    function sync() {
      setVideoEnabled(query.matches);
    }

    sync();

    query.addEventListener("change", sync);

    return () => {
      query.removeEventListener("change", sync);
    };

  }, []);

  return (
    <div
      aria-hidden="true"
      data-sondi-auth-background="responsive"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 75% 20%, #24596b 0%, #12313f 42%, #081720 100%)"
        }}
      />

      {videoEnabled && (
        <video
          className="absolute inset-0 h-full w-full object-cover object-[52%_center] sm:object-center"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        >
          <source
            src="/videos/sondi-hero-lite.mp4"
            type="video/mp4"
          />
        </video>
      )}
    </div>
  );
}
