/**
 * SONDI_GOOGLE_PLAY_PRODUCTS_V1
 *
 * Product mapping only.
 * This module does not authorize or fulfill purchases.
 * Actual customer prices must come from Google Play.
 */

export const GOOGLE_PLAY_PRODUCTS = {
  single: {
    productId: "sondi_expert_single",
    productType: "inapp",
    consumable: true,
    referenceAmountCents: 200,
    referenceCurrency: "EUR",
    unlimited: false
  },

  monthly: {
    productId: "sondi_expert_monthly",
    productType: "subs",
    basePlanId: "monthly",
    consumable: false,
    referenceAmountCents: 500,
    referenceCurrency: "EUR",
    interval: "month",
    unlimited: true
  },

  yearly: {
    productId: "sondi_expert_yearly",
    productType: "subs",
    basePlanId: "yearly",
    consumable: false,
    referenceAmountCents: 3500,
    referenceCurrency: "EUR",
    interval: "year",
    unlimited: true
  }

} as const;

export type GooglePlayPlan =
  keyof typeof GOOGLE_PLAY_PRODUCTS;

export function isGooglePlayPlan(
  value: unknown
): value is GooglePlayPlan {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(
      GOOGLE_PLAY_PRODUCTS,
      value
    )
  );
}

export function getGooglePlayPlanByProductId(
  productId: string
): GooglePlayPlan | null {

  for (const plan of Object.keys(
    GOOGLE_PLAY_PRODUCTS
  ) as GooglePlayPlan[]) {

    if (
      GOOGLE_PLAY_PRODUCTS[plan].productId === productId
    ) {
      return plan;
    }
  }

  return null;
}