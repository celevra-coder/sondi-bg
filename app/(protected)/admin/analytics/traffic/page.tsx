import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import SondiAdminNavigation from "@/components/SondiAdminNavigation";

import {
  readTrafficReports
} from "@/lib/sondi-traffic-report-server";

import {
  TRAFFIC_PERIODS,
  total,
  sumDimension,
  percentChange,
  unitCost,
  type TrafficReport
} from "@/lib/sondi-traffic-report-model";

export const dynamic="force-dynamic";

export const metadata:Metadata={
  title:"SONDI Traffic Analytics",
  robots:{index:false,follow:false}
};

const labels:Record<string,string>={

  meta_unknown:"Meta – неопределена платформа",
  facebook:"Facebook",
  instagram:"Instagram",
  google:"Google",
  bing:"Bing",
  youtube:"YouTube",
  linkedin:"LinkedIn",
  tiktok:"TikTok",
  chatgpt:"ChatGPT",

  internal:"Вътрешна навигация",
  direct_or_unknown:"Директен / неизвестен",
  other_referral:"Други сайтове",

  social:"Социални мрежи – неуточнен платен статус",
  organic_search:"Търсене без платен маркер",
  paid_social:"Маркирана платена социална реклама",
  paid_search:"Маркирана платена реклама в търсачки",
  paid_other:"Друг маркиран платен трафик",
  referral:"Препращане",

  home:"Начална страница",
  map:"Карта",
  explore:"Разглеждане",
  forum:"Форум",
  knowledge:"Познавателни материали",
  water:"Водни ресурси",
  drilling:"Сондажи",
  services:"Услуги",
  mobile:"Мобилно приложение",
  information:"Информация",

  desktop:"Компютър",
  mobile_web:"Телефон",
  tablet:"Таблет",
  unknown:"Неопределено",

  guest:"Гост",
  registered:"Регистриран потребител"
};

const number=(value:number|null|undefined)=>
  value==null
    ? "—"
    : Number(value).toLocaleString("bg-BG",{
        maximumFractionDigits:2
      });

const euro=(value:number|null|undefined)=>
  value==null
    ? "—"
    : Number(value).toLocaleString("bg-BG",{
        minimumFractionDigits:2,
        maximumFractionDigits:4
      })+" €";

function Metric({
  title,value,previous,compare=true
}:{
  title:string;
  value:number|null;
  previous?:number|null;
  compare?:boolean;
}){

  const change=percentChange(
    value,previous ?? null
  );

  return (
    <article className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
      <p className="text-sm text-[#60757b]">
        {title}
      </p>
      <p className="mt-2 text-3xl font-bold text-[#177f98]">
        {number(value)}
      </p>
      {compare && (
        <p className="mt-2 text-xs text-[#60757b]">
          {change===null
            ? "Няма сравнима база"
            : (change>0?"+":"")+
              change.toFixed(1)+"% спрямо предходния период"}
        </p>
      )}
    </article>
  );
}

function Breakdown({
  report,title,dimension
}:{
  report:TrafficReport;
  title:string;
  dimension:string;
}){

  const rows=report.breakdown
    .filter(row=>row.dimension===dimension)
    .sort((a,b)=>Number(b.total)-Number(a.total));

  const max=Math.max(
    1,...rows.map(row=>Number(row.total))
  );

  return (
    <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
      <h2 className="mb-5 text-lg font-bold text-[#14596a]">
        {title}
      </h2>

      {!rows.length && (
        <p className="text-sm text-[#60757b]">
          Няма налични отчетени данни.
        </p>
      )}

      <div className="space-y-4">

        {rows.map(row=>(
          <div key={row.key}>

            <div className="mb-2 flex justify-between gap-4 text-sm">
              <span>{labels[row.key] ?? row.key}</span>
              <strong>{number(row.total)}</strong>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-[#e5f2f4]">
              <div
                className="h-full rounded-full bg-[#177f98]"
                style={{width:Number(row.total)/max*100+"%"}}
              />
            </div>
          </div>
        ))}

      </div>
    </section>
  );
}

function DailyChart({
  report
}:{
  report:TrafficReport
}){

  const dates=[...new Set(
    report.daily.map(row=>row.day)
  )].sort();

  const rows=dates.map(day=>({

    day,

    landings:report.daily.find(
      row=>row.day===day &&
        row.event_name==="landing_view"
    )?.total ?? null,

    views:report.daily.find(
      row=>row.day===day &&
        row.event_name==="page_view"
    )?.total ?? null
  }));

  const max=Math.max(
    1,...rows.flatMap(row=>[
      Number(row.landings ?? 0),
      Number(row.views ?? 0)
    ])
  );

  return (
    <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">
      <h2 className="text-xl font-bold text-[#14596a]">
        Динамика по дни
      </h2>

      <p className="mt-2 text-xs text-[#60757b]">
        Показват се само дати с отчетени събития.
        Липсваща дата не означава нулев трафик.
      </p>

      <div className="mt-4 flex flex-wrap gap-4 text-xs">
        <span className="text-[#177f98]">■ Входящи зареждания</span>
        <span className="text-[#64748b]">■ Разгледани страници</span>
      </div>

      <div className="mt-5 max-h-[500px] space-y-3 overflow-auto">

        {rows.map(row=>(
          <div key={row.day} className="border-b border-[#e5f2f4] pb-3">

            <div className="mb-2 flex justify-between text-xs">
              <span>{row.day}</span>
              <span>
                {number(row.landings)} / {number(row.views)}
              </span>
            </div>

            {[row.landings,row.views].map((value,index)=>(
              <div key={index} className="mb-1 h-3 rounded bg-[#f2f8f8]">

                <div
                  className={index===0
                    ?"h-full rounded bg-[#177f98]"
                    :"h-full rounded bg-[#64748b]"}
                  style={{
                    width:Number(value ?? 0)/max*100+"%"
                  }}
                />

              </div>
            ))}

          </div>
        ))}

        {!rows.length && (
          <p className="text-sm text-[#60757b]">
            Все още няма отчетени събития.
          </p>
        )}

      </div>
    </section>
  );
}

export default async function TrafficAnalyticsPage({
  searchParams
}:{
  searchParams:Promise<{days?:string}>
}){

  const params=await searchParams;

  const result=await readTrafficReports(params.days);

  if(result.status==="forbidden") notFound();

  return (
    <>
      <SondiAdminNavigation active="analytics"/>

      <main
        data-clarity-mask="true"
        className="min-h-screen bg-[#f2f8f8] px-4 py-8 text-[#173b45]"
      >

        <div className="mx-auto max-w-7xl space-y-6">

          <header className="rounded-3xl bg-gradient-to-br from-[#123c48] to-[#177f98] p-8 text-white">

            <p className="text-xs font-bold tracking-widest">
              SONDI.BG / TRAFFIC ANALYTICS
            </p>

            <h1 className="mt-3 text-3xl font-bold">
              Независима статистика на посещаемостта
            </h1>

            <p className="mt-3 text-sm text-[#d9eef2]">
              Собствени данни при аналитично съгласие.
              Независими от Microsoft Clarity.
            </p>

          </header>

          <nav className="flex flex-wrap gap-3 text-sm">

            <Link href="/admin/analytics"
              className="rounded-xl bg-white px-4 py-3">
              Clarity и архиви
            </Link>


            <Link
              href="/admin/analytics/traffic/campaigns"
              className="rounded-xl bg-[#177f98] px-4 py-3 font-bold text-white"
            >
              Кампании и рекламни разходи
            </Link>

            <Link href="/admin/analytics/native"
              className="rounded-xl bg-white px-4 py-3">
              Native Analytics
            </Link>

          </nav>

          <div className="flex flex-wrap gap-2">

            {TRAFFIC_PERIODS.map(days=>(
              <Link
                key={days}
                prefetch={false}
                href={"/admin/analytics/traffic?days="+days}
                className={"rounded-xl px-5 py-3 font-bold "+
                  (result.days===days
                    ?"bg-[#177f98] text-white"
                    :"bg-white text-[#14596a]")}
              >
                {days===1?"Днес":days+" дни"}
              </Link>
            ))}

          </div>

          {result.status==="unavailable" ? (

            <section className="rounded-2xl border bg-white p-6">
              <h2 className="text-xl font-bold">
                Статистиката още не е достъпна
              </h2>
              <p className="mt-3 text-sm">
                Базата не е активирана или заявката е неуспешна.
                Това не означава нулев трафик.
              </p>
            </section>

          ) : (

            <>

              <p className="text-sm text-[#60757b]">
                Период: {result.bounds.start} до {result.bounds.end}
                {" (крайната дата не е включена). "}
                Часова зона: Europe/Sofia.
                {result.days===1
                  ? " Днешните данни са непълни."
                  : " Само завършени календарни дни."}
              </p>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <Metric
                  title="Входящи зареждания"
                  value={total(result.current,"landing_view")}
                  previous={total(result.previous,"landing_view")}
                  compare={result.days!==1}
                />

                <Metric
                  title="Разгледани страници"
                  value={total(result.current,"page_view")}
                  previous={total(result.previous,"page_view")}
                  compare={result.days!==1}
                />

                <Metric
                  title="Маркиран платен трафик"
                  value={sumDimension(result.current,"channel",[
                    "paid_social","paid_search","paid_other"
                  ])}
                  previous={sumDimension(result.previous,"channel",[
                    "paid_social","paid_search","paid_other"
                  ])}
                  compare={result.days!==1}
                />

                <Metric
                  title="Търсене без платен маркер"
                  value={sumDimension(
                    result.current,"channel",["organic_search"]
                  )}
                  previous={sumDimension(
                    result.previous,"channel",["organic_search"]
                  )}
                  compare={result.days!==1}
                />

                {[
                  "Уникални посетители",
                  "Завръщащи се посетители",
                  "Регистрации от реклама"
                ].map(title=>(
                  <Metric
                    key={title}
                    title={title}
                    value={null}
                    compare={false}
                  />
                ))}

              </div>

              <DailyChart report={result.current}/>

              <div className="grid gap-5 lg:grid-cols-2">

                <Breakdown
                  report={result.current}
                  title="Източници на входящ трафик"
                  dimension="source"
                />

                <Breakdown
                  report={result.current}
                  title="Канали"
                  dimension="channel"
                />

                <Breakdown
                  report={result.current}
                  title="Разглеждани раздели"
                  dimension="section"
                />

                <Breakdown
                  report={result.current}
                  title="Устройства"
                  dimension="platform"
                />

                <Breakdown
                  report={result.current}
                  title="Разглеждания по тип потребител"
                  dimension="user_type"
                />

              </div>

              <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5">

                <h2 className="text-xl font-bold text-[#14596a]">
                  Рекламни кампании
                </h2>

                <p className="mt-2 text-xs text-[#60757b]">
                  Външните и собствените показатели са с различно
                  покритие. Разходите може да обхващат само част от периода.
                </p>

                <div className="mt-5 overflow-auto">

                  <table className="w-full min-w-[850px] text-left text-sm">

                    <thead className="bg-[#e5f2f4]">
                      <tr>
                        {[
                          "Кампания",
                          "Разход",
                          "Външни зареждания",
                          "SONDI зареждания",
                          "Външна цена / зареждане",
                          "Дни с разходи"
                        ].map(label=>(
                          <th key={label} className="p-3">{label}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>

                      {result.current.campaigns.map(c=>(
                        <tr
                          key={c.campaign_key}
                          className="border-b border-[#e5f2f4]"
                        >

                          <td className="p-3">
                            <strong>{c.campaign_name}</strong>
                            <p className="text-xs text-[#60757b]">
                              {c.campaign_key}
                            </p>
                          </td>

                          <td className="p-3">
                            {euro(c.spend_cents===null
                              ?null:Number(c.spend_cents)/100)}
                          </td>

                          <td className="p-3">
                            {number(c.reported_landings)}
                          </td>

                          <td className="p-3">
                            {number(c.own_landings)}
                          </td>

                          <td className="p-3">
                            {euro(unitCost(
                              c.spend_cents,c.reported_landings
                            ))}
                          </td>

                          <td className="p-3">
                            {number(c.cost_days)}
                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

              </section>

            </>

          )}

          <section className="rounded-2xl border border-[#d9e7e9] bg-white p-5 text-xs leading-relaxed text-[#60757b]">

            Входящите зареждания и разгледаните страници са отделни
            показатели и не се събират. Не представляват уникални
            посетители. Аналитичното съгласие и техническите ограничения
            влияят върху покритието. Маркираните рекламни източници не са
            независимо доказателство за платен или човешки трафик.
            Символът — означава липса на измерени данни.

          </section>

        </div>

      </main>
    </>
  );
}
