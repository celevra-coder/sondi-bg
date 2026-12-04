"use client";

import { useEffect,useState,useRef } from "react";
import AnalyticsArchive from "./AnalyticsArchive";

type Metric = {
  metricName:string;
  information:Record<string,string|number>[];
};

type Snapshot = {
  id:number;
  period_days:number;
  dimension:string;
  fetched_at:string;
  metrics:Metric[];
};

type ClarityQuota = {
  ok:boolean;
  used:number;
  limit:number;
  remaining:number;
  can_refresh:boolean;
  next_request_at:string|null;
  rate_limit_until:string|null;
  daily_limit_until:string|null;
  cooldown_until:string|null;
  busy_until:string|null;
};
type HistoryPoint = {
  fetched_at:string;
  sessions:number|null;
  users:number|null;
};

const labels:Record<string,string> = {
  "name":"Наименование",
  "visitsCount":"Посещения",
  "subTotal":"Общ брой",
  "pagesPerSessionPercentage":"Страници на сесия",
  "Page Title":"Заглавия на страници",
  "Referrer URL":"Източници на трафик",
  "PC":"Компютър",
  "Page title withheld":"Скрито заглавие",

  "sessions":"Сесии",
  "totalTime":"Общо време",
  "activeTime":"Активно време",
  "averageScrollDepth":"Средна дълбочина на превъртане",
  "sessionsCount":"Брой сесии",
  "sessionsWithMetricPercentage":"Дял на засегнатите сесии (%)",
  "sessionsWithoutMetricPercentage":"Дял на незасегнатите сесии (%)",
  "pagesViews":"Преглеждания",
  "count":"Брой",
  "Traffic":"Посещаемост",
  "Engagement Time":"Ангажираност",
  "Scroll Depth":"Дълбочина на превъртане",
  "Popular Pages":"Популярни страници",
  "Device":"Устройства",
  "Browser":"Браузъри",
  "OS":"Операционни системи",
  "Country/Region":"Държави и региони",
  "Dead Click Count":"Неработещи кликове",
  "Excessive Scroll":"Прекомерно превъртане",
  "Rage Click Count":"Повтарящи се кликове",
  "Quickback Click":"Бързо връщане назад",
  "Script Error Count":"JavaScript грешки",
  "Error Click Count":"Грешки при кликове",
  "totalSessionCount":"Общо сесии",
  "totalBotSessionCount":"Сесии от ботове",
  "distinctUserCount":"Уникални потребители",
  "distantUserCount":"Уникални потребители",
  "PagesPerSessionPercentage":"Страници на сесия",
  "Source":"Източник",
  "URL":"Раздел",
  "Desktop":"Компютър",
  "Mobile":"Телефон",
  "Tablet":"Таблет"
};

const messages:Record<string,string> = {
  success:"Анализът е обновен успешно.",
  rate_limited:"Clarity ограничава заявките. Показваме последните налични данни.",
  daily_limit:"Достигнат е общият дневен лимит.",
  cooldown:"Този анализ е заявен през последните 15 минути.",
  busy:"Друг администратор обновява статистиката.",
  api_auth_failed:"Clarity не разрешава достъпа с текущия токен.",
  not_configured:"Clarity API не е конфигуриран.",
  api_failed:"Clarity е временно недостъпен."
};

const format = (value:string|number) =>
  typeof value === "number"
    ? value.toLocaleString("bg-BG",{maximumFractionDigits:2})
    : labels[value] || value;

export default function AnalyticsDashboard() {
  const [days,setDays] = useState(3);
  const [dimension,setDimension] = useState("overview");
  const [snapshot,setSnapshot] = useState<Snapshot|null>(null);
  const [history,setHistory] = useState<HistoryPoint[]>([]);
  const [busy,setBusy] = useState(false);
  const [quota,setQuota] = useState<ClarityQuota|null>(null);
  const [now,setNow] = useState(Date.now());
  const [loading,setLoading] = useState(true);
  const [message,setMessage] = useState("");
  const lock = useRef(false);
  const [archiveRevision,setArchiveRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setSnapshot(null);
    setHistory([]);
    setLoading(true);
    setMessage("");

    const params = new URLSearchParams({
      days:String(days),dimension
    });

    fetch("/api/admin/analytics?"+params,{
      cache:"no-store",
      signal:controller.signal
    })
      .then(async response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(data => {
        if (!controller.signal.aborted) {
          setSnapshot(data.snapshot || null);
          setHistory(data.history || []);
          setQuota(data.quota || null);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage("Запазените данни не са достъпни.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  },[days,dimension,archiveRevision]);

  useEffect(()=>{
    const timer = window.setInterval(
      ()=>setNow(Date.now()),1000
    );
    return ()=>window.clearInterval(timer);
  },[]);

  const nextAt = quota?.next_request_at
    ? Date.parse(quota.next_request_at)
    : 0;

  const quotaBlocked =
    !!quota && nextAt > now;

  const waitSeconds = Math.max(
    0,Math.ceil((nextAt-now)/1000)
  );

  const formatWait = (seconds:number) =>
    [
      Math.floor(seconds/3600),
      Math.floor(seconds/60)%60,
      seconds%60
    ].map(n=>String(n).padStart(2,"0")).join(":");

  async function refresh() {
    if (lock.current || loading || quotaBlocked) return;
    lock.current = true;
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/analytics",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({days,dimension}),
        cache:"no-store"
      });

      if (!response.ok) throw new Error();

      const data = await response.json();
      if (data.snapshot) setSnapshot(data.snapshot);
      if (Array.isArray(data.history)) setHistory(data.history);
      setQuota(data.quota || null);
      setMessage(messages[data.reason] || "Обновяването не е достъпно.");
    } catch {
      setMessage("Неуспешно обновяване. Запазените данни остават достъпни.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="rounded-3xl bg-gradient-to-br from-[#123c48] to-[#177f98] p-8 text-white">
        <div className="text-xs font-bold tracking-widest text-[#b8e4ed]">SONDI.BG / ANALYTICS</div>
        <h1 className="mt-3 text-3xl font-bold">Анализ на посещаемостта</h1>
        <p className="mt-2 text-sm text-[#d9eef2]">Microsoft Clarity — обща статистика за всички администратори.</p>
      </header>

      {quota && (
        <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
          <h2 className="text-xl font-bold text-[#14596a]">
            Microsoft Clarity API
          </h2>

          <p className="mt-2 text-xs text-[#60757b]">
            Заявки през SONDI.BG за последните 24 часа.
            Външните API заявки не се отчитат тук.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {[
              ["Използвани",quota.used],
              ["Оставащи",quota.remaining],
              ["Лимит",quota.limit]
            ].map(([label,value])=>(
              <div key={label} className="rounded-xl bg-[#f2f8f8] p-4">
                <div className="text-xs text-[#60757b]">
                  {label}
                </div>
                <div className="mt-2 text-3xl font-bold text-[#177f98]">
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex gap-1">
            {Array.from({length:quota.limit},(_,i)=>(
              <div key={i}
                className={`h-3 flex-1 rounded ${
                  i<quota.used
                    ? "bg-gray-300"
                    : "bg-[#177f98]"
                }`}
              />
            ))}
          </div>

          {quotaBlocked ? (
            <div className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900">
              <strong>Временно ограничение</strong>
              <p className="mt-2 text-sm">
                Следващ разрешен опит:{" "}
                {new Date(nextAt).toLocaleString(
                  "bg-BG",{timeZone:"Europe/Sofia"}
                )}
              </p>
              <div className="mt-2 text-2xl font-bold">
                {formatWait(waitSeconds)}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#14596a]">
              Няма активно локално ограничение.
            </p>
          )}

          <p className="mt-3 text-xs text-[#60757b]">
            Разглеждането на запазените анализи
            не изразходва API заявки.
            Наличният локален лимит не гарантира
            достъпност на Microsoft Clarity.
          </p>
        </section>
      )}

      <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-2 text-sm font-bold text-[#14596a]">
            Период
            <select disabled={busy} value={days}
              onChange={e=>setDays(Number(e.target.value))}
              className="rounded-xl border border-[#d9e7e9] p-3">
              <option value={1}>Последните 24 часа</option>
              <option value={2}>Последните 48 часа</option>
              <option value={3}>Последните 72 часа</option>
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm font-bold text-[#14596a]">
            Вид анализ
            <select disabled={busy} value={dimension}
              onChange={e=>setDimension(e.target.value)}
              className="rounded-xl border border-[#d9e7e9] p-3">
              <option value="overview">Общ преглед</option>
              <option value="Device">Устройства</option>
              <option value="URL">Посещавани раздели</option>
              <option value="Source">Източници на трафик</option>
              <option value="Country/Region">Държави</option>
            </select>
          </label>

          <button disabled={busy || loading || quotaBlocked} onClick={refresh}
            className="rounded-xl bg-[#177f98] px-6 py-3 font-bold text-white disabled:opacity-50">
            {busy ? "Обновяване..." : "Обнови анализа"}
          </button>
        </div>

        <p className="mt-4 text-sm text-[#60757b]">
          {snapshot
            ? "Последно успешно обновяване: " + new Date(snapshot.fetched_at).toLocaleString("bg-BG",{timeZone:"Europe/Sofia"})
            : "Няма запазен анализ за избрания период."}
        </p>

        <p className="mt-1 text-xs text-[#60757b]">
          Общ лимит: 10 обновявания за 24 часа. Разглеждането на запазени данни не използва този лимит.
        </p>

        {message && <p role="status" className="mt-4 rounded-xl bg-[#e5f2f4] p-4 text-sm text-[#14596a]">{message}</p>}
      </section>

      <AnalyticsArchive
        current={snapshot}
        labels={labels}
        onDeleted={()=>setArchiveRevision(n=>n+1)}
      />

      {loading && <p className="text-[#60757b]">Зареждане на запазения анализ...</p>}

      {!loading && !snapshot && (
        <div className="rounded-2xl border border-[#d9e7e9] bg-white p-8 text-center text-[#60757b]">
          Натиснете „Обнови анализа“, за да получите статистика от Microsoft Clarity.
        </div>
      )}

      {dimension === "overview" && history.some(h=>h.sessions !== null) && (
        <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
          <h2 className="text-xl font-bold text-[#14596a]">
            Динамика на посещаемостта
          </h2>
          <p className="mt-2 text-xs text-[#60757b]">
            Запазени обновявания за еднакъв период.
            Припокриващите се периоди не се сумират.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {(["sessions","users"] as const).map(key=>{
              const current = history[0]?.[key];
              const previous = history[1]?.[key];

              const change =
                current != null && previous != null && previous > 0
                  ? (current-previous)/previous*100
                  : null;

              return (
                <div key={key} className="rounded-2xl bg-[#f2f8f8] p-5">
                  <p className="text-sm text-[#60757b]">
                    {key === "sessions" ? "Общо сесии" : "Уникални посетители"}
                  </p>
                  <div className="mt-2 text-3xl font-bold text-[#177f98]">
                    {current == null ? "—" : format(current)}
                  </div>
                  <p className="mt-2 text-xs text-[#60757b]">
                    {change === null
                      ? "Няма достатъчно данни за сравнение"
                      : `${change > 0 ? "+" : ""}${change.toFixed(1)}% спрямо предишното обновяване`}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 space-y-3">
            {[...history].reverse().filter(h=>h.sessions !== null).map((h,i)=>{
              const max = Math.max(1,...history.map(p=>p.sessions || 0));

              return (
                <div key={i}>
                  <div className="mb-1 flex justify-between gap-3 text-xs text-[#60757b]">
                    <span>{new Date(h.fetched_at).toLocaleString("bg-BG",{timeZone:"Europe/Sofia"})}</span>
                    <strong>{format(h.sessions || 0)}</strong>
                  </div>
                  <div className="h-4 overflow-hidden rounded-full bg-[#e5f2f4]">
                    <div className="h-full rounded-full bg-[#177f98]"
                      style={{width:`${Math.max(0,(h.sessions || 0)/max*100)}%`}}/>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {snapshot?.metrics.map((metric,index)=>{
        const rows = metric.information;
        const columns = [...new Set(rows.flatMap(row=>Object.keys(row)))];

        if (!rows.length) return null;

        return (
          <section key={index} className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
            <h2 className="mb-4 text-xl font-bold text-[#14596a]">
              {labels[metric.metricName] || metric.metricName}
            </h2>

            {metric.metricName === "Traffic" && rows.length > 1 &&
              rows.some(row=>typeof row.totalSessionCount === "number") && (
                <div className="mb-6 space-y-4">
                  {[...rows]
                    .filter(row=>typeof row.totalSessionCount === "number")
                    .sort((a,b)=>Number(b.totalSessionCount)-Number(a.totalSessionCount))
                    .slice(0,12)
                    .map((row,i)=>{
                      const value = Number(row.totalSessionCount);
                      const max = Math.max(1,...rows.map(r=>Number(r.totalSessionCount)||0));
                      const name = row[dimension] || row.URL || row.Device || row.Source || row["Country/Region"];

                      if (typeof name !== "string") return null;

                      return (
                        <div key={i}>
                          <div className="mb-2 flex justify-between gap-3 text-sm text-[#14596a]">
                            <span>{format(name)}</span>
                            <strong>{format(value)}</strong>
                          </div>
                          <div className="h-4 overflow-hidden rounded-full bg-[#e5f2f4]">
                            <div className="h-full rounded-full bg-[#177f98]"
                              style={{width:`${Math.max(0,value/max*100)}%`}}/>
                          </div>
                        </div>
                      );
                    })}
                </div>
            )}

            {rows.length === 1 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(rows[0]).map(([key,value])=>(
                  <div key={key} className="rounded-xl bg-[#f2f8f8] p-4">
                    <div className="text-xs text-[#60757b]">{labels[key] || key}</div>
                    <div className="mt-2 break-words text-xl font-bold text-[#177f98]">{format(value)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="max-h-[480px] overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-[#e5f2f4]">
                    <tr>{columns.map(key=><th key={key} className="p-3 text-[#14596a]">{labels[key] || key}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.map((row,i)=>(
                      <tr key={i} className="border-b border-[#e5f2f4]">
                        {columns.map(key=><td key={key} className="p-3">{row[key] === undefined ? "—" : format(row[key])}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}