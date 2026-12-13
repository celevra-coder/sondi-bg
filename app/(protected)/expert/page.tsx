import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/expert" },

  title:
    "SONDI EXPERT | \u0420\u0430\u0437\u0448\u0438\u0440\u0435\u043d \u0430\u043d\u0430\u043b\u0438\u0437 \u0437\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438",
  description:
    "SONDI EXPERT \u0435 \u0440\u0430\u0437\u0448\u0438\u0440\u0435\u043d\u0438\u044f\u0442 \u0430\u043d\u0430\u043b\u0438\u0442\u0438\u0447\u0435\u043d \u0441\u043b\u043e\u0439 \u043d\u0430 SONDI.BG \u0437\u0430 \u043f\u043e\u0434\u0440\u043e\u0431\u043d\u0430 \u043e\u0446\u0435\u043d\u043a\u0430 \u043d\u0430 \u043a\u043e\u043d\u043a\u0440\u0435\u0442\u043d\u043e \u043c\u044f\u0441\u0442\u043e.",
}, "/expert");

const included = [
  "\u0413\u0435\u043e\u043b\u043e\u0433\u0438\u044f \u0438 \u043b\u0438\u0442\u043e\u043b\u043e\u0433\u0438\u044f",
  "\u041f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430",
  "\u041a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u0435\u043d \u0440\u0435\u0441\u0443\u0440\u0441 \u0438 \u043d\u0430\u0442\u043e\u0432\u0430\u0440\u0432\u0430\u043d\u0435",
  "\u0425\u0438\u043c\u0438\u0447\u043d\u043e \u0441\u044a\u0441\u0442\u043e\u044f\u043d\u0438\u0435 \u0438 \u0440\u0438\u0441\u043a",
  "\u041c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433 \u0438 \u043f\u0440\u043e\u0431\u043b\u0435\u043c\u043d\u0438 \u043f\u043e\u043a\u0430\u0437\u0430\u0442\u0435\u043b\u0438",
  "\u0420\u0430\u0437\u043b\u043e\u043c\u043d\u0438 \u0441\u0442\u0440\u0443\u043a\u0442\u0443\u0440\u0438",
  "\u0411\u043b\u0438\u0437\u043a\u0438 \u0441\u043e\u043d\u0434\u0430\u0436\u0438 \u0438 \u0432\u043e\u0434\u043e\u0432\u0437\u0435\u043c\u043d\u0438 \u0441\u044a\u043e\u0440\u044a\u0436\u0435\u043d\u0438\u044f",
  "\u0421\u043e\u043d\u0434\u0430\u0436\u043d\u0430 \u043f\u0435\u0440\u0441\u043f\u0435\u043a\u0442\u0438\u0432\u0430 \u0438 \u043e\u0431\u043e\u0431\u0449\u0435\u043d\u043e \u0437\u0430\u043a\u043b\u044e\u0447\u0435\u043d\u0438\u0435",
];

export default function ExpertPage() {
  return (
    <main className="min-h-screen bg-[#f8fbfc] text-[#153943]">
      <section className="border-b border-[#d7e9ed] bg-[#e5f5f8]">
        <div className="mx-auto max-w-[1180px] px-7 py-24 lg:px-10">
          <div className="max-w-4xl">
            <div className="text-xs font-semibold uppercase tracking-[0.28em] text-[#438594]">
              SONDI EXPERT
            </div>

            <h1 className="mt-6 text-5xl font-semibold leading-[1.03] tracking-[-0.05em] md:text-6xl">
              Подробен анализ
              <br />
              за конкретно място.
            </h1>

            <p className="mt-7 max-w-3xl text-lg leading-8 text-[#5f7b82]">
              SONDI EXPERT е разширеният аналитичен слой на SONDI.BG за
              потребители и специалисти, които имат нужда от по-пълна оценка на
              конкретна точка. Анализът събира и съпоставя различни видове
              официални, научни и пространствени данни в една обща картина.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1180px] gap-12 px-7 py-20 lg:grid-cols-[.8fr_1.2fr] lg:px-10">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#5b949f]">
            КАКВО Е SONDI EXPERT
          </div>

          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] md:text-4xl">
            От отделни източници към единен анализ.
          </h2>
        </div>

        <p className="text-lg leading-9 text-[#627d84]">
          Вместо отделно разглеждане на карти, регистри, мониторингови данни и
          геоложка информация, SONDI EXPERT ги свързва пространствено с избраната
          точка. Така може да се види не само какви данни съществуват, а и как те
          се отнасят към конкретното място.
        </p>
      </section>

      <section className="border-y border-[#dbeaed] bg-white">
        <div className="mx-auto max-w-[1180px] px-7 py-20 lg:px-10">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#5b949f]">
              КАКВО ВКЛЮЧВА АНАЛИЗЪТ
            </div>

            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] md:text-4xl">
              Основните фактори за оценка на конкретна точка.
            </h2>
          </div>

          <div className="mt-10 grid gap-px overflow-hidden border border-[#dce9ec] bg-[#dce9ec] md:grid-cols-2">
            {included.map((item, index) => (
              <div key={item} className="bg-white p-7 md:p-8">
                <div className="text-xs font-semibold tracking-[0.18em] text-[#67a4b1]">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div className="mt-3 text-lg font-semibold">{item}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1180px] gap-12 px-7 py-20 lg:grid-cols-[.8fr_1.2fr] lg:px-10">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#5b949f]">
            КАК РАБОТИ
          </div>

          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] md:text-4xl">
            Анализът започва от координатата.
          </h2>
        </div>

        <div className="space-y-5 text-lg leading-9 text-[#627d84]">
          <p>
            След избор на конкретна точка системата определя приложимите
            пространствени обекти и свързаните с тях данни. Различните източници
            се разглеждат според техния мащаб, предназначение и пространствена
            връзка с мястото.
          </p>

          <p>
            Официалните факти се отделят от аналитичните оценки и препоръки, за
            да е ясно кое идва директно от източника и кое представлява
            интерпретация на събраната информация.
          </p>
        </div>
      </section>

      <section className="bg-[#153d47] text-white">
        <div className="mx-auto grid max-w-[1180px] gap-12 px-7 py-20 lg:grid-cols-[.8fr_1.2fr] lg:px-10">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#88c5d1]">
              ЗАЩО УСЛУГАТА Е ПЛАТЕНА
            </div>

            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.035em] md:text-4xl">
              Публичните данни остават публични.
            </h2>
          </div>

          <div className="space-y-5 text-lg leading-9 text-white/70">
            <p>
              Достъпът до официалните източници, използвани от SONDI.BG, остава
              публичен. Цената на SONDI EXPERT не е за самите данни, а за тяхното
              събиране, структуриране, пространствено свързване, автоматизирана
              обработка и представяне в единен анализ за конкретно място.
            </p>

            <p>
              Тя подпомага и поддръжката на инфраструктурата, актуализирането на
              базите данни и развитието на платформата. Стремим се цената да
              остане минимална и достъпна, като покрива необходимите технически
              и оперативни разходи за предоставянето на услугата.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-7 py-20 lg:px-10">
        <div className="rounded-[28px] border border-[#d7e8eb] bg-[#eef8fa] p-8 md:p-12">
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#4d8e9b]">
            КАКВО НЕ ПРЕДСТАВЛЯВА АНАЛИЗЪТ
          </div>

          <h2 className="mt-4 max-w-4xl text-3xl font-semibold tracking-[-0.035em]">
            По-добра основа за решение, а не гаранция за резултат.
          </h2>

          <p className="mt-5 max-w-4xl leading-8 text-[#637d84]">
            SONDI EXPERT не може да гарантира наличие на вода, точна дълбочина,
            конкретен дебит или химичен състав на бъдещ сондаж. Анализът намалява
            неизвестното чрез съпоставяне на наличните данни, но реалните условия
            се потвърждават чрез проучване на място, сондиране и измервания.
          </p>
        </div>
      </section>

      <section className="border-t border-[#d9e9ec] bg-white">
        <div className="mx-auto max-w-[1180px] px-7 py-14 text-center lg:px-10">
          <p className="text-base leading-7 text-[#657f86]">
            SONDI EXPERT анализ се създава след избор на конкретна точка от картата.
          </p>
        </div>
      </section>
    </main>
  );
}