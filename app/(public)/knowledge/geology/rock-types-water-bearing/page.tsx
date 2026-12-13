import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/geology/rock-types-water-bearing" },

  title: "Основни видове скали и тяхната водоносност",
  description: "Видът на скалата дава първа представа как може да се съхранява и движи подземната вода, но реалната водоносност зависи и от напукването, изветрянето, порьозността и.",
}, "/knowledge/geology/rock-types-water-bearing");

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
            {'СКАЛИ И ВОДА'}
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.035em] text-[#103e49] sm:text-5xl">
            {'Основни видове скали и тяхната водоносност'}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-[#637f87]">
            {'Видът на скалата дава първа представа как може да се съхранява и движи подземната вода, но реалната водоносност зависи и от напукването, изветрянето, порьозността и геоложката структура.'}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Трите основни групи скали'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'В геологията скалите обикновено се разделят на седиментни, магмени и метаморфни. Това разделение е важно и за подземните води, защото различните групи имат различна вътрешна структура. При някои скали водата се движи основно между отделните зърна, при други почти изцяло по пукнатини, а при трети решаваща роля имат карстови канали или изветрели зони.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Седиментни скали: от много добри до почти водоупорни'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Седиментните скали са много разнообразни. Пясъчниците и конгломератите могат да бъдат добри водоносни среди, когато между зърната има свързани пори и циментацията не е прекалено силна. Варовиците могат да бъдат изключително водоносни при развит карст и напукване. За разлика от тях мергелите и глинестите скали обикновено пропускат водата трудно и често отделят един водоносен хоризонт от друг.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Магмени скали: водата е главно в пукнатините'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Гранити, диорити, сиенити и други масивни магмени скали обикновено имат много ниска първична порьозност. Самата здрава скала може да пропуска почти никаква вода. Водоносността се появява там, където скалата е напукана, разломена или изветряла. Затова при сондиране в гранитен терен често е по-важно да се намери правилната пукнатинна или разломна зона, отколкото просто да се знае, че под терена има гранит.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Метаморфни скали и значението на структурата'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Гнайси, шисти, мрамори и други метаморфни скали също могат да имат много различно хидрогеоложко поведение. При гнайсите и кристалинните шисти водата обикновено е свързана с пукнатини и изветрели части. Мраморите, от друга страна, могат да развият карст и да образуват значителни водоносни системи. Посоката на разслояване, шистозност и пукнатини може да влияе на това накъде се движи водата.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Изветрялата зона често е по-важна от здравата скала'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'В горната част на скалния масив атмосферните процеси постепенно разрушават скалата. Така може да се образува по-рехава и по-пропусклива изветряла зона, в която се задържа вода. При някои терени именно контактът между изветрялата и по-здравата скала е интересен за сондаж, защото там водата може да се натрупва или да се движи по по-проницаеми пукнатини.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Еднаква скала не означава еднакъв дебит'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Два сондажа в един и същ вид скала могат да дадат много различен резултат. Единият може да пресече добре развита пукнатинна зона, а другият да попадне в плътен и слабо пропусклив блок. При седиментните скали също има разлики в зърнометрията, циментацията и дебелината на пластовете. Затова наименованието на скалата е само начална информация, а не готова прогноза за количество вода.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Практическо значение при избор на място за сондаж'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'При предварителна оценка за сондаж видът на скалата се разглежда заедно с литологията, разломите, пукнатините, релефа, близките водоносни тела и наличните данни от съседни сондажи. В порести седименти се търсят добре развити пропускливи пластове, в карбонатни скали — карстови и пукнатинни зони, а в кристалинни скали — разломени, напукани и изветрели участъци. Именно съчетанието на тези фактори дава по-надеждна оценка от простото заключение, че даден вид скала е „водоносен“ или „сух“.'}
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
              href="/knowledge/geology/lithology"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Какво е литология →
            </Link>
            <Link
              href="/knowledge/geology/porosity-permeability"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Порьозност и пропускливост →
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
