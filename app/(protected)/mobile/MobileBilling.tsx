"use client";

import { useState, useRef } from "react";

import {
  ShieldCheck,
  LockKeyhole,
  MapPin,
  CheckCircle2,
  Loader2
} from "lucide-react";

import {
  GOOGLE_PLAY_PRODUCTS,
  type GooglePlayPlan
} from "@/lib/sondi-google-play-products";

type Point = {
  latitude: number;
  longitude: number;
};

type Props = {
  point: Point | null;
  unlimited: boolean;
  onSelectPoint: () => void;
  onRefresh: () => Promise<void>;
};

type Checkout = {
  requestId: string;
  productId: string;
  basePlanId: string | null;
  paymentLaunchAllowed: boolean;
  obfuscatedAccountId?: string;
  obfuscatedProfileId?: string;
};

type AndroidBridge = {
  purchase: (input: {
    requestId: string;
    productId: string;
    basePlanId: string | null;
    obfuscatedAccountId: string;
    obfuscatedProfileId: string;
  }) => Promise<{
    purchaseToken: string;
  }>;
};

function bridge(): AndroidBridge | undefined {
  return (
    window as Window & {
      SondiAndroidBilling?: AndroidBridge;
    }
  ).SondiAndroidBilling;
}

async function paymentRequest(
  payload: Record<string, unknown>
) {
  const response = await fetch(
    "/api/google-play/checkout",
    {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    }
  );

  const data = await response.json();

  if (!response.ok || data.ok !== true) {
    throw new Error(
      data.error || "PAYMENT_FAILED"
    );
  }

  return data;
}

const plans: {
  id: GooglePlayPlan;
  title: string;
  description: string;
  button: string;
}[] = [
  {
    id: "single",
    title: "Еднократен анализ",
    description: "EXPERT анализ и 20 въпроса към Луна",
    button: "Закупете анализ"
  },
  {
    id: "monthly",
    title: "Месечен абонамент",
    description: "Неограничени анализи и Луна",
    button: "Месечен абонамент"
  },
  {
    id: "yearly",
    title: "Годишен абонамент",
    description: "Неограничени анализи и Луна",
    button: "Годишен абонамент"
  }
];

export default function MobileBilling({
  point,
  unlimited,
  onSelectPoint,
  onRefresh
}: Props) {

  const [busy, setBusy] =
    useState<GooglePlayPlan | null>(null);

  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [uncertain, setUncertain] = useState(false);

  const purchaseLock = useRef(false);

  async function purchase(plan: GooglePlayPlan) {

    if (
      purchaseLock.current ||
      busy ||
      unlimited ||
      uncertain
    ) return;

    setMessage("");
    setSuccess(false);

    if (plan === "single" && !point) {
      onSelectPoint();
      return;
    }

    const android = bridge();

    if (!android) {
      setMessage(
        "Плащането ще бъде достъпно в Android приложението чрез Google Play."
      );
      return;
    }

    purchaseLock.current = true;
    setBusy(plan);

    let launchAttempted = false;

    try {

      const created = await paymentRequest({
        action: "create",
        plan,
        requestKey: crypto.randomUUID(),
        target: plan === "single" ? "pro" : "account",
        latitude: plan === "single"
          ? point?.latitude
          : null,
        longitude: plan === "single"
          ? point?.longitude
          : null
      });

      const checkout =
        created.checkout as Checkout;

      if (!checkout.requestId) {
        throw new Error("CHECKOUT_NOT_CREATED");
      }

      launchAttempted = true;

      const launched = await paymentRequest({
        action: "launch",
        requestId: checkout.requestId
      });

      const ready =
        launched.checkout as Checkout;

      if (
        !ready.paymentLaunchAllowed ||
        !ready.obfuscatedAccountId ||
        !ready.obfuscatedProfileId
      ) {
        throw new Error("CHECKOUT_NOT_READY");
      }

      const result = await android.purchase({
        requestId: ready.requestId,
        productId: ready.productId,
        basePlanId: ready.basePlanId,
        obfuscatedAccountId:
          ready.obfuscatedAccountId,
        obfuscatedProfileId:
          ready.obfuscatedProfileId
      });

      const verified = await paymentRequest({
        action: "verify",
        requestId: ready.requestId,
        purchaseToken: result.purchaseToken
      });

      if (
        verified.fulfillment?.status !== "completed"
      ) {
        throw new Error("PAYMENT_NOT_COMPLETED");
      }

      setSuccess(true);

      setMessage(
        plan === "single"
          ? "Анализът е активиран. Ще го намерите в Моите анализи."
          : "Абонаментът е активиран успешно."
      );

      try {
        await onRefresh();
      } catch {
        setMessage(
          "Покупката е активирана. Обновете профила, за да видите достъпа."
        );
      }

    } catch (error) {

      const reason =
        error instanceof Error
          ? error.message
          : "";

      if (reason === "GOOGLE_PLAY_DISABLED") {

        setMessage(
          "Плащанията през Google Play все още не са активирани."
        );

      } else {

        if (launchAttempted) {
          setUncertain(true);
        }

        setMessage(
          "Покупката не е потвърдена. Ако вече сте платили, не плащайте повторно."
        );
      }

    } finally {

      purchaseLock.current = false;
      setBusy(null);

    }
  }

  if (unlimited) {
    return (
      <div className="rounded-2xl border border-[#cde5eb] bg-white p-4">
        <h2 className="flex items-center gap-2 font-semibold text-[#177f98]">
          <CheckCircle2 size={20} />
          SONDI EXPERT е активен
        </h2>
        <p className="mt-2 text-sm text-[#527682]">
          Имате неограничен достъп до анализите и Луна.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-[#cde5eb] bg-white p-4">

      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <ShieldCheck size={22} color="#177f98" />
        SONDI EXPERT
      </h2>

      <p className="text-sm text-[#648894]">
        Изберете подходящия за вас достъп
      </p>

      {plans.map(plan => {

        const price =
          GOOGLE_PLAY_PRODUCTS[plan.id]
            .referenceAmountCents / 100;

        return (
          <div
            key={plan.id}
            className={`space-y-3 rounded-xl border p-3 ${
              plan.id === "yearly"
                ? "border-[#177f98]"
                : "border-[#cde5eb]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">

              <div>
                <h3 className="font-semibold">
                  {plan.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#648894]">
                  {plan.description}
                </p>
              </div>

              <span className="shrink-0 text-2xl font-bold text-[#177f98]">
                {price} €
              </span>

            </div>

            {plan.id === "yearly" && (
              <p className="text-xs font-medium text-[#177f98]">
                Спестявате 25 € спрямо 12 месечни абонамента при посочените цени.
              </p>
            )}

            {plan.id === "single" && point && (
              <div className="flex items-center gap-1 text-xs text-[#648894]">
                <MapPin size={14} />
                {point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}
              </div>
            )}

            <button
              type="button"
              disabled={busy !== null || uncertain}
              onClick={() => void purchase(plan.id)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#177f98] px-3 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === plan.id && (
                <Loader2 size={18} className="animate-spin" />
              )}

              {plan.id === "single" && !point
                ? "Изберете точка от картата"
                : plan.button}
            </button>
          </div>
        );
      })}

      {message && (
        <div
          role="status"
          className={`rounded-xl p-3 text-sm ${
            success
              ? "bg-green-50 text-green-800"
              : "bg-[#e5f5f8] text-[#177f98]"
          }`}
        >
          {message}
        </div>
      )}

      <p className="flex items-center justify-center gap-1 text-xs text-[#648894]">
        <LockKeyhole size={13} />
        Плащане чрез Google Play
      </p>

      <p className="text-center text-[11px] text-[#648894]">
        Посочените цени са ориентировъчни.
        Окончателната цена се показва в Google Play.
      </p>

    </section>
  );
}