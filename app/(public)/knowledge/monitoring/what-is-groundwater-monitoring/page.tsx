import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
import Link from "next/link";

export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/monitoring/what-is-groundwater-monitoring" },

  title: "Какво е мониторинг на подземните води?",
  description:
    "Разбираемо обяснение какво представлява мониторингът на подземните води, какви данни се събират и как да се четат тези данни в анализите на SONDI.BG.",
}, "/knowledge/monitoring/what-is-groundwater-monitoring");

export default function GroundwaterMonitoringKnowledgePage() {
  return (
    <main className="min-h-screen bg-white">
        <KnowledgeArticleJsonLd
          title={metadata.title}
          description={metadata.description}
          path={metadata.alternates.canonical}
          sectionName="Мониторинг"
          sectionPath="/knowledge/monitoring"
        />
      <section className="bg-[#eaf6f8]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5f929d]">
            ЗНАНИЯ · МОНИТОРИНГ
          </div>

          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.04em] text-[#173f48] sm:text-5xl">
            Какво е мониторинг на подземните води
          </h1>

          <p className="mt-5 max-w-3xl text-base leading-8 text-[#58747c]">
            Мониторингът е системно наблюдение на подземните води чрез определени
            пунктове и измервания. Той показва как се променят водните нива,
            количеството и химичният състав на водата във времето и е една от
            основите за официалната оценка на подземните водни тела.
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Защо изобщо се прави мониторинг
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Подземните води не могат да се наблюдават директно по начина, по който
            се виждат река или язовир. Затова се използва мрежа от сондажи,
            кладенци, извори и други наблюдателни точки, в които периодично се
            измерват различни характеристики. Така се проследява дали водните
            нива се понижават или възстановяват, дали химичният състав се
            променя и дали се появяват признаци за замърсяване или прекомерно
            водовземане.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво се наблюдава
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Мониторингът обикновено се разделя на две основни направления.
            Количественият мониторинг проследява водните нива, изменението на
            запасите и общото състояние на ресурса. Химичният мониторинг следи
            състава на водата и показатели като нитрати, сулфати, електропроводимост,
            метали и други вещества според конкретното подземно водно тяло и
            програмата за наблюдение.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво е мониторингов пункт
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Мониторинговият пункт е конкретно място, от което се събират
            официални измервания. Това може да бъде наблюдателен сондаж,
            водовземно съоръжение, кладенец или друг подходящ обект. Всеки пункт
            е свързан с определено подземно водно тяло и представлява извадка от
            състоянието му на конкретно място, а не измерване за всяка точка от
            цялата му площ.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Защо един пункт не описва автоматично конкретния имот
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Един мониторингов пункт може да се намира на километри от избраната
            координата и да наблюдава различна дълбочина или различен водоносен
            хоризонт. Затова стойност, измерена в този пункт, не трябва директно
            да се приема като стойност за бъдещ сондаж в конкретен имот.
            Мониторингът дава регионален контекст и показва състоянието на
            водното тяло, но не замества локално измерване или лабораторна проба
            от самия сондаж.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Защо са важни измерванията във времето
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Еднократно измерване показва състоянието само в конкретен момент.
            Истинската стойност на мониторинга идва от повторяемите наблюдения.
            Когато един показател се следи в продължение на години, може да се
            установи тенденция — например постепенно понижаване на водните нива
            или устойчиво покачване на концентрацията на дадено вещество.
            Именно тези промени са особено важни при оценката на риска.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво означават мониторинговите данни в PRO анализа
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            В SONDI.BG мониторинговите данни се свързват с подземното водно тяло,
            в което попада избраната точка. Анализът може да показва броя на
            химичните и количествените мониторингови пунктове, установени
            превишения, проблемни показатели, наличие на възходяща тенденция и
            информация за пунктове, свързани с питейни води. Когато точката
            попада в повече от едно подземно водно тяло, данните се разглеждат
            поотделно за всяко от тях.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Как правилно да използваш тази информация
          </h2>

          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Мониторингът трябва да се използва като част от по-широка оценка.
            Той показва какво е известно за подземното водно тяло и как се
            развива състоянието му във времето. За оценка на конкретно място
            тази информация се комбинира с геологията, водоносните хоризонти,
            водовземането, наличните сондажи, качеството на водата и други
            локални данни. Така мониторинговият резултат получава правилния
            контекст и не се превръща в прекалено общо заключение.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Свързани теми
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-6 text-[#637f87]">
            Продължете с теми, които допълват интерпретацията на мониторинговите данни за подземните води.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <Link
              href="/knowledge/monitoring/monitoring-point"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Какво е мониторингов пункт →
            </Link>
            <Link
              href="/knowledge/monitoring/chemical-monitoring"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Химичен мониторинг на подземните води →
            </Link>
            <Link
              href="/knowledge/monitoring/quantitative-monitoring"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Количествен мониторинг на подземните води →
            </Link>
          </div>
        </section>
        <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-[#dce8eb] pt-8">
          <Link
            href="/knowledge/monitoring"
            className="rounded-full border border-[#bfdde3] px-5 py-3 text-sm font-semibold text-[#177f98]"
          >
            ← Към Мониторинг
          </Link>

          <Link
            href="/map"
            className="rounded-full bg-[#173f48] px-5 py-3 text-sm font-semibold text-white"
          >
            Към картата →
          </Link>
        </div>

        <div className="mt-8 rounded-[22px] border border-[#d9e7e9] bg-[#f7fbfc] px-6 py-5 text-sm leading-6 text-[#637f87]">
          <strong className="text-[#173f48]">Източници и методична основа:</strong>{" "}
          официални програми и данни за мониторинг на подземните води,
          басейнови планове за управление на водите и утвърдени принципи за
          оценка на количественото и химичното състояние на подземните водни тела.
        </div>
      </article>
    </main>
  );
}