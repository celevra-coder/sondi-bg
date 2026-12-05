import MessageBell from "@/app/(protected)/forum/MessageBell";
import NotificationBell from "@/app/(protected)/forum/NotificationBell";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import {
  safeForumProfileReturn,
} from "@/lib/sondi-forum-profile-return";
import IdentityForm from "./IdentityForm";
import DiscoverySettings from "./DiscoverySettings";


type PrivateForumProfile = {
  user_id: string;
  username: string;
  bio: string;
  has_avatar: boolean | null;
  created_at: string;
  updated_at: string;
};

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Моята визия | На лафче – SONDI.BG",
  robots: { index: false, follow: false },
};

export default async function ForumProfilePage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    next?: string;
  }>;
}) {

  const params = await searchParams;

  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } =
    await supabase
      .rpc("forum_get_private_profile", { p_user_id: user.id })
      .maybeSingle<PrivateForumProfile>();

  return (

    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">

      <div className="mx-auto max-w-xl">

        <Link
          href="/forum"
          className="font-bold text-[#177f98]"
        >
          ← На лафче
        </Link>

        <section className="mt-5 rounded-3xl border border-[#d9e7e9] bg-white p-7 shadow-sm">

          {user && (
            <div className="mb-4 flex flex-wrap items-center justify-end gap-2 text-[#14596a]">
              <MessageBell />
              <NotificationBell />
            </div>
          )}

          <h1 className="text-2xl font-bold text-[#123c48]">

            {profile
              ? "Моята визия"
              : "Как ще те познаваме в На лафче?"}

          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#60757b]">

            {profile
              ? "Промени своя псевдоним, снимка или описание."
              : "Избери своя псевдоним и персонализирай присъствието си в общността."}

          </p>

          {(params.error || error) && (

            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {params.error || "Твоята визия не може да бъде заредена."}
            </p>

          )}

          {!error && (

            <IdentityForm
              key={profile?.updated_at ?? "new"}
              userId={user.id}
              initialUsername={profile?.username ?? ""}
              initialBio={profile?.bio ?? ""}
              hasAvatar={!!profile?.has_avatar}
              version={profile?.updated_at}
              existing={!!profile}
              destination={
                safeForumProfileReturn(params.next)
              }
            />

          )}

          {!error && profile && (
            <DiscoverySettings key={user.id} />
          )}

        </section>

      </div>

    </main>

  );

}