import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import SondiAdminNavigation from
  "@/components/SondiAdminNavigation";

import {
  requireAnalyticsAdmin
} from "@/lib/sondi-clarity-admin";

import {
  createAdminClient
} from "@/lib/supabase-admin";

import {
  CAMPAIGN_SOURCES,
  campaignUrl
} from "@/lib/sondi-traffic-management-policy";

import {
  localDay
} from "@/lib/sondi-traffic-report-model";

import {
  createCampaign,
  changeCampaignStatus,
  saveDailyCost
} from "./actions";

import FacebookCsvImport from "./FacebookCsvImport";

export const dynamic="force-dynamic";

export const metadata:Metadata={
  title:"Рекламни кампании | SONDI.BG",
  robots:{index:false,follow:false}
};

const messages:Record<string,string>={

  campaign_saved:"Кампанията е създадена.",
  campaign_updated:"Статусът е обновен.",
  cost_saved:"Дневният отчет е запазен.",
  csv_saved:"CSV отчетът е импортиран успешно.",
  csv_invalid:"Невалиден CSV или несъответстваща кампания.",
  duplicate:"Идентификаторът вече съществува.",
  invalid:"Невалидни данни. Проверете полетата.",
  error:"Операцията не е успешна."
};

const inputClass=
  "w-full rounded-xl border border-[#d9e7e9] bg-white p-3 text-[#173b45]";

const buttonClass=
  "rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white";

type Campaign={
  campaign_key:string;
  campaign_name:string;
  source:string;
  active:boolean;
};

type Cost={
  day:string;
  campaign_key:string;
  spend_cents:number;
  reported_landing_views:number|null;
  reported_link_clicks:number|null;
  reported_impressions:number|null;
};

const num=(n:number|null)=>
  n===null?"—":Number(n).toLocaleString("bg-BG");

export default async function CampaignPage({
  searchParams
}:{
  searchParams:Promise<{result?:string}>
}){

  if(!(await requireAnalyticsAdmin())){
    notFound();
  }

  const params=await searchParams;

  const db=createAdminClient();

  const results=await Promise.all([

    db.from("sondi_traffic_campaigns")
      .select("campaign_key,campaign_name,source,active")
      .order("campaign_key")
      .limit(501),

    db.from("sondi_traffic_ad_costs")
      .select("day,campaign_key,spend_cents,reported_landing_views,reported_link_clicks,reported_impressions")
      .order("day",{ascending:false})
      .order("campaign_key")
      .limit(100)

  ]);

  const unavailable=results.some(r=>r.error);

  const campaigns=(results[0].data ?? []) as Campaign[];

  const costs=(results[1].data ?? []) as Cost[];

  const campaignLimitReached=campaigns.length>500;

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
              SONDI.BG / CAMPAIGN MANAGEMENT
            </p>

            <h1 className="mt-3 text-3xl font-bold">
              Рекламни кампании и разходи
            </h1>

            <p className="mt-2 text-sm text-[#d9eef2]">
              CSV импорт и ръчно въвеждане на рекламни отчети.
              Без заявки към платени рекламни API.
            </p>

          </header>

          <Link
            href="/admin/analytics/traffic"
            className="inline-block rounded-xl bg-white px-5 py-3 font-bold"
          >
            Обратно към Traffic Analytics
          </Link>

          {params.result && messages[params.result] && (
            <p role="status" className="rounded-xl border bg-white p-4">
              {messages[params.result]}
            </p>
          )}

          {unavailable || campaignLimitReached ? (

            <section className="rounded-2xl bg-white p-6">
              Данните не са достъпни или списъкът е непълен.
              Управлението е временно недостъпно.
            </section>

          ) : (

            <>

              <FacebookCsvImport campaigns={campaigns}/>

              <div className="grid gap-6 lg:grid-cols-2">

                <section className="rounded-2xl border border-[#d9e7e9] bg-white p-6">

                  <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                    Нова кампания
                  </h2>

                  <form action={createCampaign} className="space-y-4">

                    <label className="block space-y-2 text-sm">
                      <span>Наименование</span>
                      <input
                        className={inputClass}
                        name="campaign_name"
                        maxLength={200}
                        required
                      />
                    </label>

                    <label className="block space-y-2 text-sm">
                      <span>Уникален идентификатор</span>
                      <input
                        className={inputClass}
                        name="campaign_key"
                        pattern="[a-z0-9_\-]{1,64}"
                        maxLength={64}
                        placeholder="sondi_fb_20261204"
                        required
                      />
                    </label>

                    <label className="block space-y-2 text-sm">
                      <span>Източник</span>
                      <select
                        name="source"
                        className={inputClass}
                      >
                        {CAMPAIGN_SOURCES.map(source=>(
                          <option key={source} value={source}>
                            {source}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button className={buttonClass} type="submit">
                      Създай кампания
                    </button>

                  </form>

                </section>

                <section className="rounded-2xl border border-[#d9e7e9] bg-white p-6">

                  <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                    Дневен рекламен отчет
                  </h2>

                  <form action={saveDailyCost} className="space-y-4">

                    <label className="block space-y-2 text-sm">
                      <span>Кампания</span>
                      <select
                        name="campaign_key"
                        className={inputClass}
                        required
                      >
                        {campaigns.map(c=>(
                          <option
                            key={c.campaign_key}
                            value={c.campaign_key}
                          >
                            {c.campaign_name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-2 text-sm">
                      <span>Дата</span>
                      <input
                        type="date"
                        name="day"
                        defaultValue={localDay()}
                        max={localDay()}
                        className={inputClass}
                        required
                      />
                    </label>

                    <label className="block space-y-2 text-sm">
                      <span>Рекламен разход в EUR</span>
                      <input
                        name="spend"
                        inputMode="decimal"
                        placeholder="3.00"
                        className={inputClass}
                        required
                      />
                    </label>

                    {[
                      ["reported_landing_views","Зареждания според рекламната платформа"],
                      ["reported_link_clicks","Кликвания върху връзката"],
                      ["reported_impressions","Рекламни импресии"]
                    ].map(([name,label])=>(
                      <label key={name} className="block space-y-2 text-sm">
                        <span>{label}</span>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          name={name}
                          className={inputClass}
                          placeholder="Няма данни"
                        />
                      </label>
                    ))}

                    <p className="text-xs text-[#60757b]">
                      Записът за същата кампания и дата
                      заменя предишния дневен отчет.
                      Празно поле означава липса на данни.
                    </p>

                    <button
                      type="submit"
                      disabled={!campaigns.length}
                      className={buttonClass+" disabled:opacity-50"}
                    >
                      Запази дневния отчет
                    </button>

                  </form>

                </section>

              </div>

              <section className="rounded-2xl border border-[#d9e7e9] bg-white p-6">

                <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                  Регистрирани кампании
                </h2>

                <div className="space-y-4">

                  {campaigns.map(c=>{

                    const mapped=c.active &&
                      process.env.NEXT_PUBLIC_SONDI_TRAFFIC_ENABLED==="true";

                    return (

                      <article
                        key={c.campaign_key}
                        className="rounded-xl border bg-[#f8fbfb] p-4"
                      >

                        <div className="flex flex-wrap justify-between gap-3">

                          <div>
                            <strong>{c.campaign_name}</strong>

                            <p className="mt-1 text-xs text-[#60757b]">
                              {c.source} · {c.campaign_key}
                              {" · "}
                              {c.active?"Активна":"Неактивна"}
                            </p>
                          </div>

                          <form action={changeCampaignStatus}>

                            <input
                              type="hidden"
                              name="campaign_key"
                              value={c.campaign_key}
                            />

                            <input
                              type="hidden"
                              name="active"
                              value={c.active?"false":"true"}
                            />

                            <button
                              type="submit"
                              className="rounded-lg border px-4 py-2 text-sm font-bold"
                            >
                              {c.active?"Деактивирай":"Активирай"}
                            </button>

                          </form>

                        </div>

                        <p className="mt-3 break-all rounded-lg bg-white p-3 text-sm">

                          {campaignUrl(
                            c.campaign_key,c.source
                          )}

                        </p>

                        <p className="mt-2 text-xs text-[#60757b]">

                          {mapped && c.active
                            ?"Кампанията е допустима за динамична атрибуция."
                            :"Браузърната атрибуция за тази кампания още не е активна."}

                        </p>

                      </article>
                    );
                  })}

                  {!campaigns.length && (
                    <p>Все още няма регистрирани кампании.</p>
                  )}

                </div>

              </section>

              <section className="rounded-2xl border border-[#d9e7e9] bg-white p-6">

                <h2 className="text-xl font-bold text-[#14596a]">
                  Последни дневни рекламни отчети
                </h2>

                <p className="mt-2 text-xs text-[#60757b]">
                  Показват се до 100 последни записа.
                  Пълните периоди се изчисляват в Traffic Analytics.
                </p>

                <div className="mt-5 overflow-auto">

                  <table className="w-full min-w-[800px] text-left text-sm">

                    <thead className="bg-[#e5f2f4]">
                      <tr>
                        {[
                          "Дата","Кампания","Разход",
                          "Зареждания","Кликове","Импресии"
                        ].map(label=>(
                          <th key={label} className="p-3">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>

                      {costs.map(c=>(
                        <tr
                          key={c.day+"-"+c.campaign_key}
                          className="border-b"
                        >

                          <td className="p-3">{c.day}</td>

                          <td className="p-3">{c.campaign_key}</td>

                          <td className="p-3">
                            {(Number(c.spend_cents)/100).toFixed(2)} €
                          </td>

                          <td className="p-3">
                            {num(c.reported_landing_views)}
                          </td>

                          <td className="p-3">
                            {num(c.reported_link_clicks)}
                          </td>

                          <td className="p-3">
                            {num(c.reported_impressions)}
                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

                {!costs.length && (
                  <p className="mt-4 text-sm">
                    Все още няма въведени рекламни разходи.
                  </p>
                )}

              </section>

            </>

          )}

        </div>

      </main>

    </>
  );
}
