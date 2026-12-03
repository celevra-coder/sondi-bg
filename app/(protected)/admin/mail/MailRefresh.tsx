"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MailRefresh() {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();

    function refresh() {
      if (
        document.visibilityState === "visible" &&
        document.hasFocus() &&
        Date.now() - last >= 60000
      ) {
        last = Date.now();
        router.refresh();
      }
    }

    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return (
    <span className="text-xs text-[#d9eef2]">
      Автоматично обновяване през 60 сек.
    </span>
  );
}