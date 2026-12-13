import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/geology/aquifer-aquitard" },

  title: "Водоносен хоризонт, водоупор и водоносен комплекс",
  description: "Под земята водата не е разпределена равномерно. Тя се съхранява и движи в различни геоложки слоеве и структури, които могат да бъдат добре пропускливи, слабо.",
}, "/knowledge/geology/aquifer-aquitard");

import Link from "next/link";

export default function ArticlePage() {
  return (
    <main className="min-h-screen bg-white">
        <KnowledgeArticleJsonLd
          title={metadata.title}
          description={metadata.description}
          path={metadata.alternates.canonical}
          sectionName="Геология"
          sectionPath="/knowledge/geology"
        />
      <section className="border-b border-[#dce8eb] bg-[#eaf6f8]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:px-8 lg:px-12">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-[#5b8d97]">
            {'ХИДРОГЕОЛОГИЯ'}
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.035em] text-[#103e49] sm:text-5xl">
            {'Водоносен хоризонт, водоупор и водоносен комплекс'}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-[#637f87]">
            {'Под земята водата не е разпределена равномерно. Тя се съхранява и движи в различни геоложки слоеве и структури, които могат да бъдат добре пропускливи, слабо пропускливи или практически водонепропускливи.'}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Какво е водоносен хоризонт'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Водоносният хоризонт е геоложка единица, която може едновременно да съхранява и да предава подземна вода в количество, което има практическо значение. Това може да бъде пласт от пясък и чакъл, порест пясъчник, карстифициран варовик или силно напукана твърда скала. Важното е водата не просто да присъства, а да може да се движи през средата и да постъпва към сондаж или извор.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Свободни подземни води'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'При свободния водоносен хоризонт горната граница на наситената зона е водното ниво. Над него порите могат да съдържат въздух и частично вода, а под него са наситени. Такива води са често срещани в речни тераси, алувиални наслаги и плитки седиментни басейни. Нивото им може сравнително бързо да реагира на валежи, засушаване, близки реки и водочерпене.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Какво е водоупор или слабопропусклив слой'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Глини, мергели и някои плътни скали могат да пропускат вода много бавно. Те често играят ролята на водоупор или слабопропусклива граница и разделят два водоносни хоризонта. В природата абсолютните водоупори са редки — по-често става дума за слоеве, през които движението на вода е толкова бавно, че в практически мащаб се държат като ограничител.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Напорни водоносни хоризонти'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Когато пропусклив водоносен пласт е ограничен отгоре и отдолу от по-слабо пропускливи слоеве, водата в него може да бъде под налягане. При пробиване на такъв хоризонт водното ниво в сондажа може да се издигне значително над дълбочината, на която е пресечен самият водоносен пласт. Ако налягането е достатъчно голямо, водата може дори да достигне или да премине над земната повърхност.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Какво е водоносен комплекс'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'В реалните геоложки условия често няма един идеално еднороден водоносен пласт. Може да има редуване на пясъци, чакъли, глини, пясъчници и други материали, свързани помежду си в обща система. Такава група от различни, но хидравлично свързани слоеве може да се разглежда като водоносен комплекс. В един сондаж могат да бъдат пресечени няколко отделни водоносни интервала на различни дълбочини.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Защо два близки сондажа могат да дадат различен резултат'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Дебелината и съставът на водоносните пластове могат да се променят на сравнително малко разстояние. Един чакълест слой може постепенно да премине в глина, пукнатинна зона може да изчезне, а разлом да размести пластовете във височина. Затова два близки сондажа не е задължително да пресекат еднакви водоносни условия, дори когато са в една и съща обща геоложка среда.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Практическо значение при сондаж'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'При оценка на място за сондаж е важно да се разбере не само дали районът попада върху водоносен хоризонт, а какъв е неговият тип, дебелина, дълбочина и връзка с околните геоложки слоеве. Водоупорите могат да задържат вода над себе си, да разделят различни водоносни системи или да създават напорни условия. Затова интерпретацията на водоносните хоризонти винаги трябва да се съчетава с литологията, стратиграфията, разломите и наличните данни от близки сондажи.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            Свързани теми
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-6 text-[#637f87]">
            Продължете с теми, които допълват геоложката и хидрогеоложката оценка на конкретно място.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <Link
              href="/knowledge/geology/porosity-permeability"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Порьозност и пропускливост →
            </Link>
            <Link
              href="/knowledge/geology/stratigraphy-geological-age"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Стратиграфия и геоложка възраст →
            </Link>
            <Link
              href="/knowledge/geology/geology-drilling-assessment"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Как геологията се използва при оценка за сондаж →
            </Link>
          </div>
        </section>
        <div className="mt-10 flex flex-wrap gap-4 border-t border-[#dce8eb] pt-8">
          <Link href="/knowledge/geology" className="rounded-full border border-[#bfdde3] px-5 py-3 text-sm font-semibold text-[#177f98]">
            {'← Към Геология'}
          </Link>
          <Link href="/map" className="rounded-full bg-[#173f48] px-5 py-3 text-sm font-semibold text-white">
            {'Към картата →'}
          </Link>
        </div>

        <div className="mt-10 rounded-[22px] border border-[#dbe8ea] bg-[#f7fbfc] p-6 text-sm leading-7 text-[#617b82]">
          <strong className="text-[#173f48]">
            {'Източници и методична основа: '}
          </strong>
          {'геоложки и хидрогеоложки карти на България, официални данни за подземните водни тела и утвърдени принципи на геоложката и хидрогеоложката интерпретация.'}
        </div>
      </article>
    </main>
  );
}