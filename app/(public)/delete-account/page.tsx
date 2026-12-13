import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import Link from "next/link";
import DeletionRequest from "./DeletionRequest";

export const metadata = withSondiPageMetadata({
  title: "Изтриване на акаунт | SONDI.BG",
  description: "Заявяване на изтриване на акаунт и лични данни в SONDI.BG.",
  alternates: { canonical: "/delete-account" },
}, "/delete-account");

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-[#f3f9fa] px-4 py-12">
      <article className="mx-auto max-w-3xl rounded-[28px] border border-[#d8e8ea] bg-white p-6 shadow-lg sm:p-10">

        <div className="text-xs font-bold tracking-widest text-[#177f98]">
          SONDI.BG
        </div>

        <h1 className="mt-3 text-3xl font-bold text-[#173f48]">
          Изтриване на акаунт
        </h1>

        <p className="mt-5 leading-7 text-[#526c73]">
          Тази страница е предназначена за потребителите на сайта и
          мобилното приложение SONDI.BG – Подземни води.
          Можете да заявите окончателно изтриване на своя акаунт
          и свързаните с него лични данни.
        </p>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#173f48]">
            Как да подадете заявка
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-6 text-[#526c73]">
            <li>Влезте в своя акаунт в SONDI.BG.</li>
            <li>Прочетете информацията за изтриването.</li>
            <li>Потвърдете и изпратете заявката по-долу.</li>
          </ol>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#173f48]">
            Какви данни подлежат на изтриване
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-[#526c73]">
            <li>Акаунт, имейл и потребителски профили.</li>
            <li>Запазени анализи и свързани PDF документи.</li>
            <li>Заявки за услуги и професионални профили.</li>
            <li>Форумни публикации, лични съобщения и прикачени файлове.</li>
            <li>Настройки, права за достъп и идентификатори за известия.</li>
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-[#ead7a3] bg-[#fff9eb] p-5 text-sm leading-7 text-[#79602b]">
          Изтриването е необратимо. След обработването на заявката
          ще загубите достъп до акаунта и свързаното с него съдържание.
          Изтеглете необходимите документи предварително.
          SONDI.BG е безплатна платформа и не изисква
          платен абонамент. При въпроси относно евентуални
          предходни платежни отношения се свържете с info@sondi.bg.
          Ако имате стар активен абонамент при външен доставчик,
          той трябва да бъде прекратен отделно.
        </section>

        <section className="mt-8 text-[#526c73]">
          <h2 className="text-xl font-bold text-[#173f48]">
            Срокове и съхранение
          </h2>
          <p className="mt-4 leading-7">
            Заявките се обработват след проверка на самоличността
            и принадлежността на акаунта, в приложимите законови
            срокове. Данни, за които съществува законово задължение
            за съхранение или друго приложимо основание, могат да
            бъдат запазени само за необходимия срок.
            При обработването ще бъдете информирани за приложимите
            изключения и срокове.
          </p>
        </section>

        <DeletionRequest />

        <section className="mt-8 border-t border-[#d8e8ea] pt-6">
          <h2 className="text-xl font-bold text-[#173f48]">
            Нямате достъп до акаунта си?
          </h2>

          <p className="mt-3 leading-7 text-[#526c73]">
            Изпратете искане до info@sondi.bg, като посочите имейла
            на акаунта, който желаете да бъде изтрит.
            Ще бъде извършена проверка на принадлежността му.
            Не изпращайте пароли или платежни данни.
          </p>

          <a
            href="mailto:info@sondi.bg?subject=SONDI.BG%20-%20Account%20deletion"
            className="mt-4 inline-block rounded-xl border border-[#b9d7dc] px-5 py-3 font-bold text-[#177f98]"
          >
            Изпрати искане по имейл
          </a>
        </section>

        <section className="mt-8 text-sm leading-7 text-[#526c73]">
          <h2 className="font-bold text-[#173f48]">
            English – Account deletion
          </h2>
          <p className="mt-2">
            SONDI.BG users can request permanent account deletion
            using the form on this page after signing in, or by
            contacting info@sondi.bg. Account information, saved
            analyses, profiles, messages and uploaded content are
            subject to deletion, except where retention is legally
            justified. Requests are processed within applicable
            legal time limits. SONDI.BG is free to use and
            does not require paid subscriptions. Any legacy
            subscription still active with an external
            payment provider must be cancelled separately.
            For questions about historical payment arrangements,
            contact info@sondi.bg.
          </p>
        </section>

        <div className="mt-8 border-t border-[#d8e8ea] pt-5">
          <Link href="/privacy" className="font-semibold text-[#177f98] underline">
            Политика за поверителност
          </Link>
        </div>

      </article>
    </main>
  );
}