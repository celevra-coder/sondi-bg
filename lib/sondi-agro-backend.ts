import "server-only";
import { createClient } from "@/lib/supabase-server";

const endpoints = {
  analysis: "/v1/analysis",
  parcel: "/v1/parcel",
  point: "/v1/point",
  pixels: "/v1/pixels",
  snapshot: "/v1/snapshot",
} as const;

type AgroEndpoint = keyof typeof endpoints;

const timeouts: Record<AgroEndpoint, number> = {
  analysis: 210000,
  parcel: 15000,
  point: 15000,
  pixels: 120000,
  snapshot: 30000,
};

export function agroProductionEnabled(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.SONDI_AGRO_ENABLED === "true"
  );
}

export async function agroBackendFetch(
  endpoint: AgroEndpoint,
  params: URLSearchParams
): Promise<Response> {

  if (!Object.prototype.hasOwnProperty.call(endpoints, endpoint)) {
    throw new Error("INVALID_AGRO_ENDPOINT");
  }

  if (!agroProductionEnabled()) {
    throw new Error("AGRO_DISABLED");
  }

  const configured = process.env.SONDI_AGRO_API_URL;
  const token = process.env.SONDI_AGRO_API_TOKEN;

  if (!configured || !token || token.length < 48) {
    throw new Error("AGRO_CONFIGURATION_MISSING");
  }

  const base = new URL(configured);

  if (
    base.protocol !== "https:" ||
    base.hostname !== "agro-api.sondi.bg" ||
    base.port ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/"
  ) {
    throw new Error("INVALID_AGRO_ORIGIN");
  }

  const url = new URL(endpoints[endpoint], base);
  url.search = params.toString();

  return fetch(url, {
    method: "GET",
    headers: {
      "Accept": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeouts[endpoint]),
  });
}


export async function agroUserAuthorized(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    return !error && Boolean(data.user);
  } catch {
    return false;
  }
}
