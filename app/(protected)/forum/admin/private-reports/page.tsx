import Link from "next/link";
import { redirect, notFound } from "next/navigation";

import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

import ReviewForm from "./ReviewForm";
import EditorialReviewForm from "./EditorialReviewForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Докладвани лични съобщения | Администрация",
  robots: {
    index: false,
    follow: false
  }
};

const reasons: Record<string, string> = {
  spam: "Спам или нежелана реклама",
  harassment: "Обиди и тормоз",
  threats: "Заплахи",
  fraud: "Измама",
  inappropriate: "Неподходящо съдържание",
  other: "Друга причина"
};

const statuses: Record<string, string> = {
  pending: "Чака преглед",
  reviewed: "Прегледан – без автоматична санкция",
  dismissed: "Неоснователен сигнал",
  action_taken: "Отбелязано административно действие"
};

function dateLabel(value: string) {

  return new Intl.DateTimeFormat("bg-BG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Sofia"
  }).format(new Date(value));

}

export default async function PrivateReportsPage({
  searchParams
}: {
  searchParams: Promise<{
    status?: string;
    page?: string;
  }>;
}) {

  const supabase = await createClient();

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const permission =
    await supabase.rpc("forum_is_admin");

  if (
    permission.error ||
    permission.data !== true
  ) {
    notFound();
  }

  // Administrative credentials are used only
  // after verifying the current user's role.

  const admin = createAdminClient();

  const editorialReports = await admin
    .from("forum_editorial_message_reports")
    .select(
      "id,reporter_id,persona_id,reason,details,message_snapshot,message_created_at,ai_assisted,status,created_at,reviewed_at,moderator_note",
      { count: "exact" }
    )
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(100);

  const query = await searchParams;

  const filter =
    typeof query.status === "string" &&
    (
      query.status === "all" ||
      Object.hasOwn(statuses, query.status)
    )
      ? query.status
      : "pending";

  const rawPage = Number(query.page ?? "1");

  const page =
    Number.isSafeInteger(rawPage) &&
    rawPage > 0 &&
    rawPage <= 10000
      ? rawPage
      : 1;

  const pageSize = 20;
  const start = (page - 1) * pageSize;

  let reportQuery = admin
    .from("forum_private_reports")
    .select(
      [
        "id",
        "message_id",
        "reporter_username",
        "reported_username",
        "reporter_id",
        "reported_user_id",
        "reason",
        "details",
        "message_snapshot",
        "message_created_at",
        "attachment_count",
        "status",
        "created_at",
        "reviewed_at",
        "moderator_note"
      ].join(","),
      { count: "exact" }
    );

  if (filter !== "all") {
    reportQuery = reportQuery.eq("status", filter);
  }

  const [reports, pending] = await Promise.all([

    reportQuery
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(start, start + pageSize - 1),

    admin
      .from("forum_private_reports")
      .select("id", {
        count: "exact",
        head: true
      })
      .eq("status", "pending")

  ]);

  type Report = {
    id: string;
    message_id: string | null;
    reporter_username: string;
    reported_username: string;
    reporter_id: string | null;
    reported_user_id: string | null;
    reason: string;
    details: string;
    message_snapshot: string;
    message_created_at: string;
    attachment_count: number;
    status: string;
    created_at: string;
    reviewed_at: string | null;
    moderator_note: string | null;
  };

  const rows =
    (reports.data ?? []) as unknown as Report[];

  type ReportImage = {
    id: string;
    message_id: string;
    uploader_id: string;
    recipient_id: string;
    width: number;
    height: number;
  };

  const reportedMessageIds = Array.from(
    new Set(
      rows
        .filter(row =>
          row.message_id &&
          row.attachment_count > 0
        )
        .map(row => row.message_id!)
    )
  );

  const imageResult = reportedMessageIds.length
    ? await admin
        .from("forum_private_attachments")
        .select(
          "id,message_id,uploader_id,recipient_id,width,height"
        )
        .in("message_id", reportedMessageIds)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(80)
    : { data: [], error: null };

  const reportImages =
    (imageResult.data ?? []) as ReportImage[];

  function imagesFor(report: Report) {

    if (
      !report.message_id ||
      !report.reporter_id ||
      !report.reported_user_id
    ) return [];

    return reportImages
      .filter(image =>
        image.message_id === report.message_id &&
        image.uploader_id === report.reported_user_id &&
        image.recipient_id === report.reporter_id
      )
      .slice(0, Math.min(4, report.attachment_count));

  }

  return (

    <main className="min-h-screen bg-[#eff7f7] px-3 py-6 sm:px-6">

      <div className="mx-auto max-w-5xl">

        <Link
          href="/forum/admin"
          className="font-bold text-[#177f98]"
        >
          ← Администрация на На лафче
        </Link>

        <div className="mb-5 mt-5 flex flex-wrap items-center justify-between gap-3">

          <div>

            <h1 className="text-2xl font-bold text-[#14596a]">
              Докладвани лични съобщения
            </h1>

            <p className="mt-1 text-sm text-[#60757b]">
              Докладвани лични съобщения
            </p>

          </div>

          <div className="rounded-xl border border-[#d9e7e9] bg-white px-5 py-3">

            <span className="text-sm text-[#60757b]">
              Чакащи преглед:{" "}
            </span>

            <strong className="text-xl text-[#177f98]">
              {pending.error
                ? "—"
                : pending.count ?? 0}
            </strong>

          </div>

        </div>

        <p className="mb-5 rounded-xl border border-[#d9e7e9] bg-white p-4 text-sm leading-relaxed text-[#60757b]">
          Тук се показва само съдържанието,
          което потребителите са докладвали.
          Останалата лична кореспонденция
          не е включена в този панел.
        </p>

        <section className="mb-6 rounded-2xl border border-[#d9e7e9] bg-white p-5">

          <h2 className="text-lg font-bold text-[#14596a]">
            Сигнали за редакционни разговори
          </h2>

          <p className="mt-1 text-sm text-[#60757b]">
            Чакащи преглед: {editorialReports.count ?? 0}
          </p>

          {editorialReports.error ? (
            <p className="mt-3 text-red-700">
              Сигналите не могат да бъдат заредени.
            </p>
          ) : !editorialReports.data?.length ? (
            <p className="mt-3 text-sm text-[#60757b]">
              Няма чакащи сигнали.
            </p>
          ) : (
            <div className="mt-4 grid gap-4">
              {editorialReports.data.map(report => (
                <article
                  key={report.id}
                  className="rounded-xl border border-[#d9e7e9] p-4"
                >
                  <h3 className="font-bold text-[#14596a]">
                    {reasons[report.reason] ?? "Сигнал"}
                  </h3>

                  <p className="mt-2 text-xs text-[#60757b]">
                    {dateLabel(report.created_at)}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-4 text-sm">
                    {report.reporter_id && (
                      <Link
                        href={"/forum/user/" + report.reporter_id}
                        className="font-bold text-[#177f98]"
                      >
                        Докладващ потребител
                      </Link>
                    )}

                    {report.persona_id && (
                      <Link
                        href={"/forum/editorial/" + report.persona_id}
                        className="font-bold text-[#177f98]"
                      >
                        Докладван участник
                      </Link>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-[#f5fafa] p-4">
                    {report.message_snapshot}
                  </p>

                  {report.ai_assisted && (
                    <p className="mt-2 text-xs text-[#60757b]">
                      AI подпомогнат отговор
                    </p>
                  )}

                  {report.details && (
                    <p className="mt-3 whitespace-pre-wrap break-words text-sm">
                      {report.details}
                    </p>
                  )}

                  <EditorialReviewForm reportId={report.id} />
                </article>
              ))}
            </div>
          )}

        </section>

        <nav className="mb-5 flex flex-wrap gap-2">

          {[
            ["pending", "Чакащи"],
            ["reviewed", "Прегледани"],
            ["dismissed", "Неоснователни"],
            ["action_taken", "С отбелязано действие"],
            ["all", "Всички"]
          ].map(([value, label]) => (

            <Link
              key={value}
              href={
                "/forum/admin/private-reports?status=" +
                value
              }
              aria-current={
                filter === value ? "page" : undefined
              }
              className={
                "rounded-xl border px-4 py-2.5 text-sm font-bold " +
                (filter === value
                  ? "border-[#177f98] bg-[#177f98] text-white"
                  : "border-[#d9e7e9] bg-white text-[#14596a]")
              }
            >
              {label}
            </Link>

          ))}

        </nav>

        {reports.error ? (

          <p
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-red-700"
          >
            Сигналите временно не могат да бъдат заредени.
          </p>

        ) : !rows.length ? (

          <div className="rounded-2xl border border-[#d9e7e9] bg-white p-8 text-center text-[#60757b]">
            Няма сигнали в тази категория.
          </div>

        ) : (

          <div className="grid gap-4">

            {rows.map(report => (

              <article
                key={report.id}
                className="rounded-2xl border border-[#d9e7e9] bg-white p-4 shadow-sm sm:p-6"
              >

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <h2 className="text-lg font-bold text-[#14596a]">
                    {reasons[report.reason] ?? "Сигнал"}
                  </h2>

                  <span className={
                    "rounded-full px-3 py-1 text-xs font-bold " +
                    (report.status === "pending"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-[#edf5f6] text-[#14596a]")
                  }>
                    {statuses[report.status] ?? report.status}
                  </span>

                </div>

                <p className="mt-2 text-xs text-[#60757b]">
                  Получен: {dateLabel(report.created_at)}
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">

                  <div className="rounded-xl bg-[#f5fafa] p-3">

                    <p className="text-xs text-[#60757b]">
                      Докладващ потребител
                    </p>

                    {report.reporter_id ? (

                      <Link
                        href={"/forum/user/" + report.reporter_id}
                        className="mt-1 block break-words font-bold text-[#177f98]"
                      >
                        {report.reporter_username}
                      </Link>

                    ) : (

                      <p className="mt-1 break-words font-bold">
                        {report.reporter_username}
                      </p>

                    )}

                  </div>

                  <div className="rounded-xl bg-[#f5fafa] p-3">

                    <p className="text-xs text-[#60757b]">
                      Докладван потребител
                    </p>

                    {report.reported_user_id ? (

                      <Link
                        href={"/forum/user/" + report.reported_user_id}
                        className="mt-1 block break-words font-bold text-[#177f98]"
                      >
                        {report.reported_username}
                      </Link>

                    ) : (

                      <p className="mt-1 break-words font-bold">
                        {report.reported_username}
                      </p>

                    )}

                  </div>

                </div>

                <section className="mt-4 rounded-xl border border-[#d9e7e9] p-4">

                  <h3 className="text-sm font-bold text-[#14596a]">
                    Докладвано съобщение
                  </h3>

                  <p className="mt-1 text-xs text-[#60757b]">
                    {dateLabel(report.message_created_at)}
                  </p>

                  <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed text-[#173f48]">
                    {report.message_snapshot ||
                      "Съобщение без текст"}
                  </p>

                  {report.attachment_count > 0 && (

                    <div className="mt-4">

                      <p className="text-sm font-bold text-[#177f98]">
                        Докладвани снимки:{" "}
                        {report.attachment_count}
                      </p>

                      {imageResult.error ? (

                        <p className="mt-2 text-sm text-red-700">
                          Снимките временно не могат
                          да бъдат заредени.
                        </p>

                      ) : (

                        <>

                          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">

                            {imagesFor(report).map(image => {

                              const url =
                                "/api/forum/admin/private-reports/" +
                                encodeURIComponent(report.id) +
                                "/media/" +
                                encodeURIComponent(image.id);

                              return (

                                <a
                                  key={image.id}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="overflow-hidden rounded-xl border border-[#d9e7e9] bg-[#f5fafa]"
                                  aria-label="Преглед на докладвана снимка"
                                >

                                  <img
                                    src={url}
                                    alt="Докладвана снимка"
                                    loading="lazy"
                                    width={image.width}
                                    height={image.height}
                                    className="aspect-square w-full object-contain"
                                  />

                                  <span className="block p-2 text-center text-xs font-bold text-[#177f98]">
                                    Отвори снимката
                                  </span>

                                </a>

                              );

                            })}

                          </div>

                          {imagesFor(report).length <
                            report.attachment_count && (

                            <p className="mt-2 text-xs text-[#60757b]">
                              Част от оригиналните снимки
                              вече не са достъпни.
                            </p>

                          )}

                        </>

                      )}

                    </div>

                  )}

                </section>

                {!!report.details && (

                  <section className="mt-4 rounded-xl bg-[#f5fafa] p-4">

                    <h3 className="text-sm font-bold text-[#14596a]">
                      Допълнителна информация
                    </h3>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#173f48]">
                      {report.details}
                    </p>

                  </section>

                )}

                {report.reviewed_at && (

                  <div className="mt-4 rounded-xl bg-[#f5fafa] p-3 text-sm text-[#60757b]">

                    Последен преглед:{" "}
                    {dateLabel(report.reviewed_at)}

                    {!!report.moderator_note && (

                      <p className="mt-2 whitespace-pre-wrap break-words">
                        {report.moderator_note}
                      </p>

                    )}

                  </div>

                )}

                <ReviewForm
                  key={report.id + ":" + report.status}
                  reportId={report.id}
                  currentStatus={report.status}
                  initialNote={report.moderator_note ?? ""}
                />

              </article>

            ))}

          </div>

        )}

        {!reports.error &&
          (page > 1 ||
            (reports.count ?? 0) > page * pageSize) && (

          <nav className="mt-5 flex justify-between text-sm font-bold text-[#177f98]">

            {page > 1 ? (

              <Link
                href={
                  "/forum/admin/private-reports?status=" +
                  filter + "&page=" + (page - 1)
                }
              >
                ← Предишна
              </Link>

            ) : <span />}

            {(reports.count ?? 0) > page * pageSize &&
              page < 10000 && (

              <Link
                href={
                  "/forum/admin/private-reports?status=" +
                  filter + "&page=" + (page + 1)
                }
              >
                Следваща →
              </Link>

            )}

          </nav>

        )}

      </div>

    </main>

  );

}