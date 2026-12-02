import "server-only";

import { createSign } from "node:crypto";

const GOOGLE_TOKEN_URL =
  "https://oauth2.googleapis.com/token";

const GOOGLE_PLAY_SCOPE =
  "https://www.googleapis.com/auth/androidpublisher";

const GOOGLE_PLAY_API =
  "https://androidpublisher.googleapis.com/androidpublisher/v3";

type CachedToken = {
  accessToken: string;
  expiresAt: number;
};

let cachedToken: CachedToken | null = null;

export function isGooglePlayEnabled(): boolean {
  return process.env.SONDI_GOOGLE_PLAY_ENABLED === "1";
}

function getConfiguration() {
  const packageName =
    (process.env.GOOGLE_PLAY_PACKAGE_NAME || "").trim();

  const clientEmail =
    (process.env.GOOGLE_PLAY_CLIENT_EMAIL || "").trim();

  const privateKey =
    (process.env.GOOGLE_PLAY_PRIVATE_KEY || "")
      .replace(/\\n/g, "\n")
      .trim();

  if (
    !packageName ||
    !clientEmail ||
    !privateKey
  ) {
    throw new Error("GOOGLE_PLAY_CONFIGURATION_MISSING");
  }

  return {
    packageName,
    clientEmail,
    privateKey
  };
}

function encode(value: object): string {
  return Buffer.from(
    JSON.stringify(value)
  ).toString("base64url");
}

async function getAccessToken(): Promise<string> {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  if (
    cachedToken &&
    cachedToken.expiresAt > Date.now() + 60000
  ) {
    return cachedToken.accessToken;
  }

  const config = getConfiguration();

  const now = Math.floor(Date.now() / 1000);

  const header = encode({
    alg: "RS256",
    typ: "JWT"
  });

  const claims = encode({
    iss: config.clientEmail,
    scope: GOOGLE_PLAY_SCOPE,
    aud: GOOGLE_TOKEN_URL,
    iat: now,
    exp: now + 3600
  });

  const input = `${header}.${claims}`;

  const signer = createSign("RSA-SHA256");

  signer.update(input);
  signer.end();

  const signature = signer
    .sign(config.privateKey)
    .toString("base64url");

  const assertion = `${input}.${signature}`;

  const response = await fetch(
    GOOGLE_TOKEN_URL,
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type:
          "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    }
  );

  if (!response.ok) {
    throw new Error(
      `GOOGLE_PLAY_AUTH_FAILED_${response.status}`
    );
  }

  const data = await response.json();

  if (
    typeof data.access_token !== "string" ||
    !data.access_token ||
    !Number.isFinite(Number(data.expires_in)) ||
    Number(data.expires_in) <= 0
  ) {
    throw new Error("INVALID_GOOGLE_ACCESS_TOKEN");
  }

  cachedToken = {
    accessToken: data.access_token,
    expiresAt:
      Date.now() +
      Number(data.expires_in) * 1000
  };

  return cachedToken.accessToken;
}

function validatePurchaseToken(
  token: string
): string {

  if (
    typeof token !== "string" ||
    token.length < 1 ||
    token.length > 8192 ||
    token.trim() !== token ||
    /[\x00-\x20\x7f]/.test(token)
  ) {
    throw new Error("INVALID_PURCHASE_TOKEN");
  }

  return encodeURIComponent(token);
}

async function googlePlayGet(
  path: string
): Promise<unknown> {

  const accessToken = await getAccessToken();

  const response = await fetch(
    `${GOOGLE_PLAY_API}${path}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json"
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000)
    }
  );

  if (!response.ok) {

    if (response.status === 401) {
      cachedToken = null;
    }

    throw new Error(
      `GOOGLE_PLAY_API_FAILED_${response.status}`
    );
  }

  return response.json();
}

/**
 * Fetch a one-time purchase from Google.
 * Does not grant access or consume the purchase.
 */
export async function fetchGooglePlaySinglePurchase(
  purchaseToken: string
): Promise<unknown> {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  const { packageName } = getConfiguration();

  const token =
    validatePurchaseToken(purchaseToken);

  return googlePlayGet(
    `/applications/${encodeURIComponent(packageName)}` +
    `/purchases/productsv2/tokens/${token}`
  );
}

/**
 * Fetch subscription state from Google.
 * Does not grant access or acknowledge purchases.
 */
export async function fetchGooglePlaySubscription(
  purchaseToken: string
): Promise<unknown> {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  const { packageName } = getConfiguration();

  const token =
    validatePurchaseToken(purchaseToken);

  return googlePlayGet(
    `/applications/${encodeURIComponent(packageName)}` +
    `/purchases/subscriptionsv2/tokens/${token}`
  );
}


/**
 * SONDI_GOOGLE_PLAY_ORDERS_API_V1
 *
 * Read verified order information directly from Google.
 * Does not grant access, acknowledge, consume or refund.
 */

export async function fetchGooglePlayOrder(
  orderId: string
): Promise<unknown> {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  if (
    typeof orderId !== "string" ||
    orderId.length < 1 ||
    orderId.length > 255 ||
    !/^[A-Za-z0-9._-]+$/.test(orderId) ||
    orderId === "." ||
    orderId === ".."
  ) {
    throw new Error("INVALID_GOOGLE_PLAY_ORDER_ID");
  }

  const { packageName } = getConfiguration();

  return googlePlayGet(
    `/applications/${encodeURIComponent(packageName)}` +
    `/orders/${encodeURIComponent(orderId)}`
  );
}


/**
 * SONDI_GOOGLE_PLAY_FULFILLMENT_API_V1
 *
 * Internal server operations.
 * Call only after verified and durable entitlement fulfillment.
 */

async function googlePlayPost(
  path: string
): Promise<void> {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  const accessToken = await getAccessToken();

  const response = await fetch(
    `${GOOGLE_PLAY_API}${path}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: "{}",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000)
    }
  );

  if (!response.ok) {

    if (response.status === 401) {
      cachedToken = null;
    }

    throw new Error(
      `GOOGLE_PLAY_FULFILLMENT_API_FAILED_${response.status}`
    );
  }
}

export async function consumeGooglePlaySinglePurchase(
  purchaseToken: string
): Promise<void> {

  const { packageName } = getConfiguration();

  const token =
    validatePurchaseToken(purchaseToken);

  await googlePlayPost(
    `/applications/${encodeURIComponent(packageName)}` +
    `/purchases/products/sondi_expert_single/tokens/${token}:consume`
  );
}

export async function acknowledgeGooglePlaySubscription(
  productId: string,
  purchaseToken: string
): Promise<void> {

  if (
    productId !== "sondi_expert_monthly" &&
    productId !== "sondi_expert_yearly"
  ) {
    throw new Error("INVALID_SUBSCRIPTION_PRODUCT");
  }

  const { packageName } = getConfiguration();

  const token =
    validatePurchaseToken(purchaseToken);

  await googlePlayPost(
    `/applications/${encodeURIComponent(packageName)}` +
    `/purchases/subscriptions/${encodeURIComponent(productId)}` +
    `/tokens/${token}:acknowledge`
  );
}


/**
 * SONDI_GOOGLE_PLAY_VOIDED_API_V1
 *
 * Read voided purchases for reconciliation.
 * Does not independently revoke entitlements.
 */

export async function fetchGooglePlayVoidedPurchases(
  options: {
    startTime?: number;
    endTime?: number;
    pageToken?: string;
  } = {}
): Promise<unknown> {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  const { packageName } = getConfiguration();

  const query = new URLSearchParams({
    type: "1",
    maxResults: "100",
    includeQuantityBasedPartialRefund: "true"
  });

  if (options.pageToken !== undefined) {

    if (
      typeof options.pageToken !== "string" ||
      !options.pageToken ||
      options.pageToken.length > 8192 ||
      /[\x00-\x20\x7f]/.test(options.pageToken)
    ) {
      throw new Error("INVALID_VOIDED_PAGE_TOKEN");
    }

    query.set("token", options.pageToken);

  } else {

    const now = Date.now();

    const endTime =
      options.endTime ?? now;

    const startTime =
      options.startTime ??
      endTime - 24 * 60 * 60 * 1000;

    if (
      !Number.isSafeInteger(startTime) ||
      !Number.isSafeInteger(endTime) ||
      startTime < now - 30 * 24 * 60 * 60 * 1000 ||
      endTime > now ||
      startTime >= endTime
    ) {
      throw new Error("INVALID_VOIDED_TIME_RANGE");
    }

    query.set("startTime", String(startTime));
    query.set("endTime", String(endTime));

  }

  return googlePlayGet(
    `/applications/${encodeURIComponent(packageName)}` +
    `/purchases/voidedpurchases?${query.toString()}`
  );
}
