"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function EditorialInboxAlert() {

  const [count, setCount] = useState<number | null>(null);
  const [destination, setDestination] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {

    let stopped = false;
    let busy = false;

    const controller = new AbortController();

    async function refresh() {

      if (
        stopped ||
        busy ||
        document.visibilityState === "hidden"
      ) return;

      busy = true;

      try {

        const response = await fetch(
          "/api/forum/admin/editorial-unread",
          {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal
          }
        );

        const data = await response.json();

        if (!response.ok || !data.ok) {
          throw new Error("INBOX_UNAVAILABLE");
        }

        if (stopped) return;

        setCount(Math.max(0, Number(data.unread) || 0));

        const conversation = data.latest?.conversation_id;

        setDestination(
          typeof conversation === "string" &&
          /^[0-9a-f-]{36}$/i.test(conversation)
            ? conversation
            : ""
        );

        setFailed(false);

      } catch {

        if (!stopped) setFailed(true);

      } finally {

        busy = false;

      }
    }

    void refresh();

    const timer = window.setInterval(refresh, 30000);

    window.addEventListener("focus", refresh);

    document.addEventListener(
      "visibilitychange",
      refresh
    );

    return () => {

      stopped = true;
      controller.abort();

      window.clearInterval(timer);

      window.removeEventListener("focus", refresh);

      document.removeEventListener(
        "visibilitychange",
        refresh
      );

    };

  }, []);

  const href =
    "/admin/forum-personas/inbox" +
    (destination
      ? "?conversation=" + destination
      : "");

  return (

    <div
      className="mx-auto my-4 max-w-7xl px-4"
      aria-live="polite"
    >

      <Link
        href={href}
        prefetch={false}
        className={
          "flex items-center justify-between gap-3 rounded-xl border p-4 font-bold shadow-sm transition active:scale-[0.99] " +
          (count !== null && count > 0
            ? "border-red-300 bg-red-50 text-red-800"
            : "border-[#cbdedf] bg-white text-[#14596a]")
        }
      >

        <span>
          ✉️ Редакционни съобщения
          {failed
            ? " · Проверка недостъпна"
            : count === null
              ? " · Проверяваме..."
              : count === 0
                ? " · Няма непрочетени"
                : ""}
        </span>

        {count !== null && count > 0 && (

          <span className="rounded-full bg-red-600 px-3 py-1 text-white">

            {count}

          </span>

        )}

      </Link>

    </div>

  );
}