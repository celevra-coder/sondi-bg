import "server-only";
import { gunzipSync } from "node:zlib";

type GreekOperation =
  | "health"
  | "context"
  | "layers"
  | "point-layers"
  | "passport"
  | "salinity";

const MAX_RESPONSE_BYTES = 24 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 140_000;

export class SondiGreekRemoteError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
    this.name = "SondiGreekRemoteError";
  }
}

function configuration() {
  const rawUrl = process.env.SONDI_GR_REMOTE_API_URL;
  const token = process.env.SONDI_GR_REMOTE_API_TOKEN;

  if (!rawUrl || !token || !/^[0-9a-f]{64}$/.test(token)) {
    throw new SondiGreekRemoteError(
      503,
      "GR_REMOTE_CONFIGURATION_UNAVAILABLE",
    );
  }

  const url = new URL(rawUrl);

  if (url.origin !== "https://api-gr.sondi.bg") {
    throw new SondiGreekRemoteError(
      503,
      "GR_REMOTE_ORIGIN_INVALID",
    );
  }

  return { origin: url.origin, token };
}

export async function greekRemoteRequest(
  operation: GreekOperation,
  payload?: Record<string, unknown>,
): Promise<Response> {
  const { origin, token } = configuration();

  const url = new URL(`/v1/${operation}`, origin);
  const method = operation === "health" ? "GET" : "POST";
  const body = method === "POST"
    ? JSON.stringify(payload ?? {})
    : undefined;

  if (body && Buffer.byteLength(body) > 16384) {
    throw new SondiGreekRemoteError(
      400,
      "GR_REMOTE_REQUEST_TOO_LARGE",
    );
  }

  const upstream = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "Accept-Encoding": "identity",
    },
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  return upstream;
}

export async function greekRemoteJson(
  operation: GreekOperation,
  payload?: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const response = await greekRemoteRequest(
    operation,
    payload,
  );

  if (!response.ok) {
    await response.body?.cancel();

    throw new SondiGreekRemoteError(
      response.status,
      "GR_REMOTE_REQUEST_FAILED",
    );
  }

  const reader = response.body?.getReader();

  if (!reader) {
    throw new SondiGreekRemoteError(
      502,
      "GR_REMOTE_EMPTY_RESPONSE",
    );
  }

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while (true) {
      const result = await reader.read();

      if (result.done) break;

      size += result.value.byteLength;

      if (size > MAX_RESPONSE_BYTES) {
        await reader.cancel();

        throw new SondiGreekRemoteError(
          502,
          "GR_REMOTE_RESPONSE_TOO_LARGE",
        );
      }

      chunks.push(result.value);
    }
  } finally {
    reader.releaseLock();
  }

  const data = JSON.parse(
    Buffer.concat(chunks).toString("utf8"),
  );

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new SondiGreekRemoteError(
      502,
      "GR_REMOTE_INVALID_RESPONSE",
    );
  }

  return data as Record<string, unknown>;
}


/* SONDI_GR_ENCODING_FIX_V1 */
export async function greekRemoteCompressed(
    operation: GreekOperation,
    payload: Record<string, unknown>
): Promise<Response> {
    const response = await greekRemoteRequest(operation, payload);

    const reader = response.body?.getReader();

    if (!reader) {
        throw new SondiGreekRemoteError(
            502, "GR_REMOTE_EMPTY_RESPONSE"
        );
    }

    const chunks: Uint8Array[] = [];
    let size = 0;

    try {
        while (true) {
            const result = await reader.read();

            if (result.done) break;

            size += result.value.byteLength;

            if (size > MAX_RESPONSE_BYTES) {
                await reader.cancel();
                throw new SondiGreekRemoteError(
                    502, "GR_REMOTE_RESPONSE_TOO_LARGE"
                );
            }

            chunks.push(result.value);
        }
    } finally {
        reader.releaseLock();
    }

    const bytes = Buffer.concat(chunks);

    const decoded =
        bytes[0] === 0x1f && bytes[1] === 0x8b
            ? gunzipSync(bytes, {
                maxOutputLength: MAX_RESPONSE_BYTES
              })
            : bytes;

    try {
        JSON.parse(decoded.toString("utf8"));
    } catch {
        throw new SondiGreekRemoteError(
            502, "GR_REMOTE_INVALID_JSON"
        );
    }

    return new Response(new Uint8Array(decoded), {
        status: response.status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
        }
    });
}
