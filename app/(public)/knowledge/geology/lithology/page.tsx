import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/geology/lithology" },

  title: "Какво е литология и защо е важна за подземните води",
  description: "Литологията описва от какви скали и седименти е изграден теренът, каква е тяхната структура и как тези свойства влияят върху движението и натрупването на подземната.",
}, "/knowledge/geology/lithology");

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
            {'ЛИТОЛОГИЯ'}
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.035em] text-[#103e49] sm:text-5xl">
            {'Какво е литология и защо е важна за подземните води'}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-[#637f87]">
            {'Литологията описва от какви скали и седименти е изграден теренът, каква е тяхната структура и как тези свойства влияят върху движението и натрупването на подземната вода.'}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Какво всъщност означава литология'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'Когато геологът описва литологията, той не посочва само името на скалата. Важни са също размерът на зърната, степента на спояване, наличието на пукнатини, изветрянето, примесите и редуването на различни пластове.'}
            </p>
            <p>
              {'Точно тези особености определят дали водата може да прониква в даден материал, да се задържа в него и да се движи към извор или сондаж.'}
            </p>
          </div>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Пясък и чакъл — вода между зърната'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'Пясъците и чакълите обикновено имат много празни пространства между отделните зърна. Когато тези пространства са добре свързани, водата може сравнително лесно да се движи през материала.'}
            </p>
            <p>
              {'Затова речни тераси, алувиални наслаги и мощни чакълесто-пясъчни пластове често образуват продуктивни плитки водоносни хоризонти. Дебитът обаче зависи от дебелината на пласта, неговата непрекъснатост и връзката му със зоните на подхранване.'}
            </p>
          </div>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Глини и мергели — вода има, но се движи трудно'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'Глините могат да съдържат значително количество вода в много дребните си пори, но тази вода се движи бавно. Поради това глинестите пластове често действат като слабопропускливи граници или водоупори.'}
            </p>
            <p>
              {'На практика глинест слой може да задържа вода над себе си или да отделя два водоносни хоризонта. При сондиране това е важно, защото преминаването през такъв слой може да означава навлизане в друга хидрогеоложка система с различно налягане и качество на водата.'}
            </p>
          </div>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Варовик и карбонатни скали — пукнатини и карст'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'Плътният варовик сам по себе си може да пропуска малко вода, но когато е напукан или карстифициран, поведението му се променя напълно. Разширени пукнатини, канали и кухини могат да отвеждат значителни количества подземна вода.'}
            </p>
            <p>
              {'Това прави карбонатните терени потенциално много водоносни, но и силно нееднородни. Два сондажа на сравнително малко разстояние могат да попаднат в различно развити пукнатинни или карстови зони и да имат съвсем различен резултат.'}
            </p>
          </div>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Гранити, гнайси и други твърди скали'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'В масивни магмени и метаморфни скали първичната порьозност обикновено е ниска. Водата се свързва главно с изветрели участъци, пукнатини и разломни зони.'}
            </p>
            <p>
              {'Затова при такива терени самото наличие на гранит или гнайс не е достатъчно, за да се оцени една точка. По-важно е дали скалата е здрава и плътна или е силно напукана, раздробена и хидравлично свързана с зона на подхранване.'}
            </p>
          </div>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Защо контактите между различни скали са интересни'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'Границата между два различни литоложки материала често е по-важна от самите материали поотделно. Например пропусклив пясъчник върху по-плътен глинест слой може да създаде условия за натрупване и странично движение на вода.'}
            </p>
            <p>
              {'Контактите могат да бъдат допълнително нарушени от разломи или пукнатини. Тогава се получава комбинация от различна пропускливост и структурна проводимост, която заслужава специално внимание при оценка за сондаж.'}
            </p>
          </div>
        </section>

        <section className="border-t border-[#dce8eb] py-8">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Практическо значение за сондажите'}
          </h2>
          <div className="mt-4 max-w-4xl space-y-4 text-base leading-8 text-[#58747c]">
            <p>
              {'Литологията дава първата реална представа какъв тип водоносна среда може да се очаква — пореста, пукнатинна, карстова или комбинация между тях. Тя помага да се разбере къде е логично водата да се натрупва и как вероятно ще достига до сондажа.'}
            </p>
            <p>
              {'При практическа оценка литологията не се използва самостоятелно. Тя се съпоставя с геоложките контакти, разломите, релефа, водните тела, данните за съществуващи сондажи и локалното геофизично проучване. Именно съвпадението на няколко независими признака прави дадена зона по-перспективна.'}
            </p>
          </div>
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
              href="/knowledge/geology/rock-types-water-bearing"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Кои видове скали могат да бъдат водоносни →
            </Link>
            <Link
              href="/knowledge/geology/porosity-permeability"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Порьозност и пропускливост →
            </Link>
            <Link
              href="/knowledge/geology/faults-fractures-groundwater"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Разломи, пукнатини и подземни води →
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
