import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import KnowledgeArticleJsonLd from "@/components/KnowledgeArticleJsonLd";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/knowledge/geology/faults-fractures-groundwater" },

  title: "Разломи, пукнатини и движението на подземните води",
  description: "Разломите и пукнатините могат силно да влияят върху движението и натрупването на подземната вода. В зависимост от вида на скалите и строежа на самата зона те могат.",
}, "/knowledge/geology/faults-fractures-groundwater");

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
            {'СТРУКТУРНА ГЕОЛОГИЯ'}
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-bold tracking-[-0.035em] text-[#103e49] sm:text-5xl">
            {'Разломи, пукнатини и движението на подземните води'}
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-7 text-[#637f87]">
            {'Разломите и пукнатините могат силно да влияят върху движението и натрупването на подземната вода. В зависимост от вида на скалите и строежа на самата зона те могат да бъдат добър проводник, слабопропусклива бариера или комбинация от двете.'}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Какво представляват разломите и пукнатините'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Пукнатината е прекъсване в скалата, по което не е задължително да е настъпило значително разместване. Разломът е по-голяма структурна зона, по която отделни части на скалния масив са се разместили една спрямо друга. Около главната разломна повърхност често има множество по-малки пукнатини, раздробени скали и вторични структури, така че реалната разломна зона може да бъде много по-широка от една линия върху геоложката карта.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Разломът не означава автоматично наличие на вода'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Самото наличие на разлом не доказва, че конкретна точка ще даде продуктивен сондаж. Необходимо е по структурата да има отворени и свързани пукнатини, да съществува източник на подхранване и водата да може да достига до зоната. Стар разлом, запечатан от минерални или глинести материали, може да има съвсем различно хидрогеоложко поведение от млада и силно напукана структура.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Кога разломната зона може да бъде проводник на вода'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'В плътни скали като гранити, гнайси и други метаморфити първичната пропускливост обикновено е ниска. Ако разломът е раздробил и напукал скалата, той може да създаде мрежа от свързани пътища за движение на вода. В такива условия разломната зона може да има значително по-висока водоносност от ненарушения скален масив около нея.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Кога разломът може да действа като бариера'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Разместването по разлома може да раздроби скалата до много фин материал или пукнатините постепенно да бъдат запълнени с глина и вторични минерали. Тогава част от разломната зона може да стане слабо пропусклива и да ограничава движението на подземната вода. Разломът може също да постави водоносен пласт срещу водоупорен слой и по този начин да прекъсне хидравличната връзка между две части на системата.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Пресичане на разломи и различни пукнатинни системи'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Местата, където се пресичат две структурни направления, често заслужават специално внимание. Там скалният масив може да бъде по-силно нарушен и да съдържа по-гъста мрежа от пукнатини. Това може да увеличи вторичната пропускливост и да създаде по-добра хидравлична връзка. Подобно пресичане обаче не е гаранция за вода — резултатът отново зависи от литологията, дълбочината, запълването на пукнатините и подхранването.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Значение на контактите между различни скали'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'Особено интересна може да бъде зона, в която разлом пресича контакт между две различни скални среди. Например по-пропусклива напукана скала може да граничи със слабопропусклив материал, който ограничава движението на водата. Такива комбинации понякога насочват подземния поток към определени части на структурата и могат да обяснят появата на извори или локално по-висока водоносност.'}
          </p>
        </section>

        <section className="border-t border-[#dce8eb] py-8 first:border-t-0 first:pt-0">
          <h2 className="text-2xl font-bold text-[#173f48]">
            {'Практическо значение при избор на място за сондаж'}
          </h2>
          <p className="mt-4 max-w-4xl text-base leading-8 text-[#58747c]">
            {'При оценка за сондаж разломът не трябва да се разглежда като единична линия, върху която просто се избира точка. По-важно е да се оцени цялата структурна обстановка — посоката и ширината на нарушената зона, пресичанията с други структури, литологията от двете страни, релефът и връзката с възможни области на подхранване. Данните от близки извори и сондажи могат допълнително да покажат дали конкретната структура действително функционира като водопроводяща зона в този район.'}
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
              href="/knowledge/geology/karst"
              className="rounded-[18px] border border-[#dce8eb] bg-white px-5 py-4 text-sm font-semibold leading-6 text-[#177f98] transition hover:border-[#a9cfd6] hover:shadow-[0_10px_30px_rgba(23,63,72,.06)]"
            >
              Карст и подземни води →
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