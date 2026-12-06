import AvatarGenderManager from "./AvatarGenderManager";
import { notFound } from "next/navigation";
import Link from "next/link";

import { getAvatarAdmin } from
  "@/lib/sondi-forum-avatar-admin";

import AvatarLibraryControls from
  "./AvatarLibraryControls";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Библиотека с аватари | SONDI.BG",
  robots: { index: false, follow: false }
};

const categories = [
  ["water", "Вода и природа"],
  ["funny", "Забавни"],
  ["animals", "Животни"],
  ["professions", "Професии и хобита"]
] as const;

export default async function AvatarLibraryPage() {

  const db = await getAvatarAdmin();

  if (!db) notFound();

  const statistics = await Promise.all(
    categories.map(async ([id, label]) => {

      const counts = await Promise.all(
        ["available", "assigned", "pending_review"]
          .map(status =>
            db
              .from("forum_avatar_library")
              .select("id", {
                count: "exact",
                head: true
              })
              .eq("category", id)
              .eq("status", status)
          )
      );

      return {
        id,
        label,
        available: counts[0].count ?? 0,
        assigned: counts[1].count ?? 0,
        pending: counts[2].count ?? 0,
        error: counts.some(c => !!c.error)
      };
    })
  );

  const pending = await db
    .from("forum_avatar_library")
    .select("id,category")
    .eq("status", "pending_review")
    .not("storage_path", "is", null)
    .order("created_at")
    .limit(64);

  const statsError =
    statistics.some(s => s.error);

  return (
    <main
      className="min-h-screen bg-[#f2f8f8] p-4 sm:p-8"
      data-clarity-mask="true"
    >
      <div className="mx-auto max-w-6xl">

        <Link
          href="/admin/forum-personas"
          className="font-bold text-[#177f98]"
        >
          Назад към редакционните персонажи
        </Link>

        <h1 className="mt-5 text-2xl font-bold text-[#14596a]">
          Библиотека с аватари
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Единна библиотека за потребители и
          редакционни персонажи.
          Ръчно допълване без платени AI заявки.
        </p>

        {statsError ? (
          <p className="mt-4 text-red-700">
            Наличностите не могат да бъдат проверени.
          </p>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            {statistics.map(item => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#d9e7e9] bg-white p-5"
              >
                <h2 className="font-bold text-[#14596a]">
                  {item.label}
                </h2>

                <div className="mt-3 text-3xl font-bold text-[#177f98]">
                  {item.available}
                </div>

                <p className="text-sm text-slate-500">
                  Свободни аватари
                </p>

                <p className="mt-3 text-sm">
                  Използвани: {item.assigned}
                </p>

                <p className="text-sm">
                  За преглед: {item.pending}
                </p>

                {item.available < 15 && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs font-bold text-amber-800">
                    Необходимо е допълване
                  </p>
                )}

              </article>
            ))}

          </div>
        )}

        <AvatarGenderManager />

        {pending.error ? (
          <p className="mt-5 text-red-700">
            Изображенията за преглед не са достъпни.
          </p>
        ) : (
          <AvatarLibraryControls
            pending={pending.data ?? []}
          />
        )}

      </div>
    </main>
  );
}