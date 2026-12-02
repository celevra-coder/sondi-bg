import "server-only";

import {
  fetchGooglePlayOrder
} from "@/lib/sondi-google-play-server";

import {
  getGooglePlayPlanByProductId
} from "@/lib/sondi-google-play-products";

type RecordValue = Record<string, unknown>;

type MoneyValue = {
  currency: string;
  amount: string;
  nanos: bigint;
};

const ORDER_STATES = [
  "PENDING",
  "PROCESSED",
  "CANCELED",
  "PENDING_REFUND",
  "PARTIALLY_REFUNDED",
  "REFUNDED"
] as const;

type OrderState = typeof ORDER_STATES[number];

const NANO = BigInt("1000000000");

const MAX_AMOUNT =
  BigInt("1000000000000000") * NANO;

function record(value: unknown): RecordValue {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_ORDER_RESPONSE");
  }

  return value as RecordValue;
}

function requiredString(
  value: unknown,
  error: string
): string {

  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(error);
  }

  return value;
}

function exactTimestamp(
  value: unknown
): string {

  const raw = requiredString(
    value,
    "ORDER_TIMESTAMP_REQUIRED"
  );

  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/
      .test(raw) ||
    !Number.isFinite(Date.parse(raw))
  ) {
    throw new Error("INVALID_ORDER_TIMESTAMP");
  }

  return raw;
}

function decimalFromNanos(
  value: bigint
): string {

  const zero = BigInt(0);

  const negative = value < zero;

  const absolute =
    negative ? -value : value;

  const units =
    absolute / NANO;

  const nanos =
    (absolute % NANO)
      .toString()
      .padStart(9, "0");

  return (
    (negative ? "-" : "") +
    units.toString() +
    "." +
    nanos
  );
}

function parseMoney(
  raw: unknown,
  allowNegative = false
): MoneyValue | null {

  if (raw == null) {
    return null;
  }

  const data = record(raw);

  const currency = requiredString(
    data.currencyCode,
    "MONEY_CURRENCY_REQUIRED"
  );

  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("INVALID_MONEY_CURRENCY");
  }

  const units = data.units ?? "0";
  const nanos = data.nanos ?? 0;

  if (
    typeof units !== "string" ||
    !/^-?\d{1,19}$/.test(units) ||
    typeof nanos !== "number" ||
    !Number.isInteger(nanos) ||
    Math.abs(nanos) > 999999999
  ) {
    throw new Error("INVALID_MONEY_COMPONENTS");
  }

  const unitValue = BigInt(units);

  const nanoValue = BigInt(nanos);

  if (
    (unitValue > BigInt(0) && nanos < 0) ||
    (unitValue < BigInt(0) && nanos > 0)
  ) {
    throw new Error("INVALID_MONEY_SIGN");
  }

  const amount =
    unitValue * NANO + nanoValue;

  if (
    amount >= MAX_AMOUNT ||
    amount <= -MAX_AMOUNT
  ) {
    throw new Error("MONEY_AMOUNT_OUT_OF_RANGE");
  }

  if (
    !allowNegative &&
    amount < BigInt(0)
  ) {
    throw new Error("NEGATIVE_MONEY_AMOUNT");
  }

  return {
    currency,
    amount: decimalFromNanos(amount),
    nanos: amount
  };
}

function getRefundAmount(
  data: RecordValue,
  state: OrderState
): MoneyValue | null {

  if (data.orderHistory == null) {
    return null;
  }

  const history =
    record(data.orderHistory);

  // Full refund amount takes precedence.
  // Never sum full and partial refunds together.

  if (state === "REFUNDED") {

    if (history.refundEvent == null) {
      return null;
    }

    const event =
      record(history.refundEvent);

    if (event.refundDetails == null) {
      return null;
    }

    return parseMoney(
      record(event.refundDetails).total
    );
  }

  if (history.partialRefundEvents == null) {
    return null;
  }

  if (!Array.isArray(
    history.partialRefundEvents
  )) {
    throw new Error("INVALID_REFUND_HISTORY");
  }

  let sum = BigInt(0);

  let currency: string | null = null;

  let found = false;
  let incomplete = false;

  for (const rawEvent of
    history.partialRefundEvents
  ) {

    const event = record(rawEvent);

    if (event.state === "PENDING") {
      continue;
    }

    if (event.state !== "PROCESSED_SUCCESSFULLY") {
      incomplete = true;
      continue;
    }

    if (event.refundDetails == null) {
      incomplete = true;
      continue;
    }

    const amount = parseMoney(
      record(event.refundDetails).total
    );

    if (!amount) {
      incomplete = true;
      continue;
    }

    if (
      currency !== null &&
      currency !== amount.currency
    ) {
      throw new Error("REFUND_CURRENCY_MISMATCH");
    }

    currency = amount.currency;

    sum += amount.nanos;

    if (sum >= MAX_AMOUNT) {
      throw new Error("REFUND_AMOUNT_OUT_OF_RANGE");
    }

    found = true;
  }

  if (!found || !currency || incomplete) {
    return null;
  }

  return {
    currency,
    amount: decimalFromNanos(sum),
    nanos: sum
  };
}

/**
 * SONDI_GOOGLE_PLAY_ORDER_VALIDATION_V1
 *
 * Validates financial information only.
 * Never grants or revokes user entitlements.
 */

export function validateGooglePlayOrderSnapshot(

  raw: unknown,

  expected: {
    orderId: string;
    purchaseToken: string;
    productId: string;
  }

) {

  const data = record(raw);

  if (
    data.orderId !== expected.orderId ||
    data.purchaseToken !== expected.purchaseToken
  ) {
    throw new Error("ORDER_IDENTITY_MISMATCH");
  }

  const plan =
    getGooglePlayPlanByProductId(
      expected.productId
    );

  if (!plan) {
    throw new Error("UNKNOWN_ORDER_PRODUCT");
  }

  if (
    !Array.isArray(data.lineItems) ||
    data.lineItems.length !== 1
  ) {
    throw new Error("INVALID_ORDER_LINE_ITEMS");
  }

  const item = record(data.lineItems[0]);

  if (item.productId !== expected.productId) {
    throw new Error("ORDER_PRODUCT_MISMATCH");
  }

  if (
    plan === "single" &&
    item.oneTimePurchaseDetails == null
  ) {
    throw new Error("ORDER_TYPE_MISMATCH");
  }

  if (
    plan !== "single" &&
    item.subscriptionDetails == null
  ) {
    throw new Error("ORDER_TYPE_MISMATCH");
  }

  const state = requiredString(
    data.state,
    "ORDER_STATE_REQUIRED"
  );

  if (
    !(ORDER_STATES as readonly string[])
      .includes(state)
  ) {
    throw new Error("UNKNOWN_ORDER_STATE");
  }

  const orderState = state as OrderState;

  const createdAt =
    exactTimestamp(data.createTime);

  const providerUpdatedAt =
    exactTimestamp(data.lastEventTime);

  if (
    Date.parse(providerUpdatedAt) <
    Date.parse(createdAt)
  ) {
    throw new Error("INVALID_ORDER_CHRONOLOGY");
  }

  const total = parseMoney(data.total);

  const tax = parseMoney(data.tax);

  const revenue = parseMoney(
    data.developerRevenueInBuyerCurrency,
    true
  );

  const refunded = getRefundAmount(
    data,
    orderState
  );

  const amounts = [
    total,
    tax,
    revenue,
    refunded
  ];

  const currencies = new Set(
    amounts
      .filter(
        (value): value is MoneyValue =>
          value !== null
      )
      .map(value => value.currency)
  );

  if (currencies.size > 1) {
    throw new Error("ORDER_CURRENCY_MISMATCH");
  }

  const currency =
    Array.from(currencies)[0] ?? null;

  return {

    orderId: expected.orderId,

    productId: expected.productId,

    plan,

    orderState,

    currency,

    totalAmount: total?.amount ?? null,

    taxAmount: tax?.amount ?? null,

    developerRevenue:
      revenue?.amount ?? null,

    refundedAmount:
      refunded?.amount ?? null,

    orderCreatedAt: createdAt,

    providerUpdatedAt,

    financialDataAvailable:
      total !== null,

    refundRequiresReview:
      (
        orderState === "REFUNDED" ||
        orderState === "PARTIALLY_REFUNDED"
      ) &&
      refunded === null

  };
}

export async function verifyGooglePlayOrder(

  expected: {
    orderId: string;
    purchaseToken: string;
    productId: string;
  }

) {

  const raw =
    await fetchGooglePlayOrder(
      expected.orderId
    );

  return validateGooglePlayOrderSnapshot(
    raw,
    expected
  );
}
