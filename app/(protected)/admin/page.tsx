import EditorialInboxAlert from "@/components/EditorialInboxAlert";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import SondiAdminNavigation from "@/components/SondiAdminNavigation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Административен център | SONDI.BG",
  robots: {
    index: false,
    follow: false,
  },
};

const sections = [

  {
    title: "Форумни персонажи",
    description:
      "Виртуални редакционни участници, чернови, график и контрол на автоматизацията.",
    href: "/admin/forum-personas",
    icon: "💬",
    button: "Към персонажите",
  },

  {
    title: "Заявки за изтриване",
    description:
      "Заявки за окончателно изтриване на потребителски акаунти и свързаните лични данни.",
    href: "/admin/account-deletion",
    icon: "🛡️",
    button: "Към заявките",
  },

  {
    title: "Управление на услугите",
    description:
      "Клиентски заявки, профили на изпълнители, снимки и история на административните действия.",
    href: "/admin/services",
    icon: "💼",
    button: "Към услугите",
  },

  {
    title: "Управление на На лафче",
    description:
      "Дискусии, коментари, потребителски сигнали, скрити и заключени теми.",
    href: "/forum/admin",
    icon: "💬",
    button: "Към общността",
  },

  {
    title: "Управление на рекламите",
    description:
      "Рекламодатели, кампании, банери, рекламни позиции, настройки и статистика.",
    href: "/admin/advertising",
    icon: "📢",
    button: "Към рекламите",
  },

  {
    title: "Електронна поща",
    description:
      "Обща служебна поща info@sondi.bg. Получаване и изпращане на съобщения.",
    href: "/admin/mail",
    icon: "✉️",
    button: "Към пощата",
  },

  {
    title: "Анализ на посещаемостта",
    description:
      "Посещения, устройства, популярни раздели, източници на трафик и технически проблеми.",
    href: "/admin/analytics",
    icon: "📊",
    button: "Към анализа",
  },

  {
    title: "Статистика на SONDI.BG",
    description:
      "Използване на картите, дълбочинни анализи, Луна, регистрации, форумна активност и сравнение между периоди.",
    href: "/admin/analytics/native",
    icon: "📈",
    button: "Към статистиката",
  },

];

export default async function SondiAdminCenter() {

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {

    redirect("/admin/login");

  }

  const admin = createAdminClient();

  const verified = await admin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (verified.error || !verified.data) {

    redirect("/admin/login?error=forbidden");

  }

  return (

    <>

      <SondiAdminNavigation active="overview" />

      <main className="min-h-screen bg-[#f2f8f8] px-4 py-8">
      <EditorialInboxAlert />


        <div className="mx-auto max-w-7xl">

          <header className="rounded-3xl bg-gradient-to-br from-[#123c48] to-[#177f98] p-8 text-white shadow-sm">

            <div className="text-xs font-bold tracking-widest text-[#b8e4ed]">
              SONDI.BG / ADMINISTRATION
            </div>

            <h1 className="mt-3 text-3xl font-bold md:text-4xl">
              Административен център
            </h1>

            <p className="mt-3 text-sm text-[#d9eef2]">
              Управление на портала от едно място.
            </p>

          </header>

          <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-4">

            {sections.map((section) => (

              <Link
                key={section.href}
                href={section.href} prefetch={false}
                className="flex flex-col rounded-3xl border border-[#d9e7e9] bg-white p-7 shadow-sm transition hover:border-[#177f98] hover:shadow-lg"
              >

                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e5f2f4] text-3xl"
                >
                  {section.icon}
                </div>

                <h2 className="mt-5 text-xl font-bold text-[#14596a]">
                  {section.title}
                </h2>

                <p className="mb-6 mt-3 flex-1 text-sm leading-relaxed text-[#60757b]">
                  {section.description}
                </p>

                <span className="rounded-xl bg-[#177f98] px-5 py-3 text-center text-sm font-bold text-white">
                  {section.button}
                </span>

              </Link>

            ))}

          </div>

        </div>

      </main>

    </>

  );

}