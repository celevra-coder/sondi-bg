"use client";
import { agroReferenceLabel } from "@/lib/agro/parcel-reference";


import { useState, useRef, useEffect } from "react";
import type { ReactNode } from "react";
import AgroTerrain3D from "@/components/AgroTerrain3D";

type Section = "soil" | "terrain";

const labels: Record<string,string> = {
  minimum:"Минимум",
  maximum:"Максимум",
  range:"Диапазон",
  standard_deviation:"Стандартно отклонение",
  properties:"Почвени показатели",
  water_capacity:"Водозадържане",
  texture:"Почвен състав",
  thickness_cm:"Дебелина на слоя (см)",
  valid_cells:"Валидни клетки",
  valid_area_percent:"Покритие (%)",
  percent_of_parcel:"Дял от имота (%)",
  percent_of_valid_area:"Дял от валидната площ (%)",
  mean_aspect_deg:"Средно изложение (°)",
  slope_percent:"Наклон (%)",
  depth_intervals:"Дълбочинни интервали",
  tpi_m:"Топографска позиция (м)",
  tri_m:"Неравност на терена (м)",
  local_relief_m:"Локална денивелация (м)",
  depth_profiles: "Почвени характеристики по дълбочина",
  aggregate_profiles: "Обобщени почвени характеристики",
  wrb: "Почвени типове — WRB",
  numeric_metrics: "Количествени показатели на релефа",
  class_distributions: "Разпределение по класове",
  circular_aspect: "Преобладаващо изложение",
  elevation: "Надморска височина",
  elevation_m: "Надморска височина (м)",
  slope: "Наклон",
  slope_deg: "Наклон (°)",
  slope_pct: "Наклон (%)",
  aspect: "Изложение",
  aspect_deg: "Изложение (°)",
  relief: "Относителен релеф",
  tpi: "Топографска позиция",
  curvature: "Кривина на релефа",
  sand: "Пясък",
  silt: "Прахови частици",
  clay: "Глина",
  phh2o: "Киселинност — pH",
  ph: "Киселинност — pH",
  soc: "Органичен въглерод",
  ocd: "Плътност на органичния въглерод",
  ocs: "Запас от органичен въглерод",
  nitrogen: "Азот",
  cec: "Катионен обменен капацитет",
  bdod: "Обемна плътност",
  cfvo: "Едри почвени фракции",
  awc: "Достъпен воден капацитет",
  awc_mm: "Достъпен воден капацитет (мм)",
  mean: "Средна стойност",
  weighted_mean: "Претеглена средна стойност",
  min: "Минимум",
  max: "Максимум",
  median: "Медиана",
  p10: "10-и персентил",
  p50: "50-и персентил",
  p90: "90-и персентил",
  p05: "5-и персентил",
  p95: "95-и персентил",
  std: "Стандартно отклонение",
  value: "Стойност",
  unit: "Мерна единица",
  units: "Мерни единици",
  depth: "Дълбочина",
  depth_cm: "Дълбочина (см)",
  depth_range_cm: "Дълбочинен интервал (см)",
  area_m2: "Площ (кв. м)",
  area_dka: "Площ (дка)",
  area_pct: "Дял от площта (%)",
  fraction: "Относителен дял",
  percentage: "Процент",
  valid_fraction: "Дял с валидни данни",
  coverage_fraction: "Дял на покритието",
  valid_area_m2: "Площ с валидни данни (кв. м)",
  covered_area_m2: "Покрита площ (кв. м)",
  outside_grid_area_m2: "Площ извън покритието (кв. м)",
  parcel_area_dka: "Анализирана площ (дка)",
  nominal_resolution_m: "Номинална резолюция (м)",
  quantitative_resolution_m: "Пространствена резолюция (м)",
  source: "Източник",
  source_model: "Модел",
  vertical_reference: "Височинна референтна система",
  warnings: "Предупреждения",
  limitations: "Ограничения",
  status: "Статус",
  name: "Наименование",
  class: "Клас",
  code: "Код",
};

const values: Record<string,string> = {
  DATA_AVAILABLE:"Налични данни",
  AVAILABLE: "Налични данни",
  AVAILABLE_WITH_LIMITATIONS: "Налични с ограничения",
  UNAVAILABLE: "Няма достатъчно данни",
  NOT_AVAILABLE: "Няма налични данни",
  INSUFFICIENT_COVERAGE: "Недостатъчно покритие",
  NO_DATA: "Липсват данни",
  north: "Север",
  south: "Юг",
  east: "Изток",
  west: "Запад",
  northeast: "Североизток",
  northwest: "Северозапад",
  southeast: "Югоизток",
  southwest: "Югозапад",
  flat: "Равнинен",
};

function label(key: string) {
  return labels[key] ?? key.replaceAll("_"," ");
}

function format(value: unknown): string {
  if (value === null || value === undefined) {
    return "Няма данни";
  }

  if (typeof value === "number") {
    return Number.isFinite(value)
      ? value.toLocaleString("bg-BG", {
          maximumFractionDigits: 6,
        })
      : "Няма данни";
  }

  if (typeof value === "boolean") {
    return value ? "Да" : "Не";
  }

  const text = String(value);

  return values[text] ?? text;
}

function renderValue(
  value: unknown,
  depth = 0
): ReactNode {

  if (Array.isArray(value)) {
    if (!value.length) {
      return <span className="text-slate-500">Няма записи</span>;
    }

    return (
      <div className="space-y-2">
        {value.map((item,index)=>(
          <div
            key={index}
            className="rounded-md border border-[#dce8eb] p-2"
          >
            {renderValue(item,depth+1)}
          </div>
        ))}
      </div>
    );
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);

    if (!entries.length) return "Няма данни";

    return (
      <div className="space-y-2">
        {entries.map(([key,item])=>{
          const nested =
            item !== null && typeof item === "object";

          return nested ? (
            <details
              key={key}
              
              className="rounded-lg border border-[#dce8eb] bg-white p-2"
            >
              <summary className="cursor-pointer font-medium text-[#176b76]">
                {label(key)}
              </summary>

              <div className="mt-2">
                {renderValue(item,depth+1)}
              </div>
            </details>
          ) : (
            <div
              key={key}
              className="flex flex-wrap justify-between gap-2 border-b border-[#e8eff1] py-1 text-xs"
            >
              <span className="text-slate-600">
                {label(key)}
              </span>

              <span className="break-all font-medium text-slate-800">
                {format(item)}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <span className="break-words text-sm">
      {format(value)}
    </span>
  );
}

const fields: Record<Section,string[]> = {
  soil: [
    "parcel_area_dka",
    "quantitative_resolution_m",
    "depth_profiles",
    "aggregate_profiles",
    "wrb",
    "warnings",
    "limitations",
  ],
  terrain: [
    "parcel_area_dka",
    "source",
    "source_model",
    "vertical_reference",
    "nominal_resolution_m",
    "covered_area_m2",
    "outside_grid_area_m2",
    "numeric_metrics",
    "class_distributions",
    "circular_aspect",
    "warnings",
    "limitations",
  ],
};

function rec(value:unknown):Record<string,unknown>{
  return value&&typeof value==="object"&&!Array.isArray(value)
    ?value as Record<string,unknown>:{};
}

function num(value:unknown,digits=1){
  return typeof value==="number"&&Number.isFinite(value)
    ?value.toLocaleString("bg-BG",{maximumFractionDigits:digits})
    :"—";
}

function Metric({name,value,unit=""}:{
  name:string;value:unknown;unit?:string
}){
  return (
    <div className="rounded-xl border border-[#c9dce0] bg-white p-4">
      <div className="text-xs text-slate-600">{name}</div>
      <div className="mt-2 text-2xl font-bold text-[#176b76]">
        {num(value)} {typeof value==="number"?unit:""}
      </div>
    </div>
  );
}

function TerrainOverview({data,cadnum}:{
  data:Record<string,unknown>;
  cadnum:string;
}){
  const metrics=rec(data.numeric_metrics);
  const elevation=rec(metrics.elevation_m);
  const slope=rec(metrics.slope_deg);
  const angle=rec(data.circular_aspect).mean_aspect_deg;

  const slopePercent=rec(metrics.slope_percent);
  const localRelief=rec(metrics.local_relief_m);
  const tpi=rec(metrics.tpi_m);
  const tri=rec(metrics.tri_m);
  const distribution=rec(data.class_distributions);

  function terrainClasses(key:string){
    const group=rec(distribution[key]);
    const items=group.classes;

    return Array.isArray(items)
      ?items.map(rec).filter(item=>
        typeof item.percent_of_parcel==="number"&&
        Number.isFinite(item.percent_of_parcel)&&
        item.percent_of_parcel>0
      )
      :[];
  }

  const slopeClasses=terrainClasses("slope_class");
  const aspectClasses=terrainClasses("aspect_class");
  const positionClasses=terrainClasses("position_class");
  const reliefClasses=terrainClasses("local_relief_class");

  function dominantTerrain(items:Record<string,unknown>[]){
    if(!items.length)return null;

    const sorted=[...items].sort((a,b)=>
      Number(b.percent_of_parcel)-Number(a.percent_of_parcel)
    );

    if(
      sorted.length>1&&
      sorted[0].percent_of_parcel===sorted[1].percent_of_parcel
    )return null;

    return sorted[0];
  }

  const mainSlope=dominantTerrain(slopeClasses);
  const mainAspect=dominantTerrain(aspectClasses);
  const mainPosition=dominantTerrain(positionClasses);

  const slopeColors=[
    "#449b80","#80b46f","#d0b353",
    "#df914b","#cb6449","#a94343","#783c54"
  ];

  const aspectColors=[
    "#277fa2","#439ea9","#64ac87",
    "#b9ad54","#d78c43","#c87252",
    "#8a78ad","#547eb4","#94a3b8"
  ];

  const positionColors=[
    "#388bb3","#58a38c","#c39158"
  ];

  const reliefColors=[
    "#65b4a1","#4f9ca0","#d2aa57",
    "#d17a4c","#a84e48"
  ];

  function terrainDistribution(
    title:string,
    items:Record<string,unknown>[],
    palette:string[]
  ){
    if(!items.length)return null;

    return (
      <section className="rounded-xl border border-[#dce8eb] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          {title}
        </h3>

        <div className="mt-4 flex h-5 overflow-hidden rounded-full bg-slate-100">
          {items.map((item,index)=>{
            const code=Number(item.code);
            const share=Number(item.percent_of_parcel);

            return (
              <div key={index}
                title={`${String(item.label_bg)} — ${num(share,2)}%`}
                style={{
                  width:`${Math.min(100,share)}%`,
                  backgroundColor:palette[code-1]??"#739d9e"
                }}/>
            );
          })}
        </div>

        <div className="mt-4 space-y-3">
          {items.map((item,index)=>{
            const code=Number(item.code);
            const area=item.area_m2;

            return (
              <div key={index}
                className="flex items-center justify-between gap-3">

                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-sm"
                    style={{
                      backgroundColor:palette[code-1]??"#739d9e"
                    }}/>

                  <span className="text-sm text-slate-700">
                    {String(item.label_bg)}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-3 sm:gap-6">
                  <span className="text-xs text-slate-500">
                    {typeof area==="number"&&Number.isFinite(area)
                      ?`${num(area/1000,2)} дка`
                      :"—"}
                  </span>

                  <strong className="min-w-[62px] text-right text-sm text-[#176b76]">
                    {num(item.percent_of_parcel,2)}%
                  </strong>
                </div>

              </div>
            );
          })}
        </div>

      </section>
    );
  }

  const directions=[
    "Север","Североизток","Изток","Югоизток",
    "Юг","Югозапад","Запад","Северозапад"
  ];

  const direction=typeof angle==="number"&&Number.isFinite(angle)
    ?directions[Math.round(((angle%360)+360)%360/45)%8]
    :"Няма данни";

  const lo=elevation.minimum;
  const hi=elevation.maximum;
  const mean=elevation.mean;

  const pos=typeof lo==="number"&&typeof hi==="number"&&
    typeof mean==="number"&&hi>lo
    ?Math.max(0,Math.min(100,(mean-lo)/(hi-lo)*100))
    :null;

  return (
    <div className="space-y-4">

      <div className="grid grid-cols-2 gap-3">
        <Metric name="Средна височина" value={mean} unit="м"/>
        <Metric name="Среден наклон" value={slope.mean} unit="°"/>
        <Metric name="Денивелация" value={elevation.range} unit="м"/>
        <Metric name="Анализирана площ" value={data.parcel_area_dka} unit="дка"/>
      </div>

      <AgroTerrain3D key={cadnum} cadnum={cadnum}/>

      <div className="rounded-xl bg-white p-4">
        <h3 className="font-semibold text-[#176b76]">
          Височинен диапазон
        </h3>

        {pos!==null&&(
          <>
            <div className="relative mt-8 h-3 rounded-full bg-gradient-to-r from-[#b9dddc] to-[#21858e]">
              <span className="absolute -top-5 -translate-x-1/2 text-xs font-bold"
                style={{left:`${pos}%`}}>
                {num(mean)} м
              </span>
              <span className="absolute -top-1 h-5 w-1 bg-[#176b76]"
                style={{left:`${pos}%`}}/>
            </div>
            <div className="mt-3 flex justify-between text-sm">
              <span>{num(lo)} м</span>
              <span>{num(hi)} м</span>
            </div>
          </>
        )}

        {pos===null&&(
          <p className="mt-2 text-sm">
            Няма наличен височинен диапазон.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-5 rounded-xl bg-white p-4">
        <svg viewBox="0 0 140 140" className="h-32 w-32">
          <circle cx="70" cy="70" r="48" fill="none"
            stroke="#98cbd0" strokeWidth="2"/>
          <g fill="#176b76" fontSize="12" textAnchor="middle">
            <text x="70" y="13">С</text>
            <text x="70" y="137">Ю</text>
            <text x="12" y="74">З</text>
            <text x="128" y="74">И</text>
          </g>
          {typeof angle==="number"&&Number.isFinite(angle)&&(
            <g transform={`rotate(${angle} 70 70)`}>
              <path d="M70 25 L82 70 L70 115 L58 70 Z" fill="#b9dddc"/>
              <path d="M70 25 L82 70 L58 70 Z" fill="#21858e"/>
              <circle cx="70" cy="70" r="4" fill="#176b76"/>
            </g>
          )}
        </svg>
        <div>
          <div className="text-xs text-slate-500">Средно изложение</div>
          <div className="text-xl font-bold text-[#176b76]">{direction}</div>
          <div>{num(angle)}°</div>
        </div>
      </div>

      

      <section className="rounded-xl border border-[#dce8eb] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Наклон на терена
        </h3>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">

          {[
            {
              title:"Минимален",
              degrees:slope.minimum,
              percent:slopePercent.minimum
            },
            {
              title:"Среден",
              degrees:slope.mean,
              percent:slopePercent.mean
            },
            {
              title:"Максимален",
              degrees:slope.maximum,
              percent:slopePercent.maximum
            }
          ].map(item=>(
            <div key={item.title}
              className="rounded-xl bg-[#f0f7f8] p-2 text-center sm:p-4">

              <div className="text-xs text-slate-500">
                {item.title}
              </div>

              <div className="mt-2 text-lg font-bold text-[#176b76] sm:text-2xl">
                {typeof item.degrees==="number"
                  ?`${num(item.degrees,2)}°`
                  :"—"}
              </div>

              <div className="mt-1 text-sm font-medium text-slate-600">
                {typeof item.percent==="number"
                  ?`${num(item.percent,2)}%`
                  :"—"}
              </div>

            </div>
          ))}

        </div>

        {typeof slopePercent.mean==="number"&&
          Number.isFinite(slopePercent.mean)&&(
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            Средният наклон съответства на около{" "}
            <strong className="text-[#176b76]">
              {num(slopePercent.mean,2)} м
            </strong>
            {" "}височинна разлика на 100 м хоризонтално разстояние
            по посока на наклона.
          </div>
        )}

      </section>

      {terrainDistribution(
        "Разпределение по наклон",
        slopeClasses,
        slopeColors
      )}

      {terrainDistribution(
        "Разпределение по изложение",
        aspectClasses,
        aspectColors
      )}

      {terrainDistribution(
        "Форма на терена",
        positionClasses,
        positionColors
      )}

      {terrainDistribution(
        "Локални височинни различия",
        reliefClasses,
        reliefColors
      )}

      <details className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <summary className="cursor-pointer font-semibold text-[#176b76]">
          Какво означава релефът за имота?
        </summary>

        <div className="mt-4 space-y-3 text-sm leading-6 text-slate-700">

          {mainSlope&&(
            <p>
              Най-голям дял заема теренът от категория{" "}
              <strong>
                „{String(mainSlope.label_bg)}“
              </strong>
              {" "}— {num(mainSlope.percent_of_parcel,1)}% от имота.
            </p>
          )}

          {mainAspect&&Number(mainAspect.code)!==9&&(
            <p>
              Преобладаващо изложение{" "}
              <strong>
                {String(mainAspect.label_bg).toLowerCase()}
              </strong>
              {" "}— {num(mainAspect.percent_of_parcel,1)}% от площта.
            </p>
          )}

          {mainAspect&&
            [1,2,8].includes(Number(mainAspect.code))&&(
            <p>
              Северните склонове обикновено се затоплят
              по-бавно през пролетта и могат да задържат
              влагата по-дълго.
            </p>
          )}

          {mainAspect&&
            [4,5,6].includes(Number(mainAspect.code))&&(
            <p>
              Южните склонове обикновено получават повече
              слънчева енергия и могат да изсъхват по-бързо.
            </p>
          )}

          {mainAspect&&Number(mainAspect.code)===3&&(
            <p>
              Източното изложение благоприятства
              сутрешното слънчево огряване.
            </p>
          )}

          {mainAspect&&Number(mainAspect.code)===7&&(
            <p>
              Западното изложение предполага по-силно
              следобедно слънчево огряване.
            </p>
          )}

          {mainPosition&&Number(mainPosition.code)===1&&(
            <p>
              Преобладават локални понижения.
              Проверете тези участъци за задържане на вода
              след продължителни валежи.
            </p>
          )}

          {mainPosition&&Number(mainPosition.code)===3&&(
            <p>
              Преобладават локални изпъкналости.
              Следете за по-бързо изсъхване на
              повдигнатите участъци.
            </p>
          )}

          {slopeClasses.some(item=>Number(item.code)>=4)&&(
            <p>
              В имота има по-наклонени участъци.
              При обработка и напояване обърнете внимание
              на повърхностния отток и отмиването на почвата.
            </p>
          )}

          {!mainSlope&&!mainAspect&&!mainPosition&&(
            <p>
              Няма еднозначно преобладаваща характеристика
              на терена.
            </p>
          )}

        </div>
      </details>

      <details className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <summary className="cursor-pointer font-semibold text-[#176b76]">
          Допълнителни характеристики на релефа
        </summary>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

          <Metric name="Среден топографски позиционен индекс (TPI)"
            value={tpi.mean} unit="м"/>

          <Metric name="Среден индекс на разчлененост (TRI)"
            value={tri.mean} unit="м"/>

          <Metric name="Средна локална височинна разлика"
            value={localRelief.mean} unit="м"/>

          <Metric name="Максимална локална височинна разлика"
            value={localRelief.maximum} unit="м"/>

          <Metric name="Моделни клетки, пресичащи имота"
            value={data.intersecting_cells}/>

          <Metric name="Пространствена резолюция"
            value={data.nominal_resolution_m} unit="м"/>

          <Metric name="Покритие на височинните данни"
            value={elevation.valid_area_percent} unit="%"/>

          <Metric name="Покритие на данните за наклон"
            value={slope.valid_area_percent} unit="%"/>

        </div>

      </details>

    </div>
  );
}


const soilNotes:Record<string,string>={
  "Acrisols": "Кисели почви с натрупване на глина в дълбочина. Проверете киселинността в кореновия слой.",
  "Albeluvisols": "Светли почвени ивици проникват в по-глинест слой. Проверете дали водата се задържа над него.",
  "Alisols": "Кисели почви с глинест подпочвен слой. При чувствителни култури проверете обменния алуминий.",
  "Andosols": "Често леки и порести почви от вулканични материали. Проверете достъпния фосфор.",
  "Anthrosols": "Продължителната обработка е променила профила. Сравнете участъците с различна история на торене.",
  "Arenosols": "Песъчливи почви, които обикновено изсъхват бързо. Следете влагата между поливките.",
  "Calcisols": "Натрупват карбонати. При лозя и овошки проверете активните карбонати преди избор на подложка.",
  "Cambisols": "Почви с начален стадий на развитие на подповърхностния слой. При зърнени култури и лозя проверете докъде проникват корените и как се оттича водата.",
  "Chernozems": "Тъмен повърхностен слой, богат на органична материя. При зърнени култури запазвайте растително покритие срещу ерозия.",
  "Cryosols": "Почви с трайно замръзнал слой. Дълбочината на сезонното размразяване ограничава корените.",
  "Durisols": "Силициеви натрупвания могат да втвърдят профила. Проверете дълбочината на твърдия слой.",
  "Ferralsols": "Силно изветрели почви. При планиране на торенето проверете достъпния фосфор.",
  "Fluvisols": "Речните наноси често образуват редуващи се слоеве. За зеленчуци проверете дренажа и риска от заливане.",
  "Gleysols": "Продължителното насищане с вода ограничава въздуха около корените. Проверете сезонното водно ниво.",
  "Gypsisols": "Съдържат натрупвания на гипс. Проверете дълбочината на гипсовия слой и качеството на поливната вода.",
  "Histosols": "Богати на органични остатъци. При пресушаване могат да слягат и да губят въглерод.",
  "Kastanozems": "Характерни за сухи тревни райони. При житни култури следете запаса от вода през пролетта.",
  "Leptosols": "Плитки или силно каменисти почви. Проверете реалната дебелина на почвата над скалата.",
  "Lixisols": "Съдържат обогатен с глина слой с ограничено задържане на хранителни катиони. Пазете повърхността от ерозия.",
  "Luvisols": "Глината се натрупва в дълбочина. Проверете дали по-плътният слой забавя оттичането след дъжд.",
  "Nitisols": "Дълбоки глинести почви с добре развита структура. Проверете киселинността и достъпния фосфор.",
  "Phaeozems": "Имат тъмен повърхностен слой с органична материя. При обработка на склон пазете този слой от отмиване.",
  "Planosols": "Рязък преход към плътен слой може да задържа вода. След дъжд проверете колко бързо изсъхва повърхността.",
  "Plinthosols": "Железни натрупвания могат да се втвърдят. Проверете проходимата за корените дълбочина.",
  "Podzols": "Често кисели и силно промити почви. Проверете pH и хранителните запаси преди избор на култура.",
  "Regosols": "Слабо развити почви в рохкав материал. На склонове пазете повърхността от отмиване.",
  "Retisols": "По-светли и по-глинести участъци се преплитат в профила. Проверете проникването на корените.",
  "Solonchaks": "Натрупват разтворими соли. Измерете електропроводимостта преди избор на култура.",
  "Solonetz": "Натрият може да влоши структурата и попиването. Проверете обменния натрий и водопропускливостта.",
  "Stagnosols": "Сезонно задържат вода в горните слоеве. Изчакайте подходяща влажност за обработка.",
  "Technosols": "Съдържат материали от човешка дейност. Преди хранителни култури проверете историята и състава на терена.",
  "Umbrisols": "Тъмен и често кисел повърхностен слой. Проверете pH при избор на тревни смески.",
  "Vertisols": "Глинести почви, които набъбват при намокряне и се напукват при суша. Обработват се най-лесно при умерена влажност."
};

// USDA texture triangle. Normalize only small deviations in the sum.
function soilClass(c:unknown,t:unknown,s:unknown){
  if(typeof c!=="number"||typeof t!=="number"||typeof s!=="number"||
    ![c,t,s].every(v=>Number.isFinite(v)&&v>=0&&v<=100))return "";
  const total=c+t+s;
  if(Math.abs(total-100)>1)return "";
  const C=c*100/total,T=t*100/total,S=s*100/total;
  if(T+1.5*C<15)return "Пясък";
  if(T+2*C<30)return "Глинест пясък";
  if((C<20&&S>52)||(C<7&&T<50))return "Песъчливо-глинеста";
  if(C<27&&T>=28&&T<50&&S<=52)return "Средно глинеста";
  if(T>=80&&C<12)return "Прахова";
  if(T>=50&&C<27)return "Праховито-глинеста";
  if(C>=20&&C<35&&T<28&&S>45)return "Песъчливо-тежкоглинеста";
  if(C>=27&&C<40&&S>20&&S<=45)return "Тежкоглинеста (clay loam)";
  if(C>=27&&C<40&&S<=20)return "Праховито-тежкоглинеста";
  if(C>=35&&S>45)return "Песъчлива глина";
  if(C>=40&&T>=40)return "Праховита глина";
  if(C>=40)return "Глина";
  return "";
}
function SoilOverview({data}:{
  data:Record<string,unknown>
}){
  const [depth,setDepth]=useState("0-30cm");
  const [capacity,setCapacity]=useState("33");

  const wrb=rec(data.wrb);
  const classes=Array.isArray(wrb.classes)
    ?wrb.classes.map(rec).sort(
      (a,b)=>Number(b.percent_of_parcel)-Number(a.percent_of_parcel)
    ):[];

  const profile=rec(rec(data.aggregate_profiles)[depth]);
  const texture=rec(rec(profile.texture).components);
  const properties=rec(profile.properties);
  const water=rec(profile.water_capacity);
  const awc=rec(water[`awc_${capacity}_mm`]);

  const colors=[
    "#21858e","#c5a16e","#8fae73",
    "#ba8f82","#7b91ad","#b5a0c4"
  ];

  const names:Record<string,string>={
    Acrisols:"Акрисоли",
    Albeluvisols:"Албелувисоли",
    Alisols:"Алисоли",
    Andosols:"Андосоли",
    Anthrosols:"Антросоли",
    Arenosols:"Ареносоли",
    Calcisols:"Калцисоли",
    Cambisols:"Камбисоли",
    Chernozems:"Черноземи",
    Cryosols:"Криосоли",
    Durisols:"Дурисоли",
    Ferralsols:"Фералсоли",
    Fluvisols:"Алувиални почви",
    Gleysols:"Глейсоли",
    Gypsisols:"Гипсисоли",
    Histosols:"Хистосоли",
    Kastanozems:"Кестеняви почви",
    Leptosols:"Лептосоли",
    Lixisols:"Ликсисоли",
    Luvisols:"Лувисоли",
    Nitisols:"Нитисоли",
    Phaeozems:"Феоземи",
    Planosols:"Планосоли",
    Plinthosols:"Плинтосоли",
    Podzols:"Подзоли",
    Regosols:"Регосоли",
    Retisols:"Ретисоли",
    Solonchaks:"Солончаци",
    Solonetz:"Солонци",
    Stagnosols:"Стагносоли",
    Technosols:"Техносоли",
    Umbrisols:"Умбрисоли",
    Vertisols:"Вертисоли"
  };

  function soilName(value:unknown){
    return names[String(value)]??"Друг почвен тип";
  }

  function percent(value:unknown){
    return typeof value==="number"&&Number.isFinite(value)
      ?Math.max(0,Math.min(100,value)):0;
  }

  const composition=[
    {name:"Глина",value:rec(texture.clay).value,color:"#a47754",
      description:"Влияе върху водозадържането и обработваемостта."},
    {name:"Прахови частици",value:rec(texture.silt).value,color:"#bca17c",
      description:"Фини минерални частици в почвата."},
    {name:"Пясък",value:rec(texture.sand).value,color:"#dfc99e",
      description:"Влияе върху пропускливостта и оттичането."}
  ];

  const indicators=[
    {name:"Органичен въглерод",key:"soc",unit:"%",
      description:"Органичната материя подпомага структурата и задържането на вода."},
    {name:"Общ азот",key:"nitrogen",unit:"г/кг",
      description:"Само част от този азот е достъпна за растенията."},
    {name:"Обемна плътност",key:"bdod",unit:"г/см³",
      description:"При по-плътни слоеве проверете докъде проникват корените."},
    {name:"Задържане на хранителни йони",key:"cec",unit:"смол(+)/кг",
      description:"Показва способността за задържане на калий, калций и магнезий."},
    {name:"Каменистост",key:"cfvo",unit:"об. %",
      description:"Камъните намаляват обема на фината почва, която задържа вода."}
  ];

  const layers=Array.isArray(data.depth_profiles)
    ?data.depth_profiles.map(rec):[];

  const phProfile=layers.map(layer=>{
    const ph=rec(rec(rec(layer.properties).phh2o).statistics);
    const mean=rec(ph.mean);
    return {
      depth:String(layer.depth).replace("cm"," см"),
      value:mean.area_weighted_value
    };
  });


  const kind=soilClass(rec(texture.clay).value,rec(texture.silt).value,rec(texture.sand).value);
  const sand=rec(texture.sand).value, clay=rec(texture.clay).value;
  const interval=depth.replace("cm"," см");
  function reaction(v:unknown){
    if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>14)return "";
    const p=Math.round(v*10)/10;
    return p<6.6?"кисела":p<=7.3?"неутрална":"алкална";
  }
  const surface=phProfile.find(x=>x.depth.startsWith("0-5 "));
  const selectedLayers=phProfile.filter(x=>{
    const end=Number(x.depth.split("-")[1]?.split(" ")[0]);
    return end<=parseInt(depth.slice(2),10)&&reaction(x.value);
  });
  const last=selectedLayers[selectedLayers.length-1];
  let offset=0;

  return (
    <div className="space-y-4">

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">
        <h3 className="text-lg font-bold text-[#176b76]">
          Почвени типове в имота
        </h3>

        <div className="mt-4 flex flex-wrap items-center gap-6">

          <svg viewBox="0 0 160 160" className="h-40 w-40">
            <circle cx="80" cy="80" r="57"
              fill="none" stroke="#edf1f2" strokeWidth="24"/>

            {classes.map((item,i)=>{
              const length=percent(item.percent_of_parcel)/100*2*Math.PI*57;
              const current=offset;
              offset+=length;

              return (
                <circle key={i} cx="80" cy="80" r="57"
                  fill="none"
                  stroke={colors[i%colors.length]}
                  strokeWidth="24"
                  strokeDasharray={`${length} ${2*Math.PI*57}`}
                  strokeDashoffset={-current}
                  transform="rotate(-90 80 80)">
                  <title>
                    {soilName(item.name)}: {num(item.percent_of_parcel)}%
                  </title>
                </circle>
              );
            })}

            <text x="80" y="77" textAnchor="middle"
              fontSize="24" fontWeight="bold" fill="#176b76">
              {classes.length?num(classes[0].percent_of_parcel):"—"}
              {classes.length?"%":""}
            </text>

            <text x="80" y="95" textAnchor="middle"
              fontSize="10" fill="#64748b">
              водещ почвен тип
            </text>
          </svg>

          <div className="min-w-[180px] flex-1 space-y-3">
            {classes.map((item,i)=>(
              <div key={i}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm"
                      style={{background:colors[i%colors.length]}}/>
                    {soilNotes[String(item.name)]?(
                      <details className="min-w-0 text-sm">
                        <summary className="cursor-pointer font-semibold text-[#176b76]">{soilName(item.name)}</summary>
                        <p className="mt-1 max-w-prose text-xs leading-5 text-slate-600">{soilNotes[String(item.name)]}</p>
                      </details>
                    ):<strong>{soilName(item.name)}</strong>}
                  </div>
                  <strong className="text-lg text-[#176b76]">
                    {num(item.percent_of_parcel)}%
                  </strong>
                </div>

                <div className="ml-5 text-xs text-slate-500">
                  {typeof item.area_m2==="number"
                    ?num(item.area_m2/1000,2):"—"} дка
                </div>
              </div>
            ))}

            {!classes.length&&(
              <p className="text-sm text-slate-500">
                Няма налична почвена класификация.
              </p>
            )}
          </div>
        </div>

        
      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Почвен профил
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          {kind?kind+" · "+interval+" · USDA":"Изберете дълбочина за сравнение на показателите."}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {["0-30cm","0-60cm","0-100cm","0-200cm"].map(d=>(
            <button key={d}
              onClick={()=>setDepth(d)}
              aria-pressed={depth===d}
              className={`rounded-lg border p-3 text-sm font-semibold ${
                depth===d
                  ?"border-[#247d87] bg-[#247d87] text-white"
                  :"border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>
              {d.replace("cm"," см")}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-6">

          <svg viewBox="0 0 120 230" className="h-56 w-28">
            {[
              [0,5,"#92704a"],
              [5,15,"#aa8054"],
              [15,30,"#bd9667"],
              [30,60,"#cca97d"],
              [60,100,"#d9bd98"],
              [100,200,"#e6d3b7"]
            ].map(([a,b,c],i)=>(
              <rect key={i} x="8" y={10+Number(a)}
                width="55" height={Number(b)-Number(a)}
                fill={String(c)}/>
            ))}

            {[0,30,60,100,200].map(d=>(
              <text key={d} x="70" y={14+d}
                fontSize="11" fill="#64748b">{d} см</text>
            ))}

            <rect x="5" y="7" width="61"
              height={Number(depth.match(/\d+-(\d+)/)?.[1]||30)+6}
              fill="none" stroke="#21858e" strokeWidth="3" rx="3"/>
          </svg>

          <div className="min-w-[180px] flex-1 space-y-4">

            {composition.map(item=>(
              <div key={item.name} title={item.description}>
                <div className="flex justify-between gap-3 text-sm">
                  <strong>{item.name}</strong>
                  <strong className="text-[#176b76]">
                    {num(item.value)}%
                  </strong>
                </div>

                <div className="mt-2 h-3 overflow-hidden rounded-full bg-[#edf1f2]">
                  <div className="h-full rounded-full transition-all duration-300"
                    style={{
                      background:item.color,
                      width:`${percent(item.value)}%`
                    }}/>
                </div>
              </div>
            ))}

          </div>
        </div>

        

      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-[#e6f3f3] p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Водозадържане
        </h3>

        <div className="mt-3 flex flex-wrap gap-2">
          {["33","10"].map(v=>(
            <button key={v} onClick={()=>setCapacity(v)}
              aria-pressed={capacity===v}
              className={`rounded-lg border px-3 py-2 text-xs ${
                capacity===v
                  ?"border-[#247d87] bg-[#247d87] text-white"
                  :"border-[#98cbd0] bg-white text-[#176b76]"
              }`}>
              Полска влагоемност −{v} кПа
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">

          <Metric name="Достъпен воден капацитет"
            value={awc.value} unit="мм"/>

          <Metric name="Еквивалентен воден обем"
            value={water[`awc_${capacity}_valid_area_volume_m3`]}
            unit="м³"/>

        </div>

        

        

      </div>

      <details className="rounded-xl border border-[#c9dce0] bg-white p-4">
        <summary className="cursor-pointer font-semibold text-[#176b76]">Какво означава това за имота? · {interval}</summary>
        <div className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
          {kind&&typeof sand==="number"&&typeof clay==="number"&&<p>
            {sand>52?"Пясъкът преобладава. Следете колко бързо изсъхва почвата между поливките.":
             clay>=27?"Глината помага за задържането на вода. Преди обработка проверете дали влажната почва полепва по инструментите.":
             "След силен дъжд огледайте повърхността за кора, която затруднява поникването."}
          </p>}
          {typeof awc.value==="number"&&Number.isFinite(awc.value)&&<p>
            При −{capacity} кПа слоят може да задържи около <strong>{num(awc.value,1)} л/м²</strong> достъпна за растенията вода. За поливката проверете колко влага остава в кореновия слой.
          </p>}
          {surface&&reaction(surface.value)&&last&&last!==surface&&<p>
            Почвената реакция е {reaction(surface.value)} при {surface.depth} и {reaction(last.value)} при {last.depth}.
          </p>}
          {!kind&&typeof awc.value!=="number"&&!last&&<p>Няма достатъчно данни за този слой.</p>}
        </div>
      </details>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Основни почвени характеристики
        </h3>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

          {indicators.map(item=>(
            <div key={item.key}
              className="rounded-xl border border-[#dce8eb] bg-[#f0f7f8] p-3">

              <div className="text-sm font-semibold text-slate-700">
                {item.name}
              </div>

              <div className="mt-2 text-2xl font-bold text-[#176b76]">
                {num(rec(properties[item.key]).value,2)}
                {" "}{item.unit}
              </div>

              <div className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.description}
              </div>

            </div>
          ))}

        </div>
      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Киселинност на почвата
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          pH по отделни дълбочинни слоеве
        </p>

        <div className="mt-4 space-y-3">

          {phProfile.map(item=>(
            <div key={item.depth}>

              <div className="flex justify-between text-sm">
                <span>{item.depth}</span>
                <strong className="text-[#176b76]">
                  {num(item.value,2)}{reaction(item.value) && " · "+reaction(item.value)}
                </strong>
              </div>

              <div className="relative mt-2 h-3 rounded-full"
                style={{
                  background:"linear-gradient(to right,#cf8e69,#e5ce8b,#87b68a,#8eafc9)"
                }}>

                {typeof item.value==="number"&&Number.isFinite(item.value)&&(
                  <span className="absolute -top-1 h-5 w-1.5 rounded-full border border-white bg-[#176b76] shadow"
                    style={{
                      left:`${Math.max(0,Math.min(100,item.value/14*100))}%`
                    }}/>
                )}

              </div>

            </div>
          ))}

          <div className="flex justify-between text-xs text-slate-500">
            <span>0 · Кисела</span>
            <span>7 · Неутрална</span>
            <span>14 · Алкална</span>
          </div>

        </div>

        

      </div>

      

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Покритие на данните
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-3">

          <Metric name="Анализирана площ"
            value={data.parcel_area_dka} unit="дка"/>

          <Metric name="Покритие на почвените типове"
            value={typeof wrb.valid_area_percent==="number"
              ?percent(wrb.valid_area_percent):null} unit="%"/>

          <Metric name="Резолюция на количествения модел"
            value={data.quantitative_resolution_m} unit="м"/>

          <Metric name="Покритие на водния капацитет"
            value={typeof water.valid_area_percent==="number"
              ?percent(water.valid_area_percent):null} unit="%"/>

        </div>

        

      </div>

    </div>
  );
}

function ScientificCard({
  cadnum,
  section,
}: {
  cadnum: string;
  section: Section;
}) {
  const [data,setData] =
    useState<Record<string,unknown> | null>(null);

  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [expanded,setExpanded] = useState(false);

  const controller = useRef<AbortController | null>(null);

  useEffect(()=>{
    return ()=>{
      controller.current?.abort();
    };
  },[]);

  const title = section==="soil" ? "Почви" : "Релеф";

  async function analyse() {
    if (!cadnum || loading) return;

    if (data) {
      setExpanded(value=>!value);
      return;
    }

    const request = new AbortController();
    controller.current = request;

    setExpanded(true);
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=${section}`,
        {
          cache:"no-store",
          signal:request.signal,
        }
      );

      const result = await response.json();

      if (
        !response.ok ||
        result.status!=="ANALYSIS_READY" ||
        result.cadnum!==cadnum ||
        result.section!==section ||
        !result.data ||
        typeof result.data!=="object"
      ) {
        throw new Error(
          "Анализът временно не е достъпен."
        );
      }

      if (!request.signal.aborted) {
        setData(result.data);
      }

    } catch (e) {
      if (!request.signal.aborted) {
        setError(
          e instanceof Error ? e.message : "Възникна грешка."
        );
      }

    } finally {
      if (!request.signal.aborted) {
        setLoading(false);
      }
    }
  }

  return (
    <div className="rounded-lg border border-[#98cbd0] bg-[#f0f7f8] p-3">

      <div className="font-semibold text-[#176b76]">
        {title}
      </div>

      <p className="mt-1 text-xs text-slate-600">
        {section==="soil"
          ? "Почвен състав и характеристики по дълбочина."
          : "Височина, наклон, изложение и форма на терена."}
      </p>

      <button
        disabled={!cadnum || loading}
        onClick={()=>void analyse()}
        className="mt-3 w-full rounded-lg bg-[#247d87] p-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading
          ? "Изчисляване..."
          : data
            ? expanded ? "Скрий анализа" : "Покажи анализа"
            : "Направи анализ"}
      </button>

      {!cadnum && (
        <p className="mt-2 text-xs text-slate-500">
          Изберете кадастрален имот.
          Анализът на свободно очертани площи предстои.
        </p>
      )}

      {loading && (
        <div className="mt-3 h-1 animate-pulse rounded-full bg-[#98cbd0]" />
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {data && expanded && (
        <div className="mt-4 space-y-3">
          <div className="text-xs font-medium text-[#176b76]">
            {"Анализ за "+(cadnum.startsWith("AGRO2025_") ? agroReferenceLabel(cadnum) : "кадастрален имот "+cadnum)}
          </div>

          {section==="soil"
            ?<SoilOverview data={data}/>
            :<TerrainOverview data={data} cadnum={cadnum}/>}

          

          <p className="text-xs text-slate-500">
            {section==="soil"
              ? "Източник: SoilGrids · Моделни данни"
              : "Източник: Copernicus DEM GLO-30 · Моделни данни"}
          </p>
        </div>
      )}
    </div>
  );
}

export default function AgroScientificPanels({
  cadnum,activeSection
}:{
  cadnum:string;
  activeSection?:Section;
}) {
  return (
    <div className="space-y-2">
      {(!activeSection||activeSection==="soil")&&(
        <ScientificCard key={`soil-${cadnum}`}
          cadnum={cadnum} section="soil"/>
      )}
      {(!activeSection||activeSection==="terrain")&&(
        <ScientificCard key={`terrain-${cadnum}`}
          cadnum={cadnum} section="terrain"/>
      )}
    </div>
  );
}