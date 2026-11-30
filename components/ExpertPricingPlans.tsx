"use client";

export type ExpertPricingPlan =
  | "single"
  | "monthly"
  | "yearly";

type PricingPlan = {
  key: ExpertPricingPlan;
  title: string;
  price: string;
  period: string;
  features: string[];
  action: string;
  featured?: boolean;
};

const PLANS: PricingPlan[] = [
  {
    key: "single",
    title: "Еднократен анализ",
    price: "2 €",
    period: "За една избрана точка",
    features: [
      "Пълен SONDI EXPERT анализ",
      "Дълбочинна структура",
      "Доклад за сондажиста",
      "PDF доклад",
      "Запазен анализ в профила",
    ],
    action: "Купи анализ",
  },
  {
    key: "monthly",
    title: "Месечен абонамент",
    price: "5 €",
    period: "На месец",
    features: [
      "Неограничени анализи",
      "Дълбочинна структура",
      "Доклади за сондажиста",
      "PDF доклади",
      "Всички EXPERT функции",
    ],
    action: "Абонирай се",
  },
  {
    key: "yearly",
    title: "Годишен абонамент",
    price: "35 €",
    period: "На година",
    features: [
      "Неограничени анализи",
      "Дълбочинна структура",
      "Доклади за сондажиста",
      "PDF доклади",
      "Спестявате 25 € годишно",
    ],
    action: "Абонирай се",
    featured: true,
  },
];

type Props = {
  onSelect: (
    plan: ExpertPricingPlan
  ) => void | Promise<void>;

  busyPlan?: ExpertPricingPlan | null;

  disabled?: boolean;

  includeSingle?: boolean;
};

export default function ExpertPricingPlans({
  onSelect,
  busyPlan = null,
  disabled = false,
  includeSingle = true,
}: Props) {

  const plans = PLANS.filter(
    plan =>
      includeSingle ||
      plan.key !== "single"
  );

  const busy = busyPlan !== null;

  return (
    <section
      className="mt-6"
      aria-label="SONDI EXPERT ценови планове"
      aria-busy={busy}
    >

      <div
        className={
          "grid gap-4 " +
          (
            includeSingle
              ? "md:grid-cols-3"
              : "sm:grid-cols-2"
          )
        }
      >

        {plans.map(plan => (

          <article
            key={plan.key}
            className={
              "flex h-full flex-col rounded-[24px] bg-white p-5 shadow-sm " +
              (
                plan.featured
                  ? "border-2 border-[#24989d]"
                  : "border border-[#d9e7e9]"
              )
            }
          >

            <div className="text-sm font-bold text-[#173f48]">
              {plan.title}
            </div>

            <div className="mt-3 text-4xl font-extrabold tracking-tight text-[#173f48]">
              {plan.price}
            </div>

            <div className="mt-1 text-xs font-medium text-[#71878d]">
              {plan.period}
            </div>

            <div className="my-5 border-t border-[#e1ecee]" />

            <ul className="flex-1 space-y-3">

              {plan.features.map(feature => (

                <li
                  key={feature}
                  className="flex items-start gap-2 text-sm leading-5 text-[#365c65]"
                >
                  <span
                    aria-hidden="true"
                    className="font-bold text-[#16825c]"
                  >
                    {"\u2713"}
                  </span>

                  <span>{feature}</span>

                </li>

              ))}

            </ul>

            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => {
                if (!disabled && !busy) {
                  void onSelect(plan.key);
                }
              }}
              className={
                "mt-6 w-full rounded-xl px-4 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 " +
                (
                  plan.featured
                    ? "bg-[#177f83] hover:bg-[#11686b]"
                    : "bg-[#173f48] hover:bg-[#102f36]"
                )
              }
            >

              {busyPlan === plan.key
                ? "Отваряне на плащането..."
                : plan.action}

            </button>

          </article>

        ))}

      </div>

      <div className="mt-5 space-y-2 text-center text-xs leading-5 text-[#71878d]">

        <p>
          Сигурно плащане чрез Stripe.
        </p>

        <p>
          Преди покупка се запознайте с{" "}
          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            Общите условия
          </a>
          {" "}и{" "}
          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline"
          >
            Политиката за поверителност
          </a>.
        </p>

        <p>
          Месечният и годишният абонамент се
          подновяват автоматично до прекратяване.
          При прекратяване достъпът остава активен
          до края на платения период.
        </p>

        {includeSingle && (
          <p>
            Еднократният анализ не включва
            автоматично подновяване.
          </p>
        )}

      </div>

    </section>
  );
}