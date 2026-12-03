import type { Metadata } from "next";
import Link from "next/link";
import DeletionControls from "./DeletionControls";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Заявки за изтриване | SONDI.BG",
  robots: { index: false, follow: false },
};

const labels: Record<string, string> = {
  pending: "Чака обработка",
  processing: "В процес",
  completed: "Завършена",
  cancelled: "Отменена",
};

export default async function AccountDeletionAdminPage() {

  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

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

  const { data, error: loadError } = await admin
    .from("account_deletion_requests")
    .select("id,user_id,status,requested_at,updated_at,completed_at")
    .order("requested_at", { ascending: false })
    .limit(100);

  const requests = data || [];

  const rows = await Promise.all(
    requests.map(async request => {

      let email: string | null = null;

      if (request.user_id) {
        const lookup = await admin.auth.admin
          .getUserById(request.user_id);

        email = lookup.data.user?.email ?? null;
      }

      return { ...request, email };
    })
  );

  return (
    <main
      data-clarity-mask="true"
      className="min-h-screen bg-[#f2f8f8] px-4 py-8"
    >
      <div className="mx-auto max-w-6xl">

        <Link
          href="/admin"
          prefetch={false}
          className="font-semibold text-[#177f98]"
        >
          Назад към административния център
        </Link>

        <header className="mt-5 rounded-3xl bg-[#14596a] p-6 text-white">
          <h1 className="text-2xl font-bold">
            Заявки за изтриване на акаунти
          </h1>
          <p className="mt-2 text-sm text-[#d9eef2]">
            SONDI.BG – управление на личните данни
          </p>
        </header>

        <div className="mt-5 rounded-2xl border border-[#d9e7e9] bg-white p-5">
          <div className="text-sm text-[#648894]">
            Последните 100 заявки
          </div>
          <div className="mt-1 text-2xl font-bold text-[#173f48]">
            {rows.filter(r =>
              r.status === "pending" ||
              r.status === "processing"
            ).length} активни
          </div>
        </div>

        {loadError ? (
          <p role="alert" className="mt-5 text-red-700">
            Заявките не могат да бъдат заредени.
          </p>
        ) : rows.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-[#d9e7e9] bg-white p-8 text-center text-[#648894]">
            Няма подадени заявки за изтриване.
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {rows.map(request => (
              <article
                key={request.id}
                className="rounded-2xl border border-[#d9e7e9] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="break-all font-bold text-[#173f48]">
                    {request.email || "Недостъпен акаунт"}
                  </h2>
                  <span className="rounded-full bg-[#e5f5f8] px-3 py-1 text-xs font-bold text-[#177f98]">
                    {labels[request.status] || request.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1 break-all text-xs text-[#648894]">
                  <p>Заявка: {request.id}</p>
                  <p>Потребител: {request.user_id || "—"}</p>
                  <p>
                    Подадена: {new Date(
                      request.requested_at
                    ).toLocaleString("bg-BG", {
                      timeZone: "Europe/Sofia"
                    })}
                  </p>
                </div>

                {request.user_id &&
                  ["pending", "processing"].includes(request.status) && (
                  <DeletionControls
                    requestId={request.id}
                    initialStatus={request.status}
                  />
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}