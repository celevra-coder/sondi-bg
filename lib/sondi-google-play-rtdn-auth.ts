import "server-only";

import {
  createPublicKey,
  verify
} from "node:crypto";

type RecordValue = Record<string, unknown>;

type CachedKeys = {
  keys: RecordValue[];
  expiresAt: number;
};

let cache: CachedKeys | null = null;

function record(value: unknown): RecordValue {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_GOOGLE_ID_TOKEN");
  }

  return value as RecordValue;
}

function decode(value: string) {

  if (
    !value ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    throw new Error("INVALID_JWT_ENCODING");
  }

  return record(
    JSON.parse(
      Buffer.from(value, "base64url")
        .toString("utf8")
    )
  );
}

async function googleKeys(force = false) {

  if (
    !force &&
    cache &&
    cache.expiresAt > Date.now()
  ) {
    return cache.keys;
  }

  const response = await fetch(

    "https://www.googleapis.com/oauth2/v3/certs",

    {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000)
    }

  );

  if (!response.ok) {
    throw new Error("GOOGLE_SIGNING_KEYS_UNAVAILABLE");
  }

  const data = record(await response.json());

  if (
    !Array.isArray(data.keys) ||
    data.keys.length < 1 ||
    data.keys.length > 100
  ) {
    throw new Error("INVALID_GOOGLE_SIGNING_KEYS");
  }

  const keys = data.keys.map(record);

  const maxAge =
    response.headers
      .get("cache-control")
      ?.match(/max-age=(\d+)/i);

  const seconds = maxAge
    ? Math.min(Number(maxAge[1]), 3600)
    : 300;

  cache = {
    keys,
    expiresAt: Date.now() + seconds * 1000
  };

  return keys;
}

/**
 * SONDI_GOOGLE_PLAY_RTDN_AUTH_V1
 *
 * Verify Google-signed Pub/Sub identity tokens.
 */

export async function authenticateGooglePlayRtdn(
  request: Request
): Promise<void> {

  const audience =
    process.env.GOOGLE_PLAY_RTDN_AUDIENCE || "";

  const email =
    process.env.GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT || "";

  if (!audience || !email) {
    throw new Error("RTDN_CONFIGURATION_MISSING");
  }

  const authorization =
    request.headers.get("authorization") || "";

  if (
    !authorization.startsWith("Bearer ") ||
    authorization.length > 16384
  ) {
    throw new Error("RTDN_AUTH_REQUIRED");
  }

  const token =
    authorization.slice(7);

  const parts = token.split(".");

  if (parts.length !== 3) {
    throw new Error("INVALID_GOOGLE_ID_TOKEN");
  }

  const header = decode(parts[0]);
  const claims = decode(parts[1]);

  if (
    header.alg !== "RS256" ||
    typeof header.kid !== "string" ||
    !/^[A-Za-z0-9_-]{1,200}$/.test(header.kid) ||
    !/^[A-Za-z0-9_-]+$/.test(parts[2])
  ) {
    throw new Error("INVALID_GOOGLE_JWT_HEADER");
  }

  const now =
    Math.floor(Date.now() / 1000);

  if (
    (
      claims.iss !== "https://accounts.google.com" &&
      claims.iss !== "accounts.google.com"
    ) ||
    claims.aud !== audience ||
    claims.email !== email ||
    claims.email_verified !== true ||
    typeof claims.exp !== "number" ||
    typeof claims.iat !== "number" ||
    !Number.isSafeInteger(claims.exp) ||
    !Number.isSafeInteger(claims.iat) ||
    claims.exp <= now ||
    claims.iat > now + 60 ||
    claims.exp <= claims.iat ||
    claims.exp - claims.iat > 3700
  ) {
    throw new Error("INVALID_GOOGLE_JWT_CLAIMS");
  }

  let keys = await googleKeys();

  let jwk = keys.find(
    key => key.kid === header.kid
  );

  if (!jwk) {

    keys = await googleKeys(true);

    jwk = keys.find(
      key => key.kid === header.kid
    );

  }

  if (
    !jwk ||
    jwk.kty !== "RSA" ||
    typeof jwk.n !== "string" ||
    typeof jwk.e !== "string"
  ) {
    throw new Error("GOOGLE_SIGNING_KEY_NOT_FOUND");
  }

  const key = createPublicKey({
    key: {
      kty: "RSA",
      n: jwk.n,
      e: jwk.e
    },
    format: "jwk"
  });

  const valid = verify(

    "RSA-SHA256",

    Buffer.from(
      `${parts[0]}.${parts[1]}`
    ),

    key,

    Buffer.from(
      parts[2],
      "base64url"
    )

  );

  if (!valid) {
    throw new Error("INVALID_GOOGLE_JWT_SIGNATURE");
  }
}