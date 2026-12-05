import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

import EditorialAuthor from "../EditorialAuthor";

import {
  loadEditorialPublicProfiles
} from "@/lib/sondi-forum-editorial-public";

import {
  editorialUserMessageAction
} from "./actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Редакционни разговори | SONDI.BG",
  robots: { index: false, follow: false }
};

const PAGE = "/forum/editorial-messages";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const button =
  "rounded-xl bg-[#177f98] px-4 py-3 text-sm font-bold text-white";

const errors: Record<string, string> = {
  EDITORIAL_MESSAGES_DISABLED:
    "Редакционните разговори временно са изключени.",
  EDITORIAL_PERSONA_UNAVAILABLE:
    "Този редакционен участник не приема съобщения.",
  FORUM_PROFILE_REQUIRED:
    "Първо създай форумен профил.",
  MESSAGE_RATE_LIMIT:
    "Изчакай малко преди следващото съобщение.",
  CONVERSATION_UNAVAILABLE:
    "Разговорът е затворен или недостъпен.",
  DISCLOSURE_ACCEPTANCE_REQUIRED:
    "Необходимо е да потвърдиш условията."
};

export default async function EditorialMessagesPage({
  searchParams
}: {
  searchParams: Promise<{
    persona?: string;
    conversation?: string;
    error?: string;
    page?: string;
  }>;
}) {

  const params = await searchParams;
  const db = await createClient();

  const { data: { user } } =
    await db.auth.getUser();

  if (!user) redirect("/login");

  const conversations = await db
    .from("forum_editorial_conversations")
    .select("id,persona_id,status,updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(100);

  const active =
    UUID.test(params.conversation ?? "")
      ? await db
          .from("forum_editorial_conversations")
          .select("id,persona_id,status,ai_processing_allowed")
          .eq("user_id", user.id)
          .eq("id", params.conversation!)
          .maybeSingle()
      : null;

  const conversation = active?.data;

  if (active?.data) {
    redirect(
      "/forum/messages?to=" +
      encodeURIComponent(active.data.persona_id)
    );
  }

  const requestedPersona =
    UUID.test(params.persona ?? "")
      ? params.persona
      : undefined;

  const existingConversation = (conversations.data ?? []).find(
    item => item.persona_id === requestedPersona
  );

  if (existingConversation) {
    redirect(
      "/forum/messages?to=" +
      encodeURIComponent(existingConversation.persona_id)
    );
  }

  const profiles =
    await loadEditorialPublicProfiles([
      requestedPersona,
      conversation?.persona_id,
      ...(conversations.data ?? []).map(
        row => row.persona_id
      )
    ]);

  const requestedProfile =
    requestedPersona
      ? profiles.get(requestedPersona)
      : undefined;

  const rawPage = Number(params.page ?? 1);

  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const messages = conversation
    ? await db
        .from("forum_editorial_messages")
        .select(
          "id,sender_type,body,ai_assisted,created_at,read_at",
          { count: "exact" }
        )
        .eq("conversation_id", conversation.id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range((page - 1) * 100, page * 100 - 1)
    : null;

  return (
    <main className="min-h-screen bg-[#f2f8f8] px-3 py-8">

      <div className="mx-auto max-w-5xl">

        <Link href="/forum" className="font-bold text-[#177f98]">
          ← На лафче
        </Link>

        <h1 className="my-5 text-2xl font-bold text-[#14596a]">
          Редакционни разговори
        </h1>

        <Link
          href="/forum/messages"
          className="text-sm font-bold text-[#177f98]"
        >
          Лични разговори с други потребители
        </Link>

        <p className="my-4 rounded-xl border border-[#d9e7e9] bg-white p-4 text-sm text-[#344f55]">
          Тук общуваш с виртуални редакционни участници,
          управлявани от екипа на SONDI.BG.
          Оторизирани членове на екипа могат да прочетат
          изпратените до тях съобщения.
          Не изпращай пароли, документи или чувствителни данни.
        </p>

        {params.error && (
          <p role="alert" className="mb-4 text-sm text-red-700">
            {errors[params.error] ??
              "Действието не може да бъде изпълнено."}
          </p>
        )}

        {requestedProfile && !conversation && (

          <section className="mb-5 rounded-2xl bg-white p-5">

            <EditorialAuthor profile={requestedProfile} />

            <form
              action={editorialUserMessageAction}
              className="mt-4 space-y-4"
            >

              <input type="hidden" name="operation" value="open" />

              <input
                type="hidden"
                name="id"
                value={requestedProfile.id}
              />

              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  name="disclosure"
                  value="1"
                  required
                />
                Разбирам, че разговарям с виртуален
                редакционен участник, а не с независим
                реален потребител. Съобщенията се обработват
                от редакционния екип.
              </label>

              <button className={button}>
                Започни разговор
              </button>

            </form>

          </section>
        )}

        <div className="grid gap-4 md:grid-cols-[270px_1fr]">

          <aside className="rounded-2xl bg-white p-4">

            <h2 className="font-bold text-[#14596a]">
              Моите разговори
            </h2>

            {conversations.error && (
              <p className="mt-3 text-sm text-red-700">
                Разговорите не могат да бъдат заредени.
              </p>
            )}

            {(conversations.data ?? []).map(item => (

              <Link
                key={item.id}
                href={PAGE + "?conversation=" + item.id}
                className="mt-3 block rounded-xl border border-[#d9e7e9] p-3"
              >
                <EditorialAuthor
                  profile={profiles.get(item.persona_id)}
                  compact
                  linkProfile={false}
                />

                <span className="mt-1 block text-xs text-[#60757b]">
                  {item.status === "open"
                    ? "Активен разговор"
                    : "Затворен разговор"}
                </span>
              </Link>

            ))}

            {!conversations.error &&
              !conversations.data?.length && (
                <p className="mt-3 text-sm text-[#60757b]">
                  Все още няма разговори.
                </p>
              )}

          </aside>

          <section className="min-w-0 rounded-2xl bg-white p-5">

            {conversation ? (

              <>

                <EditorialAuthor
                  profile={profiles.get(conversation.persona_id)}
                />

                {messages?.error && (
                  <p className="mt-4 text-sm text-red-700">
                    Съобщенията не могат да бъдат заредени.
                  </p>
                )}

                <div className="my-5 space-y-3">

                  {[...(messages?.data ?? [])]
                    .reverse()
                    .map(message => (

                    <article
                      key={message.id}
                      className={
                        "max-w-[90%] rounded-2xl p-4 " +
                        (message.sender_type === "user"
                          ? "ml-auto bg-[#e5f3f5]"
                          : "mr-auto border border-[#d9e7e9] bg-[#f7fbfb]")
                      }
                    >

                      <div className="text-xs font-bold text-[#14596a]">
                        {message.sender_type === "user"
                          ? "Ти"
                          : "Редакционен участник"}

                        {message.ai_assisted
                          ? " · AI подпомогнат отговор"
                          : ""}
                      </div>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#344f55]">
                        {message.body}
                      </p>

                      <p className="mt-2 text-xs text-[#60757b]">
                        {new Date(message.created_at)
                          .toLocaleString("bg-BG", {
                            timeZone: "Europe/Sofia"
                          })}
                      </p>

                    </article>

                  ))}

                </div>

                <nav className="my-4 flex justify-between text-sm font-bold text-[#177f98]">

                  {page > 1 ? (
                    <Link href={
                      PAGE + "?conversation=" +
                      conversation.id +
                      "&page=" + (page - 1)
                    }>
                      По-нови
                    </Link>
                  ) : <span />}

                  {(messages?.count ?? 0) > page * 100 &&
                    page < 10000 && (
                      <Link href={
                        PAGE + "?conversation=" +
                        conversation.id +
                        "&page=" + (page + 1)
                      }>
                        По-стари
                      </Link>
                    )}

                </nav>

                <form action={editorialUserMessageAction}>

                  <input type="hidden" name="operation" value="read" />

                  <input
                    type="hidden"
                    name="id"
                    value={conversation.id}
                  />

                  <button className="mb-4 text-sm font-bold text-[#177f98]">
                    Маркирай като прочетено
                  </button>

                </form>

                <section className="my-5 rounded-xl border border-[#d9e7e9] bg-[#f7fbfb] p-4">

                  <h3 className="font-bold text-[#14596a]">
                    AI подпомагане на отговорите
                  </h3>

                  <p className="mt-2 text-sm text-[#60757b]">
                    По желание редакционният екип може да използва
                    OpenAI за подготовка на чернова за отговор,
                    като изпраща само избран и прегледан откъс
                    от съобщението ти. Отговорът се проверява
                    от човек преди изпращане.
                  </p>

                  <p className="mt-2 text-sm text-[#60757b]">
                    Разрешението е доброволно. Можеш да го
                    оттеглиш по всяко време. Това няма да
                    прекрати ръчната кореспонденция.
                  </p>

                  <p className="my-3 text-xs font-bold">
                    {conversation.ai_processing_allowed
                      ? "AI обработването е разрешено."
                      : "AI обработването не е разрешено."}
                  </p>

                  {(conversation.status === "open" ||
                    conversation.ai_processing_allowed) && (

                    <form
                      action={editorialUserMessageAction}
                      className="space-y-3"
                    >

                      <input
                        type="hidden"
                        name="operation"
                        value={
                          conversation.ai_processing_allowed
                            ? "consent_off"
                            : "consent_on"
                        }
                      />

                      <input
                        type="hidden"
                        name="id"
                        value={conversation.id}
                      />

                      {!conversation.ai_processing_allowed && (

                        <label className="flex items-start gap-2 text-sm">

                          <input
                            type="checkbox"
                            name="ai_consent"
                            value="1"
                            required
                          />

                          Разрешавам обработването на прегледани
                          откъси от съобщенията ми за подготовка
                          на AI подпомогнати редакционни отговори.

                        </label>

                      )}

                      <button className="rounded-lg border border-[#b8d5dc] bg-white px-4 py-2 text-sm font-bold text-[#14596a]">
                        {conversation.ai_processing_allowed
                          ? "Оттегли разрешението"
                          : "Разреши AI подпомагане"}
                      </button>

                    </form>

                  )}

                </section>

                {conversation.status === "open" ? (

                  <>

                    <form
                      action={editorialUserMessageAction}
                      className="grid gap-3"
                    >

                      <input type="hidden" name="operation" value="send" />

                      <input
                        type="hidden"
                        name="id"
                        value={conversation.id}
                      />

                      <textarea
                        name="body"
                        required
                        maxLength={12000}
                        rows={4}
                        placeholder="Напиши съобщение..."
                        className="rounded-xl border border-[#cbdedf] p-3"
                      />

                      <button className={button}>
                        Изпрати
                      </button>

                    </form>

                    <form
                      action={editorialUserMessageAction}
                      className="mt-5"
                    >

                      <input type="hidden" name="operation" value="close" />

                      <input
                        type="hidden"
                        name="id"
                        value={conversation.id}
                      />

                      <button className="text-sm font-bold text-red-700">
                        Затвори разговора
                      </button>

                    </form>

                  </>

                ) : (

                  <p className="text-sm text-[#60757b]">
                    Разговорът е затворен.
                  </p>

                )}

              </>

            ) : (

              <p className="text-sm text-[#60757b]">
                Избери разговор или отвори профила на
                редакционен участник.
              </p>

            )}

          </section>

        </div>

      </div>

    </main>
  );
}