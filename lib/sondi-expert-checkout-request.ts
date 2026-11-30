import "server-only";

import {
  isExpertPaymentPlan,
  type ExpertPaymentPlan,
} from "@/lib/sondi-expert-payment-plans";

export type ExpertCheckoutTarget =
  | "pro"
  | "driller"
  | "depth-structure"
  | "account";

export type ExpertCheckoutRequest = {
  plan: ExpertPaymentPlan;
  target: ExpertCheckoutTarget;
  latitude: number | null;
  longitude: number | null;
  analysisKey: string | null;
  requestKey: string;
  primaryGwb: string | null;
  groundwaterBodies: string[];
  queryParams: Record<string, string>;
};

function coordinate(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  if (
    typeof value === "string" &&
    !value.trim()
  ) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : null;
}

function cleanText(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

export function parseExpertCheckoutRequest(
  input: unknown
): ExpertCheckoutRequest {

  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    throw new Error("INVALID_REQUEST");
  }

  const body = input as Record<string, unknown>;

  if (!isExpertPaymentPlan(body.plan)) {
    throw new Error("INVALID_PLAN");
  }

  const plan = body.plan;

  const allowedTargets = [
    "pro",
    "driller",
    "depth-structure",
    "account",
  ];

  const requestedTarget =
    body.target === undefined
      ? "account"
      : cleanText(body.target);

  if (!allowedTargets.includes(requestedTarget)) {
    throw new Error("INVALID_TARGET");
  }

  const target =
    requestedTarget as ExpertCheckoutTarget;

  const latitude = coordinate(body.lat);
  const longitude = coordinate(body.lng);

  if (
    (latitude === null) !==
    (longitude === null)
  ) {
    throw new Error("INVALID_COORDINATES");
  }

  if (
    (body.lat != null && latitude === null) ||
    (body.lng != null && longitude === null)
  ) {
    throw new Error("INVALID_COORDINATES");
  }

  if (
    latitude !== null &&
    (latitude < -90 || latitude > 90)
  ) {
    throw new Error("INVALID_LATITUDE");
  }

  if (
    longitude !== null &&
    (longitude < -180 || longitude > 180)
  ) {
    throw new Error("INVALID_LONGITUDE");
  }

  if (
    target !== "account" &&
    (latitude === null || longitude === null)
  ) {
    throw new Error("COORDINATES_REQUIRED");
  }

  if (
    plan === "single" &&
    (
      latitude === null ||
      longitude === null ||
      target === "account"
    )
  ) {
    throw new Error("ANALYSIS_LOCATION_REQUIRED");
  }

  const analysisKey =
    latitude !== null && longitude !== null
      ? `${latitude.toFixed(6)},${longitude.toFixed(6)}`
      : null;

  const primaryGwb =
    cleanText(body.gwb);

  const rawBodies =
    Array.isArray(body.gwbs)
      ? body.gwbs
      : cleanText(body.gwbs).split(",");

  if (
    primaryGwb.length > 100 ||
    rawBodies.length > 32
  ) {
    throw new Error("INVALID_GWB");
  }

  const groundwaterBodies = Array.from(
    new Set(
      [
        primaryGwb,
        ...rawBodies.map(cleanText),
      ].filter(Boolean)
    )
  );

  if (
    groundwaterBodies.some(
      value => value.length > 100
    )
  ) {
    throw new Error("INVALID_GWB");
  }

  const queryParams: Record<string, string> = {};

  if (
    latitude !== null &&
    longitude !== null
  ) {
    queryParams.lat = String(latitude);
    queryParams.lng = String(longitude);
  }

  if (primaryGwb) {
    queryParams.gwb = primaryGwb;
  }

  if (groundwaterBodies.length) {
    queryParams.gwbs =
      groundwaterBodies.join(",");
  }

  return {
    plan,
    target,
    latitude,
    longitude,
    analysisKey,
    requestKey:
      plan === "single"
        ? `single:${analysisKey}`
        : "subscription",
    primaryGwb: primaryGwb || null,
    groundwaterBodies,
    queryParams,
  };
}

export function expertCheckoutReturnPath(
  target: ExpertCheckoutTarget,
  queryParams: Record<string, string>,
  analysisId?: string
): string {

  if (target === "account") {
    return "/account";
  }

  const routes = {
    pro: "/pro",
    driller: "/geology/report",
    "depth-structure": "/depth-structure",
  } as const;

  const params = new URLSearchParams();

  for (const key of ["lat", "lng", "gwb", "gwbs"]) {
    if (queryParams[key]) {
      params.set(key, queryParams[key]);
    }
  }

  if (analysisId) {
    params.set("analysis_id", analysisId);
  }

  return `${routes[target]}?${params.toString()}`;
}