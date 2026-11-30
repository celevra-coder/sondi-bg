import "server-only";

export const EXPERT_PAYMENT_PLANS = {
  single: {
    priceId: "price_1UhGQg9AwhFlQTYQWINnLzdp",
    amountCents: 200,
    currency: "eur",
    mode: "payment",
    interval: null,
    unlimited: false,
  },
  monthly: {
    priceId: "price_1UhGQu9AwhFlQTYQjhyK2UEr",
    amountCents: 500,
    currency: "eur",
    mode: "subscription",
    interval: "month",
    unlimited: true,
  },
  yearly: {
    priceId: "price_1UhGR59AwhFlQTYQbwAlJ2Fl",
    amountCents: 3500,
    currency: "eur",
    mode: "subscription",
    interval: "year",
    unlimited: true,
  },
} as const;

export type ExpertPaymentPlan =
  keyof typeof EXPERT_PAYMENT_PLANS;

export function isExpertPaymentPlan(
  value: unknown
): value is ExpertPaymentPlan {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(
      EXPERT_PAYMENT_PLANS,
      value
    )
  );
}

export function getExpertPaymentPlan(
  value: unknown
) {
  return isExpertPaymentPlan(value)
    ? EXPERT_PAYMENT_PLANS[value]
    : null;
}

export function getExpertPlanByPriceId(
  priceId: string
): ExpertPaymentPlan | null {
  for (const plan of Object.keys(
    EXPERT_PAYMENT_PLANS
  ) as ExpertPaymentPlan[]) {
    if (
      EXPERT_PAYMENT_PLANS[plan].priceId === priceId
    ) {
      return plan;
    }
  }

  return null;
}