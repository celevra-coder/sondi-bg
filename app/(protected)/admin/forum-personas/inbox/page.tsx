import EditorialInboxAlert from "@/components/EditorialInboxAlert";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

import { editorialInboxAction } from "./actions";
import ApprovedFileSend from "./ApprovedFileSend";

import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Редакционна входяща кутия | SONDI.BG",
  robots: { index: false, follow: false }
};

const PAGE = "/admin/forum-personas/inbox";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const button =
  "rounded-xl bg-[#177f98] px-4 py-2 text-sm font-bold text-white";

function Action({
  operation,
  id,
  conversation,
  label,
  confirmation = false
}: {
  operation: string;
  id?: string;
  conversation?: string;
  label: string;
  confirmation?: boolean;
}) {

  return (

    <form action={editorialInboxAction} className="space-y-2">

      <input type="hidden" name="operation" value={operation} />

      <input type="hidden" name="id" value={id ?? ""} />

      <input
        type="hidden"
        name="conversation_id"
        value={conversation ?? ""}
      />

      {confirmation && (
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            name="confirmed"
            value="1"
            required
          />
          Потвърждавам
        </label>
      )}

      <button className={button}>{label}</button>

    </form>
  );
}

export default async function EditorialInboxPage({
  searchParams
}: {
  searchParams: Promise<{
    conversation?: string;
    error?: string;
    page?: string;
  }>;
}) {

  const params = await searchParams;

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) notFound();

  const db = createAdminClient();

  const admin = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (admin.error || !admin.data) notFound();

  const rawPage = Number(params.page ?? 1);

  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const [settings, personas, conversations, unread] =
    await Promise.all([

      db.from("forum_editorial_settings")
        .select("enabled,private_messages_enabled,daily_ai_budget_eur")
        .eq("id", 1)
        .single(),

      db.from("forum_editorial_personas")
        .select("id,username,enabled,private_messages_enabled")
        .order("username")
        .limit(200),

      db.from("forum_editorial_conversations")
        .select("id,persona_id,user_id,status,updated_at", {
          count: "exact"
        })
        .order("updated_at", { ascending: false })
        .order("id", { ascending: false })
        .range((page - 1) * 50, page * 50 - 1),

      db.from("forum_editorial_messages")
        .select("id", { count: "exact", head: true })
        .eq("sender_type", "user")
        .is("read_at", null)

    ]);

  const unreadConversationIds = new Set<string>();

  const visibleConversationIds =
    (conversations.data ?? []).map(item => item.id);

  let unreadMarkerError = false;

  if (visibleConversationIds.length) {

    for (let offset = 0; ; offset += 500) {

      const result = await db
        .from("forum_editorial_messages")
        .select("id,conversation_id")
        .in("conversation_id", visibleConversationIds)
        .eq("sender_type", "user")
        .is("read_at", null)
        .order("id")
        .range(offset, offset + 499);

      if (result.error) {
        unreadMarkerError = true;
        break;
      }

      const rows = result.data ?? [];

      for (const row of rows) {
        unreadConversationIds.add(row.conversation_id);
      }

      if (
        rows.length < 500 ||
        unreadConversationIds.size === visibleConversationIds.length
      ) break;
    }
  }


  const personaMap = new Map(
    (personas.data ?? []).map(
      row => [row.id, row.username]
    )
  );

  const active =
    UUID.test(params.conversation ?? "")
      ? await db
          .from("forum_editorial_conversations")
          .select("id,persona_id,user_id,status,ai_processing_allowed")
          .eq("id", params.conversation!)
          .maybeSingle()
      : null;

  const conversation = active?.data;

  const [messages, drafts] = conversation
    ? await Promise.all([

        db.from("forum_editorial_messages")
          .select("id,sender_type,body,ai_assisted,created_at")
          .eq("conversation_id", conversation.id)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(100),

        db.from("forum_editorial_message_drafts")
          .select("id,reply_to_message_id,body,status,ai_generated")
          .eq("conversation_id", conversation.id)
          .order("created_at", { ascending: false })
          .limit(100)

      ])
    : [null, null];

  const editorialFiles = conversation
    ? await db
        .from("forum_editorial_attachments")
        .select("id,message_id,attachment_kind,original_filename,file_size")
        .eq("conversation_id", conversation.id)
        .not("message_id", "is", null)
        .not("verified_at", "is", null)
        .limit(400)
    : null;

  const incoming =
    (messages?.data ?? []).filter(
      row => row.sender_type === "user"
    );

  const loadError =
    settings.error ||
    personas.error ||
    conversations.error ||
    unread.error ||
    unreadMarkerError ||
    active?.error ||
    messages?.error ||
    drafts?.error || editorialFiles?.error;

  return (

    <main
      data-clarity-mask="true"
      className="min-h-screen bg-[#f2f8f8] px-4 py-8"
    >
      <EditorialInboxAlert />


      <div className="mx-auto max-w-6xl">

        <Link
          href="/admin/forum-personas"
          className="font-bold text-[#177f98]"
        >
          ← Редакционен модул
        </Link>

        <h1 className="my-5 text-2xl font-bold text-[#14596a]">
          Редакционна входяща кутия
        </h1>

        {(params.error || loadError) && (
          <p role="alert" className="my-4 rounded-xl bg-red-50 p-4 text-red-700">
            {loadError
              ? "Част от информацията не може да бъде заредена."
              : params.error}
          </p>
        )}

        <section className="rounded-2xl bg-white p-5">

          <h2 className="font-bold text-[#14596a]">
            Управление на съобщенията
          </h2>

          <div className="my-4 grid grid-cols-2 gap-3">

            <div className="rounded-xl bg-[#f2f8f8] p-4">
              Разговори: {conversations.count ?? "—"}
            </div>

            <div className="rounded-xl bg-[#f2f8f8] p-4">
              Непрочетени: {unread.count ?? "—"}
            </div>

          </div>

          {settings.data && (

            <>

              <p className="mb-3 text-sm">
                Съобщения:
                {settings.data.private_messages_enabled
                  ? " разрешени"
                  : " изключени"}
                {!settings.data.enabled
                  ? " · Главният модул е спрян"
                  : ""}
              </p>

              <Action
                operation={
                  settings.data.private_messages_enabled
                    ? "global_off"
                    : "global_on"
                }
                label={
                  settings.data.private_messages_enabled
                    ? "Спри съобщенията"
                    : "Разреши съобщенията"
                }
                confirmation={!settings.data.private_messages_enabled}
              />

            </>
          )}

          <details className="mt-5">

            <summary className="cursor-pointer font-bold text-[#14596a]">
              Индивидуални настройки на персонажите
            </summary>

            <div className="mt-3 grid gap-3 md:grid-cols-3">

              {(personas.data ?? []).map(persona => (

                <article
                  key={persona.id}
                  className="rounded-xl border border-[#d9e7e9] p-4"
                >

                  <strong>{persona.username}</strong>

                  <p className="my-2 text-xs text-[#60757b]">
                    {persona.enabled ? "Активен" : "Неактивен"}
                    {" · "}
                    {persona.private_messages_enabled
                      ? "Приема съобщения"
                      : "Не приема съобщения"}
                  </p>

                  <Action
                    id={persona.id}
                    operation={
                      persona.private_messages_enabled
                        ? "persona_off"
                        : "persona_on"
                    }
                    label={
                      persona.private_messages_enabled
                        ? "Спри"
                        : "Разреши"
                    }
                    confirmation={!persona.private_messages_enabled}
                  />

                </article>

              ))}

            </div>

          </details>

        </section>

        <div className="mt-5 grid gap-4 md:grid-cols-[270px_1fr]">

          <aside className="rounded-2xl bg-white p-4">

            <h2 className="font-bold text-[#14596a]">
              Входящи разговори
            </h2>

            {(conversations.data ?? []).map(item => (

              <Link
                key={item.id}
                href={PAGE + "?conversation=" + item.id}
                className={
                  "mt-3 block rounded-xl border p-3 text-sm transition active:scale-[0.98] " +
                  (unreadConversationIds.has(item.id)
                    ? "border-red-300 bg-red-50"
                    : "border-[#d9e7e9] hover:bg-[#f2f8f8]")
                }
              >
                <strong>
                  {unreadConversationIds.has(item.id) && (
                    <span className="mr-2 text-red-700">
                      ● Ново
                    </span>
                  )}
                  {personaMap.get(item.persona_id) ??
                    "Редакционен участник"}
                </strong>

                <p className="mt-1 text-xs text-[#60757b]">
                  Потребител: {item.user_id.slice(0, 8)}
                  {" · "}
                  {item.status}
                </p>

              </Link>

            ))}

            <nav className="mt-4 flex justify-between text-sm">

              {page > 1 ? (
                <Link href={"?page=" + (page - 1)}>
                  Предишна
                </Link>
              ) : <span />}

              {(conversations.count ?? 0) > page * 50 &&
                page < 10000 && (
                  <Link href={"?page=" + (page + 1)}>
                    Следваща
                  </Link>
                )}

            </nav>

          </aside>

          <section className="min-w-0 rounded-2xl bg-white p-5">

            {conversation ? (

              <>

                <h2 className="font-bold text-[#14596a]">
                  {personaMap.get(conversation.persona_id) ??
                    "Редакционен участник"}
                </h2>

                <div className="my-4 flex flex-wrap gap-3">

                  <Action
                    id={conversation.id}
                    conversation={conversation.id}
                    operation="read"
                    label="Маркирай като прочетено"
                  />

                  {conversation.status === "open" && (

                    <>

                      <Action
                        id={conversation.id}
                        conversation={conversation.id}
                        operation="close"
                        label="Затвори"
                        confirmation
                      />

                      <Action
                        id={conversation.id}
                        conversation={conversation.id}
                        operation="block"
                        label="Блокирай"
                        confirmation
                      />

                    </>
                  )}

                </div>

                <div className="space-y-3">

                  {[...(messages?.data ?? [])]
                    .reverse()
                    .map(message => (

                    <article
                      key={message.id}
                      className={
                        "rounded-xl p-4 " +
                        (message.sender_type === "user"
                          ? "border border-[#d9e7e9]"
                          : "bg-[#e5f3f5]")
                      }
                    >

                      <strong className="text-xs text-[#14596a]">
                        {message.sender_type === "user"
                          ? "Потребител"
                          : "Редакционен участник"}
                        {message.ai_assisted ? " · AI" : ""}
                      </strong>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                        {message.body}
                      </p>

                      {(editorialFiles?.data ?? [])
                        .filter(file => file.message_id === message.id)
                        .map(file => (
                          <div key={file.id} className="mt-2">
                            <a
                              href={"/api/forum/editorial-files/" + file.id}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-bold text-[#177f98]"
                            >
                              {file.attachment_kind === "image"
                                ? "Отвори снимката"
                                : file.original_filename || "Изтегли документа"}
                            </a>
                          </div>
                        ))}

                      <p className="mt-2 text-xs text-[#60757b]">
                        {new Date(message.created_at)
                          .toLocaleString("bg-BG", {
                            timeZone: "Europe/Sofia"
                          })}
                      </p>

                    </article>

                  ))}

                </div>

                {conversation.status === "open" &&
                  incoming.length > 0 && !loadError && (

                  <form
                    action={editorialInboxAction}
                    className="mt-5 grid gap-3 border-t border-[#d9e7e9] pt-5"
                  >

                    <h3 className="font-bold text-[#14596a]">
                      Нова чернова за отговор
                    </h3>

                    <input type="hidden" name="operation" value="save" />

                    <input
                      type="hidden"
                      name="conversation_id"
                      value={conversation.id}
                    />

                    <select
                      name="reply_to_message_id"
                      required
                      className="rounded-xl border border-[#cbdedf] p-3 text-sm"
                    >
                      {incoming.map(message => (
                        <option key={message.id} value={message.id}>
                          {message.body.slice(0, 100)}
                        </option>
                      ))}
                    </select>

                    <textarea
                      name="body"
                      rows={5}
                      required
                      maxLength={12000}
                      placeholder="Напиши редакционен отговор..."
                      className="rounded-xl border border-[#cbdedf] p-3"
                    />

                    <button className={button}>
                      Запази черновата
                    </button>

                  </form>

                )}

                <section className="mt-5 rounded-xl border border-[#d9e7e9] bg-[#f7fbfb] p-4">

                  <h3 className="font-bold text-[#14596a]">
                    AI чернова за личен отговор
                  </h3>

                  <p className="mt-2 text-xs text-[#60757b]">
                    Съгласие на потребителя:
                    {" "}
                    {conversation.ai_processing_allowed
                      ? "Разрешено"
                      : "Не е разрешено"}
                  </p>

                  {conversation.ai_processing_allowed &&
                    conversation.status === "open" &&
                    settings.data?.enabled &&
                    settings.data?.private_messages_enabled &&
                    Number(settings.data?.daily_ai_budget_eur ?? 0) > 0 &&
                    incoming.length > 0 &&
                    !loadError ? (

                    <form
                      action={editorialInboxAction}
                      className="mt-4 grid gap-3"
                    >

                      <input
                        type="hidden"
                        name="operation"
                        value="generate_ai"
                      />

                      <input
                        type="hidden"
                        name="conversation_id"
                        value={conversation.id}
                      />

                      <select
                        name="reply_to_message_id"
                        required
                        className="rounded-xl border border-[#cbdedf] p-3 text-sm"
                      >

                        {incoming.map(message => (
                          <option key={message.id} value={message.id}>
                            {message.body.slice(0, 100)}
                          </option>
                        ))}

                      </select>

                      <textarea
                        name="reviewed_context"
                        required
                        maxLength={3000}
                        rows={5}
                        placeholder="Въведи само необходимия откъс, без имена, телефони, адреси и други лични данни."
                        className="rounded-xl border border-[#cbdedf] p-3"
                      />

                      <label className="flex items-start gap-2 text-sm">

                        <input
                          type="checkbox"
                          name="privacy_confirmed"
                          value="1"
                          required
                        />

                        Проверих откъса и премахнах
                        личните и чувствителните данни.

                      </label>

                      <button className={button}>
                        Генерирай чернова с AI
                      </button>

                      <p className="text-xs text-[#60757b]">
                        Генерирането използва общия AI бюджет.
                        Черновата няма да бъде изпратена автоматично.
                      </p>

                    </form>

                  ) : (

                    <p className="mt-3 text-sm text-[#60757b]">
                      AI генерирането не е достъпно при
                      настоящите настройки.
                    </p>

                  )}

                </section>

                <h3 className="mt-6 font-bold text-[#14596a]">
                  Чернови и отговори
                </h3>

                {(drafts?.data ?? []).map(draft => (

                  <article
                    key={draft.id}
                    className="mt-3 rounded-xl border border-[#d9e7e9] p-4"
                  >

                    <strong className="text-xs text-[#177f98]">
                      {draft.status}
                      {draft.ai_generated ? " · AI" : ""}
                    </strong>

                    <p className="my-3 whitespace-pre-wrap break-words text-sm">
                      {draft.body}
                    </p>

                    {draft.status !== "sent" &&
                      conversation.status === "open" && (

                      <details className="my-3">

                        <summary className="cursor-pointer text-sm font-bold">
                          Редактирай
                        </summary>

                        <form
                          action={editorialInboxAction}
                          className="mt-3 grid gap-3"
                        >

                          <input type="hidden" name="operation" value="save" />

                          <input type="hidden" name="id" value={draft.id} />

                          <input
                            type="hidden"
                            name="conversation_id"
                            value={conversation.id}
                          />

                          <input
                            type="hidden"
                            name="reply_to_message_id"
                            value={draft.reply_to_message_id ?? ""}
                          />

                          <textarea
                            name="body"
                            defaultValue={draft.body}
                            maxLength={12000}
                            required
                            rows={5}
                            className="rounded-xl border border-[#cbdedf] p-3"
                          />

                          <button className={button}>
                            Запази промените
                          </button>

                        </form>

                      </details>

                    )}

                    {conversation.status === "open" &&
                      draft.status === "draft" && (

                      <div className="flex flex-wrap gap-3">

                        <Action
                          operation="approve"
                          id={draft.id}
                          conversation={conversation.id}
                          label="Одобри"
                        />

                        <Action
                          operation="reject"
                          id={draft.id}
                          conversation={conversation.id}
                          label="Отхвърли"
                        />

                      </div>

                    )}

                    {conversation.status === "open" &&
                      draft.status === "approved" &&
                      settings.data?.enabled &&
                      settings.data?.private_messages_enabled && (

                      <ApprovedFileSend
                        draftId={draft.id}
                        conversationId={conversation.id}
                      />

                    )}

                  </article>

                ))}

              </>

            ) : (

              <p className="text-sm text-[#60757b]">
                Избери разговор от входящата кутия.
              </p>

            )}

          </section>

        </div>

      </div>

    </main>
  );
}