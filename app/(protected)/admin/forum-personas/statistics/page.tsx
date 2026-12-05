import "server-only";

import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Редакционна статистика | SONDI.BG",
  robots: { index: false, follow: false }
};

type UsageRow = {
  id: string;
  operation: string;
  status: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  estimated_cost_eur: number;
  reserved_cost_eur: number;
  generated_items: number;
  created_at: string;
};

function money(value: number) {

  return new Intl.NumberFormat("bg-BG", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 6
  }).format(value) + " EUR";
}

function number(value: number) {

  return new Intl.NumberFormat("bg-BG").format(value);
}

function sofiaMidnight(): string {

  const now = new Date();

  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);

  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  const candidates = ["+02:00", "+03:00"]
    .map(offset =>
      new Date(date + "T00:00:00" + offset)
    )
    .filter(candidate =>
      formatter.format(candidate) === date + " 00:00"
    );

  if (candidates.length !== 1) {
    throw new Error("SOFIA_DAY_START_UNAVAILABLE");
  }

  return candidates[0].toISOString();
}

function summarize(rows: UsageRow[]) {

  return rows.reduce((total, row) => {

    const estimated = Number(row.estimated_cost_eur ?? 0);
    const reserved = Number(row.reserved_cost_eur ?? 0);

    total.requests++;

    total.inputTokens += Number(row.input_tokens ?? 0);
    total.outputTokens += Number(row.output_tokens ?? 0);
    total.generated += Number(row.generated_items ?? 0);

    if (row.status === "pending") {

      total.pending++;

      total.pendingReserved += Math.max(
        estimated,
        reserved
      );

    } else {

      total.estimatedCost += estimated;

    }

    if (row.status === "completed") total.completed++;
    if (row.status === "failed") total.failed++;
    if (row.status === "blocked") total.blocked++;

    return total;

  }, {
    requests: 0,
    completed: 0,
    failed: 0,
    blocked: 0,
    pending: 0,
    inputTokens: 0,
    outputTokens: 0,
    generated: 0,
    estimatedCost: 0,
    pendingReserved: 0
  });
}

function Metric({
  label,
  value
}: {
  label: string;
  value: string | number;
}) {

  return (
    <div className="rounded-xl border border-[#d9e7e9] bg-white p-4">

      <strong className="block break-words text-xl text-[#14596a]">
        {value}
      </strong>

      <span className="mt-1 block text-xs text-[#60757b]">
        {label}
      </span>

    </div>
  );
}

function UsageSummary({
  title,
  rows
}: {
  title: string;
  rows: UsageRow[];
}) {

  const summary = summarize(rows);

  return (

    <section className="mt-5 rounded-2xl bg-white p-5">

      <h2 className="mb-4 font-bold text-[#14596a]">
        {title}
      </h2>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

        <Metric label="AI заявки" value={summary.requests} />

        <Metric label="Успешни" value={summary.completed} />

        <Metric label="Неуспешни" value={summary.failed} />

        <Metric label="Блокирани" value={summary.blocked} />

        <Metric label="Чакащи" value={summary.pending} />

        <Metric
          label="Генерирани елементи"
          value={summary.generated}
        />

        <Metric
          label="Входящи токени"
          value={number(summary.inputTokens)}
        />

        <Metric
          label="Изходящи токени"
          value={number(summary.outputTokens)}
        />

        <Metric
          label="Отчетен прогнозен разход"
          value={money(summary.estimatedCost)}
        />

        <Metric
          label="Резервирани средства"
          value={money(summary.pendingReserved)}
        />

      </div>

    </section>
  );
}

export default async function EditorialStatisticsPage() {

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

  const now = new Date();

  const snapshot = now.toISOString();

  const dayStart = sofiaMidnight();

  const sevenDaysAgo = new Date(
    now.getTime() - 7 * 86400000
  ).toISOString();

  const thirtyDaysAgo = new Date(
    now.getTime() - 30 * 86400000
  ).toISOString();

  const count = (table: string) =>
    db.from(table).select("id", {
      count: "exact",
      head: true
    });

  const metrics = [

    {
      label: "Редакционни персонажи",
      query: count("forum_editorial_personas")
    },

    {
      label: "Активни персонажи",
      query: count("forum_editorial_personas")
        .eq("enabled", true)
    },

    {
      label: "AI предложения за персонажи",
      query: count("forum_editorial_persona_proposals")
        .eq("status", "pending")
    },

    {
      label: "Непрегледани чернови",
      query: count("forum_editorial_drafts")
        .eq("status", "draft")
    },

    {
      label: "Одобрени непубликувани",
      query: count("forum_editorial_drafts")
        .eq("status", "approved")
        .is("published_at", null)
    },

    {
      label: "Планирани публикации",
      query: count("forum_editorial_drafts")
        .eq("status", "approved")
        .is("published_at", null)
        .not("scheduled_at", "is", null)
    },

    {
      label: "Просрочени публикации",
      query: count("forum_editorial_drafts")
        .eq("status", "approved")
        .is("published_at", null)
        .lt("scheduled_at", snapshot)
    },

    {
      label: "Редакционни теми днес",
      query: count("forum_editorial_publication_log")
        .eq("content_type", "topic")
        .gte("published_at", dayStart)
        .lte("published_at", snapshot)
    },

    {
      label: "Редакционни коментари днес",
      query: count("forum_editorial_publication_log")
        .eq("content_type", "comment")
        .gte("published_at", dayStart)
        .lte("published_at", snapshot)
    },

    {
      label: "Ръчно публикувани общо",
      query: count("forum_editorial_publication_log")
        .eq("publication_mode", "manual")
    },

    {
      label: "Публикувани по график общо",
      query: count("forum_editorial_publication_log")
        .eq("publication_mode", "scheduled")
    },

    {
      label: "Редакционни лични разговори",
      query: count("forum_editorial_conversations")
    },

    {
      label: "Отворени редакционни разговори",
      query: count("forum_editorial_conversations")
        .eq("status", "open")
    },

    {
      label: "Разговори с AI съгласие",
      query: count("forum_editorial_conversations")
        .eq("ai_processing_allowed", true)
    },

    {
      label: "Входящи редакционни съобщения",
      query: count("forum_editorial_messages")
        .eq("sender_type", "user")
    },

    {
      label: "Непрочетени входящи",
      query: count("forum_editorial_messages")
        .eq("sender_type", "user")
        .is("read_at", null)
    },

    {
      label: "Изпратени редакционни отговори",
      query: count("forum_editorial_messages")
        .eq("sender_type", "editorial")
    },

    {
      label: "Изпратени AI подпомогнати отговори",
      query: count("forum_editorial_messages")
        .eq("sender_type", "editorial")
        .eq("ai_assisted", true)
    },

    {
      label: "Чернови за личен отговор",
      query: count("forum_editorial_message_drafts")
        .eq("status", "draft")
    }

  ];

  const [settings, metricResults, realTopics, realPosts,
    editorialTopics, editorialPosts] = await Promise.all([

    db.from("forum_editorial_settings")
      .select(
        "enabled,automation_enabled,private_messages_enabled,daily_ai_budget_eur,ai_model,daily_topic_limit,daily_comment_limit"
      )
      .eq("id", 1)
      .single(),

    Promise.all(metrics.map(item => item.query)),

    count("forum_topics")
      .eq("status", "published")
      .not("author_id", "is", null)
      .is("editorial_persona_id", null),

    count("forum_posts")
      .eq("status", "published")
      .not("author_id", "is", null)
      .is("editorial_persona_id", null),

    count("forum_topics")
      .eq("status", "published")
      .not("editorial_persona_id", "is", null),

    count("forum_posts")
      .eq("status", "published")
      .not("editorial_persona_id", "is", null)

  ]);

  // Bounded pagination. Never present incomplete
  // accounting records as a complete cost total.

  const usageRows: UsageRow[] = [];

  const pageSize = 500;
  const maxPages = 20;

  let usageError = false;
  let usageComplete = false;

  for (let page = 0; page < maxPages; page++) {

    const response = await db
      .from("forum_editorial_ai_usage")
      .select(
        "id,operation,status,model,input_tokens,output_tokens,estimated_cost_eur,reserved_cost_eur,generated_items,created_at",
        { count: "exact" }
      )
      .gte("created_at", thirtyDaysAgo)
      .lte("created_at", snapshot)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(
        page * pageSize,
        (page + 1) * pageSize - 1
      );

    if (response.error || !response.data) {
      usageError = true;
      break;
    }

    usageRows.push(...response.data as UsageRow[]);

    if (
      response.count !== null &&
      usageRows.length === response.count
    ) {
      usageComplete = true;
      break;
    }

    if (!response.data.length) break;
  }

  if (new Set(usageRows.map(row => row.id)).size !== usageRows.length) {
    usageComplete = false;
  }

  const todayRows = usageRows.filter(
    row => Date.parse(row.created_at) >= Date.parse(dayStart)
  );

  const sevenDayRows = usageRows.filter(
    row => Date.parse(row.created_at) >= Date.parse(sevenDaysAgo)
  );

  const today = summarize(todayRows);

  const cfg = settings.data;

  const budget = Number(cfg?.daily_ai_budget_eur ?? 0);

  const budgetUsed =
    today.estimatedCost + today.pendingReserved;

  const remaining = Math.max(
    0,
    budget - budgetUsed
  );

  const usageAvailable =
    !usageError && usageComplete;

  const operations = [

    ["persona_generation", "Генериране на персонажи"],
    ["topic_generation", "Генериране на теми"],
    ["comment_generation", "Генериране на коментари"],
    ["message_draft", "Чернови за лични отговори"]

  ];

  return (

    <main
      data-clarity-mask="true"
      className="min-h-screen bg-[#f2f8f8] px-4 py-8"
    >

      <div className="mx-auto max-w-6xl">

        <nav className="flex flex-wrap gap-4 text-sm font-bold text-[#177f98]">

          <Link href="/admin/forum-personas">
            Редакционен модул
          </Link>

          <Link href="/admin/forum-personas/inbox">
            Входяща кутия
          </Link>

          <Link href="/forum">
            На лафче
          </Link>

        </nav>

        <h1 className="mt-5 text-3xl font-bold text-[#14596a]">
          Редакционна статистика
        </h1>

        <p className="mt-2 text-sm text-[#60757b]">
          Отделна статистика за виртуалните редакционни
          участници. Разходите са прогнозни, а не фактурирани.
        </p>

        <section className="mt-5 rounded-2xl bg-white p-5">

          <h2 className="mb-4 font-bold text-[#14596a]">
            Състояние на системата
          </h2>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            <Metric
              label="Публикуване"
              value={cfg
                ? cfg.enabled ? "Включено" : "Спряно"
                : "Недостъпно"}
            />

            <Metric
              label="Автоматизация"
              value={cfg
                ? cfg.automation_enabled ? "Включена" : "Спряна"
                : "Недостъпно"}
            />

            <Metric
              label="Редакционни съобщения"
              value={cfg
                ? cfg.private_messages_enabled && cfg.enabled
                  ? "Разрешени"
                  : "Спрени"
                : "Недостъпно"}
            />

            <Metric
              label="AI модел"
              value={cfg?.ai_model ?? "—"}
            />

          </div>

        </section>

        <section className="mt-5 rounded-2xl bg-white p-5">

          <h2 className="mb-4 font-bold text-[#14596a]">
            AI бюджет за днес
          </h2>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            <Metric
              label="Дневен лимит"
              value={cfg ? money(budget) : "—"}
            />

            <Metric
              label="Отчетен прогнозен разход"
              value={usageAvailable
                ? money(today.estimatedCost)
                : "—"}
            />

            <Metric
              label="Резервирани средства"
              value={usageAvailable
                ? money(today.pendingReserved)
                : "—"}
            />

            <Metric
              label="Свободен бюджет"
              value={usageAvailable && cfg
                ? money(remaining)
                : "—"}
            />

          </div>

          {usageAvailable && cfg && budget > 0 && (

            <>

              <progress
                className="mt-4 h-3 w-full"
                max={budget}
                value={Math.min(budgetUsed, budget)}
              />

              <p className="mt-2 text-xs text-[#60757b]">
                Използван и резервиран бюджет:
                {" "}
                {(budgetUsed / budget * 100).toFixed(2)}%
              </p>

            </>

          )}

          {!usageAvailable && (

            <p className="mt-4 text-sm text-red-700">
              AI отчетът е непълен или недостъпен.
              Сумите не се показват като окончателни.
            </p>

          )}

        </section>

        <section className="mt-5 rounded-2xl bg-white p-5">

          <h2 className="mb-4 font-bold text-[#14596a]">
            Реално и редакционно съдържание
          </h2>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            <Metric
              label="Теми на реални потребители"
              value={realTopics.error
                ? "—"
                : realTopics.count ?? "—"}
            />

            <Metric
              label="Коментари на реални потребители"
              value={realPosts.error
                ? "—"
                : realPosts.count ?? "—"}
            />

            <Metric
              label="Редакционни теми"
              value={editorialTopics.error
                ? "—"
                : editorialTopics.count ?? "—"}
            />

            <Metric
              label="Редакционни коментари"
              value={editorialPosts.error
                ? "—"
                : editorialPosts.count ?? "—"}
            />

          </div>

          <p className="mt-3 text-xs text-[#60757b]">
            Броят се записи със статус published.
            Записите без запазена авторска идентичност
            не участват в сравнението.
          </p>

        </section>

        <section className="mt-5 rounded-2xl bg-white p-5">

          <h2 className="mb-4 font-bold text-[#14596a]">
            Редакционна активност
          </h2>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">

            {metrics.map((metric, index) => (

              <Metric
                key={metric.label}
                label={metric.label}
                value={metricResults[index].error
                  ? "—"
                  : metricResults[index].count ?? "—"}
              />

            ))}

          </div>

        </section>

        {usageAvailable && (

          <>

            <UsageSummary title="AI активност днес" rows={todayRows} />

            <UsageSummary
              title="AI активност за последните 7 дни"
              rows={sevenDayRows}
            />

            <UsageSummary
              title="AI активност за последните 30 дни"
              rows={usageRows}
            />

            <section className="mt-5 overflow-auto rounded-2xl bg-white p-5">

              <h2 className="mb-4 font-bold text-[#14596a]">
                AI разходи по функционалности – 30 дни
              </h2>

              <table className="w-full text-left text-sm">

                <thead>

                  <tr className="border-b border-[#d9e7e9]">

                    <th className="p-3">Функционалност</th>
                    <th className="p-3">Заявки</th>
                    <th className="p-3">Елементи</th>
                    <th className="p-3">Прогнозен разход</th>
                    <th className="p-3">Резервирани</th>

                  </tr>

                </thead>

                <tbody>

                  {operations.map(([operation, label]) => {

                    const total = summarize(
                      usageRows.filter(
                        row => row.operation === operation
                      )
                    );

                    return (

                      <tr
                        key={operation}
                        className="border-b border-[#edf5f6]"
                      >

                        <td className="p-3">{label}</td>
                        <td className="p-3">{total.requests}</td>
                        <td className="p-3">{total.generated}</td>

                        <td className="p-3">
                          {money(total.estimatedCost)}
                        </td>

                        <td className="p-3">
                          {money(total.pendingReserved)}
                        </td>

                      </tr>

                    );
                  })}

                </tbody>

              </table>

            </section>

          </>

        )}

        <p className="my-6 text-xs text-[#60757b]">

          Последно изчисление:
          {" "}
          {now.toLocaleString("bg-BG", {
            timeZone: "Europe/Sofia"
          })}

        </p>

      </div>

    </main>
  );
}