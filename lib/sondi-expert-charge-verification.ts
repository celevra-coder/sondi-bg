import "server-only";

import type Stripe from "stripe";

export async function isExpertChargeDisputeClear(
  stripe: Stripe,
  charge: Stripe.Charge
): Promise<boolean> {

  const disputes = await stripe.disputes.list({
    charge: charge.id,
    limit: 100,
  });

  if (disputes.has_more) {
    throw new Error("CHARGE_DISPUTE_LIST_INCOMPLETE");
  }

  if (
    charge.disputed &&
    disputes.data.length === 0
  ) {
    return false;
  }

  return disputes.data.every(
    dispute =>
      dispute.status === "won" ||
      dispute.status === "warning_closed"
  );
}