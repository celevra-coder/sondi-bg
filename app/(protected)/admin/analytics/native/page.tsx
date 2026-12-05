import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const labels: Record<string, string> = {
  map_open: "Отваряния на картата",
  map_layer_select: "Избор на картографски слой",
  location_search: "Търсения на местоположение",
  depth_analysis_start: "Стартирани дълбочинни анализи",
  depth_analysis_complete: "Визуализирани дълбочинни анализи",
  depth_analysis_unavailable: "Недостъпни анализи",
  depth_analysis_reopen: "Повторно отворени анализи",
  borehole_view: "Разглеждания на сондажи",
  mineral_water_view: "Минерални находища",
  luna_open: "Отваряния на Луна",
  luna_question: "Обработени въпроси към Луна",
  forum_view: "Посещения на форума",
  forum_topic_create: "Нови теми",
  forum_reply: "Публикувани отговори",
  registration_complete: "Регистрационни събития",
  report_download: "Генерирани PDF доклади",
  mobile_open: "Мобилна активност",
  documented: "Документални интервали",
  predicted: "Прогнозни интервали",
  regional: "Регионален анализ",
  unavailable: "Недостъпен анализ",
  guest: "Гости",
  registered: "Регистрирани потребители",
  desktop: "Компютър",
  mobile_web: "Мобилен уеб",
  android: "Android",
  ios: "iOS",
  unknown: "Неопределено",
  national: "Национално",
  geology: "Геология",
  groundwater: "Подземни води",
  mineral_water: "Минерални води",
  faults: "Разломи",
  seismic: "Сеизмичност",
  boreholes: "Сондажи",
  monitoring: "Мониторинг",
  water_abstraction: "Водовземане",
  hydrogeology: "Хидрогеология",
  soil: "Почви",
  terrain: "Релеф",
  blagoevgrad: "Благоевград",
  burgas: "Бургас",
  varna: "Варна",
  veliko_tarnovo: "Велико Търново",
  vidin: "Видин",
  vratsa: "Враца",
  gabrovo: "Габрово",
  dobrich: "Добрич",
  kardzhali: "Кърджали",
  kyustendil: "Кюстендил",
  lovech: "Ловеч",
  montana: "Монтана",
  pazardzhik: "Пазарджик",
  pernik: "Перник",
  pleven: "Плевен",
  plovdiv: "Пловдив",
  razgrad: "Разград",
  ruse: "Русе",
  silistra: "Силистра",
  sliven: "Сливен",
  smolyan: "Смолян",
  sofia_city: "София-град",
  sofia_region: "София-област",
  stara_zagora: "Стара Загора",
  targovishte: "Търговище",
  haskovo: "Хасково",
  shumen: "Шумен",
  yambol: "Ямбол"
};

type Row = {
  event_name: string;
  region: string | null;
  map_type: string | null;
  interest: string | null;
  user_type: string | null;
  section: string | null;
  platform: string | null;
  outcome: string | null;
  event_count: number;
};

function localDay() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const get = (key: string) =>
    parts.find(p => p.type === key)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function shiftDay(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function summarize(rows: Row[], key: keyof Row) {
  const counts = new Map<string, number>();

  for (const row of rows) {
    const value = String(row[key] ?? "unknown") || "unknown";
    counts.set(
      value,
      (counts.get(value) ?? 0) + Number(row.event_count)
    );
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1]);
}

function Breakdown({
  title,
  values
}: {
  title: string;
  values: [string, number][];
}) {
  const max = Math.max(1, ...values.map(v => v[1]));

  return (
    <section style={{
      border: "1px solid #dbe5e8",
      borderRadius: 16,
      background: "#ffffff",
      padding: 20,
      color: "#173b45"
    }}>
      <h2 style={{fontSize: 18, marginBottom: 18}}>
        {title}
      </h2>

      {values.length === 0 && (
        <p style={{color:"#64748b"}}>
          Все още няма отчетени събития.
        </p>
      )}

      {values.map(([key, count]) => (
        <div key={key} style={{marginBottom: 14}}>
          <div style={{
            display:"flex",
            justifyContent:"space-between",
            gap:12,
            fontSize:14
          }}>
            <span>{labels[key] ?? key}</span>
            <strong>{count.toLocaleString("bg-BG")}</strong>
          </div>
          <div style={{
            height:6,
            marginTop:6,
            borderRadius:8,
            background:"#e8eff1"
          }}>
            <div style={{
              height:6,
              borderRadius:8,
              background:"#0891b2",
              width:`${count / max * 100}%`
            }}/>
          </div>
        </div>
      ))}
    </section>
  );
}

export default async function NativeAnalyticsPage({
  searchParams
}: {
  searchParams: Promise<{days?: string}>
}) {
  const supabase = await createClient();
  const {data:{user}, error} = await supabase.auth.getUser();

  if (error || !user) notFound();

  const db = createAdminClient();

  const membership = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership.error || !membership.data) notFound();

  const params = await searchParams;
  const requested = Number(params.days ?? 30);
  const days = [7,30,90].includes(requested) ? requested : 30;

  const today = localDay();
  const start = shiftDay(today, -days);
  const previousStart = shiftDay(start, -days);

  const fields =
    "day,event_name,region,map_type,interest,user_type,section,platform,outcome,event_count";

  const rows: (Row & {day:string})[] = [];
  let failed = false;
  let truncated = false;

  for (let offset = 0; offset < 100000; offset += 1000) {
    const result = await db
      .from("sondi_native_analytics_daily")
      .select(fields)
      .gte("day", previousStart)
      .lt("day", today)
      .order("day")
      .order("event_name")
      .order("region")
      .order("map_type")
      .order("interest")
      .order("user_type")
      .order("section")
      .order("platform")
      .order("outcome")
      .range(offset, offset + 999);

    if (result.error) {
      failed = true;
      break;
    }

    rows.push(...(result.data ?? []));

    if ((result.data ?? []).length < 1000) break;

    if (offset === 99000) truncated = true;
  }

  // SONDI_NATIVE_CURRENT_DAY_V1

  const todayRows: Row[] = [];
  let todayIncomplete = false;

  function sofiaDate(value: string) {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date(value));
  }

  for (let offset = 0; offset < 50000; offset += 1000) {
    const result = await db
      .from("sondi_native_analytics_events")
      .select(
        "event_name,region,map_type,interest,user_type,section,platform,outcome,created_at"
      )
      .gte("created_at", `${shiftDay(today,-1)}T20:00:00Z`)
      .order("created_at")
      .order("event_id")
      .range(offset, offset + 999);

    if (result.error) {
      todayIncomplete = true;
      break;
    }

    for (const item of result.data ?? []) {
      if (sofiaDate(item.created_at) !== today) continue;

      todayRows.push({
        ...item,
        event_count: 1
      });
    }

    if ((result.data ?? []).length < 1000) break;

    if (offset === 49000) todayIncomplete = true;
  }

  const current = rows.filter(r => r.day >= start);
  const previous = rows.filter(r => r.day < start);

  const total = current.reduce(
    (sum,r) => sum + Number(r.event_count), 0
  );

  const previousTotal = previous.reduce(
    (sum,r) => sum + Number(r.event_count), 0
  );

  const change = previousTotal > 0
    ? `${((total - previousTotal) / previousTotal * 100).toFixed(1)}%`
    : "Няма база за сравнение";

  const depthRows = current.filter(r =>
    ["depth_analysis_complete","depth_analysis_unavailable"]
      .includes(r.event_name)
  );

  const accountActivity = await db.rpc(
    "sondi_analytics_account_activity",
    {
      p_start: previousStart,
      p_end: shiftDay(today,1)
    }
  );

  type AccountActivityRow = {
    day: string;
    registrations: number;
    forum_topics: number;
    forum_replies: number;
  };

  const activityRows = (
    accountActivity.data ?? []
  ) as AccountActivityRow[];

  const activityIncomplete =
    Boolean(accountActivity.error) ||
    activityRows.length !== days * 2 + 1;

  function activityTotals(items: AccountActivityRow[]) {
    return items.reduce(
      (sum,row) => ({
        registrations:
          sum.registrations + Number(row.registrations),
        topics:
          sum.topics + Number(row.forum_topics),
        replies:
          sum.replies + Number(row.forum_replies)
      }),
      {registrations:0,topics:0,replies:0}
    );
  }

  const accountToday = activityTotals(
    activityRows.filter(r => r.day === today)
  );

  const accountCurrent = activityTotals(
    activityRows.filter(r =>
      r.day >= start && r.day < today
    )
  );

  const accountPrevious = activityTotals(
    activityRows.filter(r => r.day < start)
  );

  return (
    <main style={{
      maxWidth:1400,
      margin:"0 auto",
      padding:"28px 20px",
      color:"#173b45"
    }}>
      <Link href="/admin/analytics">
        Обратно към Clarity и архивите
      </Link>

      <h1 style={{fontSize:30,marginTop:20}}>
        SONDI Analytics
      </h1>

      <p>Собствена статистика на платформата</p>

      <section style={{
        marginTop:20,
        padding:20,
        border:"1px solid #a5d8df",
        borderRadius:16,
        background:"#f0fafb"
      }}>
        <h2>Активност днес</h2>

        <strong style={{fontSize:32}}>
          {todayRows.length.toLocaleString("bg-BG")}
        </strong>

        <p>Отчетени събития през текущия ден.</p>

        {todayIncomplete && (
          <p role="alert">
            Данните за текущия ден са непълни.
          </p>
        )}

        <Breakdown
          title="Днешна активност по функционалности"
          values={summarize(todayRows,"event_name")}
        />
      </section>

      <nav style={{display:"flex",gap:12,margin:"20px 0"}}>
        {[7,30,90].map(n => (
          <Link
            key={n}
            href={`/admin/analytics/native?days=${n}`}
            style={{
              padding:"10px 18px",
              borderRadius:10,
              background:n===days?"#164e63":"#e8eff1",
              color:n===days?"white":"#173b45"
            }}
          >
            {n} дни
          </Link>
        ))}
      </nav>

      <p style={{fontSize:13,color:"#64748b"}}>
        Период: {start} – {shiftDay(today,-1)}.
        Данните са за приключили календарни дни.
        Събитията не са уникални посетители.
      </p>

      {(failed || truncated) && (
        <p role="alert" style={{color:"#b45309"}}>
          Статистиката е непълна.
          Не използвайте тези стойности като окончателен отчет.
        </p>
      )}

      <div style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",
        gap:16,
        margin:"24px 0"
      }}>
        {[
          ["Общо събития",total.toLocaleString("bg-BG")],
          ["Предходен период",previousTotal.toLocaleString("bg-BG")],
          ["Промяна",change]
        ].map(([label,value]) => (
          <section key={label} style={{
            padding:20,
            border:"1px solid #dbe5e8",
            borderRadius:16,
            background:"#fff"
          }}>
            <div style={{fontSize:14}}>{label}</div>
            <strong style={{fontSize:28}}>{value}</strong>
          </section>
        ))}
      </div>

      <div style={{
        display:"grid",
        gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",
        gap:18
      }}>
        <Breakdown
          title="Активност по функционалности"
          values={summarize(current,"event_name")}
        />
        <Breakdown
          title="Използвани картографски слоеве"
          values={summarize(
            current.filter(r => r.event_name==="map_layer_select"),
            "map_type"
          )}
        />
        <Breakdown
          title="Регионален интерес – дълбочинни анализи"
          values={summarize(depthRows,"region")}
        />
        <Breakdown
          title="Резултати от дълбочинни анализи"
          values={summarize(depthRows,"outcome")}
        />
        <Breakdown
          title="Активност на Луна"
          values={summarize(
            current.filter(r => r.section==="luna"),
            "event_name"
          )}
        />
        <Breakdown
          title="Активност във форума"
          values={summarize(
            current.filter(r => r.section==="forum"),
            "event_name"
          )}
        />
        <Breakdown
          title="Тип потребител – брой събития"
          values={summarize(current,"user_type")}
        />
        <Breakdown
          title="Устройства – брой събития"
          values={summarize(current,"platform")}
        />
      </div>

      <section style={{
        marginTop:20,
        padding:20,
        border:"1px solid #dbe5e8",
        borderRadius:16,
        background:"#ffffff"
      }}>
        <h2 style={{fontSize:22}}>
          Реални регистрации и форумни публикации
        </h2>

        <p style={{fontSize:13,color:"#64748b"}}>
          Данни от съществуващите записи в Supabase,
          отделно от доброволната аналитична статистика.
          Административните акаунти са изключени
          според текущия регистър admin_users.
        </p>

        {activityIncomplete ? (
          <p role="alert" style={{color:"#b45309"}}>
            Оперативната статистика е недостъпна
            или непълна.
          </p>
        ) : (
          <>
            <div style={{
              display:"grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(210px,1fr))",
              gap:16,
              marginTop:20
            }}>
              {([
                ["Нови акаунти","registrations"],
                ["Нови теми","topics"],
                ["Коментари и отговори","replies"]
              ] as const).map(([label,key]) => (
                <div key={key} style={{
                  padding:18,
                  border:"1px solid #dbe5e8",
                  borderRadius:12,
                  background:"#f0fafb"
                }}>
                  <div>{label}</div>

                  <strong style={{
                    fontSize:32,
                    color:"#164e63"
                  }}>
                    {accountCurrent[key]}
                  </strong>

                  <p>Днес: {accountToday[key]}</p>

                  <p style={{fontSize:13}}>
                    Предходен период:
                    {" "}{accountPrevious[key]}
                  </p>

                  <p style={{fontSize:13}}>
                    Промяна: {
                      accountPrevious[key] > 0
                        ? (
                            (
                              accountCurrent[key] -
                              accountPrevious[key]
                            ) /
                            accountPrevious[key] * 100
                          ).toFixed(1) + "%"
                        : "Няма база за сравнение"
                    }
                  </p>
                </div>
              ))}
            </div>

            <div style={{
              overflowX:"auto",
              marginTop:24
            }}>
              <table style={{
                width:"100%",
                borderCollapse:"collapse",
                textAlign:"left",
                fontSize:14
              }}>
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>Акаунти</th>
                    <th>Теми</th>
                    <th>Отговори</th>
                  </tr>
                </thead>

                <tbody>
                  {activityRows
                    .filter(r => r.day >= start)
                    .sort((a,b) =>
                      b.day.localeCompare(a.day)
                    )
                    .map(row => (
                      <tr key={row.day} style={{
                        borderBottom:"1px solid #e8eff1"
                      }}>
                        <td style={{padding:"10px 0"}}>
                          {row.day}
                          {row.day === today
                            ? " (днес)" : ""}
                        </td>
                        <td>{row.registrations}</td>
                        <td>{row.forum_topics}</td>
                        <td>{row.forum_replies}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}