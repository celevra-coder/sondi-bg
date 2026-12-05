"use client";

import Link from "next/link";
import { Bell, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-browser";

type Counts = {
  messages: number;
  notifications: number;
};

export default function SondiGlobalNotifications({
  onCounts
}: {
  onCounts?: (count: number) => void;
}) {

  const [supabase] = useState(() => createClient());

  const [signedIn, setSignedIn] = useState(false);

  const [counts, setCounts] = useState<Counts>({
    messages: 0,
    notifications: 0
  });

  useEffect(() => {

    // Never duplicate the Android notification controls.

    if (
      window !== window.top ||
      "SondiNativePush" in window
    ) return;

    let active = true;
    let userId: string | null = null;
    let version = 0;

    let timer: ReturnType<typeof setTimeout> | null = null;

    let channel:
      ReturnType<typeof supabase.channel> | null = null;

    async function refresh() {

      if (
        !active ||
        !userId ||
        document.hidden
      ) return;

      const expected = userId;
      const current = ++version;

      try {

        const [messages, notifications] =
          await Promise.all([

            supabase.rpc(
              "forum_unified_unread_count"
            ),

            supabase
              .from("forum_notifications")
              .select("id", {
                count: "exact",
                head: true
              })
              .eq("recipient_id", expected)
              .eq("is_read", false)

          ]);

        if (
          !active ||
          version !== current ||
          userId !== expected
        ) return;

        setCounts(previous => ({
          messages: messages.error
            ? previous.messages
            : Math.max(0, Number(messages.data) || 0),

          notifications: notifications.error
            ? previous.notifications
            : Math.max(0, notifications.count ?? 0)
        }));

      } catch {
        // Keep the last confirmed unread counts.
      }

    }

    function scheduleRefresh() {

      if (
        !active ||
        !userId ||
        document.hidden
      ) return;

      if (timer) clearTimeout(timer);

      timer = setTimeout(
        () => void refresh(),
        250
      );

    }

    function connect(id: string | null) {

      if (!active) return;

      if (id === userId && channel) {
        scheduleRefresh();
        return;
      }

      version++;

      if (timer) clearTimeout(timer);

      if (channel) {
        void supabase.removeChannel(channel);
        channel = null;
      }

      userId = id;

      setSignedIn(Boolean(id));

      setCounts({
        messages: 0,
        notifications: 0
      });

      if (!id) return;

      channel = supabase
        .channel(
          "sondi-global-social-" +
          crypto.randomUUID()
        )
        .on(
          "postgres_changes",
          {
            event: "*",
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
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "forum_notifications",
            filter: "recipient_id=eq." + id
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

    window.addEventListener(
      "focus",
      scheduleRefresh
    );

    document.addEventListener(
      "visibilitychange",
      scheduleRefresh
    );

    const fallback = setInterval(
      scheduleRefresh,
      30000
    );

    return () => {

      active = false;
      version++;

      subscription.unsubscribe();

      if (timer) clearTimeout(timer);

      clearInterval(fallback);

      window.removeEventListener(
        "focus",
        scheduleRefresh
      );

      document.removeEventListener(
        "visibilitychange",
        scheduleRefresh
      );

      if (channel) {
        void supabase.removeChannel(channel);
      }

    };

  }, [supabase]);

  useEffect(() => {

    onCounts?.(
      signedIn
        ? counts.messages + counts.notifications
        : 0
    );

  }, [counts, signedIn, onCounts]);

  if (!signedIn) return null;

  const items = [
    {
      label: "Лични съобщения",
      href: "/forum/messages",
      count: counts.messages,
      icon: MessageCircle
    },
    {
      label: "Известия",
      href: "/forum/notifications",
      count: counts.notifications,
      icon: Bell
    }
  ];

  return (

    <div
      className="flex shrink-0 items-center gap-1"
      aria-label="Съобщения и известия"
    >

      {items.map(({
        label,
        href,
        count,
        icon: Icon
      }) => (

        <Link
          key={href}
          href={href}
          title={label}
          aria-label={
            label + ": " +
            count + " непрочетени"
          }
          className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#177f98] transition hover:bg-white/80"
        >

          <Icon
            size={22}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          {count > 0 && (

            <span
              className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white"
              aria-hidden="true"
            >
              {count > 99 ? "99+" : count}
            </span>

          )}

        </Link>

      ))}

    </div>

  );

}