"use client";

import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useState } from "react";

export default function MessageBell() {

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
  );

  const [count, setCount] = useState(0);

  useEffect(() => {

    let active = true;
    let userId: string | null = null;
    let version = 0;

    let channel:
      ReturnType<typeof supabase.channel> | null = null;

    let timer:
      ReturnType<typeof setTimeout> | null = null;

    async function refresh() {

      if (!active || !userId) return;

      const currentVersion = ++version;
      const expectedUser = userId;

      const { data, error } = await supabase.rpc(
        "forum_unified_unread_count"
      );

      if (
        active &&
        !error &&
        currentVersion === version &&
        userId === expectedUser
      ) {

        const value = Number(data ?? 0);

        setCount(
          Number.isFinite(value)
            ? Math.max(0, value)
            : 0
        );

      }

    }

    function scheduleRefresh() {

      if (!active || !userId) return;

      if (timer) clearTimeout(timer);

      timer = setTimeout(() => {
        void refresh();
      }, 250);

    }

    function connect(id: string | null) {

      if (!active) return;

      if (id === userId && channel) return;

      version++;

      if (channel) {
        void supabase.removeChannel(channel);
        channel = null;
      }

      userId = id;
      setCount(0);

      if (!id) return;

      channel = supabase
        .channel(
          "sondi-private-badge-" +
          id + "-" +
          crypto.randomUUID()
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "forum_private_messages"
          },
          scheduleRefresh
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "forum_private_messages"
          },
          scheduleRefresh
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "forum_editorial_messages"
          },
          scheduleRefresh
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "forum_editorial_messages"
          },
          scheduleRefresh
        )
        .subscribe(status => {

          if (status === "SUBSCRIBED") {
            scheduleRefresh();
          }

        });

      scheduleRefresh();

    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {

        const id = session?.user.id ?? null;

        setTimeout(() => {
          if (active) connect(id);
        }, 0);

      }
    );

    function onFocus() {

      if (!document.hidden) {
        scheduleRefresh();
      }

    }

    window.addEventListener("focus", onFocus);

    document.addEventListener(
      "visibilitychange",
      onFocus
    );

    const fallback = setInterval(() => {

      if (!document.hidden) {
        scheduleRefresh();
      }

    }, 30000);

    return () => {

      active = false;
      version++;

      subscription.unsubscribe();

      if (timer) clearTimeout(timer);

      clearInterval(fallback);

      window.removeEventListener(
        "focus",
        onFocus
      );

      document.removeEventListener(
        "visibilitychange",
        onFocus
      );

      if (channel) {
        void supabase.removeChannel(channel);
      }

    };

  }, [supabase]);

  return (

    <Link
      href="/forum/messages"
      aria-label={
        count
          ? "Лични съобщения: " + count + " непрочетени"
          : "Лични съобщения"
      }
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d9e7e9] bg-white px-3 py-2 text-sm font-bold text-[#14596a] shadow-sm transition-colors hover:bg-[#eaf5f6]"
    >

      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#177f98"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-5 2 1.5-5A8.5 8.5 0 1 1 21 11.5Z"/>
        <path d="M8 9h8M8 13h5"/>
      </svg>

      <span>Съобщения</span>

      {count > 0 && (

        <span
          aria-hidden="true"
          className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#177f98] px-1.5 text-xs font-bold text-white"
        >
          {count > 99 ? "99+" : count}
        </span>

      )}

    </Link>

  );

}