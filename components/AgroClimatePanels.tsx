"use client";

import {useState,useEffect,useRef} from "react";

type Data=Record<string,unknown>;
type Section="historical_climate"|"seasonal_climate";

function rec(v:unknown):Data {
  return v&&typeof v==="object"&&!Array.isArray(v)
    ?v as Data:{};
}

function arr(v:unknown):unknown[]{
  return Array.isArray(v)?v:[];
}

function finite(v:unknown):v is number{
  return typeof v==="number"&&Number.isFinite(v);
}

function fmt(v:unknown,digits=1){
  return finite(v)
    ?v.toLocaleString("bg-BG",{maximumFractionDigits:digits})
    :"—";
}

const months=[
  "Ян","Фев","Мар","Апр","Май","Юни",
  "Юли","Авг","Сеп","Окт","Ное","Дек"
];

const fullMonths=[
  "Януари","Февруари","Март","Април",
  "Май","Юни","Юли","Август",
  "Септември","Октомври","Ноември","Декември"
];

function monthLabel(value:unknown){
  const [year,month]=String(value).split("-");
  return `${months[Number(month)-1]??month} ${year}`;
}

const fields=[
  ["daily_climate/temperature_2m_mean","Температура на въздуха","°C"],
  ["daily_climate/total_precipitation","Валежи","мм"],
  ["et0/et0","Референтно изпарение (ET₀)","мм"],
  ["et0/climatic_water_balance","Климатичен воден баланс","мм"],
  ["daily_climate/surface_solar_radiation_downwards","Слънчева радиация","МДж/м²"],
  ["daily_climate/wind_speed_10m_mean","Скорост на вятъра","м/с"],
  ["daily_climate/dewpoint_temperature_2m_mean","Точка на оросяване","°C"],
  ["daily_climate/surface_pressure_mean","Атмосферно налягане","кПа"],
  ["soil_water_daily/swvl1","Влажност на почвата · 0–7 см","м³/м³"],
  ["soil_water_daily/swvl2","Влажност на почвата · 7–28 см","м³/м³"],
  ["soil_water_daily/swvl3","Влажност на почвата · 28–100 см","м³/м³"],
  ["soil_water_daily/swvl4","Влажност на почвата · 100–289 см","м³/м³"],
  ["soil_temperature_daily/stl1_mean","Температура на почвата · 0–7 см","°C"],
  ["soil_temperature_daily/stl2_mean","Температура на почвата · 7–28 см","°C"],
  ["soil_temperature_daily/stl3_mean","Температура на почвата · 28–100 см","°C"],
  ["soil_temperature_daily/stl4_mean","Температура на почвата · 100–289 см","°C"],
  ["et0/era5_net_radiation","Нетна радиация","МДж/м²"],
  ["et0/reference_net_radiation","Референтна нетна радиация","МДж/м²"]
];

function Metric({name,value,unit=""}:{
  name:string;value:unknown;unit?:string
}){
  return (
    <div className="rounded-xl border border-[#dce8eb] bg-[#f0f7f8] p-3">
      <div className="text-xs text-slate-600">{name}</div>
      <div className="mt-2 text-xl font-bold text-[#176b76] sm:text-2xl">
        {fmt(value,unit==="м³/м³"?3:1)} {finite(value)?unit:""}
      </div>
    </div>
  );
}

type Series={
  name:string;
  color:string;
  values:unknown[];
};

function Graph({labels,series,unit,bars=false}:{
  labels:string[];
  series:Series[];
  unit:string;
  bars?:boolean;
}){
  const [active,setActive]=useState<number|null>(null);
  const values=series.flatMap(s=>s.values).filter(finite);

  if(!values.length||!labels.length)
    return <p className="p-3 text-sm text-slate-500">Няма налични данни.</p>;

  let low=Math.min(...values);
  let high=Math.max(...values);

  if(bars){low=Math.min(0,low);high=Math.max(0,high);}

  if(high===low){high+=1;low-=1;}

  const span=high-low;
  low-=span*.06;
  high+=span*.08;

  const left=65,right=650,top=20,bottom=210;

  const x=(i:number)=>left+(right-left)*(i+.5)/labels.length;
  const y=(v:number)=>bottom-(v-low)/(high-low)*(bottom-top);

  const zero=y(Math.max(low,Math.min(high,0)));
  const bw=Math.min(23,(right-left)/labels.length/(series.length+1));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4">
        {series.map(s=>(
          <div key={s.name} className="flex items-center gap-2 text-xs">
            <span className="h-3 w-3 rounded-sm"
              style={{background:s.color}}/>
            {s.name}
          </div>
        ))}
      </div>

      <svg viewBox="0 0 680 245" className="w-full"
        onMouseLeave={()=>setActive(null)}>

        {Array.from({length:5},(_,i)=>{
          const v=low+(high-low)*i/4;
          return (
            <g key={i}>
              <line x1={left} x2={right} y1={y(v)} y2={y(v)}
                stroke="#dce8eb"/>
              <text x={left-8} y={y(v)+4} textAnchor="end"
                fontSize="11" fill="#64748b">
                {fmt(v,unit==="м³/м³"?3:1)}
              </text>
            </g>
          );
        })}

        {series.map((s,k)=>(
          <g key={s.name}>
            {!bars&&s.values.map((v,i)=>{
              const prev=s.values[i-1];
              return i>0&&finite(v)&&finite(prev)?(
                <line key={`l${i}`}
                  x1={x(i-1)} y1={y(prev)}
                  x2={x(i)} y2={y(v)}
                  stroke={s.color} strokeWidth="2.5"/>
              ):null;
            })}

            {s.values.map((v,i)=>{
              if(!finite(v))return null;

              return bars?(
                <rect key={i}
                  x={x(i)+(k-series.length/2)*bw}
                  y={Math.min(y(v),zero)}
                  width={bw-1}
                  height={Math.abs(y(v)-zero)}
                  rx="2" fill={s.color}>
                  <title>{labels[i]}: {fmt(v)} {unit}</title>
                </rect>
              ):(
                <circle key={i} cx={x(i)} cy={y(v)}
                  r={active===i?5:3} fill={s.color}>
                  <title>{labels[i]}: {fmt(v)} {unit}</title>
                </circle>
              );
            })}
          </g>
        ))}

        {labels.map((label,i)=>(
          <g key={i}>
            {(labels.length<=12||i%5===0||i===labels.length-1)&&(
              <text x={x(i)} y="233" textAnchor="middle"
                fontSize="11" fill="#64748b">{label}</text>
            )}

            <rect
              x={left+i*(right-left)/labels.length}
              y={top}
              width={(right-left)/labels.length}
              height={bottom-top}
              fill={active===i?"#21858e":"transparent"}
              fillOpacity={active===i?.07:0}
              onMouseEnter={()=>setActive(i)}
              onClick={()=>setActive(i)}
            />
          </g>
        ))}

      </svg>

      {active!==null&&labels[active]&&(
        <div className="rounded-lg bg-[#f0f7f8] p-3 text-sm">
          <strong>{labels[active]}</strong>
          {series.map(s=>(
            <div key={s.name} className="mt-1 flex justify-between gap-2">
              <span>{s.name}</span>
              <strong>{fmt(s.values[active],unit==="м³/м³"?3:1)} {unit}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Historical({data}:{data:Data}){
  const all=rec(data.fields);
  const [key,setKey]=useState(fields[0][0]);
  const [mode,setMode]=useState("normals");
  const [year,setYear]=useState("2025");

  const field=rec(all[key]);
  const meta=fields.find(f=>f[0]===key)??fields[0];
  const unit=meta[2];

  const reference=rec(field.annual_reference);
  const recent=rec(field.annual_recent);
  const normals=rec(field.monthly_normals);
  const annual=rec(field.annual_history);
  const monthly=rec(field.monthly_history);

  const years=Object.keys(annual).sort();

  const normalValues=months.map((_,i)=>
    rec(rec(normals[String(i+1)]).reference).mean);

  const recentValues=months.map((_,i)=>
    rec(rec(normals[String(i+1)]).recent).mean);

  const anomaly=field.annual_anomaly;
  const ref=reference.mean;

  const precipitation=rec(all["daily_climate/total_precipitation"]);
  const temperature=rec(all["daily_climate/temperature_2m_mean"]);
  const balance=rec(all["et0/climatic_water_balance"]);

  return (
    <div className="space-y-4">

      <div className="grid grid-cols-2 gap-3">
        <Metric name="Средна температура · 2021–2025"
          value={rec(temperature.annual_recent).mean} unit="°C"/>
        <Metric name="Годишни валежи · 2021–2025"
          value={rec(precipitation.annual_recent).mean} unit="мм"/>
        <Metric name="Промяна в температурата"
          value={temperature.annual_anomaly} unit="°C"/>
        <Metric name="Климатичен воден баланс"
          value={rec(balance.annual_recent).mean} unit="мм/год."/>
      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">
        <h3 className="font-bold text-[#176b76]">Климатични показатели</h3>

        <select value={key} onChange={e=>setKey(e.target.value)}
          className="mt-3 w-full rounded-lg border border-[#98cbd0] bg-[#f0f7f8] p-3 text-sm text-[#176b76]">
          {fields.filter(f=>f[0] in all).map(f=>(
            <option key={f[0]} value={f[0]}>{f[1]}</option>
          ))}
        </select>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Metric name="1991–2020" value={reference.mean} unit={unit}/>
          <Metric name="2021–2025" value={recent.mean} unit={unit}/>
          <Metric name="Разлика" value={anomaly} unit={unit}/>
        </div>

        {key==="daily_climate/total_precipitation"&&
          finite(ref)&&ref>0&&finite(anomaly)&&(
            <p className="mt-3 text-sm font-medium text-[#176b76]">
              Промяна в средните годишни валежи: {fmt(anomaly/ref*100)}%
            </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            ["normals","Сравнение по месеци"],
            ["annual","35 години"],
            ["year","Избрана година"]
          ].map(([v,label])=>(
            <button key={v} onClick={()=>setMode(v)}
              className={`rounded-lg px-3 py-2 text-xs ${
                mode===v?"bg-[#247d87] text-white":
                "border border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>{label}</button>
          ))}
        </div>

        <div className="mt-5">

          {mode==="normals"&&(
            <Graph key={key+mode} labels={months} unit={unit}
              bars={field.temporal_method==="sum"}
              series={[
                {name:"1991–2020",color:"#a9c8ce",values:normalValues},
                {name:"2021–2025",color:"#21858e",values:recentValues}
              ]}/>
          )}

          {mode==="annual"&&(
            <Graph key={key+mode} labels={years} unit={unit}
              series={[
                {name:"Годишни стойности",color:"#21858e",
                  values:years.map(y=>annual[y])},
                {name:"Норма 1991–2020",color:"#c5a16e",
                  values:years.map(()=>reference.mean)}
              ]}/>
          )}

          {mode==="year"&&(
            <>
              <select value={year} onChange={e=>setYear(e.target.value)}
                className="mb-4 rounded-lg border border-[#98cbd0] bg-white p-2 text-sm">
                {years.map(y=><option key={y}>{y}</option>)}
              </select>

              <Graph key={key+mode+year} labels={months} unit={unit}
                bars={field.temporal_method==="sum"}
                series={[
                  {name:"Климатична норма",color:"#a9c8ce",values:normalValues},
                  {name:year,color:"#21858e",
                    values:months.map((_,i)=>
                      monthly[`${year}-${String(i+1).padStart(2,"0")}`])}
                ]}/>
            </>
          )}

        </div>
      </div>

      <div className="rounded-xl bg-[#e6f3f3] p-4">
        <h3 className="font-semibold text-[#176b76]">
          Как се е променил климатът?
        </h3>

        <p className="mt-2 text-sm leading-relaxed">
          Средната годишна температура през 2021–2025 г.
          е {fmt(rec(temperature.annual_recent).mean)} °C
          спрямо {fmt(rec(temperature.annual_reference).mean)} °C
          през 1991–2020 г.
        </p>

        <p className="mt-2 text-sm leading-relaxed">
          Средните годишни валежи са се променили от
          {" "}{fmt(rec(precipitation.annual_reference).mean)} мм
          на {fmt(rec(precipitation.annual_recent).mean)} мм.
        </p>
      </div>

      <p className="text-xs text-slate-500">
        ERA5-Land · 1991–2025 · Регионални моделни данни · Резолюция 0,1°
      </p>

    </div>
  );
}

function Seasonal({data}:{data:Data}){
  const [key,setKey]=useState("temperature");
  const [month,setMonth]=useState(0);

  const field=rec(rec(data.fields)[key]);
  const targets=arr(data.target_months);
  const forecast=arr(field.forecast_mean);
  const normal=arr(field.model_climatology);
  const anomaly=arr(field.anomaly);
  const frequencies=arr(field.category_frequencies);
  const unit=key==="temperature"?"°C":"мм";

  const categories=key==="temperature"
    ?[
      "По-студено от обичайното",
      "Температури около нормата",
      "По-топло от обичайното"
    ]
    :[
      "По-малко валежи от обичайното",
      "Валежи около нормата",
      "Повече валежи от обичайното"
    ];

  const colors=key==="temperature"
    ?["#4789c4","#69a57c","#e18442"]
    :["#d69a4d","#69a57c","#398fc1"];

  const scenarioValues=categories.map((_,i)=>{
    const value=arr(frequencies[i])[month];

    return finite(value)&&value>=0&&value<=100
      ?value:null;
  });

  const scenarioTotal=scenarioValues.reduce<number>(
    (sum,value)=>sum+(value??0),0
  );

  const completeScenarios=
    scenarioValues.every(value=>value!==null)&&
    Math.abs(scenarioTotal-100)<=0.5;

  const rankedScenarios=scenarioValues
    .map((value,index)=>({value:value??-1,index}))
    .sort((a,b)=>b.value-a.value);

  const dominantScenario=
    completeScenarios&&rankedScenarios[0].value>50
      ?rankedScenarios[0].index
      :-1;

  const selectedTarget=String(targets[month]??"");
  const targetParts=selectedTarget.split("-");
  const monthNumber=Number(targetParts[1]);

  const selectedMonth=
    monthNumber>=1&&monthNumber<=12
      ?`${fullMonths[monthNumber-1]} ${targetParts[0]}`
      :monthLabel(targets[month]);

  const forecastValue=forecast[month];
  const normalValue=normal[month];
  const anomalyValue=anomaly[month];

  const difference=
    finite(anomalyValue)
      ?anomalyValue
      :finite(forecastValue)&&finite(normalValue)
        ?forecastValue-normalValue
        :null;

  const relativeDifference=
    finite(difference)&&finite(normalValue)&&normalValue>0
      ?difference/normalValue*100
      :null;

  const scenarioTitles=key==="temperature"
    ?[
      "Очаква се по-студен месец",
      "Очакват се обичайни температури",
      "Очаква се по-топъл месец"
    ]
    :[
      "Очаква се по-сух месец",
      "Очакват се обичайни валежи",
      "Очаква се по-влажен месец"
    ];

  const summaryTitle=dominantScenario>=0
    ?scenarioTitles[dominantScenario]
    :completeScenarios
      ?"Няма ясно преобладаващ сценарий"
      :"Сезонна прогноза";

  const summaryColor=dominantScenario>=0
    ?colors[dominantScenario]
    :"#247d87";

  function seasonalExplanation(){

    if(!finite(difference))return "";

    if(key==="temperature"){
      if(Math.abs(difference)<0.05){
        return "Средната прогнозна температура съвпада с климатичната норма.";
      }

      return `Средната прогнозна температура е с ${fmt(Math.abs(difference),1)} °C ${
        difference>0?"по-висока":"по-ниска"
      } от обичайната за този месец.`;
    }

    if(finite(relativeDifference)){
      if(Math.abs(relativeDifference)<0.05){
        return "Прогнозното количество валежи съвпада с климатичната норма.";
      }

      return `Прогнозните валежи са с ${fmt(Math.abs(relativeDifference),1)}% ${
        relativeDifference>0?"над":"под"
      } обичайните за този месец.`;
    }

    if(Math.abs(difference)<0.05){
      return "Прогнозните валежи съвпадат с климатичната норма.";
    }

    return `Прогнозните валежи са с ${fmt(Math.abs(difference),1)} мм ${
      difference>0?"повече":"по-малко"
    } от обичайните за този месец.`;
  }

  return (
    <div className="space-y-4">

      <div className="flex flex-wrap gap-2">
        {[
          ["temperature","Температура"],
          ["precipitation","Валежи"]
        ].map(([v,label])=>(
          <button key={v} onClick={()=>setKey(v)}
            className={`rounded-lg px-4 py-3 text-sm font-semibold ${
              key===v?"bg-[#247d87] text-white":
              "border border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
            }`}>{label}</button>
        ))}
      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">
        <h3 className="font-bold text-[#176b76]">
          Тенденция за следващите шест месеца
        </h3>

        <div className="mt-4">
          <Graph key={key} labels={targets.map(monthLabel)}
            unit={unit} bars={key==="precipitation"}
            series={[
              {name:"Моделна климатична норма",color:"#a9c8ce",values:normal},
              {name:"Средна сезонна прогноза",color:"#21858e",values:forecast}
            ]}/>
        </div>
      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">
        <h3 className="font-bold text-[#176b76]">Избери месец</h3>

        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {targets.map((target,i)=>(
            <button key={i} onClick={()=>setMonth(i)}
              className={`rounded-lg p-2 text-xs ${
                month===i?"bg-[#247d87] text-white":
                "border border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>
              {monthLabel(target)}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Metric name="Прогнозна стойност" value={forecast[month]} unit={unit}/>
          <Metric name="Климатична норма" value={normal[month]} unit={unit}/>
          <Metric name="Отклонение" value={anomaly[month]} unit={unit}/>
        </div>

                <div
          aria-live="polite"
          className="mt-5 rounded-xl bg-[#f0f7f8] p-4"
          style={{borderLeft:`4px solid ${summaryColor}`}}>

          <div className="text-sm font-medium text-slate-500">
            {selectedMonth}
          </div>

          <h4 className="mt-1 text-lg font-bold text-[#176b76]">
            {summaryTitle}
          </h4>

          {seasonalExplanation()&&(
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {seasonalExplanation()}
            </p>
          )}

        </div>

        <h4 className="mt-5 text-sm font-bold text-[#176b76]">
          Какво предвиждат прогнозните сценарии?
        </h4>

        <div className="mt-4 space-y-5">

          {categories.map((name,i)=>{
            const value=scenarioValues[i];
            const dominant=dominantScenario===i;

            return (
              <div key={name}>

                <div className="mb-2 flex items-center justify-between gap-3">

                  <span className={`text-sm ${
                    dominant
                      ?"font-semibold text-slate-800"
                      :"text-slate-600"
                  }`}>
                    {name}
                  </span>

                  <strong className="shrink-0 text-base text-[#176b76]">
                    {value!==null
                      ?`${fmt(value,1)}%`
                      :"Няма данни"}
                  </strong>

                </div>

                <div className="h-3 overflow-hidden rounded-full bg-[#edf1f2]">

                  {value!==null&&(
                    <div
                      role="meter"
                      aria-label={name}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={value}
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width:`${value}%`,
                        backgroundColor:colors[i]
                      }}/>
                  )}

                </div>

              </div>
            );
          })}

        </div>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Процентите показват какъв дял от прогнозните сценарии
          предвижда съответните условия за целия месец.
        </p>

      </div>

      <p className="text-xs text-slate-500">
        Сезонен регионален модел · Инициализация: {String(data.initialization??"")}
        {" · "}Референтен период: {String(data.reference_period??"")}
        {" · "}Резолюция 1°
      </p>

    </div>
  );
}

export default function AgroClimatePanels({
  cadnum,section
}:{
  cadnum:string;
  section:Section;
}){
  const [data,setData]=useState<Data|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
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
        `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=${section}`,
        {cache:"no-store",signal:controller.signal}
      );

      const result=await response.json();

      if(!response.ok||
         result.status!=="ANALYSIS_READY"||
         result.cadnum!==cadnum||
         result.section!==section||
         !result.data){
        throw new Error("Анализът временно не е достъпен.");
      }

      if(!controller.signal.aborted)setData(result.data);

    }catch{
      if(!controller.signal.aborted)
        setError("Анализът временно не е достъпен. Опитайте отново.");
    }finally{
      if(!controller.signal.aborted)setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {!data&&(
        <button disabled={!cadnum||loading}
          onClick={()=>void load()}
          className="w-full rounded-xl bg-[#247d87] p-3 font-semibold text-white disabled:opacity-50">
          {loading?"Изчисляване на климатичния анализ...":"Направи анализ"}
        </button>
      )}

      {!cadnum&&(
        <p className="text-sm text-slate-500">
          Изберете кадастрален имот.
        </p>
      )}

      {loading&&(
        <div className="h-2 animate-pulse rounded-full bg-[#98cbd0]"/>
      )}

      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}

      {data&&(section==="historical_climate"
        ?<Historical data={data}/>
        :<Seasonal data={data}/>)}
    </div>
  );
}