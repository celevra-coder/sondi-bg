import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Лични разговори | SONDI.BG",
  robots: { index: false, follow: false }
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditorialMessagesPage({
  searchParams
}: {
  searchParams: Promise<{
    persona?: string;
    conversation?: string;
  }>;
}) {

  const params = await searchParams;
  const supabase = await createClient();

  const { data: { user }, error } =
    await supabase.auth.getUser();

  if (error || !user) {

    const target = UUID.test(params.persona ?? "")
      ? "/forum/editorial-messages?persona=" +
          encodeURIComponent(params.persona!)
      : "/forum/messages";

    redirect(
      "/login?next=" + encodeURIComponent(target)
    );
  }

  let personaId = UUID.test(params.persona ?? "")
    ? params.persona!
    : null;

  if (
    !personaId &&
    UUID.test(params.conversation ?? "")
  ) {

    const found = await supabase
      .from("forum_editorial_conversations")
      .select("persona_id")
      .eq("id", params.conversation!)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!found.error && found.data) {
      personaId = found.data.persona_id;
    }
  }

  if (!personaId) {
    redirect("/forum/messages");
  }

  const destination =
    "/forum/messages?to=" +
    encodeURIComponent(personaId);

  const existing = await supabase
    .from("forum_editorial_conversations")
    .select("id")
    .eq("user_id", user.id)
    .eq("persona_id", personaId)
    .maybeSingle();

  if (existing.error) {
    redirect("/forum/messages?error=conversation_unavailable");
  }

  if (existing.data) {
    redirect(destination);
  }

  const opened = await supabase.rpc(
    "forum_editorial_open_conversation",
    {
      p_persona_id: personaId,
      p_disclosure_accepted: false
    }
  );

  if (opened.error || !opened.data) {
    redirect("/forum/messages?error=conversation_unavailable");
  }

  redirect(destination);
}
