"use client";
import {useCallback} from "react";
import AgroPixels53 from "./AgroPixels53";

import {useState,useEffect,useRef} from "react";

type Data=Record<string,unknown>;

function rec(v:unknown):Data{
  return v&&typeof v==="object"&&!Array.isArray(v)
    ?v as Data:{};
}

function rows(v:unknown):Data[]{
  return Array.isArray(v)?v.map(rec):[];
}

function finite(v:unknown):v is number{
  return typeof v==="number"&&Number.isFinite(v);
}

function fmt(v:unknown,digits=3){
  return finite(v)?v.toLocaleString("bg-BG",{
    maximumFractionDigits:digits
  }):"—";
}

function meaning(id:string,value:number|null){
 if(!finite(value))return "Няма данни за тази дата.";
 const v=Number(value.toFixed(3));
 switch(id){
 case "NDVI":return v<0.2?"Зеленината е слабо изразена.":v<0.6?"Зеленината е умерено изразена.":"Зеленината е силно изразена.";
 case "EVI":return v<=0?"Зеленината почти не се откроява.":v<0.2?"Зеленината е слабо изразена по този показател.":"Отчита се зелена растителност и при корекция за почвения фон.";
 case "NDMI":return v<0?"Възможни са по-рехава растителност или по-малко влага в листата.":v===0?"При стойност около нулата влагата в растителността се проследява най-добре чрез сравнение с предходни наблюдения.":"Стойността подсказва наличие на влага в растителността.";
 case "NDWI":return v<=0?"В данните за целия имот не се откроява водна площ.":"Има признаци на открита вода на повърхността.";
 case "BSI":return v>0?"Има признаци на открита почва в имота.":"Откритата почва се откроява слабо.";
 case "SAVI":return v>0?"Зеленината се откроява и след отчитане на влиянието на почвата.":"След отчитане на влиянието на почвата зеленината е слабо изразена.";
 case "NDRE":return v>0?"Има признаци на хлорофил в листата.":"Сигналът от хлорофила е слаб, както често се случва при рядка растителност.";
 default:return "";
 }
}
const indices=[
 {id:"NDVI",name:"Зеленина",color:"#328258"},
 {id:"NDMI",name:"Влага в растенията",color:"#277899"},
 {id:"BSI",name:"Открита почва",color:"#986633"},
 {id:"NDWI",name:"Вода на повърхността",color:"#3077af"},
 {id:"NDRE",name:"Хлорофил в листата",color:"#508557"},
 {id:"EVI",name:"Зеленина с корекция за почвата и атмосферата",color:"#21858e"},
 {id:"SAVI",name:"Зеленина с корекция за почвата",color:"#77854d"}
];
function day(row:Data){
 const d=String(row.date??"").split("-");
 return d.length===3?d.reverse().join("."):String(row.month??"—");
}
const months=[
  "Ян","Фев","Мар","Апр","Май","Юни",
  "Юли","Авг","Сеп","Окт","Ное","Дек"
];

function indexData(row:Data,id:string){
  return rec(rec(row.indices)[id]);
}

function validValue(row:Data,id:string){
  const item=indexData(row,id);
  return item.status==="AVAILABLE"&&finite(item.mean)
    ?item.mean:null;
}

function Metric({name,value,unit=""}:{
  name:string;value:unknown;unit?:string
}){
  return (
    <div className="rounded-xl border border-[#dce8eb] bg-[#f0f7f8] p-3">
      <div className="text-xs text-slate-600">{name}</div>
      <div className="mt-2 text-xl font-bold text-[#176b76]">
        {typeof value==="string"?value:fmt(value)}
        {finite(value)&&unit?` ${unit}`:""}
      </div>
    </div>
  );
}

function Vegetation({data,cadnum}:{data:Data;cadnum:string}){
  const observations=rows(data.observations).sort((a,b)=>String(a.month).localeCompare(String(b.month)));
  const usable=observations.filter(r=>indices.some(i=>validValue(r,i.id)!==null));
  const latest=usable.at(-1);
  const [id,setId]=useState(()=>indices.find(i=>latest&&validValue(latest,i.id)!==null)?.id??"NDVI");
  const [year,setYear]=useState("all");
  const [selected,setSelected]=useState("");
  const [hover,setHover]=useState<number|null>(null);
  const meta=indices.find(i=>i.id===id)??indices[0];
  const valid=observations.filter(r=>validValue(r,id)!==null);
  const years=Array.from(new Set(valid.map(r=>String(r.month).slice(0,4)))).reverse();
  const visible=observations.filter(r=>year==="all"||String(r.month).startsWith(year+"-"));
  const choices=visible.filter(r=>validValue(r,id)!==null);
  const current:Data=choices.find(r=>r.month===selected)??choices.at(-1)??{};

  const info=indexData(current,id);

  const values=visible.map(row=>validValue(row,id));
  const numbers=values.filter(finite);

  const low=Math.min(0,...numbers);
  const high=Math.max(.1,...numbers);

  const span=Math.max(.1,high-low);
  const min=low-span*.07;
  const max=high+span*.07;

  const left=48,right=650,top=20,bottom=210;

  const x=(i:number)=>left+(right-left)*(i+.5)/
    Math.max(1,visible.length);

  const y=(v:number)=>bottom-(v-min)/(max-min)*(bottom-top);

  const anomalies=rows(data.anomalies).filter(row=>
    row.index===id&&row.status==="AVAILABLE"&&finite(row.anomaly)
  );

  const coverage=finite(info.valid_fraction)
    ?Math.max(0,Math.min(100,info.valid_fraction*100)):null;


  if(!latest)return <p>{data.status==="ACQUISITION_UNAVAILABLE"?"Сателитните данни временно не са достъпни.":"Няма достатъчно данни за този имот."}</p>;
  const v=validValue(current,id);
  const previous=valid[valid.indexOf(current)-1];
  const before=previous?validValue(previous,id):null;

  const delta=v!==null&&before!==null?Number((v-before).toFixed(3)):null;
  return <div className="space-y-4 text-slate-700">
    <section className="rounded-xl border border-[#c9dce0] bg-[#edf8f5] p-4">
      <div className="text-sm text-[#176b76]">Sentinel-2 · {current===latest?"Последно в историята за показателя":"Избрано наблюдение"} · {day(current)}</div>
      <SatelliteStamp54 date={String(current.date??"")} resolution={info.resolution_m} data={data}/>
      <h3 className="mt-2 text-xl font-bold text-[#165e52]">{meta.name} · средно за имота {fmt(v)}</h3>
      {finite(coverage)&&<p className="mt-2 text-sm">Данните обхващат {fmt(coverage,1)}% от имота.</p>}
    </section>
        {/* SONDI_AGRO_VEGETATION_DASHBOARD_V1 */}
    <section className="rounded-2xl border border-[#c9dce0] bg-white p-4">

      <h3 className="text-lg font-bold text-[#176b76]">
        Състояние на растителността
      </h3>

      <p className="mt-1 text-sm text-slate-600">
        Сателитно наблюдение за {day(current)}
      </p>

      <p className="mt-2 text-sm leading-6 text-slate-600">
        Изберете показател, за да проследите развитието
        му през годините.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

        {indices.map(ind=>{
          const value=validValue(current,ind.id);
          const details=indexData(current,ind.id);

          const prior=observations
            .filter(r=>
              String(r.month)<String(current.month)&&
              validValue(r,ind.id)!==null
            )
            .at(-1);

          const priorValue=prior
            ?validValue(prior,ind.id):null;

          const change=value!==null&&priorValue!==null
            ?Number((value-priorValue).toFixed(3))
            :null;

          const fraction=finite(details.valid_fraction)
            ?Math.max(0,Math.min(100,details.valid_fraction*100))
            :null;

          const active=ind.id===id;

          return (
            <button
              type="button"
              key={ind.id}
              disabled={value===null}
              aria-pressed={active}
              onClick={()=>{
                setId(ind.id);
                setSelected(String(current.month));
                setHover(null);
              }}
              className={
                "rounded-xl border p-4 text-left transition-colors "+
                (active
                  ?"border-[#247d87] bg-[#eaf6f5] ring-1 ring-[#247d87]"
                  :"border-[#dce8eb] bg-[#f7fafb] hover:bg-[#edf8f5]")+
                (value===null?" cursor-default opacity-60":" cursor-pointer")
              }
            >
              <span className="flex items-center justify-between gap-2">
                <span
                  className="text-sm font-bold"
                  style={{color:ind.color}}
                >
                  {ind.id}
                </span>

                {active&&(
                  <span className="text-xs font-semibold text-[#176b76]">
                    Избран
                  </span>
                )}
              </span>

              <span className="mt-2 block text-sm font-medium text-slate-700">
                {ind.name}
              </span>

              <span
                className="mt-2 block text-2xl font-bold"
                style={{color:ind.color}}
              >
                {value!==null?fmt(value):"—"}
              </span>

              {value!==null?(
                <>
                  <span className="mt-2 block text-xs leading-5 text-slate-600">
                    {meaning(ind.id,value)}
                  </span>

                  {change!==null&&prior&&(
                    <span className="mt-3 block border-t border-[#dce8eb] pt-2 text-xs text-slate-700">
                      <span className="font-semibold">
                        {change>0?"↑ +":change<0?"↓ ":"→ "}
                        {fmt(change)}
                      </span>
                      {" "}спрямо {day(prior)}
                    </span>
                  )}

                  {fraction!==null&&(
                    <span className="mt-2 block text-xs text-slate-500">
                      Покритие: {fmt(fraction,1)}%
                    </span>
                  )}
                </>
              ):(
                <span className="mt-2 block text-xs text-slate-500">
                  Няма валидни данни за тази дата
                </span>
              )}
            </button>
          );
        })}

      </div>

      <div className="mt-4 rounded-xl bg-[#f0f7f8] p-3 text-sm leading-6 text-slate-700">
        <strong className="text-[#176b76]">
          Как да разчитате промените?
        </strong>

        <p className="mt-1">
          Стрелките показват посоката на изменение спрямо
          предходното налично наблюдение за съответния показател.
          Сезонът, развитието на културата, обработката на почвата
          и различното покритие могат да повлияят на стойностите.
        </p>

        <p className="mt-2">
          Сателитните показатели сами по себе си не доказват
          заболяване, недостиг на хранителни вещества или
          необходимост от напояване.
        </p>
      </div>

    </section>

    <div className="flex flex-wrap items-end gap-3">
      <label className="flex-1 text-sm">Какво искате да проследите?
        <select className="mt-1 block w-full rounded-lg border p-2 font-semibold" value={id} onChange={e=>{setId(e.target.value);setYear("all");setSelected("");setHover(null)}}>
          {indices.map(i=><option key={i.id} disabled={!usable.some(r=>validValue(r,i.id)!==null)} value={i.id}>{i.name} ({i.id})</option>)}
        </select>
      </label>
      {years.length>1&&<select aria-label="Година" className="rounded-lg border p-2" value={year} onChange={e=>{setYear(e.target.value);setSelected("");setHover(null)}}><option value="all">Всички години</option>{years.map(y=><option key={y}>{y}</option>)}</select>}
      {choices.length>1&&<select aria-label="Дата на наблюдението" className="rounded-lg border p-2" value={String(current.month)} onChange={e=>setSelected(e.target.value)}>{[...choices].reverse().map(r=><option key={String(r.month)} value={String(r.month)}>{day(r)}</option>)}</select>}
    </div>
    <AgroPixels53 key={cadnum+"_"+String(current.date)} cad={cadnum} date={String(current.date??"")} id={id} mean={v}/>
    <section className="rounded-xl border border-[#c9dce0] p-4">
      <h3 className="font-bold text-[#176b76]">Какво означава стойността?</h3>
      <p className="mt-2 text-sm">{meaning(id,v)}</p>
      {previous&&delta!==null?<p className="mt-3 font-semibold">Спрямо {day(previous)} показателят е {delta===0?"без промяна при това закръгляне":(delta>0?"по-висок":"по-нисък")+" с "+fmt(Math.abs(delta))}.</p>:null}
      {numbers.length>=2&&<>
      <h4 className="mt-4 font-semibold">Промяна по месеци · {id}</h4>
          <svg viewBox="0 0 680 245" className="mt-3 w-full"
            onMouseLeave={()=>setHover(null)}>

            {Array.from({length:5},(_,i)=>{
              const v=min+(max-min)*i/4;
              return (
                <g key={i}>
                  <line x1={left} x2={right} y1={y(v)} y2={y(v)}
                    stroke="#dce8eb"/>
                  <text x={left-7} y={y(v)+4} textAnchor="end"
                    fontSize="11" fill="#64748b">{fmt(v,2)}</text>
                </g>
              );
            })}

            {values.map((v,i)=>{
              const prev=values[i-1];

              return i>0&&finite(v)&&finite(prev)?(
                <line key={`line-${i}`}
                  x1={x(i-1)} y1={y(prev)}
                  x2={x(i)} y2={y(v)}
                  stroke={meta.color} strokeWidth="2.5"/>
              ):null;
            })}

            {visible.map((row,i)=>{
              const value=values[i];
              const label=String(row.month);
              const active=hover===i||row.month===current.month;

              return (
                <g key={i}
                  onMouseEnter={()=>setHover(i)}
                  onClick={()=>{if(finite(value))setSelected(label)}}
                  className="cursor-pointer">

                  {finite(value)&&(
                    <circle cx={x(i)} cy={y(value)}
                      r={active?5:3} fill={meta.color}/>
                  )}

                  {(visible.length<=12||i%8===0||
                    i===visible.length-1)&&(
                      <text x={x(i)} y="232"
                        textAnchor="middle" fontSize="10" fill="#64748b">
                        {year==="all"?label:months[Number(label.slice(5,7))-1]}
                      </text>
                  )}

                  <rect x={left+i*(right-left)/visible.length}
                    y={top}
                    width={(right-left)/visible.length}
                    height={bottom-top}
                    fill={active?"#21858e":"transparent"}
                    fillOpacity={active?.07:0}/>

                  <title>{label}: {fmt(value)}</title>

                </g>
              );
            })}
          </svg>
        {hover!==null&&visible[hover]&&(
          <div className="rounded-lg bg-[#f0f7f8] p-3 text-sm">
            {String(visible[hover].date??visible[hover].month)}
            {" · "}{id}: <strong>{fmt(values[hover])}</strong>
          </div>
        )}

      </>}
    </section>
    <details className="rounded-xl border p-4">
      <summary className="cursor-pointer font-semibold text-[#176b76]">Подробни данни за {id}</summary>
      <div className="my-3 grid grid-cols-2 gap-2">
        <Metric name="Средна стойност" value={v}/>
        <Metric name="Размер на пиксела" value={info.resolution_m} unit="м"/>
        <Metric name="Медиана" value={info.median}/>
        <Metric name="Площ с валидни данни" value={coverage===null?null:fmt(coverage,1)+" %"}/>
        <Metric name="10-и персентил" value={info.p10}/>
        <Metric name="90-и персентил" value={info.p90}/>
      </div>
      {anomalies.length>0&&(
      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Сравнение с предходни години
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Отклонение от историческата медиана за същия месец
        </p>

        <div className="mt-4 space-y-3">
          {anomalies.map((row,i)=>{
            const delta=finite(row.anomaly)?row.anomaly:0;

            const scale=Math.max(.01,...anomalies.map(a=>
              finite(a.anomaly)?Math.abs(a.anomaly):0
            ));

            const width=Math.abs(delta)/scale*50;

            return (
              <div key={i}>

                <div className="flex justify-between gap-2 text-sm">
                  <strong>{months[Number(row.month)-1]}</strong>
                  <span className="font-semibold text-[#176b76]">
                    {delta>0?"+":""}{fmt(delta)}
                  </span>
                </div>

                <div className="relative mt-2 h-3 rounded-full bg-[#edf1f2]">
                  <span className="absolute left-1/2 h-full w-px bg-slate-400"/>

                  <span className="absolute h-full rounded-sm"
                    style={{
                      left:`${delta<0?50-width:50}%`,
                      width:`${width}%`,
                      background:delta<0?"#c5a16e":"#21858e"
                    }}/>
                </div>

                <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                  <span>Наблюдение: {fmt(row.current)}</span>
                  <span>Историческа медиана: {fmt(row.reference_median)}</span>
                  <span>{fmt(row.reference_years,0)} години</span>
                </div>

              </div>
            );
          })}

          {!anomalies.length&&(
            <p className="text-sm text-slate-500">
              Няма достатъчно исторически наблюдения за сравнение.
            </p>
          )}
        </div>

        <div className="mt-4 flex justify-between text-xs text-slate-500">
          <span>Под историческата медиана</span>
          <span>Над историческата медиана</span>
        </div>

      </div>

      )}
    </details>
  </div>;
}
export default function AgroVegetationPanel({cadnum}:{cadnum:string}){
 return <ParcelPanel key={cadnum} cadnum={cadnum}/>;
}
function ParcelPanel({cadnum}:{cadnum:string}){
  const [data,setData]=useState<Data|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const request=useRef<AbortController|null>(null);

  useEffect(()=>()=>request.current?.abort(),[]);

  const preference="sondi.satellite54."+cadnum;
  const [auto,enable]=useState(false);
  useEffect(()=>{
    try{enable(sessionStorage.getItem(preference)==="on")}catch{}
  },[preference]);
  const load=useCallback(async ()=>{
    if(!cadnum||request.current)return;

    const controller=new AbortController();
    request.current=controller;

    setLoading(true);
    setError("");

    try{
      const response=await fetch(
        `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=vegetation`,
        {cache:"no-store",signal:controller.signal}
      );

      const result=await response.json();

      if(!response.ok||
        result.status!=="ANALYSIS_READY"||
        result.cadnum!==cadnum||
        result.section!=="vegetation"||
        !result.data){
          throw new Error("ANALYSIS_FAILED");
      }

      if(!controller.signal.aborted)setData(result.data);

    }catch{
      if(!controller.signal.aborted)
        setError("Сателитният анализ временно не е достъпен.");
    }finally{
      if(!controller.signal.aborted)setLoading(false);
      if(request.current===controller)request.current=null;
    }
  },[cadnum]);
  useEffect(()=>{
    if(!auto||!cadnum)return;
    const t=Date.parse(String(data?.last_success_utc??""));
    const wait=data?Math.max(3600000,Math.min(86400000,Number.isFinite(t)?t+86405000-Date.now():86400000)):0;
    let timer=window.setTimeout(tick,wait);
    function tick(){
      if(document.visibilityState==="visible")void load();
      timer=window.setTimeout(tick,document.visibilityState==="visible"?86400000:60000);
    }
    return ()=>window.clearTimeout(timer);
  },[auto,cadnum,load,data]);

  return (
    <div className="space-y-4">

      {(
        <button disabled={!cadnum||loading}
          onClick={()=>void load()}
          className="w-full rounded-xl bg-[#247d87] p-3 font-semibold text-white disabled:opacity-50">
          {loading?"Зареждане на сателитните наблюдения...":data?"Провери за обновяване":"Направи анализ"}
        </button>
      )}

      {cadnum&&<div className="space-y-1 text-xs text-slate-600">
        <label><input type="checkbox" checked={auto} onChange={e=>{
          const on=e.target.checked;enable(on);
          try{sessionStorage.setItem(preference,on?"on":"off")}catch{}
        }}/> Проверявай при отваряне на този имот в раздел „Растителност“ и периодично, докато е отворен в този таб.</label>
        <p>След успешно обновяване данните се ползват от кеша 24 часа. При ново търсене се използва сателитен каталог за района на имота. По-ясна снимка може да бъде предпочетена пред по-нова.</p>
      </div>}
      {!cadnum&&(
        <p className="text-sm text-slate-500">
          Изберете кадастрален имот.
        </p>
      )}

      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}

      {data&&<Vegetation data={data} cadnum={cadnum}/>}

    </div>
  );
}

function SatelliteStamp54({date,resolution,data}:{date:string,resolution:unknown,data:Data}){
 const [now,tick]=useState(()=>Date.now());
 useEffect(()=>{const t=window.setInterval(()=>tick(Date.now()),60000);return ()=>window.clearInterval(t)},[]);
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Sofia"}).format(now);
 const age=(Date.parse(today)-Date.parse(date.slice(0,10)))/86400000;
 const t=Date.parse(String(data.last_success_utc??""));
 const status=String(data.acquisition_status??"");
 const label:Record<string,string>={CACHE_HIT:"От кеша",LOCAL_HISTORY_ONLY:"Само локална история",LIVE_OBSERVATION_AVAILABLE:"Получено наблюдение",NO_VALID_OBSERVATION:"Не е намерена подходяща снимка",RATE_LIMITED:"Временно ограничение на заявките",NETWORK_TIMEOUT:"Бавна връзка",ACQUISITION_TIMEOUT:"Изтече времето за проверка",ACQUISITION_ERROR:"Неуспешна проверка"};
 return <div className="mt-2 text-sm">
 <strong>Заснето {date.slice(0,10).split("-").reverse().join(".")} · {age===0?"днес":age===1?"преди 1 ден":age>1?"преди "+age+" дни":"проверете датата"} · {finite(resolution)?resolution+" м":"неизвестна резолюция"}</strong>
 <p className="mt-1 text-xs">Последна успешна проверка за имота · {Number.isFinite(t)?new Date(t).toLocaleString("bg-BG",{timeZone:"Europe/Sofia",dateStyle:"short",timeStyle:"short"})+" (София)":"няма запис"} · {label[status]??"статусът не е потвърден"}</p>
 </div>
}
