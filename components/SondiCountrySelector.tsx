"use client";

import { useEffect } from "react";

export default function SondiCountrySelector({
  country
}: {
  country: "BG" | "GR"
}) {
  useEffect(() => {
    try {
      localStorage.setItem("sondi:country:v1", country);
    } catch {}
  }, [country]);

  return (
    <nav aria-label="Country" className="flex flex-wrap gap-2">
      <a href="/" lang="bg"
        aria-current={country === "BG" ? "page" : undefined}
        className="rounded-lg border border-[#c9dce0] px-4 py-2"><svg width="32" height="22" viewBox="0 0 30 20"
        aria-label="България" role="img"
        style={{display:"block",borderRadius:2}}>
        <rect width="30" height="20" fill="#fff"/>
        <rect y="6.6667" width="30" height="6.6667" fill="#00966e"/>
        <rect y="13.3333" width="30" height="6.6667" fill="#d62612"/>
    </svg></a>
      <a href="/gr" lang="el"
        aria-current={country === "GR" ? "page" : undefined}
        className="rounded-lg border border-[#c9dce0] px-4 py-2"><svg width="32" height="22" viewBox="0 0 27 18"
        aria-label="Ελλάδα" role="img"
        style={{display:"block",borderRadius:2}}>
        <rect width="27" height="18" fill="#fff"/>
        <path d="M0 0H27V2H0Z M0 4H27V6H0Z M0 8H27V10H0Z M0 12H27V14H0Z M0 16H27V18H0Z" fill="#0d5eaf"/>
        <rect width="10" height="10" fill="#0d5eaf"/>
        <path d="M5 0V10 M0 5H10" stroke="#fff" strokeWidth="2"/>
    </svg></a>
    </nav>
  );
}
