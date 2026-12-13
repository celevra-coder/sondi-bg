import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
import Link from "next/link";

export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/practice/property-conclusions" },

  title: "Какво може да се заключи за конкретен имот",
  description:
    "Кратко обяснение кои изводи могат да се направят за конкретен имот от наличните официални и пространствени данни.",
}, "/knowledge/practice/property-conclusions");

export default function PropertyConclusionsKnowledgePage() {
  return (
    <main className="min-h-screen bg-white">
        <KnowledgeArticleJsonLd
          title={metadata.title}
          description={metadata.description}
          path={metadata.alternates.canonical}
          sectionName="Практика и регулации"
          sectionPath="/knowledge/practice"
        />
      <section className="bg-[#eaf6f8]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#5f929d]">
            ЗНАНИЯ · ПРАКТИКА И РЕГУЛАЦИИ
          </div>

          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.04em] text-[#173f48] sm:text-5xl">
            Какво може да се заключи за конкретен имот
          </h1>

          <p className="mt-5 max-w-3xl text-base leading-8 text-[#58747c]">
            Данните за района могат да дадат много полезен контекст, но не
            всичко, което е известно за едно подземно водно тяло, важи
            директно за всяка отделна точка в него.
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво може да се определи по местоположение
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Може да се установи към кое подземно водно тяло принадлежи точката,
            какъв е общият геоложки контекст и какви официални данни са налични
            за района.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво показват близките обекти
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Близки сондажи, извори и мониторингови пунктове могат да дадат
            полезен ориентир за местните условия, но не доказват, че същите
            условия се повтарят в имота.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво показва ресурсът на водното тяло
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Ресурсните показатели показват общото натоварване и състояние на
            водното тяло. Те не са прогноза за дебита на бъдещ сондаж в
            конкретния имот.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво показва геологията
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Геоложките и хидрогеоложките данни показват каква водоносна среда
            е възможна и кои структури могат да бъдат важни. Реалните условия
            на конкретната точка обаче се уточняват с локално проучване.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво показват защитените зони
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Ако има пространствени данни за защитени зони, може да се провери
            дали избраната точка попада в тях. При такова попадане е нужна
            допълнителна проверка на приложимия режим.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Какво не може да се твърди само от картата
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Само по регионални и пространствени данни не може да се гарантира
            наличие на вода, точна дълбочина, дебит или качество в конкретната
            точка.
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Как се стига до практическо решение
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            Най-добрата оценка идва от съчетаване на официалните данни с
            геологията, близките обекти и локално проучване на самия терен.
          </p>
        </section>

        <section className="mt-6 border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Как да се различи факт от интерпретация?
          </h2>

          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              При оценка на конкретен имот е важно да се разделят официално
              публикуваните данни от изводите, които се правят чрез тяхното
              пространствено съпоставяне. Например границата на подземно водно
              тяло, мониторингов пункт или защитена зона е факт от съответния
              източник, докато оценката как тези данни влияят върху конкретната
              точка е интерпретация.
            </p>

            <p>
              Същото важи и за близките сондажи. Те могат да покажат реално
              достигнати дълбочини, водни нива или геоложки материали в района,
              но не доказват автоматично същите условия в съседен имот.
            </p>

            <p>
              Най-надеждният подход е да се търси съвпадение между няколко
              независими вида информация: геология, водни тела, близки обекти,
              релеф, мониторинг и при необходимост локално теренно проучване.
            </p>

            <p>
              Полезно продължение са статиите{" "}
              <Link
                href="/knowledge/groundwater/map-limitations"
                className="font-semibold text-[#177f98]"
              >
                какво не може да се определи само от картата
              </Link>
              {" "}и{" "}
              <Link
                href="/knowledge/practice/official-check"
                className="font-semibold text-[#177f98]"
              >
                как се прави проверка по официални данни
              </Link>.
            </p>
          </div>
        </section>

        <section className="mt-6 border-t border-[#dce8eb] py-8">
          <h2 className="text-xl font-bold text-[#173f48]">
            Източници и допълнително четене
          </h2>

          <ul className="mt-4 max-w-4xl space-y-2 text-sm leading-6 text-[#58747c]">
            <li>
              <a
                href="https://water.europa.eu/freshwater/europe-freshwater/water-framework-directive/characterisation-of-water-bodies"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#177f98] underline"
              >
                WISE Freshwater — Characterisation of water bodies
              </a>
            </li>
            <li>
              <a
                href="https://environment.ec.europa.eu/topics/water/groundwater_en"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#177f98] underline"
              >
                European Commission — Groundwater
              </a>
            </li>
          </ul>
        </section>
        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Свързани теми
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-6 text-[#637f87]">
            Продължете с практическите проверки, които са важни преди решение за сондаж или водовземане.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <Link
              href="/knowledge/practice/before-drilling"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Какво да проверим преди сондаж →
            </Link>
            <Link
              href="/knowledge/practice/permits-and-registers"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Разрешителни и официални регистри →
            </Link>
            <Link
              href="/knowledge/practice/protection-zones"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Защитени и санитарно-охранителни зони →
            </Link>
          </div>
        </section>
        <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-[#dce8eb] pt-8">
          <Link
            href="/knowledge/practice"
            className="rounded-full border border-[#bfdde3] px-5 py-3 text-sm font-semibold text-[#177f98]"
          >
            ← Към Практика и регулации
          </Link>

          <Link
            href="/map"
            className="rounded-full bg-[#173f48] px-5 py-3 text-sm font-semibold text-white"
          >
            Към картата →
          </Link>
        </div>
      </article>
    </main>
  );
}