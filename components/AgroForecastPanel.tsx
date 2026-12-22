"use client";

import {useEffect,useRef,useState} from "react";

type Range={
  p10:number|null;
  p50:number|null;
  p90:number|null;
};

type Day={
  date:string;
  temperature_min:Range;
  temperature_max:Range;
  precipitation:Range;
  et0_mm:number|null;
  frost_frequency:number|null;
  heat_frequency:number|null;
  heavy_rain_frequency:number|null;
  dry_frequency:number|null;
};

type Forecast={
  cadnum:string;
  cycle:string;
  freshness:string;
  forecast_days:number;
  ensemble_members:number;
  daily:Day[];
  risk?:{
    native_resolution_degrees?:number;
  };
};

type Value=number|null|undefined;

function valid(v:Value):v is number{
  return typeof v==="number"&&Number.isFinite(v);
}

function fmt(v:Value,digits=1){
  return valid(v)
    ?v.toLocaleString("bg-BG",{
      maximumFractionDigits:digits,
      minimumFractionDigits:digits
    })
    :"Няма данни";
}

function unit(v:Value,u:string,digits=1){
  return valid(v)?`${fmt(v,digits)} ${u}`:"Няма данни";
}

function dateLabel(date:string,long=false){
  const d=new Date(date+"T12:00:00Z");
  if(Number.isNaN(d.getTime()))return date;
  return d.toLocaleDateString("bg-BG",{
    day:"2-digit",
    month:long?"long":"2-digit",
    ...(long?{weekday:"long" as const}:{}),
    timeZone:"UTC"
  });
}

function Metric({
  title,value,range,suffix,color
}:{
  title:string;
  value:Value;
  range?:Range;
  suffix:string;
  color:string;
}){
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="text-xs text-slate-500">{title}</div>
      <div className="mt-2 text-xl font-bold sm:text-2xl"
        style={{color}}>
        {unit(value,suffix)}
      </div>
      {range&&(
        <div className="mt-2 text-xs text-slate-500">
          {valid(range.p10)&&valid(range.p90)
            ?`P10–P90: ${fmt(range.p10)} – ${fmt(range.p90)} ${suffix}`
            :"Диапазонът липсва"}
        </div>
      )}
    </div>
  );
}

function Frequency({
  name,value,color
}:{
  name:string;
  value:Value;
  color:string;
}){
  const ok=valid(value)&&value>=0&&value<=100;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-slate-700">{name}</span>
        <strong style={{color}}>
          {ok?unit(value,"%",0):"Няма данни"}
        </strong>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        {ok&&(
          <div className="h-full rounded-full"
            style={{width:`${value}%`,backgroundColor:color}}/>
        )}
      </div>
    </div>
  );
}

function Chart({
  days,selected,choose,temperature
}:{
  days:Day[];
  selected:number;
  choose:(i:number)=>void;
  temperature:boolean;
}){
  const series=temperature?[
    {
      name:"Максимална температура",
      color:"#e47b38",
      values:days.map(d=>d.temperature_max?.p50)
    },
    {
      name:"Минимална температура",
      color:"#3182ce",
      values:days.map(d=>d.temperature_min?.p50)
    }
  ]:[
    {
      name:"Валежи",
      color:"#2988c6",
      values:days.map(d=>d.precipitation?.p50)
    },
    {
      name:"Евапотранспирация ET₀",
      color:"#21858e",
      values:days.map(d=>d.et0_mm)
    }
  ];

  const values=series.flatMap(s=>s.values).filter(valid);

  if(!values.length){
    return <p className="p-3 text-sm text-slate-500">Няма данни.</p>;
  }

  const low=temperature?Math.floor(Math.min(...values,0))-1:0;
  const high=Math.ceil(Math.max(...values,0))+1;
  const width=Math.max(700,days.length*52+64);
  const x=(i:number)=>54+i*(width-83)/Math.max(days.length-1,1);
  const y=(v:number)=>18+(high-v)/(high-low)*166;

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <h3 className="font-semibold text-[#176b76]">
        {temperature
          ?"Температура на въздуха · °C"
          :"Валежи и евапотранспирация · мм/ден"}
      </h3>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
        {series.map(s=>(
          <span key={s.name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full"
              style={{backgroundColor:s.color}}/>
            {s.name}
          </span>
        ))}
      </div>

      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${width} 220`}
          style={{minWidth:width,width:"100%"}}
          role="img"
          aria-label={temperature?"Дневни температури":"Валежи и ET₀"}>

          <rect x={x(selected)-21} y="8"
            width="42" height="184" rx="8" fill="#e5f4f3"/>

          {Array.from({length:5},(_,i)=>{
            const v=low+(high-low)*i/4;
            return (
              <g key={i}>
                <line x1="44" x2={width-10}
                  y1={y(v)} y2={y(v)}
                  stroke="#e2e8f0" strokeDasharray="4 4"/>
                <text x="38" y={y(v)+4}
                  textAnchor="end" fontSize="11" fill="#64748b">
                  {fmt(v,1)}
                </text>
              </g>
            );
          })}

          {temperature&&low<0&&high>0&&(
            <line x1="44" x2={width-10}
              y1={y(0)} y2={y(0)}
              stroke="#94a3b8" strokeWidth="1.2"/>
          )}

          {series.map((s,k)=>(
            <g key={s.name}>
              {s.values.map((v,i)=>{
                if(!valid(v))return null;
                const prev=s.values[i-1];

                if(!temperature&&k===0){
                  return (
                    <rect key={i} x={x(i)-10}
                      y={y(v)} width="20"
                      height={Math.max(0,y(0)-y(v))}
                      rx="3" fill={s.color} opacity=".78">
                      <title>{unit(v,"мм")}</title>
                    </rect>
                  );
                }

                return (
                  <g key={i}>
                    {i>0&&valid(prev)&&(
                      <line x1={x(i-1)} y1={y(prev)}
                        x2={x(i)} y2={y(v)}
                        stroke={s.color} strokeWidth="2.5"/>
                    )}
                    <circle cx={x(i)} cy={y(v)}
                      r={selected===i?5:3.5}
                      fill={s.color} stroke="white" strokeWidth="1.3">
                      <title>{unit(v,temperature?"°C":"мм")}</title>
                    </circle>
                  </g>
                );
              })}
            </g>
          ))}

          {days.map((d,i)=>(
            <g key={d.date}>
              <text x={x(i)} y="208"
                textAnchor="middle" fontSize="11"
                fill={selected===i?"#176b76":"#64748b"}
                fontWeight={selected===i?700:400}>
                {dateLabel(d.date)}
              </text>
              <rect x={x(i)-21} y="8"
                width="42" height="205"
                fill="transparent" cursor="pointer"
                onClick={()=>choose(i)}>
                <title>
                  {dateLabel(d.date,true)} · {series.map(s=>
                    `${s.name} ${unit(s.values[i],temperature?"°C":"мм")}`
                  ).join(" · ")}
                </title>
              </rect>
            </g>
          ))}
        </svg>
      </div>

      <p className="mt-1 text-xs text-slate-500">
        Изберете ден от графиката за подробности.
      </p>
    </section>
  );
}

export default function AgroForecastPanel({
  cadnum
}:{
  cadnum:string;
}){
  const [data,setData]=useState<Forecast|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [selected,setSelected]=useState(0);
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

      if(
        !response.ok||
        result.status!=="ANALYSIS_READY"||
        result.section!=="operational"||
        result.cadnum!==cadnum||
        result.data?.cadnum!==cadnum||
        !Array.isArray(result.data?.daily)||
        !result.data.daily.length||
        !result.data.daily.every((d:Day)=>
          d&&typeof d.date==="string"&&
          /^\d{4}-\d{2}-\d{2}$/.test(d.date)
        )
      ){
        throw new Error("INVALID_FORECAST");
      }

      if(!controller.signal.aborted){
        setData(result.data);
        setSelected(0);
      }

    }catch{
      if(!controller.signal.aborted){
        setError("Прогнозата временно не е достъпна. Опитайте отново.");
      }
    }finally{
      if(!controller.signal.aborted)setLoading(false);
    }
  }

  const day=data?.daily[selected];
  const cycle=data?new Date(data.cycle):null;

  return (
    <div className="min-w-0 space-y-4">

      <div className="rounded-2xl bg-[#f0f7f8] p-4">
        <h2 className="text-lg font-bold text-[#176b76]">
          Прогнози
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Метеорологична прогноза за района на избрания
          земеделски имот за следващите 14 дни.
        </p>

        <button type="button"
          disabled={!cadnum||loading}
          onClick={()=>void load()}
          className="mt-4 w-full rounded-xl bg-[#247d87] p-3 font-semibold text-white transition hover:bg-[#176b76] disabled:opacity-50">
          {loading
            ?"Изчисляване на прогнозата..."
            :data?"Обнови прогнозата":"Направи анализ"}
        </button>

        {!cadnum&&(
          <p className="mt-2 text-sm text-slate-500">
            Изберете кадастрален имот.
          </p>
        )}

        {loading&&(
          <div role="status" className="mt-3 text-sm text-[#176b76]">
            Обработват се метеорологичните сценарии.
            Анализът може да отнеме няколко минути.
          </div>
        )}

        {error&&(
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error} {data?"Показан е предишният резултат.":""}
          </p>
        )}
      </div>

      {data&&day&&(
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#eaf6f5] p-3">
              <div className="text-xs text-slate-500">Период</div>
              <strong className="text-xl text-[#176b76]">
                {data.daily.length} дни
              </strong>
            </div>

            <div className="rounded-xl bg-[#eaf6f5] p-3">
              <div className="text-xs text-slate-500">
                Ансамблови участници
              </div>
              <strong className="text-xl text-[#176b76]">
                {fmt(data.ensemble_members,0)}
              </strong>
            </div>

            <div className="col-span-2 rounded-xl bg-[#eaf6f5] p-3 sm:col-span-1">
              <div className="text-xs text-slate-500">Моделен цикъл</div>
              <strong className="text-sm text-[#176b76]">
                {cycle&&!Number.isNaN(cycle.getTime())
                  ?cycle.toLocaleString("bg-BG",{
                    timeZone:"Europe/Sofia",
                    day:"2-digit",month:"2-digit",year:"numeric",
                    hour:"2-digit",minute:"2-digit"
                  })
                  :"Няма данни"}
              </strong>
            </div>
          </div>

          {data.freshness!=="FRESH"&&(
            <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              Актуалността на прогнозата не е потвърдена.
              Проверете датата на моделния цикъл.
            </div>
          )}

          <Chart days={data.daily} selected={selected}
            choose={setSelected} temperature={true}/>

          <Chart days={data.daily} selected={selected}
            choose={setSelected} temperature={false}/>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {data.daily.map((d,i)=>(
              <button key={d.date}
                type="button"
                aria-pressed={selected===i}
                onClick={()=>setSelected(i)}
                className={`min-w-[72px] shrink-0 rounded-xl border p-3 text-center text-sm ${
                  selected===i
                    ?"border-[#247d87] bg-[#247d87] text-white"
                    :"border-slate-200 bg-white text-slate-600"
                }`}>
                <div className="text-xs">{dateLabel(d.date)}</div>
                <div className="mt-2 font-bold">
                  {valid(d.temperature_max?.p50)
                    ?`${fmt(d.temperature_max.p50,0)}°`:"—"}
                </div>
                <div className="mt-1 text-xs">
                  {valid(d.temperature_min?.p50)
                    ?`${fmt(d.temperature_min.p50,0)}°`:"—"}
                </div>
              </button>
            ))}
          </div>

          <h3 className="text-lg font-semibold capitalize text-[#176b76]">
            {dateLabel(day.date,true)}
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <Metric title="Минимална температура"
              value={day.temperature_min?.p50}
              range={day.temperature_min}
              suffix="°C" color="#3182ce"/>

            <Metric title="Максимална температура"
              value={day.temperature_max?.p50}
              range={day.temperature_max}
              suffix="°C" color="#dc762e"/>

            <Metric title="Очаквани валежи"
              value={day.precipitation?.p50}
              range={day.precipitation}
              suffix="мм" color="#2988c6"/>

            <Metric title="Референтна евапотранспирация"
              value={day.et0_mm}
              suffix="мм" color="#21858e"/>
          </div>

          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-[#176b76]">
              Метеорологични рискове за деня
            </h3>

            <Frequency name="Слана / отрицателни температури"
              value={day.frost_frequency} color="#438bce"/>

            <Frequency name="Високи температури"
              value={day.heat_frequency} color="#dc762e"/>

            <Frequency name="Интензивни валежи"
              value={day.heavy_rain_frequency} color="#2563a6"/>

            <Frequency name="Сух ден"
              value={day.dry_frequency} color="#b78a36"/>

            <p className="text-xs leading-5 text-slate-500">
              Процентите показват дела на ансамбловите прогнози,
              при които е изпълнен съответният предварителен
              критерий. Те не са калибрирани вероятности.
              Сух ден сам по себе си не означава почвено засушаване.
            </p>
          </section>

          <details className="rounded-xl bg-[#f0f7f8] p-4">
            <summary className="cursor-pointer font-semibold text-[#176b76]">
              Как да разчитам прогнозата?
            </summary>
            <div className="mt-3 space-y-3 text-sm leading-6 text-slate-600">
              <p>
                Показаните температури и валежи са медианни
                стойности на ансамбловата прогноза.
              </p>
              <p>
                P10–P90 показва централните 80% от моделното
                разпределение. По-широкият диапазон показва
                по-голямо разминаване между прогнозите.
              </p>
              <p>
                ET₀ показва референтната евапотранспирация.
                Реалната потребност от напояване зависи също
                от културата, почвата и наличната влага.
              </p>
              <p>
                Източник за ансамбловата прогноза: ECMWF ENS.
                {valid(data.risk?.native_resolution_degrees)
                  ?` Пространствена резолюция ${fmt(data.risk.native_resolution_degrees,2)}°.`
                  :""}
              </p>
              <p>
                Прогнозата има регионална пространствена точност.
                Местният релеф и микроклиматът могат да доведат
                до различия в конкретния имот.
              </p>
            </div>
          </details>
        </>
      )}
    </div>
  );
}