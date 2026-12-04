import { requireAnalyticsAdmin } from "@/lib/sondi-clarity-admin";
import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const fields = "id,period_days,dimension,metrics,fetched_at";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

function validId(id: string | null) {
  return !!id && /^[1-9]\d{0,15}$/.test(id) &&
    Number.isSafeInteger(Number(id));
}

export async function GET(request: Request) {
  try {
    if (!(await requireAnalyticsAdmin())) {
      return json({error:"forbidden"},403);
    }

    const params = new URL(request.url).searchParams;
    const id = params.get("id");
    const cursor = params.get("cursor");
    const db = createAdminClient();

    if (id !== null) {
      if (!validId(id)) return json({error:"invalid"},400);

      const {data,error} = await db
        .from("sondi_clarity_snapshots")
        .select(fields)
        .eq("id",id)
        .maybeSingle();

      if (error) throw error;
      if (!data) return json({error:"not_found"},404);

      return json({snapshot:data});
    }

    if (cursor !== null && !validId(cursor)) {
      return json({error:"invalid"},400);
    }

    let query = db
      .from("sondi_clarity_snapshots")
      .select("id,period_days,dimension,fetched_at")
      .order("id",{ascending:false})
      .limit(21);

    if (cursor) query = query.lt("id",cursor);

    const {data,error} = await query;
    if (error) throw error;

    const rows = data || [];

    return json({
      items:rows.slice(0,20),
      next_cursor:rows.length > 20
        ? String(rows[19].id) : null
    });

  } catch {
    return json({error:"unavailable"},500);
  }
}

export async function DELETE(request: Request) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return json({error:"forbidden"},403);
    }

    if (!(await requireAnalyticsAdmin())) {
      return json({error:"forbidden"},403);
    }

    const id = new URL(request.url).searchParams.get("id");

    if (!validId(id)) return json({error:"invalid"},400);

    const {data,error} = await createAdminClient()
      .from("sondi_clarity_snapshots")
      .delete()
      .eq("id",id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) return json({error:"not_found"},404);

    return json({ok:true,id:data.id});

  } catch {
    return json({error:"unavailable"},500);
  }
}