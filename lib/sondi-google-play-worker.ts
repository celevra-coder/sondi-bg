import "server-only";

import {
  createAdminClient
} from "@/lib/supabase-admin";

import {
  isGooglePlayEnabled,
  fetchGooglePlaySinglePurchase,
  fetchGooglePlaySubscription,
  consumeGooglePlaySinglePurchase,
  acknowledgeGooglePlaySubscription
} from "@/lib/sondi-google-play-server";

import {
  validateGooglePlaySingleSnapshot,
  validateGooglePlaySubscriptionSnapshot
} from "@/lib/sondi-google-play-verification";

import {
  verifyGooglePlayOrder
} from "@/lib/sondi-google-play-orders";

type JsonRecord = Record<string, unknown>;

type ConfirmationTask = {

  purchase_id: string;
  user_id: string;
  package_name: string;
  product_id: string;
  purchase_token: string;
  plan: "single" | "monthly" | "yearly";
  operation: "consume" | "acknowledge";
  lease_token: string;
  lease_until: string;

};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function record(value: unknown): JsonRecord {

  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error("INVALID_WORKER_RESPONSE");
  }

  return value as JsonRecord;
}

async function rpc(
  name: string,
  params: JsonRecord
): Promise<unknown> {

  const admin = createAdminClient();

  const { data, error } =
    await admin.rpc(name, params);

  if (error) {
    throw new Error("WORKER_DATABASE_OPERATION_FAILED");
  }

  return data;
}

function safeError(error: unknown): string {

  const message =
    error instanceof Error
      ? error.message
      : "";

  return /^[A-Z0-9_]{1,100}$/.test(message)
    ? message
    : "GOOGLE_PLAY_CONFIRMATION_FAILED";
}

function validateTask(
  value: unknown
): ConfirmationTask {

  const task = record(value);

  for (const key of [
    "purchase_id",
    "user_id",
    "lease_token"
  ]) {

    if (
      typeof task[key] !== "string" ||
      !UUID.test(task[key] as string)
    ) {
      throw new Error("INVALID_CONFIRMATION_TASK_ID");
    }
  }

  const packageName =
    (process.env.GOOGLE_PLAY_PACKAGE_NAME || "")
      .trim();

  if (
    !packageName ||
    task.package_name !== packageName
  ) {
    throw new Error("WORKER_PACKAGE_MISMATCH");
  }

  if (
    typeof task.purchase_token !== "string" ||
    task.purchase_token.length < 1 ||
    task.purchase_token.length > 8192 ||
    /[\x00-\x20\x7f]/.test(task.purchase_token)
  ) {
    throw new Error("INVALID_PURCHASE_TOKEN");
  }

  if (
    typeof task.lease_until !== "string" ||
    !Number.isFinite(
      Date.parse(task.lease_until)
    ) ||
    Date.parse(task.lease_until) <= Date.now()
  ) {
    throw new Error("CONFIRMATION_LEASE_EXPIRED");
  }

  if (task.plan === "single") {

    if (
      task.operation !== "consume" ||
      task.product_id !== "sondi_expert_single"
    ) {
      throw new Error("INVALID_SINGLE_TASK");
    }

  } else {

    if (
      (
        task.plan !== "monthly" &&
        task.plan !== "yearly"
      ) ||
      task.operation !== "acknowledge" ||
      task.product_id !==
        `sondi_expert_${task.plan}`
    ) {
      throw new Error("INVALID_SUBSCRIPTION_TASK");
    }

  }

  return task as unknown as ConfirmationTask;
}

async function ensureCurrentTask(
  task: ConfirmationTask
) {

  const admin = createAdminClient();

  const { data: queue, error: queueError } =
    await admin
      .from("expert_google_play_confirmation_queue")
      .select("status,lease_token,lease_until")
      .eq("purchase_id", task.purchase_id)
      .maybeSingle();

  if (
    queueError ||
    !queue ||
    queue.status !== "processing" ||
    queue.lease_token !== task.lease_token ||
    !queue.lease_until ||
    Date.parse(queue.lease_until) <= Date.now()
  ) {
    throw new Error("CONFIRMATION_LEASE_NOT_CURRENT");
  }

  const { data: purchase, error: purchaseError } =
    await admin
      .from("expert_google_play_purchases")
      .select("user_id,package_name,product_id,purchase_token,plan,status,fulfilled_at,verified_at,revoked_at,test_purchase,current_period_end")
      .eq("id", task.purchase_id)
      .maybeSingle();

  if (
    purchaseError ||
    !purchase ||
    purchase.user_id !== task.user_id ||
    purchase.package_name !== task.package_name ||
    purchase.product_id !== task.product_id ||
    purchase.purchase_token !== task.purchase_token ||
    purchase.plan !== task.plan ||
    !purchase.fulfilled_at ||
    !purchase.verified_at ||
    purchase.revoked_at !== null ||
    purchase.test_purchase !== false ||
    ![
      "verified",
      "active",
      "grace_period",
      "cancelled"
    ].includes(purchase.status)
  ) {
    throw new Error("CONFIRMATION_PURCHASE_NOT_ELIGIBLE");
  }

  if (
    task.plan !== "single" &&
    (
      !purchase.current_period_end ||
      Date.parse(purchase.current_period_end) <= Date.now()
    )
  ) {
    throw new Error("SUBSCRIPTION_PERIOD_NOT_ACTIVE");
  }
}

async function beginSync(
  purchaseId: string
): Promise<number> {

  const value = await rpc(
    "begin_google_play_purchase_sync",
    {
      p_purchase_id: purchaseId
    }
  );

  const version = Number(value);

  if (
    !Number.isSafeInteger(version) ||
    version < 1
  ) {
    throw new Error("INVALID_SYNC_VERSION");
  }

  return version;
}

async function verifyOrder(
  task: ConfirmationTask,
  orderId: string | null
) {

  if (!orderId) {
    throw new Error("GOOGLE_PLAY_ORDER_REQUIRED");
  }

  const order = await verifyGooglePlayOrder({
    orderId,
    purchaseToken: task.purchase_token,
    productId: task.product_id
  });

  await rpc(
    "record_verified_google_play_order",
    {
      p_purchase_id: task.purchase_id,
      p_package_name: task.package_name,
      p_purchase_token: task.purchase_token,
      p_product_id: task.product_id,
      p_order_id: order.orderId,
      p_order_state: order.orderState,
      p_currency: order.currency,
      p_total_amount: order.totalAmount,
      p_tax_amount: order.taxAmount,
      p_developer_revenue: order.developerRevenue,
      p_refunded_amount: order.refundedAmount,
      p_order_created_at: order.orderCreatedAt,
      p_provider_updated_at: order.providerUpdatedAt
    }
  );

  if (
    order.orderState !== "PROCESSED" ||
    !order.financialDataAvailable ||
    order.refundRequiresReview
  ) {
    throw new Error("ORDER_RECONCILIATION_REQUIRED");
  }
}

async function confirmSingle(
  task: ConfirmationTask
) {

  await ensureCurrentTask(task);

  const before = validateGooglePlaySingleSnapshot(
    await fetchGooglePlaySinglePurchase(
      task.purchase_token
    ),
    task.user_id
  );

  if (
    before.productId !== task.product_id
  ) {
    throw new Error("WORKER_PRODUCT_MISMATCH");
  }

  await verifyOrder(
    task,
    before.orderId
  );

  if (!before.consumed) {

    await ensureCurrentTask(task);

    await consumeGooglePlaySinglePurchase(
      task.purchase_token
    );

  }

  const version = await beginSync(
    task.purchase_id
  );

  const after = validateGooglePlaySingleSnapshot(
    await fetchGooglePlaySinglePurchase(
      task.purchase_token
    ),
    task.user_id
  );

  if (
    after.productId !== task.product_id ||
    after.orderId !== before.orderId ||
    !after.consumed
  ) {
    throw new Error("CONSUMPTION_NOT_CONFIRMED");
  }

  const result = record(await rpc(
    "sync_verified_google_play_purchase",
    {
      p_purchase_id: task.purchase_id,
      p_sync_version: version,
      p_package_name: task.package_name,
      p_purchase_token: task.purchase_token,
      p_product_id: task.product_id,
      p_status: "verified",
      p_order_id: after.orderId,
      p_acknowledged: after.acknowledged,
      p_consumed: after.consumed,
      p_auto_renew: false,
      p_period_start: null,
      p_period_end: null
    }
  ));

  if (result.updated !== true) {
    throw new Error("CONFIRMATION_SYNC_NOT_APPLIED");
  }
}

async function confirmSubscription(
  task: ConfirmationTask
) {

  await ensureCurrentTask(task);

  const before = validateGooglePlaySubscriptionSnapshot(
    await fetchGooglePlaySubscription(
      task.purchase_token
    ),
    task.user_id
  );

  if (
    before.plan !== task.plan ||
    before.productId !== task.product_id ||
    !before.eligibleForAccess
  ) {
    throw new Error("WORKER_SUBSCRIPTION_NOT_ELIGIBLE");
  }

  await verifyOrder(
    task,
    before.orderId
  );

  if (!before.acknowledged) {

    await ensureCurrentTask(task);

    await acknowledgeGooglePlaySubscription(
      task.product_id,
      task.purchase_token
    );

  }

  const version = await beginSync(
    task.purchase_id
  );

  const after = validateGooglePlaySubscriptionSnapshot(
    await fetchGooglePlaySubscription(
      task.purchase_token
    ),
    task.user_id
  );

  if (
    after.plan !== task.plan ||
    after.productId !== task.product_id ||
    !after.acknowledged
  ) {
    throw new Error("ACKNOWLEDGEMENT_NOT_CONFIRMED");
  }

  const result = record(await rpc(
    "sync_verified_google_play_purchase",
    {
      p_purchase_id: task.purchase_id,
      p_sync_version: version,
      p_package_name: task.package_name,
      p_purchase_token: task.purchase_token,
      p_product_id: task.product_id,
      p_status: after.status,
      p_order_id: after.orderId,
      p_acknowledged: after.acknowledged,
      p_consumed: false,
      p_auto_renew: after.autoRenew,
      p_period_start: after.startsAt,
      p_period_end: after.expiresAt
    }
  ));

  if (result.updated !== true) {
    throw new Error("CONFIRMATION_SYNC_NOT_APPLIED");
  }
}

/**
 * SONDI_GOOGLE_PLAY_CONFIRMATION_WORKER_V1
 *
 * Internal batch worker.
 * Processes only previously fulfilled purchases.
 * Never creates a new purchase or entitlement.
 */

export async function processGooglePlayConfirmations(
  limit = 3
) {

  if (!isGooglePlayEnabled()) {
    throw new Error("GOOGLE_PLAY_DISABLED");
  }

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 5
  ) {
    throw new Error("INVALID_WORKER_LIMIT");
  }

  const raw = await rpc(
    "claim_google_play_confirmations",
    {
      p_limit: limit
    }
  );

  if (!Array.isArray(raw)) {
    throw new Error("INVALID_CONFIRMATION_BATCH");
  }

  const results = {
    claimed: raw.length,
    completed: 0,
    retried: 0,
    deferred: 0
  };

  await Promise.all(raw.map(async value => {

    let task: ConfirmationTask | null = null;

    try {

      task = validateTask(value);

      if (task.plan === "single") {

        await confirmSingle(task);

      } else {

        await confirmSubscription(task);

      }

      results.completed++;

    } catch (error) {

      if (!task) {

        results.deferred++;
        return;

      }

      try {

        const retry = record(await rpc(
          "retry_google_play_confirmation",
          {
            p_purchase_id: task.purchase_id,
            p_lease_token: task.lease_token,
            p_error_code: safeError(error)
          }
        ));

        if (retry.updated === true) {
          results.retried++;
        } else {
          results.deferred++;
        }

      } catch {

        results.deferred++;

      }

    }

  }));

  return results;
}
