import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/geology/geology-drilling-assessment" },

  title: "Как геологията участва в оценката на място за сондаж",
  description: "Добрата оценка на една точка за сондаж не се основава на един единствен признак. Необходимо е да се съберат и сравнят геологията, литологията, водоносните среди.",
}, "/knowledge/geology/geology-drilling-assessment");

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
            {'ПРАКТИЧЕСКА ИНТЕРПРЕТАЦИЯ'}
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.035em] text-[#103e49] sm:text-5xl">
            {'Как геологията участва в оценката на място за сондаж'}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-[#637f87]">
            {'Добрата оценка на една точка за сондаж не се основава на един единствен признак. Необходимо е да се съберат и сравнят геологията, литологията, водоносните среди, разломите, релефът и наличните локални данни.'}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Първа стъпка: каква е регионалната геоложка среда'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Първо се определя в каква обща геоложка среда попада мястото. Един терен може да бъде изграден от речни наслаги, седиментни скали, карбонатни масиви, гранити, гнайси или сложна комбинация от няколко единици. Това дава начална представа какъв тип подземна вода може да се очаква — порова, пукнатинна, карстова или смесена.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Втора стъпка: литологията и водоносните свойства'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'След това се разглежда конкретният състав на скалите и седиментите. Пясъци и чакъли могат да имат добра порьозност и пропускливост, докато глините често ограничават движението на вода. При плътни скали като гранити и гнайси водоносността зависи много повече от напукването и изветрянето. Така една и съща геоложка единица може да има различна продуктивност в различни части на района.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Трета стъпка: водоносни хоризонти и водоупори'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Важно е да се прецени дали в дълбочина се очакват отделни водоносни пластове, слабопропускливи прослойки или по-сложен водоносен комплекс. Водоупорен слой може да задържа вода над себе си, да отделя два водоносни хоризонта или да създава напорни условия. За сондажа има значение не само дълбочината до първата вода, а и дебелината и продуктивността на цялата водоносна зона.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Четвърта стъпка: разломи, пукнатини и контакти'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Разломите и пукнатинните системи могат да създават вторична пропускливост и да концентрират движението на подземната вода, особено в плътни скали. Но разломът не е автоматична гаранция за вода. Трябва да се разгледат ширината на нарушената зона, пресичанията с други структури, контактите между различни скали и възможното запълване на пукнатините с глинести или минерални материали.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Пета стъпка: данни от близки сондажи и извори'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Съществуващите сондажи са един от най-полезните източници на локална информация. Когато има надеждни данни, те могат да покажат дълбочина на водните нива, пресечени пластове, дебит и използван водоносен хоризонт. Изворите също дават важни сведения за естествения дренаж на района. Тези данни обаче трябва да се сравняват с геоложката позиция, защото близки съоръжения могат да попадат в различни структурни или литоложки условия.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Шеста стъпка: релеф, реки и подхранване'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Релефът помага да се разбере откъде може да идва подхранването и накъде вероятно се движи подземната вода. Речни долини, тераси, подножия и понижени части на терена могат да бъдат свързани с натрупване или дрениране на подземни води. При пукнатинни и карстови системи обаче потокът може да следва дълбоки структури и да не съвпада напълно с повърхностния релеф.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Как се стига до реална оценка на конкретна точка'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Най-надеждната предварителна оценка се получава, когато отделните данни се разглеждат заедно, а не изолирано. Перспективна точка е тази, при която геоложката среда, водоносният тип, локалната структура и наличните наблюдения сочат в една и съща посока. Ако различните източници си противоречат, несигурността трябва да бъде отчетена. Именно затова професионалният анализ не дава заключение само по една карта или един разлом, а събира целия наличен геоложки и хидрогеоложки контекст за конкретното място.'}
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
              href="/knowledge/geology/reading-geological-map"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Как се чете геоложка карта →
            </Link>
            <Link
              href="/knowledge/geology/faults-fractures-groundwater"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Разломи, пукнатини и подземни води →
            </Link>
            <Link
              href="/knowledge/geology/aquifer-aquitard"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Водоносен хоризонт и водоупор →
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