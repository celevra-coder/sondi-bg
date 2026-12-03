import "server-only";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

const dimensions = [
  "overview", "Device", "URL", "Source", "Country/Region"
];

export function validSelection(days: number, dimension: string) {
  return [1,2,3].includes(days) && dimensions.includes(dimension);
}

export async function requireAnalyticsAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return false;
  const permission = await supabase.rpc("forum_is_admin");
  return !permission.error && permission.data === true;
}

const allowedMetrics = new Set([
  "Traffic","Engagement Time","Scroll Depth","Popular Pages",
  "Device","Browser","OS","Country/Region","Page Title",
  "Referrer URL","Dead Click Count","Excessive Scroll",
  "Rage Click Count","Quickback Click","Script Error Count",
  "Error Click Count"
]);

const safeFields = new Set([
  "Device","Browser","OS","Country/Region"
]);

function safePage(value: string) {
  try {
    const url = new URL(value,"https://www.sondi.bg");

    if (!["www.sondi.bg","sondi.bg"].includes(url.hostname)) return null;

    const path = url.pathname.toLowerCase();

    if (/^\/(?:admin|api|forum\/admin)(?:\/|$)/.test(path)) {
      return null;
    }

    if (path === "/") return "/";

    if (/^\/forum\/messages(?:\/|$)/.test(path)) return "/forum/messages";
    if (/^\/forum\/topic(?:\/|$)/.test(path)) return "/forum/topic";
    if (/^\/forum\/category(?:\/|$)/.test(path)) return "/forum/category";
    if (/^\/forum\/user(?:\/|$)/.test(path)) return "/forum/user";
    if (/^\/forum\/profile(?:\/|$)/.test(path)) return "/forum/profile";
    if (/^\/forum\/notifications(?:\/|$)/.test(path)) return "/forum/notifications";
    if (/^\/forum\/new(?:\/|$)/.test(path)) return "/forum/new";

    const section = path.split("/")[1];

    const allowed = [
      "forum","water","map","explore","services",
      "geology-map","geology","pro","mobile",
      "account","login","register","auth",
      "depth-structure","expert","expert-access",
      "aidu","drilling","knowledge","legal",
      "about","contact","sources","cookies",
      "privacy","terms","disclaimer","grupa",
      "monitoring","groundwater","analysis",
      "mineral-water","forgot-password","reset-password"
    ];

    return allowed.includes(section) ? "/" + section : null;
  } catch {
    return null;
  }
}

const metricAliases: Record<string,string> = {
  DeadClickCount: "Dead Click Count",
  ExcessiveScroll: "Excessive Scroll",
  RageClickCount: "Rage Click Count",
  QuickbackClick: "Quickback Click",
  ScriptErrorCount: "Script Error Count",
  ErrorClickCount: "Error Click Count",
  ScrollDepth: "Scroll Depth",
  Traffic: "Traffic",
  EngagementTime: "Engagement Time",
  Browser: "Browser",
  Device: "Device",
  OS: "OS",
  Country: "Country/Region",
  PageTitle: "Page Title",
  ReferrerUrl: "Referrer URL",
  PopularPages: "Popular Pages"
};
function sanitizeMetrics(input: unknown) {
  if (!Array.isArray(input)) throw new Error("INVALID_RESPONSE");

  return input.slice(0,32).flatMap(metric => {
    if (!metric || typeof metric.metricName !== "string") return [];
    const metricName = metricAliases[metric.metricName] || metric.metricName;
    if (!allowedMetrics.has(metricName)) return [];
    if (!Array.isArray(metric.information)) return [];



    const rows = metric.information.slice(0,1000).flatMap((raw: unknown) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
      const row = raw as Record<string,unknown>;
      const result: Record<string,string|number> = {};

      for (const [key,value] of Object.entries(row)) {
        if (!/^[a-zA-Z0-9 /_%.-]{1,70}$/.test(key)) continue;

        if (/^(url|pageurl|page|popularpage)$/i.test(key)) {
          if (typeof value !== "string") return [];
          const path = safePage(value);
          if (!path) return [];
          result["URL"] = path;
          continue;
        }

        if (key === "name" && typeof value === "string") {
          const name = value.trim();

          if (metricName === "Referrer URL") {
            try {
              const ref = new URL(
                name.includes("://") ? name : "https://" + name
              );
              const host = ref.hostname.toLowerCase();
              if (/^[a-z0-9.-]{1,253}$/.test(host) && host.includes(".")) {
                result["name"] = host;
              }
            } catch {}
          } else if (
            ["Browser","Device","OS","Country/Region"].includes(metricName)
          ) {
            if (/^[\p{L}\p{N} ._(),/-]{1,100}$/u.test(name)) {
              result["name"] = name;
            }
          } else if (metricName === "Page Title") {
            result["name"] = "Page title withheld";
          }
          continue;
        }
        if (key === "Source" && typeof value === "string") {
          const source = value.trim().toLowerCase();
          if (/^(google|bing|facebook|instagram|direct|organic|referral|linkedin|youtube|yahoo|duckduckgo|chatgpt|other|\\(direct\\)|\\(not set\\))$/.test(source)) {
            result[key] = source;
          } else {
            result[key] = "Other";
          }
          continue;
        }

        if ((safeFields.has(key) || key === "Country") && typeof value === "string") {
          if (/^[\p{L}\p{N} ._()-]{1,60}$/u.test(value)) {
            result[key] = value;
          }
          continue;
        }

        if (typeof value === "number" && Number.isFinite(value)) {
          result[key] = value;
        } else if (typeof value === "string" && /^-?\d{1,15}(\.\d{1,10})?$/.test(value)) {
          result[key] = Number(value);
        }
      }

      return Object.keys(result).length ? [result] : [];
    });

    return [{
      metricName,
      information: rows
    }];
  });
}

export async function latestClarity(days: number, dimension: string) {
  if (!(await requireAnalyticsAdmin())) throw new Error("FORBIDDEN");
  if (!validSelection(days,dimension)) throw new Error("INVALID_SELECTION");

  const db = createAdminClient();
  const { data,error } = await db
    .from("sondi_clarity_snapshots")
    .select("id,period_days,dimension,metrics,fetched_at")
    .eq("period_days",days)
    .eq("dimension",dimension)
    .order("fetched_at",{ ascending:false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("DATABASE_ERROR");
  return data;
}

function clarityRetryAfter(value: string | null): string {
  const now = Date.now();
  const fallback = new Date(now + 60 * 60 * 1000).toISOString();

  if (!value) return fallback;

  const raw = value.trim();

  if (/^\d+$/.test(raw)) {
    const seconds = Number(raw);
    const target = now + seconds * 1000;

    if (
      Number.isFinite(seconds) &&
      seconds > 0 &&
      Number.isFinite(target) &&
      target <= 8640000000000000
    ) {
      return new Date(target).toISOString();
    }

    return fallback;
  }

  const parsed = Date.parse(raw);

  if (Number.isFinite(parsed) && parsed > now) {
    return new Date(parsed).toISOString();
  }

  return fallback;
}
export async function refreshClarity(days: number, dimension: string) {
  if (!(await requireAnalyticsAdmin())) throw new Error("FORBIDDEN");
  if (!validSelection(days,dimension)) throw new Error("INVALID_SELECTION");

  const token = process.env.CLARITY_API_TOKEN;
  if (!token) return { ok:false, reason:"not_configured" };

  const db = createAdminClient();

  const { data: reservation,error } = await db.rpc(
    "sondi_clarity_reserve_request",
    { p_days:days,p_dimension:dimension }
  );

  if (error) throw new Error("RESERVATION_FAILED");
  if (!reservation?.ok) return {
    ok:false,
    reason:reservation?.reason || "unavailable"
  };

  const requestId = reservation.request_id;
  let httpStatus: number | null = null;
  let retryAfterAt: string | null = null;
  let status = "failed";
  let reason = "api_failed";

  try {
    const url = new URL("https://www.clarity.ms/export-data/api/v1/project-live-insights");
    url.searchParams.set("numOfDays",String(days));

    if (dimension !== "overview") {
      url.searchParams.set("dimension1",dimension);
    }

    const response = await fetch(url,{
      headers:{
        Authorization:`Bearer ${token}`,
        Accept:"application/json"
      },
      cache:"no-store",
      redirect:"error",
      signal:AbortSignal.timeout(25000)
    });

    httpStatus = response.status;

    if (response.status === 429) {
      retryAfterAt = clarityRetryAfter(response.headers.get("Retry-After"));
      status = "rate_limited";
      reason = "rate_limited";
    } else if (response.ok) {
      const metrics = sanitizeMetrics(await response.json());

      const saved = await db.from("sondi_clarity_snapshots").insert({
        period_days:days,
        dimension,
        metrics
      });

      if (saved.error) throw new Error("SAVE_FAILED");
      status = "success";
      reason = "success";
    } else if ([401,403].includes(response.status)) {
      reason = "api_auth_failed";
    }
  } catch {
    reason = "api_failed";
  }

  const finished = await db
    .from("sondi_clarity_requests")
    .update({
      status,
      http_status:httpStatus,
      retry_after_at:retryAfterAt,
      finished_at:new Date().toISOString()
    })
    .eq("id",requestId);

  if (finished.error) throw new Error("REQUEST_LOG_FAILED");

  return { ok:status === "success",reason,retry_after_at:retryAfterAt };
}
export async function clarityHistory(days:number, dimension:string) {
  if (!(await requireAnalyticsAdmin())) throw new Error("FORBIDDEN");
  if (!validSelection(days,dimension)) throw new Error("INVALID_SELECTION");

  const db = createAdminClient();
  const {data,error} = await db
    .from("sondi_clarity_snapshots")
    .select("id,metrics,fetched_at")
    .eq("period_days",days)
    .eq("dimension",dimension)
    .order("fetched_at",{ascending:false})
    .limit(12);

  if (error) throw new Error("DATABASE_ERROR");

  return (data || []).map(snapshot => {
    const metrics = Array.isArray(snapshot.metrics) ? snapshot.metrics : [];
    const traffic = metrics.find((m:any)=>m.metricName === "Traffic");
    const rows = traffic?.information || [];
    const row = dimension === "overview" && rows.length === 1
      ? rows[0] : null;

    return {
      fetched_at:snapshot.fetched_at,
      sessions:typeof row?.totalSessionCount === "number"
        ? row.totalSessionCount : null,
      users:typeof row?.distinctUserCount === "number"
        ? row.distinctUserCount
        : typeof row?.distantUserCount === "number"
          ? row.distantUserCount : null
    };
  });
}

export async function clarityRequestStatus(
  days: number,
  dimension: string
) {
  if (!(await requireAnalyticsAdmin())) {
    throw new Error("FORBIDDEN");
  }

  if (!validSelection(days,dimension)) {
    throw new Error("INVALID_SELECTION");
  }

  const db = createAdminClient();

  const {data,error} = await db.rpc(
    "sondi_clarity_request_status",
    {p_days:days,p_dimension:dimension}
  );

  if (error || !data?.ok) {
    throw new Error("QUOTA_STATUS_FAILED");
  }

  return data;
}
