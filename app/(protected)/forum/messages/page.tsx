import { forumIdentityHref } from "@/lib/sondi-forum-profile-return";
import NotificationBell from "../NotificationBell";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import PrivateChat from "./PrivateChat";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Лични съобщения | На лафче",
  robots: {
    index: false,
    follow: false
  }
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MessagesPage({
  searchParams
}: {
  searchParams: Promise<{ to?: string }>;
}) {

  const query = await searchParams;

  const requestedRecipient =
    typeof query.to === "string" &&
    uuidPattern.test(query.to)
      ? query.to.toLowerCase()
      : null;

  const destination =
    "/forum/messages" +
    (requestedRecipient
      ? "?to=" + encodeURIComponent(requestedRecipient)
      : "");

  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) {

    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <h1 className="text-2xl font-bold text-[#14596a]">
          Лични съобщения
        </h1>
        <p className="mt-4 text-[#60757b]">
          Влез в профила си, за да разговаряш с другите
          участници в общността.
        </p>
        <Link
          href={"/login?next=" + encodeURIComponent(destination)}
          className="mt-5 inline-block rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
        >
          Вход
        </Link>
      </main>
    );

  }

  const profile = await supabase
    .from("forum_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile.error) {
    throw new Error("PRIVATE_PROFILE_LOAD_FAILED");
  }

  if (!profile.data) {

    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <h1 className="text-2xl font-bold text-[#14596a]">
          Лични съобщения
        </h1>
        <p className="mt-4 text-[#60757b]">
          Създай своята визия в общността,
          за да изпращаш лични съобщения.
        </p>
        <Link
          href={forumIdentityHref(destination)}
          className="mt-5 inline-block rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
        >
          Създай своята визия
        </Link>
      </main>
    );

  }

  const recipient =
    requestedRecipient &&
    requestedRecipient !== user.id.toLowerCase()
      ? requestedRecipient
      : null;

  return (
    <main className="min-h-screen bg-[#eff7f7] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">

        <Link
          href="/forum"
          className="text-sm font-bold text-[#177f98]"
        >
          ← На лафче
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-end gap-3">

          <Link
            href="/forum/users"
            className="rounded-xl border border-[#cde5eb] bg-white px-4 py-3 text-sm font-bold text-[#177f98] active:bg-[#e5f5f8]"
          >
            Потребители
          </Link>

          <NotificationBell />

        </div>

        <h1 className="mb-5 mt-4 text-2xl font-bold text-[#14596a]">
          Лични съобщения
        </h1>

        <PrivateChat
          key={user.id}
          userId={user.id}
          initialRecipient={recipient}
        />

      </div>
    </main>
  );

}