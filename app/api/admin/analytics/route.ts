import {
  requireAnalyticsAdmin,
  latestClarity,
  clarityHistory,
  clarityRequestStatus,
  refreshClarity,
  validSelection
} from "@/lib/sondi-clarity-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 40;

function json(data: unknown,status = 200) {
  return Response.json(data,{
    status,
    headers:{
      "Cache-Control":"private, no-store",
      "X-Robots-Tag":"noindex, nofollow"
    }
  });
}

export async function GET(request: Request) {
  try {
    if (!(await requireAnalyticsAdmin())) return json({error:"forbidden"},403);
    const url = new URL(request.url);
    const days = Number(url.searchParams.get("days") || "3");
    const dimension = url.searchParams.get("dimension") || "overview";

    if (!validSelection(days,dimension)) return json({error:"invalid"},400);

    return json({
      snapshot:await latestClarity(days,dimension),
      history:await clarityHistory(days,dimension),
      quota:await clarityRequestStatus(days,dimension).catch(()=>null)
    });
  } catch {
    return json({error:"unavailable"},500);
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin) {
      return json({error:"forbidden"},403);
    }

    if (!(await requireAnalyticsAdmin())) return json({error:"forbidden"},403);

    const length = Number(request.headers.get("content-length"));
    if (!Number.isFinite(length) || length < 1 || length > 1024) {
      return json({error:"invalid"},400);
    }

    const data = await request.json();
    const days = Number(data.days);
    const dimension = String(data.dimension);

    if (!validSelection(days,dimension)) return json({error:"invalid"},400);

    const result = await refreshClarity(days,dimension);

    return json({
      ...result,
      snapshot:await latestClarity(days,dimension),
      history:await clarityHistory(days,dimension),
      quota:await clarityRequestStatus(days,dimension).catch(()=>null)
    });
  } catch {
    return json({error:"unavailable"},500);
  }
}