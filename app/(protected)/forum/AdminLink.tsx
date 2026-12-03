import Link from "next/link";
import { createClient } from "@/lib/supabase-server";

export default async function AdminLink() {
  const supabase = await createClient();

  const { data, error } =
    await supabase.rpc("forum_is_admin");

  if (error || data !== true) return null;

  const { count } = await supabase
    .from("forum_reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  return (
    <Link
      href="/forum/admin"
      className="inline-flex items-center gap-2 rounded-xl bg-[#14596a] px-4 py-2 text-sm font-bold text-white"
    >
      Управление

      {(count ?? 0) > 0 && (
        <span className="rounded-full bg-red-600 px-2 py-1 text-xs">
          {count}
        </span>
      )}
    </Link>
  );
}