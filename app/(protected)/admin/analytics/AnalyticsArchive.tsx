"use client";

import { useEffect, useRef, useState } from "react";

type Metric = {
  metricName:string;
  information:Record<string,string|number>[];
};

type ArchiveItem = {
  id:number;
  period_days:number;
  dimension:string;
  fetched_at:string;
};

type Snapshot = ArchiveItem & {
  metrics:Metric[];
};

type Props = {
  current:Snapshot|null;
  labels:Record<string,string>;
  onDeleted:()=>void;
};

const kinds:Record<string,string> = {
  overview:"Общ преглед",
  Device:"Устройства",
  URL:"Посещавани раздели",
  Source:"Източници на трафик",
  "Country/Region":"Държави"
};

const endpoint = "/api/admin/analytics/archive";

const date = (value:string) =>
  new Date(value).toLocaleString("bg-BG",{
    timeZone:"Europe/Sofia"
  });

export default function AnalyticsArchive({
  current,labels,onDeleted
}:Props) {
  const [items,setItems] = useState<ArchiveItem[]>([]);
  const [details,setDetails] = useState<Record<number,Snapshot>>({});
  const [opened,setOpened] = useState<number[]>([]);
  const [selected,setSelected] = useState<Snapshot[]>([]);
  const [cursor,setCursor] = useState<string|null>(null);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [revision,setRevision] = useState(0);
  const lock = useRef(false);

  const format = (value:string|number) =>
    typeof value === "number"
      ? value.toLocaleString("bg-BG",{maximumFractionDigits:2})
      : labels[value] || value;

  useEffect(()=>{
    const controller = new AbortController();
    setLoading(true);

    fetch(endpoint,{
      cache:"no-store",
      signal:controller.signal
    })
      .then(async r=>{
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then(data=>{
        if (controller.signal.aborted) return;
        setItems(data.items || []);
        setCursor(data.next_cursor || null);
      })
      .catch(()=>{
        if (!controller.signal.aborted) {
          setMessage("Архивът не е достъпен.");
        }
      })
      .finally(()=>{
        if (!controller.signal.aborted) setLoading(false);
      });

    return ()=>controller.abort();

  },[current?.id,revision]);

  async function run(action:()=>Promise<void>) {
    if (lock.current || loading) return;

    lock.current = true;
    setBusy(true);
    setMessage("");

    try {
      await action();
    } catch {
      setMessage("Операцията не е успешна. Обновете архива.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function read(id:number):Promise<Snapshot> {
    const response = await fetch(
      endpoint+"?id="+encodeURIComponent(id),
      {cache:"no-store"}
    );

    if (!response.ok) throw new Error();

    const data = await response.json();
    return data.snapshot;
  }

  function downloadPdf(id:number) {
    void run(async()=>{
      const snapshot = await read(id);

      const imported = await import("html2pdf.js");
      const html2pdf = imported.default;

      const root = document.createElement("div");

      root.style.cssText =
        "width:190mm;padding:8mm;background:#ffffff;color:#123c48;font-family:Arial,sans-serif;font-size:12px;box-sizing:border-box;";

      function element(
        tag:string,
        value:string,
        css = ""
      ) {
        const node = document.createElement(tag);
        node.textContent = value;
        node.style.cssText = css;
        return node;
      }

      root.appendChild(element(
        "div",
        "SONDI.BG",
        "font-size:28px;font-weight:bold;color:#177f98;"
      ));

      root.appendChild(element(
        "h1",
        "Анализ на посещаемостта",
        "font-size:22px;margin:12px 0;"
      ));

      root.appendChild(element(
        "p",
        "Източник: Microsoft Clarity",
        "color:#60757b;"
      ));

      root.appendChild(element(
        "p",
        "Дата на анализа: "+date(snapshot.fetched_at)
      ));

      root.appendChild(element(
        "p",
        "Период: последните "+snapshot.period_days*24+" часа"
      ));

      root.appendChild(element(
        "p",
        "Вид: "+(kinds[snapshot.dimension] || snapshot.dimension)
      ));

      root.appendChild(element(
        "p",
        "Архивен номер: "+snapshot.id
      ));

      for (const metric of snapshot.metrics) {
        const rows = metric.information;
        if (!rows.length) continue;

        root.appendChild(element(
          "h2",
          labels[metric.metricName] || metric.metricName,
          "background:#123c48;color:white;padding:10px;font-size:15px;margin-top:22px;break-after:avoid;"
        ));

        const table = document.createElement("table");

        table.style.cssText =
          "width:100%;border-collapse:collapse;table-layout:fixed;font-size:11px;";

        const columns = [...new Set(
          rows.flatMap(row=>Object.keys(row))
        )];

        const cellStyle =
          "padding:7px;border:1px solid #d9e7e9;overflow-wrap:anywhere;vertical-align:top;";

        if (rows.length === 1) {
          for (const [key,value] of Object.entries(rows[0])) {
            const tr = table.insertRow();
            tr.style.breakInside = "avoid";

            tr.appendChild(element(
              "td",
              labels[key] || key,
              cellStyle+"background:#f2f8f8;"
            ));

            tr.appendChild(element(
              "td",
              format(value),
              cellStyle+"font-weight:bold;"
            ));
          }
        } else {
          const head = table.createTHead();
          const heading = head.insertRow();

          for (const key of columns) {
            heading.appendChild(element(
              "th",
              labels[key] || key,
              cellStyle+"background:#e5f2f4;"
            ));
          }

          const body = table.createTBody();

          for (const row of rows) {
            const tr = body.insertRow();
            tr.style.breakInside = "avoid";

            for (const key of columns) {
              tr.appendChild(element(
                "td",
                row[key] === undefined ? "—":format(row[key]),
                cellStyle
              ));
            }
          }
        }

        root.appendChild(table);
      }

      root.appendChild(element(
        "p",
        "SONDI.BG | Архив на статистическите анализи",
        "margin-top:24px;color:#60757b;font-size:10px;"
      ));

      const filename =
        "SONDI-Analytics-"+snapshot.id+"-"+
        snapshot.fetched_at.slice(0,10)+".pdf";

      await document.fonts.ready;

      await html2pdf()
        .set({
          margin:8,
          filename,
          image:{type:"jpeg",quality:0.98},
          html2canvas:{
            scale:2,
            useCORS:true,
            backgroundColor:"#ffffff"
          },
          jsPDF:{
            unit:"mm",
            format:"a4",
            orientation:"portrait"
          },
          pagebreak:{
            mode:["css","legacy"],
            avoid:["tr"]
          }
        })
        .from(root)
        .save();

      setMessage("PDF документът е генериран успешно.");
    });
  }

  function save() {
    if (!current) return;

    const id = current.id;

    void run(async()=>{
      await read(id);
      setRevision(n=>n+1);
      setMessage(
        "Анализът е запазен постоянно в архива. Не е създаден дубликат."
      );
    });
  }

  function toggle(id:number) {
    if (opened.includes(id)) {
      setOpened(old=>old.filter(x=>x!==id));
      return;
    }

    void run(async()=>{
      const snapshot = await read(id);

      setDetails(old=>({...old,[id]:snapshot}));
      setOpened(old=>[...old,id]);
    });
  }

  function compare(item:ArchiveItem) {
    if (selected.some(s=>s.id===item.id)) {
      setSelected(old=>old.filter(s=>s.id!==item.id));
      return;
    }

    if (
      selected.length &&
      (
        selected[0].period_days!==item.period_days ||
        selected[0].dimension!==item.dimension
      )
    ) {
      setMessage("Изберете анализи с еднакъв период и вид.");
      return;
    }

    void run(async()=>{
      const snapshot = await read(item.id);
      setSelected(old=>[...old.slice(-1),snapshot]);
    });
  }

  function remove(item:ArchiveItem) {
    if (!window.confirm(
      "Да бъде ли окончателно изтрит анализът от "+
      date(item.fetched_at)+"?"
    )) return;

    void run(async()=>{
      const response = await fetch(
        endpoint+"?id="+encodeURIComponent(item.id),
        {method:"DELETE",cache:"no-store"}
      );

      if (!response.ok) throw new Error();

      setItems(old=>old.filter(x=>x.id!==item.id));
      setOpened(old=>old.filter(x=>x!==item.id));
      setSelected(old=>old.filter(x=>x.id!==item.id));

      setDetails(old=>{
        const next = {...old};
        delete next[item.id];
        return next;
      });

      setRevision(n=>n+1);
      onDeleted();
      setMessage("Анализът е изтрит окончателно.");
    });
  }

  function loadMore() {
    if (!cursor) return;

    void run(async()=>{
      const response = await fetch(
        endpoint+"?cursor="+encodeURIComponent(cursor),
        {cache:"no-store"}
      );

      if (!response.ok) throw new Error();

      const data = await response.json();

      setItems(old=>{
        const known = new Set(old.map(x=>x.id));
        return [...old,...(data.items || []).filter(
          (item:ArchiveItem)=>!known.has(item.id)
        )];
      });

      setCursor(data.next_cursor || null);
    });
  }

  function renderReport(snapshot:Snapshot) {
    return (
      <div className="space-y-4">
        {snapshot.metrics.map((metric,index)=>{
          const rows = metric.information;
          if (!rows.length) return null;

          const columns = [...new Set(
            rows.flatMap(row=>Object.keys(row))
          )];

          return (
            <section key={index} className="rounded-xl border border-[#d9e7e9] bg-white p-3">
              <h4 className="mb-3 font-bold text-[#14596a]">
                {labels[metric.metricName] || metric.metricName}
              </h4>

              {rows.length===1 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(rows[0]).map(([key,value])=>(
                    <div key={key} className="rounded-lg bg-[#f2f8f8] p-3">
                      <div className="text-xs text-[#60757b]">
                        {labels[key] || key}
                      </div>
                      <strong className="break-words text-[#177f98]">
                        {format(value)}
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="max-h-96 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#e5f2f4]">
                      <tr>
                        {columns.map(key=>(
                          <th key={key} className="p-2">
                            {labels[key] || key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row,i)=>(
                        <tr key={i} className="border-b border-[#e5f2f4]">
                          {columns.map(key=>(
                            <td key={key} className="p-2">
                              {row[key]===undefined
                                ? "—":format(row[key])}
                            </td>
                          ))}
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

  function traffic(snapshot:Snapshot,key:string) {
    const rows = snapshot.metrics.find(
      m=>m.metricName==="Traffic"
    )?.information;

    if (!rows || rows.length!==1) return null;

    const value = rows[0][key] ??
      (key==="distinctUserCount"
        ? rows[0].distantUserCount:undefined);

    return typeof value==="number" ? value:null;
  }

  const pair = [...selected].sort(
    (a,b)=>a.id-b.id
  );

  const disabled = busy || loading;

  return (
    <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-[#14596a]">
          Архив на анализите
        </h2>

        <button type="button" disabled={disabled || !current}
          onClick={save}
          className="rounded-xl bg-[#177f98] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
          Запази анализа
        </button>

        <button type="button"
          disabled={disabled || !current}
          onClick={()=>current && downloadPdf(current.id)}
          className="rounded-xl border border-[#177f98] px-4 py-2 text-sm font-bold text-[#177f98] disabled:opacity-50">
          Изтегли PDF
        </button>
      </div>

      <p className="mt-2 text-xs text-[#60757b]">
        Всеки успешно генериран анализ се запазва автоматично.
        Отчетите остават до изтриване от администратор.
        Архивът не използва заявки към Clarity.
      </p>

      {message && (
        <p role="status" className="mt-3 rounded-xl bg-[#e5f2f4] p-3 text-sm text-[#14596a]">
          {message}
        </p>
      )}

      {loading && <p className="mt-4 text-sm">Зареждане...</p>}

      {!loading && !items.length && (
        <p className="mt-4 text-sm text-[#60757b]">
          Няма запазени анализи.
        </p>
      )}

      <div className="mt-4 space-y-3">
        {items.map(item=>(
          <article key={item.id} className="rounded-xl border border-[#d9e7e9] bg-[#f8fbfb] p-3">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button"
                disabled={disabled}
                aria-expanded={opened.includes(item.id)}
                onClick={()=>toggle(item.id)}
                className="min-w-[180px] flex-1 text-left">
                <strong className="text-[#14596a]">
                  {opened.includes(item.id)?"▾":"▸"} {date(item.fetched_at)}
                </strong>
                <div className="mt-1 text-xs text-[#60757b]">
                  {kinds[item.dimension] || item.dimension}
                  {" · "}{item.period_days*24} часа
                  {" · #"}{item.id}
                </div>
              </button>

              <button type="button"
                disabled={disabled}
                aria-pressed={selected.some(s=>s.id===item.id)}
                onClick={()=>compare(item)}
                className="rounded-lg border border-[#177f98] px-3 py-2 text-xs font-bold text-[#177f98]">
                {selected.some(s=>s.id===item.id)
                  ? "Избран":"Сравни"}
              </button>

              <button type="button"
                disabled={disabled}
                onClick={()=>downloadPdf(item.id)}
                className="rounded-lg border border-[#177f98] px-3 py-2 text-xs font-bold text-[#177f98]">
                Изтегли PDF
              </button>

              <button type="button"
                disabled={disabled}
                onClick={()=>remove(item)}
                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
                Изтрий
              </button>
            </div>

            {opened.includes(item.id) && details[item.id] && (
              <div className="mt-4">
                {renderReport(details[item.id])}
              </div>
            )}
          </article>
        ))}
      </div>

      {cursor && (
        <button type="button" disabled={disabled}
          onClick={loadMore}
          className="mt-4 rounded-lg border px-4 py-2 text-sm text-[#14596a]">
          Зареди още анализи
        </button>
      )}

      {selected.length>0 && (
        <section className="mt-6 border-t border-[#d9e7e9] pt-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-[#14596a]">
              Сравнение ({selected.length}/2)
            </h3>
            <button type="button"
              disabled={disabled}
              onClick={()=>setSelected([])}
              className="text-sm text-[#177f98]">
              Изчисти избора
            </button>
          </div>

          {selected.length===1 && (
            <p className="mt-2 text-sm text-[#60757b]">
              Изберете втори анализ със същия период и вид.
            </p>
          )}

          {pair.length===2 && (
            <>
              <p className="mt-3 text-xs text-[#60757b]">
                Припокриващите се периоди не се сумират.
              </p>

              {pair[0].dimension==="overview" && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {["totalSessionCount","distinctUserCount"].map(key=>{
                    const before = traffic(pair[0],key);
                    const after = traffic(pair[1],key);

                    const change =
                      before!==null && before>0 && after!==null
                        ? (after-before)/before*100:null;

                    return (
                      <div key={key} className="rounded-xl bg-[#f2f8f8] p-4">
                        <p className="text-sm">{labels[key]}</p>
                        <strong className="text-xl text-[#177f98]">
                          {before===null?"—":format(before)}
                          {" → "}
                          {after===null?"—":format(after)}
                        </strong>
                        <p className="text-sm text-[#60757b]">
                          {change===null?"Няма сравнима база":
                            `${change>0?"+":""}${change.toFixed(1)}%`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {pair.map(snapshot=>(
                  <div key={snapshot.id} className="min-w-0">
                    <h4 className="mb-3 font-bold text-[#14596a]">
                      {date(snapshot.fetched_at)}
                    </h4>
                    {renderReport(snapshot)}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </section>
  );
}