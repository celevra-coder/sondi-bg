import "server-only";

import {
  createHmac,
  timingSafeEqual
} from "node:crypto";

type OfficialContext = {
  userId: string;
  analysisId: string | null;
  latitude: number;
  longitude: number;
  conclusion: string;
};

function key(): Buffer | null {

  const secret =
    process.env.SONDI_LUNA_CONTEXT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret) return null;

  return createHmac("sha256", secret)
    .update("SONDI_LUNA_OFFICIAL_CONTEXT_V1")
    .digest();
}

export function signLunaOfficialContext(
  context: OfficialContext
): string | null {

  const secret = key();

  if (
    !secret ||
    !context.userId ||
    !Number.isFinite(context.latitude) ||
    !Number.isFinite(context.longitude) ||
    !context.conclusion.trim()
  ) return null;

  const payload = Buffer.from(
    JSON.stringify({
      version: 1,
      ...context,
      conclusion: context.conclusion.slice(0, 18000),
      expires: Date.now() + 24 * 60 * 60 * 1000
    }),
    "utf8"
  ).toString("base64url");

  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return payload + "." + signature;
}

export function readLunaOfficialContext(
  token: unknown,
  expected: Omit<OfficialContext, "conclusion">
): string | undefined {

  if (
    typeof token !== "string" ||
    token.length > 100000
  ) return undefined;

  const secret = key();

  if (!secret) return undefined;

  try {

    const parts = token.split(".");

    if (parts.length !== 2) return undefined;

    const [payload, signature] = parts;

    const actual = Buffer.from(
      signature,
      "base64url"
    );

    const calculated = createHmac("sha256", secret)
      .update(payload)
      .digest();

    if (
      actual.length !== calculated.length ||
      !timingSafeEqual(actual, calculated)
    ) return undefined;

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      data.version !== 1 ||
      !Number.isFinite(data.expires) ||
      data.expires < Date.now() ||
      data.userId !== expected.userId ||
      data.analysisId !== expected.analysisId ||
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      Math.abs(data.latitude - expected.latitude) > 0.000001 ||
      Math.abs(data.longitude - expected.longitude) > 0.000001 ||
      typeof data.conclusion !== "string"
    ) return undefined;

    return data.conclusion.slice(0, 18000);

  } catch {
    return undefined;
  }
}