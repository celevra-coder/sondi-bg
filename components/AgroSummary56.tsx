"use client";
import { validAgroReference } from "@/lib/agro/parcel-reference";

import {useEffect,useState} from "react";
type Row=Record<string,unknown>;
const obj=(x:unknown):Row=>x&&typeof x==="object"&&!Array.isArray(x)?x as Row:{};
const num=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
const fmt=(x:unknown,d=1)=>num(x)?x.toLocaleString("bg-BG",{maximumFractionDigits:d}):"—";
const day=(x:unknown)=>String(x??"").split("-").reverse().join(".");
const sections=["operational","soil","terrain","snapshot"];
function weather(o:Row,today:string){
 const source=[o,obj(o.forecast),obj(o.parcel_forecast),obj(o.weather)].find(v=>Array.isArray(v.daily)||Array.isArray(v.days))??o;
 const raw=source.daily??source.days;
 const rows=Array.isArray(raw)?raw.map(obj):[];
 const start=source.forecast_start??o.forecast_start,end=source.forecast_end??o.forecast_end;
 if((o.freshness??source.freshness)!=="FRESH"||start!==today||rows.length!==14||end!==rows[13].date||
 rows.some((r,i)=>r.date!==new Date(Date.parse(today)+86400000*i).toISOString().slice(0,10)))return null;
 const sum=(k:string)=>rows.every(r=>num(r[k])&&Number(r[k])>=0)?rows.reduce((s,r)=>s+Number(r[k]),0):null;
 const amounts=rows.map(r=>obj(r.precipitation).p50);
 const rain=amounts.every(v=>num(v)&&v>=0)?amounts.reduce<number>((s,v)=>s+Number(v),0):null,et=sum("et0_mm");
 const cold=rows.filter(r=>{const t=obj(r.temperature_min).p50;return num(t)&&t<=0});
 return {rain,et,start,end,cold,complete:rows.every(r=>num(obj(r.temperature_min).p50)),balance:num(rain)&&num(et)?rain-et:null};
}
export default function AgroSummary56({cadnum,go}:{cadnum:string,go:(page:number)=>void}){
 const [results,save]=useState<Record<string,Row|null>>({});
 const [version,refresh]=useState(0);
 const [today,setDay]=useState(()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Sofia"}));
 const valid=validAgroReference(cadnum);
 useEffect(()=>{
   if(!valid)return;
   const ctrl=new AbortController();
   const clock=window.setInterval(()=>setDay(new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Sofia"})),60000);
   async function load(section:string){
     let data:Row|null=null;
     try{
       const addr=section==="snapshot"?"/api/agro/snapshot56?cadnum="+encodeURIComponent(cadnum):"/api/agro/analysis?"+new URLSearchParams({cadnum,section});
       const res=await fetch(addr,{cache:"no-store",signal:ctrl.signal,headers:{"x-sondi-summary":"56"}});
       const r=await res.json();
       if(res.ok&&r.status==="ANALYSIS_READY"&&r.cadnum===cadnum&&r.section===section&&r.data&&(!r.data.cadnum||r.data.cadnum===cadnum))data=obj(r.data);
     }catch{}
     if(!ctrl.signal.aborted)save(old=>({...old,[section]:data}));
     if(section==="snapshot"&&data&&typeof data.date==="string"&&!ctrl.signal.aborted){
       const snap=data;
       try{
         const res=await fetch("/api/agro/pixels53?"+new URLSearchParams({id:cadnum,date:data.date}),{cache:"no-store",signal:ctrl.signal,headers:{"x-sondi-map":"53"}});
         const m=await res.json(),j=m.joint;
         const matched=["NDVI","NDMI"].every(k=>{
           const a=obj(obj(snap.indices)[k]),l=m.layers?.[k];
           return a.status==="AVAILABLE"&&num(a.mean)&&num(l?.mean)&&Math.abs(a.mean-l.mean)<1e-5;
         });
         if(res.ok&&matched&&m.cad===cadnum&&m.date===snap.date&&num(m.total)&&m.total>0&&num(j?.common)&&j.common>0&&j.common<=m.total+.1&&num(j.area)&&j.area>=0&&j.area<=j.common+.01&&!ctrl.signal.aborted)
           save(old=>({...old,snapshot:{...snap,area:j.area,total:m.total,common:j.common}}));
       }catch{}
     }
   }
   const timer=window.setTimeout(()=>{void load("snapshot");void (async()=>{for(const k of sections.slice(0,3)){if(ctrl.signal.aborted)return;await load(k)}})()},50);
   return ()=>{ctrl.abort();clearTimeout(timer);clearInterval(clock)};
 },[cadnum,version,valid]);
 if(!valid)return <p>Изберете земеделска площ от картата или имот по кадастрален номер.</p>;
 const w=weather(obj(results.operational),today);
 const profiles=obj(results.soil?.aggregate_profiles);
 const caps=["0-30cm","0-60cm","0-100cm"].map(k=>obj(obj(obj(profiles[k]).water_capacity).awc_33_mm));
 const metrics=obj(results.terrain?.numeric_metrics),slope=obj(metrics.slope_deg).mean,e=obj(metrics.elevation_m);
 const sat=obj(results.snapshot),indices=obj(sat.indices);
 const reading=(k:string)=>{const a=obj(indices[k]);return a.status==="AVAILABLE"&&num(a.mean)&&num(a.valid_fraction)&&a.valid_fraction>0&&a.valid_fraction<=1.00001?a:null};
 const green=reading("NDVI"),moist=reading("NDMI");
 const loading=sections.some(k=>results[k]===undefined);
 const cold=w?.cold[0],dry=num(w?.balance)&&w.balance<0;
 const note=(k:string)=>results[k]===undefined?"Зареждане…":"Няма достатъчно потвърдени данни.";
 const area=num(sat.area)&&num(sat.total)&&sat.total>0?sat.area:null;
 const focus=area!==null&&area>.01;
 const zone=focus?"На "+(area<1?"по-малко от 1":"около "+fmt(area,0))+" м² ("+fmt(100*area/Number(sat.total))+"% от имота) и зеленината, и показателят за влага в растенията са сред най-ниските в имота.":area===null?"":"В наблюдаваната площ няма участък под двата прага едновременно.";
 const g=green&&Number(green.valid_fraction)>=.6?Number(green.mean):null;
 const cards=[
 {title:"Прогноза за 14 дни",page:7,text:w?<><p>{day(w.start)} – {day(w.end)}</p>
 <strong>{w.complete? w.cold.length===0?"Прогнозните минимални температури остават над 0 °C.":"Очакват се минимални температури до или под 0 °C през "+w.cold.length+(w.cold.length===1?" ден.":" дни."):"Температурните данни са непълни."}</strong>
 <p>{num(w.rain)?"Очаквани валежи · "+fmt(w.rain)+" мм":"Данните за валежите са непълни."}</p>
 <p>{num(w.et)?"Референтна евапотранспирация · "+fmt(w.et)+" мм":"Непълни данни за изпарението."}</p>
 <strong>{num(w.balance)?"Ориентировъчен климатичен баланс · "+fmt(w.balance)+" мм":"Няма достатъчно данни за климатичен баланс."}</strong>
 <details className="text-xs"><summary>Как се изчислява?</summary>За температурата и валежите използваме дневните медиани от прогнозите. От сумата на валежите изваждаме сумата на ET₀ за същите дни. Балансът не показва колко вода трябва да подадете.</details></>:results.operational?"Няма потвърдена актуална прогноза за целия период от днес.":note("operational")},
 {title:"Почва и воден запас",page:0,text:caps.some(c=>num(c.value))?<><p>Ориентировъчно количество достъпна за растенията вода, което почвата може да задържи на квадратен метър</p>
 {caps.map((c,i)=>num(c.value)&&<p key={i}>До {[30,60,100][i]} см · <strong>{fmt(c.value)} л/м²</strong>{num(c.valid_area_percent)&&c.valid_area_percent<99.95?" · покритие "+fmt(c.valid_area_percent)+"%":""}</p>)}
 <p>Всяка стойност включва горните слоеве. За текущия запас е нужно измерване.</p></>:note("soil")},
 {title:"Релеф",page:1,text:num(slope)?<><p>Средният наклон е <strong>{fmt(slope,2)}°</strong>{num(e.maximum)&&num(e.minimum)?" с разлика във височината "+fmt(e.maximum-e.minimum)+" м":""}.</p><p>След валеж сравнете високите и ниските места. Проверете къде водата се оттича и къде се задържа.</p></>:note("terrain")},
 {title:"Растителност",page:4,text:green||moist?<><p>Сателитна снимка от {day(sat.date)}</p>
 {g!==null&&<strong>Зеленината е {g<.2?"слабо":g<.6?"умерено":"силно"} изразена.</strong>}
 <p>{zone}</p><p>Снимката не измерва влагата в почвата и не доказва засушаване.</p>
 <details className="text-xs"><summary>Показатели и покритие</summary>{[green,moist].map((a,i)=>a&&<p key={i}>{i?"NDMI · влага в растенията":"NDVI · зеленина"} {fmt(a.mean,3)} · {fmt(Number(a.valid_fraction)*100)}% покритие</p>)}{num(sat.common)&&<p>Общо покритие {fmt(100*sat.common/Number(sat.total))}%. Зоните за оглед са под десетия персентил и за двата показателя.</p>}</details></>:results.snapshot===undefined?note("snapshot"):"Няма запазена снимка с валидни индекси. Отворете „Растителност“ за анализ."}
 ];
 return <div className="space-y-4 text-sm leading-6 text-slate-700">
 <section className="rounded-2xl bg-[#e6f4f2] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-lg text-[#176b76]">Какво да предприемете</strong><button type="button" disabled={loading} onClick={()=>{save({});refresh(v=>v+1)}} className="rounded-lg border border-[#8cbabe] bg-white px-3 py-1 text-[#176b76]">{loading?"Зареждане…":"Обнови обобщението"}</button></div>
 <ul className="mt-2 list-disc space-y-1 pl-5" aria-live="polite">
 {cold&&<li>Проверете чувствителните към студ култури. На {day(cold.date)} прогнозният минимум е {fmt(obj(cold.temperature_min).p50)} °C.</li>}
 {focus&&<li>Огледайте {area<1?"участъка под 1 м²":"около "+fmt(area,0)+" м²"} с по-слаба зеленина и по-нисък сигнал за влага. В „Растителност“ изберете {day(sat.date)} и включете розовата щриховка.</li>}
 {results.operational!==undefined&&<li>{dry?"Валежите са с "+fmt(Math.abs(Number(w?.balance)))+" мм под референтната евапотранспирация. ":""}Преди поливане проверете почвената влага на дълбочината на корените.</li>}
 </ul></section>
 <div className="grid gap-3 md:grid-cols-2">{cards.map(c=><section key={c.page} className="flex flex-col rounded-xl border border-[#c9dce0] p-4"><h3 className="mb-2 text-base font-bold text-[#176b76]">{c.title}</h3><div className="grow space-y-1">{c.text}</div><button type="button" className="mt-3 self-start font-semibold text-[#176b76]" onClick={()=>go(c.page)}>Подробности →</button></section>)}</div>
 <div className="flex flex-wrap gap-3">{[["Напояване",6],["Предупреждения",8],["Водни ресурси",5]].map(([t,p])=><button type="button" key={t} onClick={()=>go(Number(p))} className="rounded-lg bg-[#176b76] px-4 py-2 text-white">{t}</button>)}</div></div>
}
