import "server-only";

import { cache } from "react";

// SONDI.BG is now a free-access platform.
// Advertising eligibility does not depend on
// account role, balance or previous premium access.
// Global advertising settings and consent remain active.

export const isSondiAdvertisingEligible = cache(
  async (): Promise<boolean> => {
    return true;
  }
);