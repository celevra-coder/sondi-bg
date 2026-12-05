import ReportDecisionForm from "./ReportDecisionForm";
import SondiAdminNavigation from "@/components/SondiAdminNavigation";

import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { moderateForumContent } from "../actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Управление на На лафче | SONDI.BG",
  robots: { index: false, follow: false },
};

const labels: Record<string, string> = {
  published: "Публикувано",
  hidden: "Скрито",
  deleted: "Премахнато от автора",
  pending: "Нов сигнал",
  reviewed: "Очаква окончателно решение",
  dismissed: "Неоснователен сигнал",
  resolved: "Основателен сигнал – приключен",
  hide: "Скрий съдържанието",
  restore: "Възстанови",
  lock: "Заключи темата",
  unlock: "Отключи темата",
  pin: "Закачи най-отгоре",
  unpin: "Премахни закачането",
};

function ModerationForm({
  id,
  type,
  actions,
}: {
  id: string;
  type: "topic" | "post" | "report";
  actions: string[];
}) {
  if (!actions.length) return null;

  return (
    <form
      action={moderateForumContent}
      className="mt-3 flex flex-wrap items-center gap-2"
    >
      <input type="hidden" name="target_id" value={id} />
      <input type="hidden" name="target_type" value={type} />

      <select
        name="moderation_action"
        required
        aria-label="Действие върху съдържанието"
        className="rounded-lg border border-[#cbdedf] bg-white p-2 text-sm"
      >
        {actions.map((action) => (
          <option key={action} value={action}>
            {labels[action] ?? action}
          </option>
        ))}
      </select>

      <input
        name="reason"
        placeholder="Вътрешна бележка (по желание)"
        aria-label="Причина"
        maxLength={2000}
        className="min-w-[150px] flex-1 rounded-lg border border-[#cbdedf] p-2 text-sm"
      />

      <button className="rounded-lg bg-[#177f98] px-4 py-2 text-sm font-bold text-white">
        Изпълни действието
      </button>
    </form>
  );
}

export default async function ForumAdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    page?: string;
    error?: string;
    success?: string;
    target?: string;
    type?: string;
  }>;
}) {
  const params = await searchParams;

  const supabase = await createClient();

  const { data: { user } } =
    await supabase.auth.getUser();

  if (!user) notFound();

  const admin = await supabase.rpc("forum_is_admin");

  if (admin.error || admin.data !== true) notFound();

  const tabs = [
    { id: "reports", name: "Докладвано съдържание" },
    { id: "topics", name: "Управление на темите" },
    { id: "posts", name: "Управление на коментарите" },
    { id: "hidden", name: "Скрито съдържание" },
    { id: "locked", name: "Заключени теми" },
    { id: "history", name: "История на модерацията" },
  ];

  const tab = tabs.some((item) => item.id === params.tab)
    ? params.tab!
    : "reports";

  const rawPage = Number(params.page || 1);
  const page = Number.isSafeInteger(rawPage)
    ? Math.max(1, Math.min(10000, rawPage))
    : 1;

  const from = (page - 1) * 30;
  const to = page * 30 - 1;

  const isUuid = (value: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

  const [pending, reviewed] = await Promise.all([
    supabase.from("forum_reports")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "reviewed"]),

    supabase.from("forum_reports")
      .select("id", { count: "exact", head: true })
      .in("status", ["dismissed", "resolved"]),
  ]);

  const targetId =
    typeof params.target === "string" && isUuid(params.target)
      ? params.target
      : null;

  let topics = supabase
    .from("forum_topics")
    .select(
      "id,title,body,status,is_locked,is_pinned,created_at,editorial_persona_id",
      { count: "exact" }
    );

  let posts = supabase
    .from("forum_posts")
    .select(
      "id,topic_id,body,status,created_at,editorial_persona_id",
      { count: "exact" }
    );

  if (tab === "hidden") {
    topics = topics.eq("status", "hidden");
    posts = posts.eq("status", "hidden");
  }

  if (tab === "locked") {
    topics = topics.eq("is_locked", true);
  }

  if (targetId && params.type === "topic") {
    topics = topics.eq("id", targetId);
  }

  if (targetId && params.type === "post") {
    posts = posts.eq("id", targetId);
  }

  const [topicResult, postResult, reportResult, historyResult] =
    await Promise.all([

      ["topics", "hidden", "locked"].includes(tab)
        ? topics
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, to)
        : Promise.resolve(null),

      ["posts", "hidden"].includes(tab)
        ? posts
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, to)
        : Promise.resolve(null),

      tab === "reports"
        ? supabase
            .from("forum_reports")
            .select(
              "id,topic_id,post_id,reason,status,created_at",
              { count: "exact" }
            )
            .in("status", ["pending", "reviewed"])
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, to)
        : Promise.resolve(null),

      tab === "history"
        ? supabase
            .from("forum_moderation_log")
            .select(
              "id,target_type,target_id,action,reason,created_at",
              { count: "exact" }
            )
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, to)
        : Promise.resolve(null),
    ]);

  const reportRows = reportResult?.data ?? [];

  const reportedTopicIds = Array.from(
    new Set(
      reportRows
        .filter(row => row.topic_id && !row.post_id)
        .map(row => row.topic_id!)
    )
  );

  const reportedPostIds = Array.from(
    new Set(
      reportRows
        .filter(row => row.post_id)
        .map(row => row.post_id!)
    )
  );

  const [reportedTopics, reportedPosts] = await Promise.all([

    reportedTopicIds.length
      ? supabase
          .from("forum_topics")
          .select("id,title,body,status,is_locked,editorial_persona_id")
          .in("id", reportedTopicIds)
      : Promise.resolve({ data: [], error: null }),

    reportedPostIds.length
      ? supabase
          .from("forum_posts")
          .select("id,topic_id,body,status,editorial_persona_id")
          .in("id", reportedPostIds)
      : Promise.resolve({ data: [], error: null })

  ]);

  const topicMap = new Map(
    (reportedTopics.data ?? []).map(
      row => [row.id, row] as const
    )
  );

  const postMap = new Map(
    (reportedPosts.data ?? []).map(
      row => [row.id, row] as const
    )
  );

  const loadError =
    reportedTopics.error ||
    reportedPosts.error ||
    pending.error ||
    reviewed.error ||
    topicResult?.error ||
    postResult?.error ||
    reportResult?.error ||
    historyResult?.error;

  const total = Math.max(
    topicResult?.count ?? 0,
    postResult?.count ?? 0,
    reportResult?.count ?? 0,
    historyResult?.count ?? 0
  );

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("bg-BG", {
      timeZone: "Europe/Sofia",
    });

  return (
    <>
    <SondiAdminNavigation active="forum" />
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-10">
      <div className="mx-auto max-w-6xl">

        <Link href="/forum" className="font-bold text-[#177f98]">
          ← На лафче
        </Link>

        <header className="my-5 rounded-3xl bg-[#14596a] p-7 text-white">

          <div className="text-xs font-bold tracking-widest text-[#b8e4ed]">
            ADMINISTRATION
          </div>

          <h1 className="mt-3 text-3xl font-bold">
            Управление на На лафче
          </h1>

<div className="mb-5 mt-4">
  <a
    href="/forum/admin/private-reports"
    className="inline-flex items-center gap-2 rounded-xl border border-[#b8d5dc] bg-white px-4 py-3 text-sm font-bold text-[#14596a] shadow-sm hover:bg-[#edf5f6]"
  >
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#177f98"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-5 2 1.5-5A8.5 8.5 0 1 1 21 11.5Z"/>
      <path d="M12 7v5M12 15h.01"/>
    </svg>
    Докладвани лични съобщения
  </a>
</div>


          <p className="mt-2 text-sm text-[#d9eef2]">
            Обработване на сигнали и управление на съдържанието.
          </p>

        </header>

        <div className="mb-5 grid grid-cols-2 gap-3">

          <div className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
            <div className="text-sm text-[#60757b]">Чакащи решение</div>
            <div className="mt-2 text-3xl font-bold text-[#177f98]">
              {pending.count ?? "—"}
            </div>
          </div>

          <div className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
            <div className="text-sm text-[#60757b]">Приключени сигнали</div>
            <div className="mt-2 text-3xl font-bold text-[#177f98]">
              {reviewed.count ?? "—"}
            </div>
          </div>

        </div>



        <nav className="mb-5 flex flex-wrap gap-2">

          {tabs.map((item) => (
            <Link
              key={item.id}
              href={"/forum/admin?tab=" + item.id}
              className={
                "rounded-xl px-4 py-3 text-sm font-bold " +
                (tab === item.id
                  ? "bg-[#177f98] text-white"
                  : "border border-[#d9e7e9] bg-white text-[#14596a]")
              }
            >
              {item.name}
            </Link>
          ))}

        </nav>

        {params.success === "1" && (
          <p role="status" className="mb-4 rounded-xl bg-green-50 p-4 text-green-800">
            Действието е изпълнено успешно.
          </p>
        )}

        {(loadError || params.error) && (
          <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">
            {params.error || "Част от информацията не може да бъде заредена."}
          </p>
        )}

        <div className="grid gap-4">

          {reportRows.map(report => {

  const isPost = !!report.post_id;

  const topic = !isPost && report.topic_id
    ? topicMap.get(report.topic_id)
    : undefined;

  const post = report.post_id
    ? postMap.get(report.post_id)
    : undefined;

  const target = isPost ? post : topic;

  const availableActions:
    ("none" | "hide" | "lock" | "unlock")[] =
      ["none"];

  if (target?.status === "published") {

    availableActions.push("hide");

    if (!isPost && topic) {
      availableActions.push(
        topic.is_locked ? "unlock" : "lock"
      );
    }

  }

  return (

    <article
      key={report.id}
      className="rounded-2xl border border-[#d9e7e9] bg-white p-5 sm:p-6"
    >

      <div className="flex flex-wrap items-center justify-between gap-3">

        <h2 className="text-lg font-bold text-[#14596a]">
          {isPost
            ? "Докладван коментар"
            : "Докладвана тема"}
        </h2>

        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
          {labels[report.status] ?? report.status}
        </span>

      </div>

      <p className="mt-2 text-xs text-[#60757b]">
        Получен: {formatDate(report.created_at)}
      </p>

      <section className="mt-4 rounded-xl border border-[#d9e7e9] p-4">

        {target ? (

          <>

            <div className="text-xs font-bold text-[#177f98]">
              {labels[target.status] ?? target.status}
{target.editorial_persona_id ? " · Редакционна публикация" : ""}
              {topic?.is_locked ? " · Заключена тема" : ""}
            </div>

            {topic && (
              <h3 className="mt-2 break-words text-lg font-bold text-[#123c48]">
                {topic.title}
              </h3>
            )}

            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#344f55]">
              {target.body}
            </p>

          </>

        ) : (

          <p className="text-sm text-[#60757b]">
            Докладваното съдържание не е достъпно.
          </p>

        )}

      </section>

      <section className="mt-4 rounded-xl bg-[#f2f8f8] p-4">

        <h3 className="text-sm font-bold text-[#14596a]">
          Причина за сигнала
        </h3>

        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#344f55]">
          {report.reason}
        </p>

      </section>

      {target && (

        <Link
          href={
            isPost
              ? "/forum/admin?tab=posts&type=post&target=" + report.post_id
              : "/forum/admin?tab=topics&type=topic&target=" + report.topic_id
          }
          className="mt-3 inline-block text-sm font-bold text-[#177f98]"
        >
          Отвори пълното управление на съдържанието
        </Link>

      )}

      <ReportDecisionForm
        reportId={report.id}
        availableActions={availableActions}
      />

    </article>

  );

})}

          {(topicResult?.data ?? []).map((topic) => (

            <article key={topic.id} className="rounded-2xl border border-[#d9e7e9] bg-white p-5">

              <div className="text-xs font-bold text-[#177f98]">
                Тема · {labels[topic.status] ?? topic.status}
{topic.editorial_persona_id ? " · Редакционна публикация" : ""}
                {topic.is_locked ? " · Заключена" : ""}
                {topic.is_pinned ? " · Закачена" : ""}
              </div>

              <h2 className="mt-2 break-words text-lg font-bold text-[#123c48]">
                {topic.title}
              </h2>

              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#14596a]">
                  Пълно съдържание
                </summary>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#344f55]">
                  {topic.body}
                </p>
              </details>

              <p className="mt-2 text-xs text-[#60757b]">
                {formatDate(topic.created_at)}
              </p>

              {topic.status === "published" && (
                <Link
                  href={"/forum/topic/" + topic.id}
                  className="mt-3 inline-block text-sm font-bold text-[#177f98]"
                >
                  Отвори разговора
                </Link>
              )}

              <ModerationForm
                type="topic"
                id={topic.id}
                actions={
                  topic.status === "published"
                    ? [
                        "hide",
                        topic.is_locked ? "unlock" : "lock",
                        topic.is_pinned ? "unpin" : "pin",
                      ]
                    : topic.status === "hidden"
                      ? ["restore"]
                      : []
                }
              />

            </article>
          ))}

          {(postResult?.data ?? []).map((post) => (

            <article key={post.id} className="rounded-2xl border border-[#d9e7e9] bg-white p-5">

              <div className="text-xs font-bold text-[#177f98]">
                Коментар · {labels[post.status] ?? post.status}
{post.editorial_persona_id ? " · Редакционна публикация" : ""}
              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-[#344f55]">
                {post.body}
              </p>

              <p className="mt-2 text-xs text-[#60757b]">
                {formatDate(post.created_at)}
              </p>

              <Link
                href={"/forum/admin?tab=topics&type=topic&target=" + post.topic_id}
                className="mt-3 inline-block text-sm font-bold text-[#177f98]"
              >
                Прегледай основната тема
              </Link>

              <ModerationForm
                type="post"
                id={post.id}
                actions={
                  post.status === "published"
                    ? ["hide"]
                    : post.status === "hidden"
                      ? ["restore"]
                      : []
                }
              />

            </article>
          ))}

          {(historyResult?.data ?? []).map((item) => (

            <article key={item.id} className="rounded-xl border border-[#d9e7e9] bg-white p-4">

              <strong className="text-[#14596a]">
                {labels[item.action] ?? item.action}
              </strong>

              <p className="mt-1 break-words text-sm text-[#60757b]">
                {item.reason || "Без допълнителна причина"}
              </p>

              <p className="mt-2 text-xs text-[#60757b]">
                {item.target_type} · {formatDate(item.created_at)}
              </p>

            </article>
          ))}

          {!loadError && total === 0 && (
            <div className="rounded-2xl border border-[#d9e7e9] bg-white p-8 text-center text-[#60757b]">
              Няма записи в този раздел.
            </div>
          )}

        </div>

        <nav className="mt-6 flex justify-between text-sm font-bold text-[#177f98]">

          {page > 1 ? (
            <Link href={"?tab=" + tab + "&page=" + (page - 1)}>
              ← Предишна
            </Link>
          ) : <span />}

          {total > page * 30 && page < 10000 && (
            <Link href={"?tab=" + tab + "&page=" + (page + 1)}>
              Следваща →
            </Link>
          )}

        </nav>

      </div>
    </main>
    </>
  );
}