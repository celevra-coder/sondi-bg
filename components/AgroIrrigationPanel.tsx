"use client";
import { agroReference } from "@/lib/agro/parcel-reference";

import {SavePlan62,FarmDefaults634,type Plan} from "./FarmPlan62";
import {AgroCropPublisher493} from "./AgroCropSummary493";

import {
  AGRO_CROPS,
  CROP_STAGES,
  calculateCropIrrigation,
  calculateDripHydraulics
} from "../lib/agro-crop-irrigation";

import type {
  CropStage,
  CropWeather,
  CropSoil
} from "../lib/agro-crop-irrigation";


import {useState,useEffect,useRef,useContext} from "react";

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

function fmt(v:unknown,digits=1){
  return finite(v)?v.toLocaleString("bg-BG",{
    maximumFractionDigits:digits
  }):"—";
}

function dateLabel(v:unknown){
  if(typeof v!=="string")return "—";
  const parts=v.split("-");
  return parts.length===3
    ?`${parts[2]}.${parts[1]}.${parts[0]}`
    :v;
}

function Metric({name,value,unit=""}:{
  name:string;value:unknown;unit?:string
}){
  return (
    <div className="rounded-xl border border-[#dce8eb] bg-[#f0f7f8] p-3">
      <div className="text-xs text-slate-600">{name}</div>
      <div className="mt-2 text-xl font-bold text-[#176b76] sm:text-2xl">
        {typeof value==="string"?value:fmt(value)}
        {finite(value)&&unit?` ${unit}`:""}
      </div>
    </div>
  );
}


// SONDI_AGRO_CROP_UI_V1

function cropToday(){
  const parts=new Intl.DateTimeFormat("en-GB",{
    timeZone:"Europe/Sofia",
    year:"numeric",
    month:"2-digit",
    day:"2-digit"
  }).formatToParts(new Date());

  const value=(key:string)=>
    parts.find(p=>p.type===key)?.value??"";

  return `${value("year")}-${value("month")}-${value("day")}`;
}


// SONDI_PLAN_RESTORE_634

function RestorePlan634({
 data,cadnum
}:{
 data:Data;
 cadnum:string;
}){
 const inherited=useContext(FarmDefaults634);
 const [saved,setSaved]=useState<Plan|null|undefined>(
   inherited
 );
 const [notice,setNotice]=useState("");

 useEffect(()=>{
   if(inherited!==undefined)return;

   const ctrl=new AbortController();
   const timeout=setTimeout(()=>ctrl.abort(),20000);
   let alive=true;

   async function load(){
     let page=0;
     let owner="";
     let found:Plan|null=null;
     let matches=0;

     while(page<500){
       const response=await fetch(
         `/api/agro/saved?plans=1&page=${page}`,
         {
           cache:"no-store",
           credentials:"same-origin",
           signal:ctrl.signal
         }
       );

       if(response.status===401){
         if(alive)setSaved(null);
         return;
       }

       if(!response.ok)throw Error("PROFILE_UNAVAILABLE");

       const obj=await response.json();

       if(!obj.farmOwner||!Array.isArray(obj.items)){
         throw Error("INVALID_PROFILE");
       }

       if(owner&&owner!==obj.farmOwner){
         throw Error("PROFILE_CHANGED");
       }

       owner=obj.farmOwner;

       for(const item of obj.items){
         if(
           agroReference(item)===cadnum
         ){
           matches++;
           found=obj.farmPlans?.[item.id]??null;
         }
       }

       if(!obj.hasMore){
         if(!alive)return;

         if(matches>1){
           setNotice(
             "Имотът е записан няколко пъти. Изберете конкретния запис от „Моето стопанство“."
           );
           setSaved(null);
         }else{
           setSaved(found);
         }
         return;
       }

       page++;
     }

     throw Error("PAGE_LIMIT");
   }

   void load().catch(()=>{
     if(alive){
       setNotice(
         "Запазеният план не можа да се зареди. Можете да направите нов разчет."
       );
       setSaved(null);
     }
   }).finally(()=>clearTimeout(timeout));

   return ()=>{
     alive=false;
     clearTimeout(timeout);
     ctrl.abort();
   };
 },[cadnum]);

 if(saved===undefined){
   return (
     <div className="rounded-xl bg-[#e6f4f3] p-4">
       Зареждане на настройките от профила…
     </div>
   );
 }

 const validCrop=AGRO_CROPS.some(c=>c.id===saved?.cropId);

 const validStage=CROP_STAGES.some(
   x=>x.name===saved?.stage||x.id===saved?.stage
 );

 const parcel=rec(data.irrigation_requirements).parcel_area_m2;

 const validPlan=Boolean(
   saved&&validCrop&&validStage&&
   typeof saved.area==="number"&&
   Number.isFinite(saved.area)&&saved.area>0&&
   typeof parcel==="number"&&saved.area<=parcel&&
   (saved.environment==="outdoor"||
    saved.environment==="greenhouse")&&
   (saved.fraction===.5||saved.fraction===1)&&
   [60,75,85,90,100].includes(saved.efficiency??-1)&&
   typeof saved.interval==="number"&&
   Number.isInteger(saved.interval)&&
   saved.interval>=0&&saved.interval<=14&&
   typeof saved.restore==="boolean"&&
   (saved.environment!=="greenhouse"||
     (typeof saved.greenhouseEt==="number"&&
      Number.isFinite(saved.greenhouseEt)&&
      saved.greenhouseEt>0))
 );

 const restored=validPlan?saved:null;

 return (
   <FarmDefaults634.Provider value={restored}>
     {notice&&(
       <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
         {notice}
       </div>
     )}

     {restored&&(
       <div className="mb-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
         <strong className="text-[#176b76]">
           Зареден план от профила
         </strong>

         <p className="mt-2 text-sm">
           {restored.crop} · {restored.stage} · {
             restored.environment==="greenhouse"
             ?"Оранжерия":"На открито"
           }
         </p>

         <p className="mt-1 text-sm">
           {restored.environment==="greenhouse"
             ?"Разчетът използва запазените условия в оранжерията."
             :"Разчетът се преизчислява с наличната прогноза."}
         </p>

         <p className="mt-1 text-xs text-slate-600">
           Промените се запазват само при натискане на бутона за запис.
         </p>

         {restored.efficiency===90&&(
           <p className="mt-2 text-xs text-amber-800">
             Проверете допълнителните настройки на капковата система.
             Те не са част от запазения план.
           </p>
         )}
       </div>
     )}

     {saved&&!restored&&(
       <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm">
         Запазеният план няма всички необходими настройки
         или съдържа несъвместими стойности.
         Настройте нов разчет. Старият запис е запазен.
       </p>
     )}

     <CropIrrigationSelector data={data} cadnum={cadnum}/>
   </FarmDefaults634.Provider>
 );
}


function CropIrrigationSelector({
  data,cadnum
}:{
  data:Data;
  cadnum:string;
}){
  const defaults634=useContext(FarmDefaults634);
  const [cropId,setCropId]=useState<string>(
    defaults634?.cropId??""
  );
  const [stage,setStage]=useState<CropStage>(
    CROP_STAGES.find(
      x=>x.name===defaults634?.stage||
         x.id===defaults634?.stage
    )?.id??"mid"
  );

  const [environment,setEnvironment]=useState<
    "outdoor"|"greenhouse"
  >(defaults634?.environment==="greenhouse"?"greenhouse":"outdoor");

  const [greenhouseEt,setGreenhouseEt]=useState(
    defaults634?.environment==="greenhouse"
      ?String(defaults634.greenhouseEt??""):""
  );
  const [weather,setWeather]=useState<CropWeather[]>([]);
  const [loadingWeather,setLoadingWeather]=useState(false);
  const [weatherError,setWeatherError]=useState("");
  const [retry,setRetry]=useState(0);

  const selected=AGRO_CROPS.find(c=>c.id===cropId);
  const groups=Array.from(new Set(
    AGRO_CROPS.map(c=>c.group)
  ));

  const irrigation=rec(data.irrigation_requirements);
  const rawScenarios=rows(irrigation.scenarios);
  const parcelArea=irrigation.parcel_area_m2;
  const [customArea,setCustomArea]=useState(
    typeof defaults634?.area==="number"&&
    defaults634.area!==parcelArea
  );
  const [areaText,setAreaText]=useState(
    defaults634?.area!=null?String(defaults634.area):""
  );
  const [wateringMode,setWateringMode]=useState<number>(defaults634?.interval??0);
  const [restoreStock,setRestoreStock]=useState<boolean>(defaults634?.restore??false);

  const area=customArea
    ?Number(areaText.trim().replace(",","."))
    :parcelArea;

  const areaValid=finite(parcelArea)&&parcelArea>0&&
    finite(area)&&area>0&&area<=parcelArea;

  const needWeather=Boolean(cropId)&&environment==="outdoor";

  useEffect(()=>{
    if(!needWeather)return;

    const controller=new AbortController();

    setLoadingWeather(true);
    setWeatherError("");
    setWeather([]);

    async function readForecast(){
      try{
        const response=await fetch(
          `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=operational`,
          {
            cache:"no-store",
            signal:controller.signal
          }
        );

        const result=await response.json();

        if(
          !response.ok||
          result.status!=="ANALYSIS_READY"||
          result.cadnum!==cadnum||
          result.section!=="operational"
        ){
          throw new Error("FORECAST_UNAVAILABLE");
        }

        const today=cropToday();

        const source=rows(rec(result.data).daily)
          .filter(d=>typeof d.date==="string"&&d.date>=today);

        if(!source.length||source[0].date!==today){
          throw new Error("FORECAST_OUTDATED");
        }

        const parsed:CropWeather[]=source.map(d=>{
          const rain=rec(d.precipitation).p50;
          const min=rec(d.temperature_min).p50;

          if(
            typeof d.date!=="string"||
            !finite(d.et0_mm)||
            d.et0_mm<0||
            !finite(rain)||
            rain<0||
            !finite(min)
          ){
            throw new Error("INCOMPLETE_WEATHER");
          }

          return {
            date:d.date,
            et0:d.et0_mm,
            rain,
            minTemperature:min
          };
        });

        if(!controller.signal.aborted){
          setWeather(parsed.map(row=>({...row,sondiCycle62:rec(result.data).freshness==="FRESH"?rec(result.data).cycle:null})));
        }
      }catch{
        if(!controller.signal.aborted){
          setWeatherError(
            "Липсва пълна актуална прогноза за изчисление по култура."
          );
        }
      }finally{
        if(!controller.signal.aborted){
          setLoadingWeather(false);
        }
      }
    }

    void readForecast();

    return ()=>controller.abort();

  },[cadnum,needWeather,retry]);

  const soilMap=new Map<number,number>();

  for(const item of rawScenarios){
    if(
      finite(item.root_depth_cm)&&
      finite(item.capacity_mm)&&
      item.capacity_mm>0
    ){
      soilMap.set(item.root_depth_cm,item.capacity_mm);
    }
  }

  const soil:CropSoil[]=Array.from(
    soilMap,([depth,capacity])=>({depth,capacity})
  );

  const greenhouseValue=Number(
    greenhouseEt.trim().replace(",",".")
  );

  const greenhouseValid=
    greenhouseEt.trim()!==""&&
    Number.isFinite(greenhouseValue)&&
    greenhouseValue>0;

  const greenhouse=environment==="greenhouse";

  const today=cropToday();

  const indoorWeather:CropWeather[]=Array.from(
    {length:14},(_,i)=>({
      date:new Date(
        Date.parse(today+"T00:00:00Z")+i*86400000
      ).toISOString().slice(0,10),
      et0:0,
      rain:0
    })
  );

  const currentWeather=greenhouse?indoorWeather:weather;

  let cropData:Data|null=null;
  let calculationError="";

  let sample:ReturnType<
    typeof calculateCropIrrigation
  >|null=null;

  if(
    selected&&areaValid&&
    (greenhouse
      ?greenhouseValid
      :weather.length>0&&!loadingWeather&&!weatherError)
  ){
    try{
      if(!finite(area)||area<=0||!soil.length){
        throw new Error("MISSING_SOIL");
      }

      const computed=[0.5,1].map(initial=>{
        const parameters:Parameters<
          typeof calculateCropIrrigation
        >[0]={
          cropId:selected.id,
          stage,
          areaM2:area,
          intervalDays:wateringMode,
          restoreInitialStock:restoreStock,
          weather:currentWeather,
          soil,
          initialFraction:initial,
          efficiency:0.85,
          environment,
          greenhouseEtcMmDay:greenhouse
            ?greenhouseValue:undefined
        };

        const result=calculateCropIrrigation(parameters);

        const comparisons=Array.from(
          {length:Math.min(14,currentWeather.length)},
          (_,i)=>{
            const x=calculateCropIrrigation({
              ...parameters,
              intervalDays:i+1,
              restoreInitialStock:true
            });

            return {
              interval:i+1,
              total:x.period_gross_irrigation_m3,
              refill:x.initial_refill_gross_m3,
              stress:x.stress_days,
              riskDays:x.threshold_risk_days,
              reducedDays:x.reduced_consumption_days,
              firstRisk:x.first_risk_date,
              regularPeak:x.peak_regular_gross_m3,
              peak:x.peak_daily_irrigation_m3,
              events:x.irrigation_days,
              first:x.first_irrigation_date
            };
          }
        );

        return {
          ...result,
          interval_comparisons:comparisons,
          drip_parameters:parameters
        };
      });

      sample=computed[0];

      cropData={
        ...data,
        irrigation_requirements:{
          ...irrigation,
          forecast_dates:currentWeather.map(d=>d.date),
          scenarios:computed,
          water_supply_deficit_m3:null,
          parcel_area_m2:area,
          crop_mode:true,
          crop_name:selected.name, summary_cadnum:cadnum,
          farm_crop_id63:String(cropId),
          farm_stage63:CROP_STAGES.find(
            x=>x.id===stage
          )?.name??stage,
          farm_greenhouse_et63:greenhouse?greenhouseValue:0, farm_cycle62:rec(currentWeather[0]).sondiCycle62,
          greenhouse_mode:greenhouse,
          restore_stock:restoreStock,
          selected_interval:wateringMode
        }
      };
    }catch{
      calculationError=
        "Недостатъчни или несъвместими почвени и метеорологични данни за този сценарий.";
    }
  }

  const buttonClass=(active:boolean)=>
    `rounded-xl border px-4 py-3 text-sm font-semibold ${
      active
        ?"border-[#247d87] bg-[#247d87] text-white"
        :"border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
    }`;

  return (
    <div className="space-y-4">

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Какво отглеждате?
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          Изберете култура, за да съобразим напояването
          с потребностите на растенията и почвата във вашия имот.
        </p>

        <select
          aria-label="Земеделска култура"
          value={cropId}
          onChange={e=>setCropId(e.target.value)}
          className="mt-4 w-full rounded-xl border border-[#c9dce0] bg-[#f0f7f8] p-3 font-semibold text-[#176b76]">

          <option value="">
            Общ анализ без избрана култура
          </option>

          {groups.map(group=>(
            <optgroup key={group} label={group}>
              {AGRO_CROPS
                .filter(c=>c.group===group)
                .map(c=>(
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
          ))}

        </select>

        {selected&&(
          <>
            <div className="mt-5 rounded-xl border border-[#c9dce0] bg-[#f0f7f8] p-4">
              <h4 className="font-bold text-[#176b76]">
                Каква площ ще напоявате?
              </h4>

              <p className="mt-2 text-sm text-slate-600">
                Площ на имота:{" "}
                {finite(parcelArea)?fmt(parcelArea,1):"—"} м².
                Можете да изчислите водата само за
                засадената част или за оранжерията.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={()=>setCustomArea(false)}
                  className={customArea
                    ?"rounded-lg border bg-white px-4 py-3"
                    :"rounded-lg bg-[#247d87] px-4 py-3 text-white"}
                >
                  Целият имот
                </button>

                <button
                  type="button"
                  onClick={()=>setCustomArea(true)}
                  className={customArea
                    ?"rounded-lg bg-[#247d87] px-4 py-3 text-white"
                    :"rounded-lg border bg-white px-4 py-3"}
                >
                  Част от имота / оранжерия
                </button>
              </div>

              {customArea&&(
                <label className="mt-3 block text-sm font-semibold">
                  Напоявана площ в квадратни метри
                  <input
                    value={areaText}
                    inputMode="decimal"
                    placeholder="Например 500"
                    onChange={event=>setAreaText(event.target.value)}
                    className="mt-2 block w-full rounded-lg border bg-white p-3"
                  />
                </label>
              )}

              {customArea&&!areaValid&&(
                <p className="mt-2 text-sm text-red-700">
                  Въведете положителна площ, която не надвишава
                  площта на имота.
                </p>
              )}

              {areaValid&&finite(area)&&(
                <p className="mt-3 font-bold text-[#176b76]">
                  За изчислението: {fmt(area,1)} м²
                  {" · "}{fmt(area/1000,3)} дка
                </p>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-[#c9dce0] p-4">
              <h4 className="font-bold text-[#176b76]">
                Колко често ще поливате?
              </h4>

              <select
                value={wateringMode}
                onChange={event=>setWateringMode(Number(event.target.value))}
                className="mt-3 w-full rounded-lg border bg-white p-3 font-semibold"
              >
                <option value={0}>Автоматично според почвата</option>
                <option value={1}>Всеки ден</option>
                {Array.from({length:13},(_,i)=>i+2).map(n=>(
                  <option key={n} value={n}>
                    На всеки {n} дни
                  </option>
                ))}
              </select>

              {wateringMode>0&&(
                <div className="mt-4 rounded-xl bg-[#e6f3f3] p-4">
                  <label className="flex items-start gap-3 font-semibold text-[#176b76]">
                    <input
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0"
                      checked={restoreStock}
                      onChange={event=>setRestoreStock(event.target.checked)}
                    />
                    Възстановяване на началния воден запас
                  </label>
                  <p className="mt-2 text-sm leading-6">
                    При включване моделът добавя през първия ден
                    водата за попълване на недостига в почвата
                    до пълния достъпен запас след отчетения валеж.
                    Следващите поливки поддържат този запас
                    в края на избрания интервал.
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    Използвайте този сценарий за сравнение.
                    Началната влажност трябва да се провери на място.
                  </p>
                </div>
              )}

              <p className="mt-3 text-sm leading-6 text-slate-600">
                {wateringMode>0&&restoreStock
                  ?"Първоначалното попълване се отчита отделно от последващото потребление."
                  :wateringMode===0
                  ?"Калкулаторът определя кога почвеният запас намалява под прага за културата и изчислява поливка за възстановяването му."
                  :wateringMode===1
                    ?"Всеки ден се компенсира отчетеното потребление до началния почвен запас, като се отчитат валежите."
                    :"Поливането е в края на избрания интервал и в последния ден на прогнозата. Следете предупрежденията за воден стрес."}
              </p>
            </div>
            <h4 className="mt-5 font-bold text-[#176b76]">
              Къде отглеждате културата?
            </h4>

            <div className="mt-3 grid grid-cols-2 gap-3">

              <button
                type="button"
                aria-pressed={!greenhouse}
                className={buttonClass(!greenhouse)}
                onClick={()=>setEnvironment("outdoor")}>
                На открито
              </button>

              <button
                type="button"
                aria-pressed={greenhouse}
                className={buttonClass(greenhouse)}
                onClick={()=>setEnvironment("greenhouse")}>
                В оранжерия
              </button>

            </div>

            <h4 className="mt-5 font-bold text-[#176b76]">
              В какъв етап на развитие са растенията?
            </h4>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CROP_STAGES.map(item=>(
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={stage===item.id}
                  className={buttonClass(stage===item.id)}
                  onClick={()=>setStage(item.id)}>
                  {item.name}
                </button>
              ))}
            </div>

            {greenhouse&&(
              <div className="mt-4 rounded-xl bg-[#e6f3f3] p-4">

                <label className="block text-sm font-semibold">
                  Дневна потребност от вода в оранжерията
                  (литри на квадратен метър)

                  <input
                    type="text"
                    inputMode="decimal"
                    value={greenhouseEt}
                    placeholder="Въведете стойност"
                    onChange={e=>setGreenhouseEt(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-[#c9dce0] bg-white p-3"
                  />
                </label>

                <p className="mt-2 text-sm leading-6">
                  Използвайте дневната потребност на растенията
                  при условията във вашата оранжерия, преди
                  загубите при напояване.
                  Валежите на открито са изключени.
                </p>

                <p className="mt-2 text-xs text-slate-600">
                  Изчислението приема отглеждане в почва
                  върху избраната напоявана площ.
                  Не се прилага за хидропоника.
                </p>

                {greenhouseEt.trim()!==""&&!greenhouseValid&&(
                  <p className="mt-2 text-sm text-amber-800">
                    Въведете положително число.
                  </p>
                )}

              </div>
            )}

            {!greenhouse&&loadingWeather&&(
              <div className="mt-4 rounded-xl bg-[#e6f3f3] p-4">
                Зареждаме прогнозата за вашия имот…
              </div>
            )}

            {!greenhouse&&weatherError&&(
              <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">

                <p>{weatherError}</p>

                <button
                  type="button"
                  onClick={()=>setRetry(v=>v+1)}
                  className="mt-3 rounded-lg border px-3 py-2">
                  Опитайте отново
                </button>

              </div>
            )}

          </>
        )}

      </div>

      {selected&&sample&&(
        <div className="rounded-xl border border-[#c9dce0] bg-[#e6f3f3] p-4">

          <h3 className="text-lg font-bold text-[#176b76]">
            {selected.name} · {
              CROP_STAGES.find(x=>x.id===stage)?.name
            }
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

            <Metric
              name="Изчислителна дълбочина на корените"
              value={sample.root_depth_cm}
              unit="см"/>

            <Metric
              name="Запас при овлажняване на целия почвен слой"
              value={sample.capacity_mm}
              unit="мм"/>

          </div>

          <p className="mt-3 text-sm leading-6">

            {greenhouse
              ?"Изчислението използва въведеното дневно водопотребление за оранжерията."
              :"Изчислението отчита прогнозните валежи, изпарението, почвения воден запас и потребностите на избраната култура."}

          </p>

          {sample.soil_depth_limited&&(
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Корените на тази култура могат да достигат
              по-голяма дълбочина. Наличните почвени данни
              позволяват оценка до {sample.root_depth_cm} см.
            </p>
          )}

          {sample.soil_capacity_interpolated&&(
            <p className="mt-2 text-xs text-slate-600">
              Водният запас е оценен между наличните
              дълбочини на почвения профил.
            </p>
          )}

          {!greenhouse&&sample.frost_days>0&&(
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">

              <strong>Очакват се ниски температури и възможен мраз</strong>

              <p className="mt-1">
                За {sample.frost_days} дни се прогнозират
                минимални температури до или под 0°C.
                Изчислението приема избраната фаза на развитие
                за целия период. Проверете действителното
                състояние на растенията и почвата преди поливане.
              </p>

            </div>
          )}

          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-[#176b76]">
              Как се прави изчислението?
            </summary>

            <div className="mt-3 space-y-2 leading-6">

              {!greenhouse&&(
                <p>
                  Коефициент на културата – {fmt(sample.kc,3)}.
                  Той коригира прогнозното изпарение
                  според избраната култура и нейното развитие.
                </p>
              )}

              <p>
                Ориентировъчна дълбочина на развитата
                коренова система – {selected.rootMin}–
                {selected.rootMax} см.
              </p>

              <p>
                {wateringMode>0&&restoreStock
                  ?"Включено е първоначално попълване на почвения запас."
                  :wateringMode===0
                  ?"Автоматичният режим възстановява почвения запас при достигане на прага за избраната култура."
                  :wateringMode===1
                    ?"Всеки ден се компенсира изразходваната вода до зададения начален запас."
                    :"В края на всеки избран интервал се възстановява изразходваният запас. Последният непълен интервал също се отчита."}
              </p>

              <p>
                Началната влажност е зададен сценарий.
                Развитието на растенията и влагата в имота
                не са потвърдени чрез измерване на място.
              </p>

              <p className="text-xs text-slate-600">
                Параметри по FAO-56, таблици 12 и 22.
                Ориентировъчен модел с избрана фаза и
                наличния почвен профил.
              </p>

            </div>
          </details>

        </div>
      )}

      {calculationError&&(
        <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          {calculationError}
        </div>
      )}

      {!selected&&(
        <Irrigation key="general" data={data}/>
      )}

      {selected&&cropData&&(
        <Irrigation data={cropData}/>
      )}

    </div>
  );
}


function Irrigation({data}:{data:Data}){
  const irrigation=rec(data.irrigation_requirements);
  const scenarios=rows(irrigation.scenarios);

  const depths=Array.from(new Set(
    scenarios.map(s=>s.root_depth_cm).filter(finite)
  )).sort((a,b)=>a-b);

  const [manualDepth,setDepth]=useState(depths[0]??30);
  const cropMode=irrigation.crop_mode===true;
  const depth=cropMode?(depths[0]??30):manualDepth;
  const preset634=useContext(FarmDefaults634);
  const [fraction,setFraction]=useState<number>(
    cropMode?(preset634?.fraction??.5):.5
  );
  const [hours,setHours]=useState(12);

  // SONDI_AGRO_IRRIGATION_V2
  const [efficiency,setEfficiency]=useState<number>(
    cropMode?(preset634?.efficiency??85):85
  );

  // SONDI_AGRO_DRIP_V1
  const [emitterCountText,setEmitterCountText]=useState("");
  const [emitterFlowText,setEmitterFlowText]=useState("");
  const [wettedText,setWettedText]=useState("");

  const dripMode=efficiency===90;

  const emitterCount=Number(emitterCountText.trim());
  const emitterFlow=Number(
    emitterFlowText.trim().replace(",",".")
  );

  const wettedPercent=Number(
    wettedText.trim().replace(",",".")
  );

  const validWetted=
    wettedText.trim()!==""&&
    finite(wettedPercent)&&
    wettedPercent>0&&wettedPercent<=100;

  const validDrip=
    dripMode&&Number.isSafeInteger(emitterCount)&&
    emitterCount>0&&finite(emitterFlow)&&emitterFlow>0&&
    finite(emitterCount*emitterFlow)&&
    emitterCount*emitterFlow/1000>0;
  const [ownFlow,setOwnFlow]=useState("");
  const [active,setActive]=useState<number|null>(null);

  const options=scenarios.filter(s=>s.root_depth_cm===depth);

  const fractions=Array.from(new Set(
    options.map(s=>s.initial_fraction).filter(finite)
  )).sort((a,b)=>a-b);

  const originalScenario=options.find(
    s=>s.initial_fraction===fraction
  )??options[0]??{};

  let scenario:Data=originalScenario;
  let dripCalculationError=false;

  if(
    dripMode&&cropMode&&validWetted&&
    originalScenario.drip_parameters
  ){
    try{
      const p=originalScenario.drip_parameters as
        Parameters<typeof calculateCropIrrigation>[0];

      const adjusted={
        ...p,
        wettedFraction:wettedPercent/100
      };

      const calculated=calculateCropIrrigation(adjusted);

      const comparisons=Array.from(
        {length:Math.min(14,p.weather.length)},
        (_,i)=>{
          const x=calculateCropIrrigation({
            ...adjusted,
            intervalDays:i+1,
            restoreInitialStock:true
          });

          return {
            interval:i+1,
            total:x.period_gross_irrigation_m3,
            refill:x.initial_refill_gross_m3,
            peak:x.peak_daily_irrigation_m3,
            stress:x.stress_days,
              riskDays:x.threshold_risk_days,
              reducedDays:x.reduced_consumption_days,
              firstRisk:x.first_risk_date,
              regularPeak:x.peak_regular_gross_m3,
            events:x.irrigation_days,
            first:x.first_irrigation_date
          };
        }
      );

      scenario={
        ...originalScenario,
        ...calculated,
        interval_comparisons:comparisons
      };
    }catch{
      dripCalculationError=true;
    }
  }

  const initial=scenario.initial_fraction;


  const baseEfficiency=
    finite(scenario.irrigation_efficiency)&&
    scenario.irrigation_efficiency>0&&
    scenario.irrigation_efficiency<=1
      ?scenario.irrigation_efficiency:0.85;

  const ratio=baseEfficiency/(efficiency/100);

  const daily:Data[]=rows(scenario.daily_requirements)
    .map(d=>({
      ...d,
      volume_m3:finite(d.volume_m3)
        ?d.volume_m3*ratio:null
    }));

  const originalTotal=scenario.period_gross_irrigation_m3;
  const originalPeak=scenario.peak_daily_irrigation_m3;

  const useful=finite(originalTotal)
    ?originalTotal*baseEfficiency:null;

  const total=finite(originalTotal)
    ?originalTotal*ratio:null;

  const peak=finite(originalPeak)
    ?originalPeak*ratio:null;

  const losses=finite(total)&&finite(useful)
    ?Math.max(0,total-useful):null;

  const flow:Record<string,number|null>={};

  for(const h of [8,12,24]){
    flow[String(h)]=finite(peak)?peak/(3.6*h):null;
  }

  const ownValue=Number(
    ownFlow.trim().replace(",",".")
  );

  const ownValid=ownFlow.trim()!==""&&
    Number.isFinite(ownValue)&&ownValue>0;

  const ownHourly=ownValid?ownValue*3.6:null;

  const ownHours=finite(ownHourly)&&finite(peak)
    ?peak/ownHourly:null;

  const ownTotalHours=finite(ownHourly)&&finite(total)
    ?total/ownHourly:null;

  const ownDelivered=finite(ownHourly)
    ?ownHourly*hours:null;

  const ownDeficit=finite(ownDelivered)&&finite(peak)
    ?Math.max(0,peak-ownDelivered):null;

  const irrigationEvents=daily.filter(
    d=>finite(d.volume_m3)&&d.volume_m3>0
  );


  const dates=Array.isArray(irrigation.forecast_dates)
    ?irrigation.forecast_dates:[];

  const area=irrigation.parcel_area_m2;

  const periodLabel=dates.length>0
    ?dateLabel(dates[0])+" – "+dateLabel(dates[dates.length-1])
    :"Няма наличен прогнозен период";

  const refillGross=finite(scenario.initial_refill_gross_m3)
    ?scenario.initial_refill_gross_m3*ratio:0;

  const cropDailyNeed=
    finite(scenario.potential_consumption_m3)&&daily.length>0
      ?scenario.potential_consumption_m3/daily.length:null;

  const greenhouseMode=irrigation.greenhouse_mode===true;

  const dripHydraulics=validDrip&&finite(total)
    ?calculateDripHydraulics(
      emitterCount,emitterFlow,total,
      ownValid?ownValue:undefined
    ):null;

  const dripPeakHours=
    dripHydraulics&&finite(peak)
      ?peak/dripHydraulics.system_m3h:null;

  const dripRegularWater=
    finite(total)&&daily.length>0
      ?Math.max(0,total-refillGross)/daily.length:null;

  const dripRegularHours=
    dripHydraulics&&finite(dripRegularWater)
      ?dripRegularWater/dripHydraulics.system_m3h:null;
  const cropName=typeof irrigation.crop_name==="string"
    ?irrigation.crop_name:"";

  const suitableIntervals=rows(scenario.interval_comparisons)
    .filter(x=>
      x.stress===0&&
      finite(x.interval)&&
      finite(x.total)&&
      finite(x.peak)&&
      finite(x.refill)
    );

  const feasibleIntervals=suitableIntervals.filter(x=>{
    const peakVolume=Number(x.peak)*ratio;

    const sourceOK=!finite(ownHourly)||
      peakVolume<=ownHourly*hours+0.000001;

    const dripOK=!dripMode||(
      validWetted&&dripHydraulics!==null&&
      peakVolume<=dripHydraulics.system_m3h*24+0.000001
    );

    return sourceOK&&dripOK;
  });

  const recommended=feasibleIntervals.length
    ?feasibleIntervals[feasibleIntervals.length-1]
    :null;

  // SONDI_AGRO_INTERVAL_TABLE_V2

  const dripComparisons=rows(
    scenario.interval_comparisons
  );

  function renderDripIntervals(items:Data[]){
    if(!dripHydraulics)return null;

    const systemFlow=dripHydraulics.system_m3h;

    return (
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[480px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#e6f3f3] text-[#176b76]">
              <th className="p-3">Честота</th>
              <th className="p-3">Вода за поливка</th>
              <th className="p-3">Продължителност</th>
              <th className="p-3">Оценка</th>
            </tr>
          </thead>

          <tbody>
            {items.map(item=>{
              const interval=Number(item.interval);
              const water=Number(item.regularPeak)*ratio;
              const peakWater=Number(item.peak)*ratio;
              const duration=water/systemFlow;

              const risk=Number(item.stress)>0;
              const dripLimited=peakWater/systemFlow>24;
              const sourceLimited=
                finite(ownHourly)&&peakWater>ownHourly*hours+0.000001;

              const selectedInterval=
                irrigation.selected_interval===interval;

              const status=risk
                ?"Риск от недостиг"
                :dripLimited
                  ?"Над 24 часа"
                  :sourceLimited
                    ?"Недостатъчен дебит за избраните часове"
                    :"Без моделиран стрес";

              return (
                <tr
                  key={interval}
                  className={selectedInterval
                    ?"border-b border-[#c9dce0] bg-[#edf8f5]"
                    :"border-b border-[#dce8eb]"}
                >
                  <td className="p-3 font-semibold">
                    {interval===1
                      ?"Всеки ден"
                      :"През "+interval+" дни"}
                    {selectedInterval&&(
                      <div className="mt-1 text-xs text-[#176b76]">
                        Избран интервал
                      </div>
                    )}
                  </td>

                  <td className="p-3">
                    {fmt(water*1000,0)} л
                  </td>

                  <td className="p-3">
                    {agroDuration(duration)}
                  </td>

                  <td className="p-3">
                    <span className={
                      risk||dripLimited||sourceLimited
                        ?"font-semibold text-amber-800"
                        :"font-semibold text-[#176b76]"
                    }>
                      {status}
                    </span>

                    {risk&&item.firstRisk!=null&&(
                      <div className="mt-1 text-xs text-slate-600">
                        От {dateLabel(item.firstRisk)}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function agroFlow(value:unknown){
    if(!finite(value))return "—";
    if(value>0&&value<0.0005)return "< 0,001";
    return fmt(value,value<1?3:2);
  }

  function agroDuration(value:number){
    if(value>0&&value*60<0.5)return "под 1 мин.";
    const minutes=Math.round(value*60);
    const h=Math.floor(minutes/60);
    const m=minutes%60;
    if(h===0)return m+" мин.";
    return h+" ч."+(m?" "+m+" мин.":"");
  }

  const max=Math.max(1,...daily.map(d=>
    finite(d.volume_m3)?d.volume_m3:0
  ));

  const left=65,right=650,top=20,bottom=210;

  const step=(right-left)/Math.max(1,daily.length);

  const equivalentMm=finite(total)&&finite(area)&&area>0
    ?total/area*1000:null;


  if(!scenarios.length){
    return (
      <div className="rounded-xl bg-[#f0f7f8] p-5 text-sm">
        Няма налични сценарии за напояване на тази площ.
      </div>
    );
  }

  return (
    <div className="space-y-4">

      <div className="rounded-xl bg-[#e6f3f3] p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          План за напояване на избраната площ
        </h3>

        <p className="mt-1 text-sm text-slate-600">
          Прогнозен период: {periodLabel}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Metric name={cropMode?"Напоявана площ":"Площ на имота"}
            value={finite(area)?area/1000:null} unit="дка"/>

          <Metric name="Прогнозен период"
            value={dates.length} unit="дни"/>
        </div>

      </div>

      {!cropMode&&(
<div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Дълбочина на кореновата система
        </h3>

        <div className="mt-4 flex flex-wrap items-center gap-5">

          <svg viewBox="0 0 145 240" className="h-56 w-32">
            <rect x="10" y="35" width="80" height="55" fill="#aa8054"/>
            <rect x="10" y="90" width="80" height="55" fill="#c6a579"/>
            <rect x="10" y="145" width="80" height="80" fill="#dfc7a6"/>

            <path d="M50 35V9M50 24Q22 25 27 7Q48 7 50 24M50 19Q76 18 76 3Q53 3 50 19"
              stroke="#4e9670" strokeWidth="3" fill="#8bb17a"/>

            {Array.from({length:5},(_,i)=>(
              <path key={i}
                d={`M50 35 Q${25+i*12} ${50+depth*.55} ${22+i*14} ${35+Math.min(190,depth*1.9)}`}
                fill="none" stroke="#f6e8cd" strokeWidth="2"/>
            ))}

            <rect x="7" y="33" width="86"
              height={Math.min(192,depth*1.9+3)}
              fill="none" stroke="#21858e"
              strokeWidth="2.5" rx="3"/>

            {[0,30,60,100].map(d=>(
              <text key={d} x="101" y={39+d*1.86}
                fontSize="10" fill="#64748b">
                {d} см
              </text>
            ))}

          </svg>

          <div className="min-w-[140px] flex-1 space-y-3">
            {depths.map(d=>(
              <button key={d}
                onClick={()=>{setDepth(d);setActive(null);}}
                aria-pressed={depth===d}
                className={`w-full rounded-xl border p-3 text-left font-semibold ${
                  depth===d?"border-[#247d87] bg-[#247d87] text-white":
                  "border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
                }`}>
                0–{d} см
              </button>
            ))}

            <Metric name="Максимален воден запас, достъпен за растенията"
              value={scenario.capacity_mm} unit="мм"/>

          </div>
        </div>

      </div>
      )}

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Колко вода има в почвата в началото?
        </h3>

        <div className="mt-3 flex flex-wrap gap-2">
          {fractions.map(f=>(
            <button key={f}
              onClick={()=>{setFraction(f);setActive(null);}}
              aria-pressed={initial===f}
              className={`rounded-lg border px-4 py-3 text-sm font-bold ${
                initial===f?"border-[#247d87] bg-[#247d87] text-white":
                "border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>
              {fmt(f*100,0)}%
            </button>
          ))}
        </div>

        <div className="mt-4 h-6 overflow-hidden rounded-full bg-[#e4d7c3]">
          <div className="h-full rounded-full bg-[#58a6bb] transition-all"
            style={{
              width:`${finite(initial)
                ?Math.max(0,Math.min(100,initial*100)):0}%`
            }}/>
        </div>

        <p className="mt-2 text-xs text-slate-500">

          {initial===0.5
            ?"При този сценарий почвата разполага с половината от достъпния воден запас. Част от изчисленото количество може да е необходима още в началото за попълване на липсващата вода."
            :initial===1
              ?"Приемаме, че почвата разполага с пълния си достъпен воден запас в началото на периода."
              :"Избран начален воден запас за изчислението."}
          {" "}Действителната влажност на почвата не е измерена.
        </p>

      </div>


      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Как напоявате земята?
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          Изберете начин на напояване. Процентът показва
          каква част от подадената вода се използва полезно.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">

          {([
            [60,"Повърхностно напояване"],
            [75,"Дъждуване"],
            [85,"Стандартен модел"],
            [90,"Капково напояване"],
            [100,"Теоретично без загуби"]
          ] as const).map(([v,label])=>(
            <button
              type="button"
              key={v}
              aria-pressed={efficiency===v}
              onClick={()=>{
                setEfficiency(v);
                setActive(null);
              }}
              className={`flex justify-between gap-2 rounded-xl border p-3 text-left text-sm font-semibold ${
                efficiency===v
                ?"border-[#247d87] bg-[#247d87] text-white"
                :"border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>
              <span>{label}</span>
              <strong>{v}%</strong>
            </button>
          ))}

        </div>

        <div className="mt-4 rounded-xl bg-[#e6f3f3] p-4 text-sm leading-6">
          От всеки 100 литра подадена вода приблизително
          <strong> {efficiency} литра </strong>
          се използват полезно, а
          <strong> {100-efficiency} литра </strong>
          представляват загуби.
        </div>

        <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-[#dfba79]">
          <div
            className="h-full bg-[#21858e]"
            style={{width:`${efficiency}%`}}
          />
        </div>

        <div className="mt-2 flex justify-between text-xs">
          <span>Полезна вода – {efficiency}%</span>
          <span>Загуби – {100-efficiency}%</span>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Ефективността е ориентировъчна и зависи от състоянието
          и настройките на напоителната система.
        </p>

        {dripMode&&(
          <div className="mt-5 rounded-xl border border-[#b8dcd5] bg-[#f0f7f8] p-4">
            <h3 className="text-lg font-bold text-[#176b76]">
              Вашата капкова система
            </h3>

            <p className="mt-2 text-sm leading-6">
              Въведете данните за капкообразувателите,
              които работят едновременно върху избраната площ.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Брой капкообразуватели
                <input
                  inputMode="numeric"
                  value={emitterCountText}
                  placeholder="Например 1000"
                  onChange={event=>setEmitterCountText(event.target.value)}
                  className="mt-2 w-full rounded-lg border bg-white p-3"
                />
              </label>

              <label className="block text-sm font-semibold">
                Дебит на един капкообразувател · л/час
                <input
                  inputMode="decimal"
                  value={emitterFlowText}
                  placeholder="Например 2"
                  onChange={event=>setEmitterFlowText(event.target.value)}
                  className="mt-2 w-full rounded-lg border bg-white p-3"
                />
              </label>
            </div>

            {!validDrip&&(
              emitterCountText.trim()!==""||
              emitterFlowText.trim()!==""
            )&&(
              <p className="mt-2 text-sm text-amber-800">
                Въведете положителен цял брой
                капкообразуватели и положителен дебит.
              </p>
            )}

            {cropMode&&(
              <div className="mt-4">
                <label className="block text-sm font-semibold">
                  Овлажнявана част от почвата около корените · %
                  <input
                    inputMode="decimal"
                    value={wettedText}
                    placeholder="Например 40"
                    onChange={event=>setWettedText(event.target.value)}
                    className="mt-2 w-full rounded-lg border bg-white p-3"
                  />
                </label>

                <p className="mt-2 text-sm leading-6">
                  Ако водата достига приблизително 40%
                  от обема на почвата в коренообитаемия слой,
                  въведете 40. Стойността зависи от почвата,
                  разстоянията и разположението на капкообразувателите.
                </p>

                {!validWetted&&(
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    До въвеждане на стойност между 0 и 100%
                    моделът използва целия почвен запас.
                    Този сценарий може да надцени достъпната
                    вода при капково напояване.
                  </p>
                )}

                {validWetted&&!dripCalculationError&&(
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Metric
                      name="Овлажнявана част от почвата"
                      value={wettedPercent}
                      unit="%"
                    />
                    <Metric
                      name="Моделиран запас в овлажнената зона"
                      value={scenario.capacity_mm}
                      unit="мм"
                    />
                  </div>
                )}

                {dripCalculationError&&(
                  <p className="mt-3 text-sm text-red-700">
                    Корекцията за овлажняване не е изчислена.
                    Показан е основният сценарий.
                  </p>
                )}

                <p className="mt-3 text-xs leading-5 text-slate-600">
                  Опростен сценарий за овлажнената коренова зона.
                  Потребността на растенията се изчислява за
                  цялата засадена площ. При отглеждане на открито
                  се отчита само валежът върху моделираната зона.
                </p>
              </div>
            )}

            {dripHydraulics&&(
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Metric
                  name="Вода през капковата система за един час"
                  value={dripHydraulics.system_lph}
                  unit="литра"
                />
                <Metric
                  name="Необходим дебит на капковата система"
                  value={agroFlow(dripHydraulics.system_lps)+" л/с"}
                />
                <Metric
                  name="Време за най-голямата поливка"
                  value={finite(dripPeakHours)
                    ?agroDuration(dripPeakHours):"—"}
                />
                <Metric
                  name="Общо време за капково поливане"
                  value={agroDuration(dripHydraulics.irrigation_hours)}
                />
              </div>
            )}

            {dripHydraulics&&finite(dripPeakHours)&&dripPeakHours>24&&(
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                Най-голямата поливка изисква повече от 24 часа.
                Избраният график надвишава капацитета на системата.
              </p>
            )}
          </div>
        )}

      </div>
      <div className="rounded-xl bg-[#e6f3f3] p-4">

        <h3 className="text-lg font-bold text-[#176b76]">

          Колко вода ще е необходима за избрания период?
          <span className="mt-1 block text-sm font-medium">
            {periodLabel} · {dates.length} дни
          </span>
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

          <Metric name="Полезна вода за растенията"
            value={useful} unit="м³"/>

          <Metric name="Очаквани загуби"
            value={losses} unit="м³"/>

          <Metric name="Общо вода за изпомпване"
            value={total} unit="м³"/>

          <Metric name="Еквивалентен воден слой"
            value={equivalentMm} unit="мм"/>

          <Metric name="Най-голямо количество за един ден"
            value={peak} unit="м³"/>

          <Metric name="Брой дни с поливане"
            value={scenario.irrigation_days}/>

          <Metric name="Средно количество за ден от периода"

            value={finite(scenario.average_daily_irrigation_m3)
              ?scenario.average_daily_irrigation_m3*ratio:null}
            unit="м³"/>

          <Metric name="Обем на декар"
            value={finite(total)&&finite(area)&&area>0
              ?total/(area/1000):null}
            unit="м³/дка"/>

        </div>


        {cropMode&&(
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Metric
              name="Средна дневна потребност на растенията"
              value={cropDailyNeed}
              unit="м³/ден"
            />
            <Metric
              name="За първоначално овлажняване, включително загубите"
              value={refillGross}
              unit="м³"
            />
            <Metric
              name="Допълнителна вода за поливане през периода"
              value={finite(total)?Math.max(0,total-refillGross):null}
              unit="м³"
            />
            <Metric
              name="Дни с възможен недостиг на вода за растенията"
              value={scenario.stress_days}
            />
          </div>
        )}

        <div className="mt-4 rounded-xl border border-[#c9dce0] bg-white p-4 text-sm leading-6">

          {cropMode&&(
          <><AgroCropPublisher493
            cadnum={String(irrigation.summary_cadnum??"")}
            crop={cropName}
            start={String(dates[0]??"")}
            end={String(dates[dates.length-1]??"")}
            cycle={String(rec(data).cycle??"")}
            total={total}
            refill={refillGross}
            stress={scenario.stress_days}
            days={scenario.irrigation_days}
            greenhouse={greenhouseMode}
          /><SavePlan62
            crop={cropName}
            cropId={String(irrigation.farm_crop_id63??"")}
            stage={String(irrigation.farm_stage63??"")}
            fraction={Number(initial)}
            efficiency={efficiency}
            area={Number(area)}
            interval={Number(irrigation.selected_interval??0)}
            restore={irrigation.restore_stock===true}
            environment={greenhouseMode?"greenhouse":"outdoor"}
            greenhouseEt={Number(irrigation.farm_greenhouse_et63??0)}
         dates={dates} total={total} cycle={rec(irrigation).farm_cycle62}/></>
        )}

        {finite(total)&&total===0?(
            <strong className="text-[#176b76]">
              При избраните условия моделът не изчислява
              необходимост от поливане през прогнозния период.
            </strong>
          ):finite(total)&&finite(useful)?(
            <>
              <strong className="text-[#176b76]">
                За избраната напоявана площ са необходими приблизително
                {" "}{fmt(total,1)} м³ вода според сценария.
              </strong>

              <p className="mt-2">
                От тях {fmt(useful,1)} м³ са полезна вода,
                а {fmt(losses,1)} м³ са очаквани загуби
                при избраната ефективност.
              </p>

              {refillGross>0.01&&(
                <p className="mt-2">
                  Включени са {fmt(refillGross,1)} м³ за
                  възстановяване на началния почвен запас.
                  Проверете действителната влажност преди поливане.
                </p>
              )}
            </>
          ):null}

        </div>
      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Необходим дебит
        </h3>

        <p className="mt-2 text-sm text-slate-600">
          Изберете колко часа може да работи помпата в деня с най-голямо поливане. Ако почвата е суха в началото, първоначалното овлажняване може значително да увеличи необходимия дебит. През останалите дни потребността може да бъде по-ниска.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {[8,12,24].map(h=>(
            <button key={h}
              onClick={()=>setHours(h)}
              aria-pressed={hours===h}
              className={`rounded-xl border p-3 text-sm font-semibold ${
                hours===h?"border-[#247d87] bg-[#247d87] text-white":
                "border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>
              {h} часа
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">

          <Metric name="Необходим дебит в деня с най-голямо поливане"
            value={agroFlow(flow[String(hours)])+" л/с"}/>

          <Metric name="Необходимо количество за един час"
            value={finite(flow[String(hours)])
              ?agroFlow(Number(flow[String(hours)])*3.6)+" м³/ч"
              :"—"}/>

        </div>

        <div className="mt-4 space-y-3">
          {[8,12,24].map(h=>{
            const value=flow[String(h)];
            const scale=Math.max(0.000000001,...[8,12,24].map(k=>
              finite(flow[String(k)])?Number(flow[String(k)]):0
            ));

            return (
              <div key={h}>
                <div className="flex justify-between text-sm">
                  <span>{h} часа</span>
                  <strong>{agroFlow(value)} л/с</strong>
                </div>

                <div className="mt-2 h-3 rounded-full bg-[#edf1f2]">
                  <div className="h-full rounded-full"
                    style={{
                      background:hours===h?"#21858e":"#a9c8ce",
                      width:`${finite(value)?value/scale*100:0}%`
                    }}/>
                </div>
              </div>
            );
          })}
        </div>

      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">

          Прогнозно поливане по дни · {periodLabel}
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          Всяка колона показва колко кубични метра вода трябва
          да се подадат през съответния ден според избрания сценарий.
          В дните без колона моделът не предвижда поливане.
        </p>

        {irrigationEvents.length>0&&(
          <div className="mt-4 rounded-xl bg-[#e6f3f3] p-4">
            <div className="font-bold text-[#176b76]">
              Необходимо количество вода за периода
            </div>

            <div className="mt-2 text-base font-semibold">
              {periodLabel}
            </div>

            <div className="mt-2 text-xl font-bold text-[#176b76]">
              {fmt(total,1)} м³
            </div>

            <details className="mt-4">
              <summary className="cursor-pointer font-semibold text-[#176b76]">
                Виж подробния график · {irrigationEvents.length} {irrigationEvents.length===1?"ден":"дни"} с поливане
              </summary>

            {irrigationEvents.map((event,index)=>(
              <div
                key={String(event.date)+index}
                className="mt-2 flex flex-wrap justify-between gap-2 border-t border-[#c9dce0] pt-2 text-sm"
              >
                <span>{dateLabel(event.date)}</span>
                <strong>{fmt(event.volume_m3,2)} м³</strong>
                {dripHydraulics&&finite(event.volume_m3)&&(
                  <span className="font-semibold text-[#176b76]">
                    Капково:{" "}
                    {agroDuration(
                      event.volume_m3/dripHydraulics.system_m3h
                    )}
                  </span>
                )}
                {finite(ownHourly)&&ownHourly>0&&
                  finite(event.volume_m3)&&(
                    <span>
                      Помпа: {agroDuration(event.volume_m3/ownHourly)}
                    </span>
                  )}
              </div>
            ))}
            </details>
          </div>
        )}

        {irrigationEvents.length===0&&(
          <p className="mt-4 font-semibold text-[#176b76]">
            Няма изчислени поливания за избрания период.
          </p>
        )}

        {irrigationEvents.length>0&&(
          <>
        <svg viewBox="0 0 680 245" className="mt-4 w-full"
          onMouseLeave={()=>setActive(null)}>

          {Array.from({length:5},(_,i)=>{
            const v=max*i/4;
            const y=bottom-v/max*(bottom-top);

            return (
              <g key={i}>
                <line x1={left} x2={right} y1={y} y2={y}
                  stroke="#dce8eb"/>
                <text x={left-8} y={y+4} textAnchor="end"
                  fontSize="10" fill="#64748b">{fmt(v,max<4?2:max<20?1:0)}</text>
              </g>
            );
          })}

          {daily.map((row,i)=>{
            const v=row.volume_m3;
            const height=finite(v)
              ?Math.max(0,v/max*(bottom-top)):0;

            const x=left+i*step;

            return (
              <g key={i} className="cursor-pointer"
                onMouseEnter={()=>setActive(i)}
                onClick={()=>setActive(i)}>

                <rect x={x+step*.18} y={bottom-height}
                  width={step*.64} height={height}
                  fill={active===i?"#176b76":"#58a6bb"}
                  rx="3"/>

                <text x={x+step/2} y="231"
                  fontSize="10" textAnchor="middle" fill="#64748b">
                  {String(row.date??"").slice(8,10)}
                  {"."}
                  {String(row.date??"").slice(5,7)}
                </text>

                <rect x={x} y={top}
                  width={step} height={bottom-top}
                  fill={active===i?"#21858e":"transparent"}
                  fillOpacity={active===i?.07:0}/>

                <title>
                  {dateLabel(row.date)}: {fmt(v)} м³
                </title>

              </g>
            );
          })}
        </svg>

        {active!==null&&daily[active]&&(
          <div className="rounded-lg bg-[#f0f7f8] p-3 text-sm">
            {dateLabel(daily[active].date)}
            {" · "}
            <strong>{fmt(daily[active].volume_m3)} м³</strong>
          </div>
        )}


          </>
        )}

      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Ще стигне ли водата от вашия сондаж?
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          Въведете дебита, който водоизточникът може да
          поддържа при продължителна работа.
        </p>

        <label className="mt-4 block text-sm font-semibold">
          Дебит на водоизточника (литри в секунда)

          <input
            type="text"
            inputMode="decimal"
            value={ownFlow}
            onChange={e=>setOwnFlow(e.target.value)}
            placeholder="Например 3"
            className="mt-2 w-full rounded-xl border border-[#c9dce0] bg-[#f0f7f8] p-3 text-base"
          />

        </label>

        {ownFlow.trim()!==""&&!ownValid&&(
          <p className="mt-2 text-sm text-amber-800">
            Въведете положително число.
          </p>
        )}

        {ownValid&&finite(ownHours)&&(
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

              <Metric name="Вода за един час работа"
                value={ownHourly} unit="м³"/>

              <Metric name={`Вода за ${hours} часа работа`}
                value={ownDelivered} unit="м³"/>

              <Metric name="Време за най-голямата поливка"
                value={finite(ownHours)?agroDuration(ownHours):"—"}/>

              <Metric name="Общо време за работа на помпата"
                value={finite(ownTotalHours)?agroDuration(ownTotalHours):"—"}/>

            </div>

            <div
              aria-live="polite"
              className={`mt-4 rounded-xl p-4 text-sm leading-6 ${
                ownHours<=hours
                  ?"bg-[#e6f3f3] text-[#176b76]"
                  :"bg-amber-50 text-amber-900"
              }`}>

              {ownHours===0?(
                <strong>
                  При този сценарий не се изисква изпомпване.
                </strong>
              ):ownHours<=hours?(
                <>
                  <strong>
                    Въведеният дебит е достатъчен за избраните
                    {" "}{hours} часа.
                  </strong>
                  <p className="mt-1">
                    За най-голямото дневно поливане помпата
                    трябва да работи приблизително
                    {" "}{agroDuration(ownHours)}.
                  </p>
                </>
              ):(
                <>
                  <strong>
                    Въведеният дебит е недостатъчен за
                    {" "}{hours} часа работа.
                  </strong>
                  <p className="mt-1">
                    За този период ще останат необходими още
                    {" "}{fmt(ownDeficit,1)} м³ вода.
                    Общото необходимо време е
                    {" "}{agroDuration(ownHours)}.
                  </p>
                  {ownHours>24&&(
                    <p className="mt-2">
                      Дори при непрекъсната работа за едно
                      денонощие водоизточникът няма да осигури
                      целия изчислен дневен обем. Проверете
                      възможността за предварително съхранение
                      на вода или поливане на отделни участъци.
                    </p>
                  )}
                </>
              )}

            </div>

            <p className="mt-3 text-xs text-slate-500">
              Изчислението приема постоянен дебит при работа.
              Действителният добив зависи от водоизточника,
              помпата и разрешените количества.
            </p>
          </>
        )}

      </div>
      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Потвърдени данни за водоснабдяването
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-3">

          <Metric name="Потвърден наличен воден обем"
            value={finite(irrigation.available_supply_m3)
              ?`${fmt(irrigation.available_supply_m3)} м³`
              :"Не е установен"}/>

          <Metric name="Потвърден недостиг"
            value={finite(irrigation.water_supply_deficit_m3)
              ?`${fmt(irrigation.water_supply_deficit_m3)} м³`
              :"Не е изчислен"}/>

        </div>

      </div>

      {cropMode&&finite(total)&&daily.length>0&&(
        <div className="rounded-xl border border-[#b8dcd5] bg-[#e6f3f3] p-4 text-sm leading-6">
          <h3 className="mb-3 text-lg font-bold text-[#176b76]">
            Напояване · {cropName}
            {greenhouseMode?" · Оранжерия":" · На открито"}
            {finite(area)?" · "+fmt(area,1)+" м²":""}
          </h3>

          <p>
            За периода <strong>{periodLabel}</strong> и
            напоявана площ <strong>
              {finite(area)?fmt(area/1000,3):"—"} дка
            </strong> моделът предвижда{" "}
            <strong>{fmt(total,1)} м³</strong> вода
            за изпомпване.
          </p>

          {finite(cropDailyNeed)&&(
            <p className="mt-2">
              Средната потенциална потребност на културата
              е <strong>{fmt(cropDailyNeed,1)} м³ дневно</strong>.
              {" "}Това са приблизително{" "}
              <strong>{fmt(cropDailyNeed*1000,0)} литра дневно</strong>.
              {" "}{greenhouseMode
                ?"В оранжерията външните валежи са изключени от изчислението."
                :"Част от потреблението може да се покрие от почвения запас и валежите."}
            </p>
          )}

          {refillGross>0.01&&(
            <p className="mt-2">
              В общото количество са включени{" "}
              <strong>{fmt(refillGross,1)} м³</strong> за
              компенсиране на зададения начален недостиг
              в почвата. За останалата част от поливките
              са изчислени{" "}
              <strong>{fmt(Math.max(0,total-refillGross),1)} м³</strong>.
            </p>
          )}

          {irrigationEvents.length>0&&(
            <p className="mt-2">
              Предвидени поливки:{" "}
              <strong>{irrigationEvents.length}</strong>.
              Първа поливка на{" "}
              <strong>{dateLabel(irrigationEvents[0].date)}</strong>.
            </p>
          )}

          {finite(ownHourly)&&ownHourly>0&&total>0&&(
            <p className="mt-2">
              {dripMode
              ?"За отделно пълнене на резервоар при дебит от "
              :"При въведения дебит от "}
              <strong>{fmt(ownHourly/3.6,2)} л/с</strong>{" "}
              са необходими общо{" "}
              <strong>{agroDuration(total/ownHourly)}</strong>{" "}
              работа на помпата за периода.
              {finite(peak)&&(
                <> За най-голямата поливка са необходими{" "}
                  <strong>{agroDuration(peak/ownHourly)}</strong>.
                </>
              )}
            </p>
          )}

          {finite(scenario.stress_days)&&scenario.stress_days>0&&(
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900">
              <strong>Възможен воден стрес</strong>
              <p>
                През {scenario.stress_days} {scenario.stress_days===1?"ден":"дни"} моделът
                отчита риск от недостатъчен почвен запас.
                {finite(scenario.reduced_consumption_days)&&
                  scenario.reduced_consumption_days>0&&(
                  <> Моделираното водопотребление е ограничено
                    през {scenario.reduced_consumption_days} {scenario.reduced_consumption_days===1?"ден":"дни"}.
                  </>
                )}
                {" "}Проверете началната влажност и
                честотата на поливане.
              </p>
            </div>
          )}

          {finite(scenario.stress_days)&&scenario.stress_days>0&&
            irrigation.selected_interval!==0&&
            irrigation.restore_stock!==true&&initial===0.5&&(
            <p className="mt-3 text-amber-900">
              Избраният график възстановява водата до
              началния запас от 50%. Ако този запас е
              недостатъчен, стресът може да продължи
              дори при ежедневно поливане.
            </p>
          )}

          {dripMode&&dripHydraulics&&(
            <div className="mt-4 rounded-xl border border-[#b8dcd5] bg-white p-4">
              <h4 className="font-bold text-[#176b76]">
                Колко време да работи капковата система?
              </h4>

              <p className="mt-2">
                Вашите {fmt(emitterCount,0)} капкообразувателя
                подават общо{" "}
                <strong>
                  {fmt(dripHydraulics.system_lph,1)} литра на час
                </strong>.
              </p>

              {finite(dripRegularHours)&&
                finite(dripRegularWater)&&
                irrigation.selected_interval===1&&(
                <p className="mt-2">
                  Средно за редовното ежедневно поливане
                  са изчислени{" "}
                  <strong>
                    {fmt(dripRegularWater*1000,0)} литра
                  </strong>{" "}
                  за приблизително{" "}
                  <strong>{agroDuration(dripRegularHours)}</strong>.
                </p>
              )}

              {refillGross>0.001&&(
                <p className="mt-2">
                  Допълнителното начално попълване изисква{" "}
                  <strong>
                    {agroDuration(
                      refillGross/dripHydraulics.system_m3h
                    )}
                  </strong>{" "}
                  работа на капковата система.
                </p>
              )}

              <p className="mt-2">
                За целия период капковата система трябва
                да работи приблизително{" "}
                <strong>
                  {agroDuration(dripHydraulics.irrigation_hours)}
                </strong>.
              </p>

              {dripHydraulics.pump_hours!==null&&(
                <p className="mt-2">
                  За отделно изпомпване на същия обем
                  в резервоар при въведения дебит са нужни{" "}
                  <strong>
                    {agroDuration(dripHydraulics.pump_hours)}
                  </strong>.
                </p>
              )}

              {dripHydraulics.direct_supply_possible===false&&(
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900">
                  Водоизточникът не осигурява необходимия
                  едновременен дебит за всички капкообразуватели.
                  По дебит могат да работят до{" "}
                  <strong>
                    {fmt(dripHydraulics.maximum_simultaneous_emitters,0)}
                  </strong>{" "}
                  едновременно при номиналния им разход.
                  Разгледайте поливане на сектори или резервоар.
                </p>
              )}

              {dripHydraulics.direct_supply_possible===true&&(
                <p className="mt-3 font-semibold text-[#176b76]">
                  Въведеният дебит покрива номиналния разход
                  на капкообразувателите.
                </p>
              )}

              <p className="mt-3 text-xs leading-5 text-slate-600">
                При директно подаване помпата работи през
                времето на поливането. Реалният разход зависи
                от работното налягане, филтрите и загубите
                по тръбите.
              </p>
            </div>
          )}

          {!dripMode&&recommended&&Number(recommended.total)>0&&(
            <div className="mt-4 rounded-xl border border-[#b8dcd5] bg-white p-4">
              <h4 className="font-bold text-[#176b76]">
                Сравнение на режимите за поливане
              </h4>
              <p className="mt-2">
                Най-дългият проверен интервал без моделиран
                воден стрес при попълнен начален запас е{" "}
                <strong>
                  {recommended.interval===1
                    ?"ежедневно"
                    :"на всеки "+String(recommended.interval)+" дни"}
                </strong>.
              </p>

              {Number(recommended.refill)>0.001&&(
                <p className="mt-2">
                  Начално попълване със загубите:{" "}
                  <strong>
                    {fmt(Number(recommended.refill)*ratio,2)} м³
                  </strong>.
                  {finite(ownHourly)&&ownHourly>0&&(
                    <> Време за изпомпване:{" "}
                      {agroDuration(Number(recommended.refill)*ratio/ownHourly)}.
                    </>
                  )}
                </p>
              )}

              <p className="mt-2">
                Вода за последващо компенсиране на потреблението:{" "}
                <strong>
                  {fmt(Math.max(0,
                    Number(recommended.total)-Number(recommended.refill)
                  )*ratio,2)} м³
                </strong>.
              </p>

              <p className="mt-2">
                Общо за периода при този режим:{" "}
                <strong>{fmt(Number(recommended.total)*ratio,2)} м³</strong>.
              </p>

              {finite(ownHourly)&&ownHourly>0&&(
                <p className="mt-2">
                  Общо време на помпата:{" "}
                  <strong>
                    {agroDuration(Number(recommended.total)*ratio/ownHourly)}
                  </strong>.
                </p>
              )}

              <p className="mt-3 text-xs text-slate-600">
                Сравнението обхваща интервали до края на
                прогнозата, максимум 14 дни. Проверете
                почвената влажност и възможностите на системата.
              </p>
            </div>
          )}

          {!dripMode&&!recommended&&suitableIntervals.length>0&&(
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900">
              При въведения дебит и избраните часове за работа
              няма проверен режим с пълно начално възстановяване,
              който да покрива най-голямата поливка без моделиран
              воден стрес.
            </p>
          )}

          {!dripMode&&suitableIntervals.length===0&&
            rows(scenario.interval_comparisons).length>0&&(
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900">
              При проверените интервали моделът отчита воден
              стрес дори при попълнен начален запас.
            </p>
          )}


          {dripMode&&validWetted&&dripHydraulics&&
            !dripCalculationError&&dripComparisons.length>0&&(
            <div className="mt-4 rounded-xl border border-[#c9dce0] bg-white p-4">

              <h4 className="text-base font-bold text-[#176b76]">
                Колко често да поливате?
              </h4>

              <p className="mt-2 text-sm leading-6">
                Сравнение за {cropName} при избраната площ,
                овлажняване {fmt(wettedPercent,1)}% и
                капкова система с общ разход{" "}
                {fmt(dripHydraulics.system_lph,0)} л/час.
              </p>

              {renderDripIntervals(
                dripComparisons.filter(
                  item=>Number(item.interval)<=3
                )
              )}

              <p className="mt-3 text-xs leading-5 text-slate-600">
                Показани са най-голямата редовна поливка
                и времето за нея при всеки режим.
                Първоначалното попълване е отделно.
                Сравнението приема попълнен начален запас.
                Последната поливка може да бъде по-малка
                при непълен интервал.
              </p>

              {dripHydraulics.direct_supply_possible===false&&(
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  За едновременната работа на всички
                  капкообразуватели е необходим допълнителен
                  воден запас или разделяне на сектори.
                </p>
              )}

              {dripComparisons.length>3&&(
                <details className="mt-4">
                  <summary className="cursor-pointer font-semibold text-[#176b76]">
                    Сравни други режими
                  </summary>

                  {renderDripIntervals(
                    dripComparisons.filter(
                      item=>Number(item.interval)>3
                    )
                  )}
                </details>
              )}

              {finite(scenario.stress_days)&&
                scenario.stress_days===0&&(
                <div className="mt-4 rounded-lg bg-[#e6f3f3] p-3">
                  <strong className="text-[#176b76]">
                    Почвеният запас остава достатъчен
                    според избрания сценарий.
                  </strong>

                  <p className="mt-1">
                    При зададените условия моделът не отчита
                    преминаване на прага на воден стрес
                    през прогнозния период.
                  </p>
                </div>
              )}

              {finite(scenario.stress_days)&&
                scenario.stress_days>0&&(
                <div className="mt-4 rounded-lg bg-amber-50 p-3 text-amber-900">
                  <strong>
                    Избраният режим създава риск от недостиг.
                  </strong>

                  {scenario.first_risk_date!=null&&(
                    <p className="mt-1">
                      Първи прогнозен рисков ден:{" "}
                      {dateLabel(scenario.first_risk_date)}.
                    </p>
                  )}

                  <p className="mt-1">
                    Проверете началния почвен запас и
                    сравнете по-кратките интервали.
                  </p>
                </div>
              )}

              <p className="mt-3 text-xs leading-5 text-slate-600">
                Изберете честотата според действителната
                влажност около корените и възможностите
                на капковата система.
              </p>
            </div>
          )}

          {finite(scenario.frost_days)&&scenario.frost_days>0&&(
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900">
              Прогнозирани са {scenario.frost_days} дни
              с минимални температури до или под 0°C.
              Проверете условията за отглеждане на открито,
              преди да приложите графика.
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-slate-500">
        SoilGrids · Прогнозен воден баланс · Моделни сценарии
      </p>

    </div>
  );
}

export default function AgroIrrigationPanel({cadnum}:{
  cadnum:string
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
        `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=water_resources`,
        {cache:"no-store",signal:controller.signal}
      );

      const result=await response.json();

      if(!response.ok||
        result.status!=="ANALYSIS_READY"||
        result.cadnum!==cadnum||
        result.section!=="water_resources"||
        !result.data){
          throw new Error("ANALYSIS_FAILED");
      }

      if(!controller.signal.aborted)setData(result.data);

    }catch{
      if(!controller.signal.aborted)
        setError("Анализът временно не е достъпен.");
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
          {loading?"Изчисляване на водния баланс...":"Направи анализ"}
        </button>
      )}

      {loading&&(
        <div className="h-2 animate-pulse rounded-full bg-[#98cbd0]"/>
      )}

      {!cadnum&&(
        <p className="text-sm text-slate-500">
          Изберете земеделска площ или кадастрален имот.
        </p>
      )}

      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}

      {data&&<RestorePlan634 key={cadnum} data={data} cadnum={cadnum}/>}

    </div>
  );
}

// SONDI_AGRO_492
