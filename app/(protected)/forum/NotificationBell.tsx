import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export default async function NotificationBell() {
  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) return null;

  const { count, error } = await supabase
    .from("forum_notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .eq("is_read", false);

  return (
    <Link
      href="/forum/notifications"
      aria-label={
        error
          ? "Известия"
          : "Известия: " + (count ?? 0) + " непрочетени"
      }
      className="inline-flex items-center gap-2 rounded-xl border border-[#cbdedf] bg-white px-4 py-2 text-sm font-bold text-[#14596a] shadow-sm"
    >
      <span aria-hidden="true" className="text-xl">🔔</span>
      <span>Известия</span>

      {!error && (count ?? 0) > 0 && (
        <span className="rounded-full bg-red-600 px-2 py-1 text-xs text-white">
          {(count ?? 0) > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}