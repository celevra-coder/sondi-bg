import SondiSecureLogoutForm from "@/components/SondiSecureLogoutForm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

type Section =
  | "overview"
  | "services"
  | "forum"
  | "advertising" | "mail" | "analytics";

const items: {
  id: Section;
  title: string;
  href: string;
}[] = [
  {
    id: "overview",
    title: "Административен център",
    href: "/admin",
  },
  {
    id: "services",
    title: "Услуги",
    href: "/admin/services",
  },
  {
    id: "forum",
    title: "На лафче",
    href: "/forum/admin",
  },
  {
    id: "advertising",
    title: "Реклами",
    href: "/admin/advertising",
  },
  {
    id: "mail",
    title: "Електронна поща",
    href: "/admin/mail",
  },
  {
    id: "analytics",
    title: "Анализ",
    href: "/admin/analytics",
  },
];

async function logout() {

  "use server";

  const supabase = await createClient();

  const result = await supabase.auth.signOut({
    scope: "local",
  });

  if (result.error) {
    throw new Error("SONDI_ADMIN_LOGOUT_FAILED");
  }

  redirect("/admin/login");

}

export default function SondiAdminNavigation({
  active,
}: {
  active: Section;
}) {

  return (

    <div className="bg-[#f2f8f8] px-4 pt-5">

      <nav
        aria-label="Административна навигация"
        className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 rounded-2xl border border-[#d9e7e9] bg-white p-3 shadow-sm"
      >

        {items.map((item) => (

          <Link
            key={item.id}
            href={item.href} prefetch={false}
            aria-current={
              active === item.id
                ? "page"
                : undefined
            }
            className={
              "rounded-xl px-4 py-3 text-sm font-bold transition " +
              (
                active === item.id
                  ? "bg-[#14596a] text-white"
                  : "bg-[#f2f8f8] text-[#14596a] hover:bg-[#dceff2]"
              )
            }
          >
            {item.title}
          </Link>

        ))}

        <div className="flex-1" />

        <Link
          href="/"
          className="rounded-xl px-4 py-3 text-sm font-semibold text-[#14596a]"
        >
          Към SONDI.BG
        </Link>

        <SondiSecureLogoutForm action={logout}>

          <button
            type="submit"
            className="rounded-xl border border-[#d9e7e9] px-4 py-3 text-sm font-semibold text-[#14596a]"
          >
            Изход
          </button>

        </SondiSecureLogoutForm>

      </nav>

    </div>

  );

}