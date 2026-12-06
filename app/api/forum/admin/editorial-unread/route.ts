import { NextResponse } from "next/server";
import { getAvatarAdmin } from "@/lib/sondi-forum-avatar-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {

  const headers = {
    "Cache-Control": "private, no-store"
  };

  const db = await getAvatarAdmin();

  if (!db) {
    return NextResponse.json(
      { ok: false },
      { status: 403, headers }
    );
  }

  const [count, latest] = await Promise.all([

    db.from("forum_editorial_messages")
      .select("id", { count: "exact", head: true })
      .eq("sender_type", "user")
      .is("read_at", null),

    db.from("forum_editorial_messages")
      .select("id,conversation_id")
      .eq("sender_type", "user")
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle()

  ]);

  if (count.error || latest.error) {
    return NextResponse.json(
      { ok: false },
      { status: 503, headers }
    );
  }

  return NextResponse.json({
    ok: true,
    unread: count.count ?? 0,
    latest: latest.data ?? null
  }, { headers });
}