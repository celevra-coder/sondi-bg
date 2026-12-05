"use client";

import { useEffect, useState } from "react";
import { Bell, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

type Counts = {
  messages: number;
  notifications: number;
};

type Props = {
  onOpen: (url: string) => void;
  onCounts: (count: number) => void;
};

export default function MobileSocialNotifications({
  onOpen,
  onCounts
}: Props) {
  const [supabase] = useState(() => createClient());
  const [counts, setCounts] = useState<Counts>({
    messages: 0,
    notifications: 0
  });
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    onCounts(counts.messages + counts.notifications);
  }, [counts, onCounts]);

  useEffect(() => {
    let active = true;

    async function beforeLogout(event: Event) {

      const complete =
        (event as CustomEvent).detail?.complete;

      if (typeof complete !== "function") return;

      try {

        await syncNativePush(null);

        const cleared =
          await nativePushRequest("clear");

        complete(cleared?.ok === true);

      } catch {
        complete(false);
      }
    }

    window.addEventListener(
      "sondi-mobile-before-logout",
      beforeLogout
    );
    let userId: string | null = null;
    let version = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function refresh() {
      if (!active || !userId || document.hidden) return;

      const expected = userId;
      const current = ++version;

      try {
        const [messages, notifications] = await Promise.all([
          supabase.rpc("forum_unified_unread_count"),
          supabase
            .from("forum_notifications")
            .select("id", { count: "exact", head: true })
            .eq("recipient_id", expected)
            .eq("is_read", false)
        ]);

        if (
          !active ||
          current !== version ||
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
        // Preserve the last confirmed unread counts.
      }
    }

    function scheduleRefresh() {
      if (!active || !userId) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void refresh(), 250);
    }

    function connect(id: string | null) {
      if (!active) return;

      if (userId === id && channel) {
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
      void syncNativePush(id);
      setSignedIn(Boolean(id));
      setCounts({ messages: 0, notifications: 0 });

      if (!id) return;

      channel = supabase
        .channel("sondi-mobile-social-" + crypto.randomUUID())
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

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setTimeout(() => {
          if (active) connect(session?.user.id ?? null);
        }, 0);
      });

    window.addEventListener("focus", scheduleRefresh);
    document.addEventListener("visibilitychange", scheduleRefresh);

    const fallback = setInterval(scheduleRefresh, 15000);

    return () => {
      active = false;

      window.removeEventListener(
        "sondi-mobile-before-logout",
        beforeLogout
      );
      version++;
      subscription.unsubscribe();

      if (timer) clearTimeout(timer);
      clearInterval(fallback);

      window.removeEventListener("focus", scheduleRefresh);
      document.removeEventListener(
        "visibilitychange",
        scheduleRefresh
      );

      if (channel) void supabase.removeChannel(channel);
    };
  }, [supabase]);

  if (!signedIn) return null;

  const items = [
    {
      label: "Лични съобщения",
      url: "/forum/messages",
      count: counts.messages,
      icon: MessageCircle
    },
    {
      label: "Известия",
      url: "/forum/notifications",
      count: counts.notifications,
      icon: Bell
    }
  ];

  return (
    <div className="ml-auto flex shrink-0 items-center gap-2">
      {items.map(({ label, url, count, icon: Icon }) => (
        <button
          key={url}
          type="button"
          aria-label={label + ": " + count}
          onClick={() => onOpen(url)}
          className="relative rounded-xl bg-[#e5f5f8] p-2.5 text-[#177f98]"
        >
          <Icon size={22} />
          {count > 0 && (
            <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-5 text-white">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

type NativePushDevice = {
  ok: boolean;
  enabled: boolean;
  installationId: string;
  token: string;
  userId?: string;
};

async function nativePushRequest(
  type: string,
  extra: Record<string, string> = {}
): Promise<NativePushDevice | null> {

  const bridge = (window as any).SondiNativePush;

  if (!bridge) return null;

  return new Promise(resolve => {

    const requestId = crypto.randomUUID();

    const timer = setTimeout(() => {
      bridge.removeEventListener("message", receive);
      resolve(null);
    }, 10000);

    function receive(event: MessageEvent) {

      try {

        const data = JSON.parse(event.data);

        if (data.requestId !== requestId) return;

        clearTimeout(timer);
        bridge.removeEventListener("message", receive);
        resolve(data);

      } catch {
        // Ignore invalid bridge responses.
      }
    }

    bridge.addEventListener("message", receive);

    try {

      bridge.postMessage(
        JSON.stringify({ type, requestId, ...extra })
      );

    } catch {

      clearTimeout(timer);
      bridge.removeEventListener("message", receive);
      resolve(null);
    }
  });
}

let pushRegistration = Promise.resolve();
let requestedPushUser: string | null | undefined;
let pushGeneration = 0;
let pushResumeAttached = false;

export function syncNativePush(userId: string | null) {

  if (!(window as any).SondiNativePush) {
    return Promise.resolve();
  }

  if (!pushResumeAttached) {

    pushResumeAttached = true;

    window.addEventListener(
      "sondi-native-push-resume",
      () => {
        if (requestedPushUser !== undefined) {
          void syncNativePush(requestedPushUser);
        }
      }
    );
  }

  const changed = requestedPushUser !== userId;

  requestedPushUser = userId;

  const generation = ++pushGeneration;

  const clearPromise = changed || !userId
    ? nativePushRequest("clear")
    : Promise.resolve(null);

  pushRegistration = pushRegistration
    .catch(() => undefined)
    .then(async () => {

      await clearPromise;

      if (generation !== pushGeneration) return;

      const device = await nativePushRequest("device");

      if (
        generation !== pushGeneration ||
        !device?.ok ||
        !device.token
      ) return;

      const enabled = Boolean(userId && device.enabled);

      if (!enabled) {
        await nativePushRequest("clear");
      }

      const response = await fetch(
        "/api/mobile/push-device",
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          signal: AbortSignal.timeout(6000),
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: enabled ? "register" : "disable",
            installationId: device.installationId,
            token: device.token,
            enabled
          })
        }
      );

      if (generation !== pushGeneration) return;

      if (!response.ok || !enabled) {
        await nativePushRequest("clear");
        return;
      }

      const result = await response.json();

      if (
        generation === pushGeneration &&
        result.ok &&
        result.userId === userId &&
        userId
      ) {
        await nativePushRequest(
          "bind",
          { userId }
        );
      } else {
        await nativePushRequest("clear");
      }
    })
    .catch(async () => {
      if (generation === pushGeneration) {
        await nativePushRequest("clear");
      }
    });

  return pushRegistration;
}
