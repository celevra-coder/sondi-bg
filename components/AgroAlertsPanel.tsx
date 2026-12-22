"use client";
import {AgroCropSummary493} from "./AgroCropSummary493";

import {useEffect,useRef,useState} from "react";

type Range={
  p10?:number|null;
  p50?:number|null;
  p90?:number|null;
};

type Alert={
  alert_id:string;
  event:string;
  date?:string;
  period_start?:string;
  period_end?:string;
  frequency_percent:number;
  event_members:number;
  valid_members:number;
  missing_members:number;
  missing_member_lower_bound_percent:number;
  missing_member_upper_bound_percent:number;
  signal_level:string;
  scenario_dependent:boolean;
  root_depth_cm?:number;
  capacity_mm?:number;
  initial_fraction?:number;
  irrigation_policy?:string;
  gross_irrigation_mm?:Range;
  gross_irrigation_m3?:Range;
  source?:string;
  native_resolution_degrees?:number;
  horizon_days?:number;
  minimum_consecutive_dry_days?:number;
  dry_day_threshold_mm?:number;
};

type Report={
  cadnum:string;
  freshness:string;
  cycle:string;
  forecast_days:number;
  forecast_start:string;
  forecast_end:string;
  alert_count:number;
  alerts:Alert[];
  ensemble_members:number;
};

type Info={
  title:string;
  icon:string;
  category:string;
  color:string;
  background:string;
  description:string;
  advice:string;
};

const events:Record<string,Info>={
  FROST:{
    title:"Отрицателни температури",
    icon:"❄️",
    category:"cold",
    color:"#2563a6",
    background:"#eff6ff",
    description:"Очакват се минимални температури под 0°C.",
    advice:"Проверете чувствителността на културите към студ и готовността на наличните средства за защита."
  },
  SEVERE_FROST:{
    title:"Силен мраз",
    icon:"🥶",
    category:"cold",
    color:"#3730a3",
    background:"#eef2ff",
    description:"Моделът отчита минимални температури под −5°C.",
    advice:"Обърнете специално внимание на младите насаждения, разсада и чувствителните към измръзване култури."
  },
  HEAT:{
    title:"Високи температури",
    icon:"🌡️",
    category:"heat",
    color:"#c2410c",
    background:"#fff7ed",
    description:"Прогнозирани максимални температури от 35°C или повече.",
    advice:"Следете почвената влага и състоянието на растенията. Съобразете поливките с потребностите на културата."
  },
  EXTREME_HEAT:{
    title:"Екстремни горещини",
    icon:"🔥",
    category:"heat",
    color:"#b91c1c",
    background:"#fef2f2",
    description:"Прогнозирани максимални температури от 40°C или повече.",
    advice:"Проверете готовността на поливната система и наблюдавайте насажденията за признаци на топлинен стрес."
  },
  HEAVY_DAILY_RAIN:{
    title:"Интензивни валежи",
    icon:"🌧️",
    category:"rain",
    color:"#0369a1",
    background:"#f0f9ff",
    description:"Очаквани дневни валежи от поне 20 л/м².",
    advice:"Проверете отводняването и преценете необходимостта от планираните поливки и полски операции."
  },
  VERY_HEAVY_DAILY_RAIN:{
    title:"Много интензивни валежи",
    icon:"⛈️",
    category:"rain",
    color:"#1e40af",
    background:"#eff6ff",
    description:"Очаквани дневни валежи от поне 30 л/м².",
    advice:"Следете за задържане на вода, преовлажняване и ерозия, особено при наклонени и слабо дренирани терени."
  },
  DRY_PERIOD:{
    title:"Продължителен сух период",
    icon:"☀️",
    category:"dry",
    color:"#a16207",
    background:"#fefce8",
    description:"Възможни са поне 7 последователни сухи дни в посочения период.",
    advice:"Проследете запасите от почвена влага и наличните водни ресурси. Сухият период сам по себе си не доказва воден дефицит."
  },
  POTENTIAL_WATER_STRESS:{
    title:"Възможен недостиг на вода за растенията",
    icon:"🌱",
    category:"water",
    color:"#b45309",
    background:"#fffbeb",
    description:"Моделът на водния баланс отчита възможен недостиг на достъпна за растенията вода при посочения сценарий.",
    advice:"Проверете действителната почвена влага в коренообитаемия слой и фазата на развитие на културата."
  },
  POTENTIAL_IRRIGATION_NEED:{
    title:"Възможна нужда от допълнително поливане",
    icon:"💧",
    category:"water",
    color:"#0f766e",
    background:"#f0fdfa",
    description:"При зададените начална влажност, коренова дълбочина и поливен режим моделът изчислява необходимост от допълнителна вода.",
    advice:"Съпоставете изчисленото количество с измерената влажност, реалната култура и условията на терена преди поливане."
  }
};

const filters=[
  ["all","Всички"],
  ["cold","Студ"],
  ["heat","Горещини"],
  ["rain","Валежи"],
  ["dry","Сух период"],
  ["water","Воден баланс"],
  ["other","Други"]
];

function infoFor(event:string):Info{
  return Object.prototype.hasOwnProperty.call(events,event)
    ?events[event]
    :{
      title:event,
      icon:"⚠️",
      category:"other",
      color:"#475569",
      background:"#f8fafc",
      description:"Допълнителен сигнал от прогнозния модел.",
      advice:"Проверете актуалните условия за имота."
    };
}

function valid(v:unknown):v is number{
  return typeof v==="number"&&Number.isFinite(v);
}

function numberText(v:unknown,digits=1){
  return valid(v)
    ?v.toLocaleString("bg-BG",{
      maximumFractionDigits:digits
    })
    :"Няма данни";
}

function unit(v:unknown,suffix:string,digits=1){
  return valid(v)
    ?`${numberText(v,digits)} ${suffix}`
    :"Няма данни";
}

function dateText(value?:string){
  if(!value)return "Няма дата";
  const d=new Date(value.slice(0,10)+"T12:00:00Z");
  if(Number.isNaN(d.getTime()))return "Няма дата";

  return d.toLocaleDateString("bg-BG",{
    day:"2-digit",
    month:"long",
    year:"numeric",
    timeZone:"UTC"
  });
}

function period(a:Alert){
  if(a.date)return dateText(a.date);
  return `${dateText(a.period_start)} – ${dateText(a.period_end)}`;
}

function policyText(policy?:string){
  if(policy==="RAIN_ONLY")return "Само естествени валежи";
  if(policy==="REFILL")return "Възстановяване на водния запас";
  return policy||"Няма данни";
}

function levelText(level:string){
  if(level==="HIGH_FREQUENCY")return "Висока честота";
  if(level==="WATCH")return "За наблюдение";
  return "Допълнителен сигнал";
}

function Amount({
  label,range,suffix
}:{
  label:string;
  range?:Range;
  suffix:string;
}){
  return (
    <div className="rounded-xl border border-teal-100 bg-white p-3">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-bold text-[#176b76]">
        {unit(range?.p50,suffix)}
      </div>
      {valid(range?.p10)&&valid(range?.p90)&&(
        <div className="mt-1 text-xs text-slate-500">
          P10–P90: {numberText(range.p10)} – {unit(range.p90,suffix)}
        </div>
      )}
    </div>
  );
}

function AlertCard({item}:{item:Alert}){
  const a=item;
  const info=infoFor(a.event);
  const high=a.signal_level==="HIGH_FREQUENCY";

  const frequency=valid(a.frequency_percent)&&
    a.frequency_percent>=0&&a.frequency_percent<=100
    ?a.frequency_percent:null;

  return (
    <article
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      style={{borderLeft:`4px solid ${info.color}`}}>

      <div className="p-4" style={{backgroundColor:info.background}}>
        <div className="flex flex-wrap items-start justify-between gap-3">

          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="text-2xl" aria-hidden="true">
              {info.icon}
            </span>

            <div className="min-w-0">
              <h3 className="font-bold leading-6"
                style={{color:info.color}}>
                {info.title}
              </h3>

              <p className="mt-1 text-xs font-medium text-slate-600">
                {period(a)}
              </p>
            </div>
          </div>

          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
            high
              ?"bg-orange-100 text-orange-800"
              :"bg-yellow-100 text-yellow-800"
          }`}>
            {levelText(a.signal_level)}
          </span>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-700">
          {info.description}
        </p>

        {a.event==="DRY_PERIOD"&&valid(a.horizon_days)&&(
          <p className="mt-2 text-xs text-slate-600">
            Прогнозен прозорец от {a.horizon_days} дни.
            Праг за сух ден: {unit(a.dry_day_threshold_mm,"мм")}.
          </p>
        )}
      </div>

      <div className="space-y-4 p-4">

        <div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-600">
              Дял на прогнозите, които показват този риск
            </span>
            <strong className="text-xl" style={{color:info.color}}>
              {unit(frequency,"%")}
            </strong>
          </div>

          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
            {frequency!==null&&(
              <div className="h-full rounded-full"
                style={{
                  width:`${frequency}%`,
                  backgroundColor:info.color
                }}/>
            )}
          </div>

          <div className="mt-2 text-xs text-slate-500">
            {numberText(a.event_members,0)} от {numberText(a.valid_members,0)}
            {" "}валидни участници отчитат събитието.
          </div>
        </div>

        {a.scenario_dependent&&(
          <div className="space-y-3 rounded-xl bg-[#f0f7f8] p-3">
            <div className="font-semibold text-[#176b76]">
              Примерен сценарий за почвената влага
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-slate-500">
                  Коренова дълбочина
                </div>
                <strong>{unit(a.root_depth_cm,"см")}</strong>
              </div>

              <div>
                <div className="text-xs text-slate-500">
                  Начален воден запас
                </div>
                <strong>
                  {valid(a.initial_fraction)
                    ?unit(a.initial_fraction*100,"%")
                    :"Няма данни"}
                </strong>
              </div>

              <div>
                <div className="text-xs text-slate-500">
                  Воден капацитет
                </div>
                <strong>{unit(a.capacity_mm,"мм")}</strong>
              </div>

              <div>
                <div className="text-xs text-slate-500">
                  Поливен режим
                </div>
                <strong>{policyText(a.irrigation_policy)}</strong>
              </div>
            </div>

            {(a.gross_irrigation_mm||a.gross_irrigation_m3)&&(
              <>
                <p className="text-sm font-semibold text-[#176b76]">
                  Изчислено количество вода за целия период, включително загубите
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Amount label="Поливна норма"
                    range={a.gross_irrigation_mm}
                    suffix="мм"/>

                  <Amount label="Общо за имота"
                    range={a.gross_irrigation_m3}
                    suffix="м³"/>
                </div>
              </>
            )}

            <p className="text-xs leading-5 text-slate-600">
              Това е примерен сценарий. Количествата при различните коренови дълбочини не се събират. Началната влажност е зададена по сценарий.
              Реалната почвена влажност не е потвърдена.
              Неопределеността на ET₀ не е включена.
            </p>
          </div>
        )}

        <div className="rounded-xl bg-slate-50 p-3">
          <div className="text-sm font-semibold text-[#176b76]">
            Какво да проверите
          </div>
          <p className="mt-1 text-sm leading-6 text-slate-700">
            {info.advice}
          </p>
        </div>

        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-[#247d87]">
            Подробности за сигнала
          </summary>

          <div className="mt-3 space-y-2 text-xs leading-5 text-slate-600">
            <div>
              Валидни участници: {numberText(a.valid_members,0)}
            </div>
            <div>
              Липсващи участници: {numberText(a.missing_members,0)}
            </div>
            <div>
              Долна граница при липсващи данни:{" "}
              {unit(a.missing_member_lower_bound_percent,"%")}
            </div>
            <div>
              Горна граница при липсващи данни:{" "}
              {unit(a.missing_member_upper_bound_percent,"%")}
            </div>
            <div>
              Източник: {a.source==="ECMWF_ENS"
                ?"ECMWF ENS"
                :a.source==="ENSEMBLE_RAIN_DETERMINISTIC_ET0"
                ?"Ансамблови валежи и детерминистична ET₀"
                :a.source||"Няма данни"}
            </div>

            {valid(a.native_resolution_degrees)&&(
              <div>
                Пространствена резолюция:{" "}
                {unit(a.native_resolution_degrees,"°",2)}
              </div>
            )}

            <div>
              Зависимост от воден сценарий:{" "}
              {a.scenario_dependent?"Да":"Не"}
            </div>
          </div>
        </details>

      </div>
    </article>
  );
}

function GroupedAlertCards493({items}:{items:Alert[]}){
  const rendered=new Set<string>();

  return (
    <>
      {items.map(item=>{
        if(
          !item.date||
          item.scenario_dependent||
          infoFor(item.event).category!=="cold"
        ){
          return <AlertCard key={item.alert_id} item={item}/>;
        }

        if(rendered.has(item.event))return null;

        rendered.add(item.event);

        const matching=items.filter(a=>
          a.event===item.event&&
          !!a.date&&
          !a.scenario_dependent
        );

        if(matching.length===1){
          return <AlertCard key={item.alert_id} item={item}/>;
        }

        const info=infoFor(item.event);

        const dates=Array.from(
          new Set(matching.map(a=>a.date as string))
        ).sort();

        const frequencies=matching.map(a=>a.frequency_percent);

        const minimum=Math.min(...frequencies);
        const maximum=Math.max(...frequencies);

        const highCount=matching.filter(
          a=>a.signal_level==="HIGH_FREQUENCY"
        ).length;

        const dateLabels=dates.map(date=>{
          const parts=date.split("-");
          return parts.length===3
            ?parts[2]+"."+parts[1]
            :date;
        });

        return (
          <details
            key={"cold-"+item.event}
            className="overflow-hidden rounded-2xl border border-blue-200 bg-blue-50"
          >
            <summary className="cursor-pointer p-4 text-[#176b76]">
              <strong className="text-base">
                {info.icon} {info.title} · {dates.length}
                {" "}{dates.length===1?"ден":"дни"}
              </strong>

              <span className="mt-2 block text-sm text-slate-700">
                {dateLabels.join(" · ")}
              </span>

              <span className="mt-2 block text-sm font-semibold text-blue-800">
                Честота сред прогнозите{" "}
                {minimum===maximum
                  ?`${minimum}%`
                  :`${minimum}–${maximum}%`}
              </span>

              {highCount>0&&(
                <span className="mt-2 block text-sm font-semibold text-amber-800">
                  Сигнали с висока честота · {highCount}
                </span>
              )}

              <span className="mt-3 block text-sm text-slate-700">
                {info.advice}
              </span>

              <span className="mt-3 block text-sm font-semibold">
                Виж подробности по дни
              </span>
            </summary>

            <div className="space-y-3 bg-white p-3">
              {matching.map(a=>(
                <AlertCard key={a.alert_id} item={a}/>
              ))}
            </div>
          </details>
        );
      })}
    </>
  );
}

export default function AgroAlertsPanel({
  cadnum
}:{
  cadnum:string;
}){
  const [data,setData]=useState<Report|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("all");
  const [highOnly,setHighOnly]=useState(false);
  const request=useRef<AbortController|null>(null);

  useEffect(()=>()=>request.current?.abort(),[]);

  async function load(){
    if(!cadnum||loading)return;

    const controller=new AbortController();
    request.current=controller;

    setLoading(true);
    setError("");

    try{
      const response=await fetch(
        `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=operational`,
        {cache:"no-store",signal:controller.signal}
      );

      const result=await response.json();
      const report=result.data;

      if(
        !response.ok||
        result.status!=="ANALYSIS_READY"||
        result.cadnum!==cadnum||
        result.section!=="operational"||
        report?.cadnum!==cadnum||
        !Array.isArray(report?.alerts)||
        report.alert_count!==report.alerts.length||
        !report.alerts.every((a:Alert)=>
          a&&
          typeof a.alert_id==="string"&&
          a.alert_id.length>0&&
          typeof a.event==="string"&&
          typeof a.scenario_dependent==="boolean"&&
          valid(a.frequency_percent)&&
          a.frequency_percent>=0&&
          a.frequency_percent<=100&&
          valid(a.valid_members)&&
          valid(a.event_members)&&
          a.valid_members>0&&
          a.event_members>=0&&
          a.event_members<=a.valid_members
        )||
        new Set(report.alerts.map((a:Alert)=>a.alert_id)).size
          !==report.alerts.length
      ){
        throw new Error("INVALID_ALERT_DATA");
      }

      if(!controller.signal.aborted){
        setData(report);
        setFilter("all");
        setHighOnly(false);
      }

    }catch{
      if(!controller.signal.aborted){
        setError("Предупрежденията временно не са достъпни. Опитайте отново.");
      }
    }finally{
      if(!controller.signal.aborted)setLoading(false);
    }
  }

  const alerts=data?.alerts??[];

  const high=alerts.filter(
    a=>a.signal_level==="HIGH_FREQUENCY"
  ).length;

  const watch=alerts.filter(
    a=>a.signal_level==="WATCH"
  ).length;

  const conditional=alerts.filter(
    a=>a.scenario_dependent
  ).length;

  const visible=alerts.filter(a=>
    (filter==="all"||infoFor(a.event).category===filter)&&
    (!highOnly||a.signal_level==="HIGH_FREQUENCY")
  ).sort((a,b)=>{
    const first=a.date||a.period_start||"";
    const second=b.date||b.period_start||"";

    return first.localeCompare(second)||
      b.frequency_percent-a.frequency_percent;
  });

  const daily=visible.filter(a=>!!a.date&&!a.scenario_dependent);
  const periods=visible.filter(a=>!a.date&&!a.scenario_dependent);
  const scenarios=visible.filter(a=>a.scenario_dependent);

  const groups=[
    {title:"Рискове по дни",items:daily},
    {title:"Предупреждения за период",items:periods},
    {title:"Възможен недостиг на вода и напояване",items:scenarios}
  ];

  const cycle=data?new Date(data.cycle):null;

  return (
    <div className="min-w-0 space-y-4">

      <div className="rounded-2xl bg-[#f0f7f8] p-4">
        <h2 className="text-lg font-bold text-[#176b76]">
          Предупреждения
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          Предстоящи неблагоприятни метеорологични условия
          и потенциални рискове за избрания земеделски имот
          през следващите 14 дни.
        </p>

        <button type="button"
          disabled={!cadnum||loading}
          onClick={()=>void load()}
          className="mt-4 w-full rounded-xl bg-[#247d87] p-3 font-semibold text-white transition hover:bg-[#176b76] disabled:opacity-50">
          {loading
            ?"Проверка за предупреждения..."
            :data?"Обнови предупрежденията":"Направи анализ"}
        </button>

        {!cadnum&&(
          <p className="mt-3 text-sm text-slate-500">
            Изберете кадастрален имот.
          </p>
        )}

        {loading&&(
          <p role="status" className="mt-3 text-sm text-[#176b76]">
            Анализират се прогнозните сценарии и водният баланс.
            Обработката може да отнеме няколко минути.
          </p>
        )}

        {error&&(
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error} {data?"Показани са предишните резултати.":""}
          </p>
        )}
      </div>

      {data&&(
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">
              Прогнозен период
            </div>
            <div className="mt-1 font-semibold text-[#176b76]">
              {dateText(data.forecast_start)} – {dateText(data.forecast_end)}
            </div>

            <div className="mt-2 text-xs text-slate-500">
              Моделен цикъл:{" "}
              {cycle&&!Number.isNaN(cycle.getTime())
                ?cycle.toLocaleString("bg-BG",{
                  timeZone:"Europe/Sofia",
                  day:"2-digit",
                  month:"2-digit",
                  year:"numeric",
                  hour:"2-digit",
                  minute:"2-digit"
                })
                :"Няма данни"}
            </div>
          </div>

          {data.freshness!=="FRESH"&&(
            <div role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Актуалността на прогнозата не е потвърдена.
              Проверете датата на моделния цикъл преди вземане на решения.
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Общо сигнали",alerts.length,"#176b76","#eaf6f5"],
              ["Висока честота",high,"#c2410c","#fff7ed"],
              ["За наблюдение",watch,"#a16207","#fefce8"],
              ["Водни сценарии",conditional,"#0369a1","#f0f9ff"]
            ].map(([label,count,color,background])=>(
              <div key={String(label)}
                className="rounded-xl p-3"
                style={{backgroundColor:String(background)}}>
                <div className="text-xs font-medium text-slate-600">
                  {label}
                </div>
                <div className="mt-2 text-3xl font-bold"
                  style={{color:String(color)}}>
                  {count}
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Водните сценарии са включени в общия брой сигнали.
            За един и същ ден могат да бъдат изпълнени няколко
            различни критерия.
          </p>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            Сигналите са моделни оценки с предварителни прагове.
            Процентите показват честота сред ансамбловите прогнози.
            Те не са калибрирани вероятности или официални
            метеорологични предупреждения.
          </div>

          {data&&(
            <AgroCropSummary493
              cadnum={data.cadnum}
              start={data.forecast_start}
              end={data.forecast_end}
              cycle={data.cycle}
            />
          )}

          {alerts.length>0&&(
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {filters.map(([id,label])=>{
                  const count=id==="all"
                    ?alerts.length
                    :alerts.filter(a=>infoFor(a.event).category===id).length;

                  if(count===0)return null;

                  return (
                    <button type="button" key={id}
                      aria-pressed={filter===id}
                      onClick={()=>setFilter(id)}
                      className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                        filter===id
                          ?"border-[#247d87] bg-[#247d87] text-white"
                          :"border-slate-200 bg-white text-slate-600"
                      }`}>
                      {label} ({count})
                    </button>
                  );
                })}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input type="checkbox"
                  className="h-4 w-4 accent-[#247d87]"
                  checked={highOnly}
                  onChange={e=>setHighOnly(e.target.checked)}/>
                Покажи само сигналите с висока честота
              </label>

              <p aria-live="polite" className="text-xs text-slate-500">
                Показани {visible.length} от {alerts.length} сигнала
              </p>
            </div>
          )}

          {alerts.length===0&&(
            <div className="rounded-xl bg-[#f0f7f8] p-5 text-center">
              <h3 className="font-semibold text-[#176b76]">
                Няма генерирани предупреждения
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                За този период няма сигнали, покриващи
                зададените критерии. Възможно е отделни рискове
                да останат извън обхвата на модела.
              </p>
            </div>
          )}

          {alerts.length>0&&visible.length===0&&(
            <div className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">
              Няма предупреждения по избраните филтри.
            </div>
          )}

          {groups.map(group=>group.items.length>0&&(
            <section key={group.title} className="space-y-3">
              <h3 className="border-b border-slate-200 pb-2 pt-2 font-bold text-[#176b76]">
                {group.title} ({group.items.length})
              </h3>

              <GroupedAlertCards493 items={group.items}/>
            </section>
          ))}

          <details className="rounded-xl bg-[#f0f7f8] p-4">
            <summary className="cursor-pointer font-semibold text-[#176b76]">
              Как да разчитам тези предупреждения?
            </summary>

            <div className="mt-3 space-y-3 text-sm leading-6 text-slate-600">
              <p>
                Системата анализира ансамбловите прогнози
                на ECMWF и изчислява честотата на всяко събитие.
              </p>
              <p>
                За генериране на сигнал са необходими поне
                45 валидни участници от общо 50.
              </p>
              <p>
                Сигнал за наблюдение се генерира при долна
                граница на честотата от 50% до под 80%.
              </p>
              <p>
                Висока честота се отчита при долна граница
                от поне 80%. При изчисляването ѝ липсващите
                участници се приемат като неотчитащи събитието.
              </p>
              <p>
                Предупрежденията за воден стрес и напояване
                зависят от зададените моделни условия.
                Различните сценарии представляват алтернативни
                оценки и количествата вода не се събират.
              </p>
              <p>
                Прогнозата е с регионална пространствена точност.
                Микроклиматът, релефът и реалната почвена влажност
                могат да променят условията на конкретния имот.
              </p>
              <p>
                Липсата на предупреждение не изключва риск.
                Следете и официалните метеорологични съобщения.
              </p>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
// SONDI_AGRO_492
