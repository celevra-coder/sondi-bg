"use client";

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

function fmt(v:unknown,digits=1){
  return finite(v)?v.toLocaleString("bg-BG",{
    maximumFractionDigits:digits
  }):"—";
}

function distance(v:unknown){
  if(!finite(v))return "—";
  if(v===0)return "Пресича имота";
  return v<1000
    ?`${fmt(v,0)} м`
    :`${fmt(v/1000,2)} км`;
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

const categories=[
  {id:"watercourses",name:"Реки и потоци",color:"#438ab4"},
  {id:"canals",name:"Канали",color:"#21858e"},
  {id:"water_storage_candidates",name:"Водоеми",color:"#6babc7"},
  {id:"hydraulic_structures",name:"Хидротехнически съоръжения",color:"#7d91a4"},
  {id:"drainage",name:"Отводнителни съоръжения",color:"#a49b76"},
  {id:"unclassified_water",name:"Други водни площи",color:"#86aeb8"}
];

const waterNames:Record<string,string>={
  river:"Река",
  stream:"Поток",
  canal:"Канал",
  reservoir:"Водоем",
  lake:"Езеро",
  pond:"Малък водоем",
  ditch:"Канавка",
  drain:"Отводнителен канал",
  dam:"Язовирна стена",
  weir:"Праг",
  water_unspecified:"Водна площ"
};

function WaterIcon({kind,color}:{
  kind:string;color:string
}){
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0">
      <circle cx="32" cy="32" r="30" fill={color} opacity=".1"/>

      {kind==="canals"||kind==="drainage"?(
        <>
          <path d="M12 12L24 25V39L12 52M52 12L40 25V39L52 52"
            stroke={color} strokeWidth="3" fill="none"/>
          <path d="M28 10V54M36 10V54"
            stroke={color} strokeWidth="3" strokeLinecap="round"/>
        </>
      ):kind==="water_storage_candidates"||
        kind==="unclassified_water"?(
        <>
          <ellipse cx="32" cy="34" rx="22" ry="15"
            fill={color} opacity=".25"/>
          {[27,34,41].map(v=>(
            <path key={v}
              d={`M17 ${v} Q24 ${v-5} 32 ${v} T47 ${v}`}
              fill="none" stroke={color} strokeWidth="2.5"/>
          ))}
        </>
      ):(
        [20,32,44].map(v=>(
          <path key={v}
            d={`M10 ${v} Q21 ${v-8} 32 ${v} T54 ${v}`}
            fill="none" stroke={color}
            strokeWidth="3" strokeLinecap="round"/>
        ))
      )}
    </svg>
  );
}

import {waterBodies} from "./AgroWaterBodies.generated";
function GroundwaterTechnical({data}:{data:Data}){
 const g=rec(data.groundwater), o=rec(g.water_observations);
 const fields=(r:Data)=>rec(r.original_documented_fields);
 const order=(r:Data)=>finite(r.distance_m)?r.distance_m:Infinity;
 const wells=rows(o.groundwater_facilities).sort((a,b)=>order(a)-order(b));
 const bodies=rows(o.groundwater_bodies);
 const profiles=rows(data.borehole_profiles);
 const holes=rows(g.nearby_exact_boreholes);
 const all:Data[]=[...holes.map<Data>(h=>({...h,...(h.borehole_id?profiles.find(p=>p.borehole_id===h.borehole_id):{})})),...profiles.filter(p=>!p.borehole_id||!holes.some(h=>h.borehole_id===p.borehole_id))].sort((a,b)=>order(a)-order(b));
 const groups=new Map<string,Data[]>();
 for(const w of wells){
   const code=String(fields(w).groundwater_body_code??"").trim().toUpperCase();
   groups.set(code,[...(groups.get(code)??[]),w]);
 }
 const range=(items:Data[],key:string)=>{
   const n=items.map(w=>fields(w)[key]).filter(finite);
   if(!n.length)return null;
   const lo=Math.min(...n),hi=Math.max(...n);
   return (lo===hi?fmt(lo,2):fmt(lo,2)+"–"+fmt(hi,2))+" м";
 };
 const card="rounded-xl border border-[#c9dce0] bg-white p-4 space-y-3";
 const title="font-bold text-[#176b76]";
 const line=(r:Data,key:string,label:string,unit="")=>{
   const value=r[key];
   if(!finite(value)&&(typeof value!=="string"||!value.trim()))return null;
   return <span className="block">{label} <strong>{finite(value)?fmt(value,3):String(value)} {unit}</strong></span>;
 };
 const well=(w:Data,i:number)=>{
   const f=fields(w);
   return <div key={i} className="border-t border-slate-200 py-3 text-sm">
    <div className="flex flex-wrap justify-between gap-2">
      <strong className={title}>{finite(w.distance_m)?distance(w.distance_m):"Съоръжение "+(i+1)}</strong>
      {line(f,"depth_m","Дълбочина","м")}
      {line(f,"static_water_level_m","Статично ниво","м")}
    </div>
    <div className="mt-1 flex flex-wrap gap-x-4 text-slate-600">
      {line(f,"groundwater_body_code","Водно тяло")}
      {line(f,"facility_status","Статус")}
      {line(f,"permit_number","Разрешително №")}
      {line(f,"purpose","Цел")}
      {line(f,"annual_volume_m3","Разрешен годишен обем","м³")}
      {line(f,"daily_volume_m3","Дневен обем","м³")}
      {line(f,"average_flow_l_s","Среден дебит по регистър","л/с")}
      {line(f,"maximum_flow_l_s","Максимален дебит по регистър","л/с")}
    </div>
   </div>;
 };
 return <div className="space-y-4">
  <section className={card}>
   <h3 className={title}>Близки водовземни съоръжения · {wells.length}</h3>
   {wells.length>0&&<p className="text-sm">Дълбочината показва докъде достига съоръжението. Статичното ниво показва докъде се издига водата в него в покой.</p>}
   {wells.slice(0,3).map(well)}
   {wells.length>3&&<details><summary className={"cursor-pointer "+title}>Още {wells.length-3} съоръжения</summary>{wells.slice(3).map((w,i)=>well(w,i+3))}</details>}
   {groups.size>0&&<details><summary className={"cursor-pointer "+title}>Сравнение по водни тела</summary>
    {Array.from(groups.entries()).map(([code,items])=>{
     const depth=range(items,"depth_m"),level=range(items,"static_water_level_m");
     return <div key={code} className="mt-2 rounded-lg bg-[#edf7f7] p-3 text-sm">
      <strong>{code||"Без посочен код"} · {items.length} записа</strong>
      {depth&&<p>Дълбочина на съоръженията · {depth}</p>}
      {level&&<p>Статично ниво · {level}</p>}
     </div>;
    })}
   </details>}
  </section>
  {all.length>0&&<section className={card}>
   <h3 className={title}>Проучвателни сондажи в района · {all.length}</h3>
   {all.map((h,i)=><div key={i} className="space-y-2 border-t pt-3 text-sm">
    <div className="flex flex-wrap justify-between gap-2">
     <strong className={title}>{String(h.borehole_id??"Сондаж "+(i+1))}</strong>
     {finite(h.distance_m)&&<span>{distance(h.distance_m)}</span>}
     {line(h,finite(h.total_depth_m)?"total_depth_m":"documented_total_depth_m","Обща дълбочина","м")}
    </div>
    {rows(h.lithology).map((l,j)=>{
     const a=l.depth_from_m,b=l.depth_to_m;
     const aquifer=l.hydrogeological_role==="documented_aquifer_layer";
     return <div key={j} className={aquifer?"rounded-lg bg-[#def3f7] p-3":"rounded-lg bg-slate-50 p-3"}>
      <strong>{finite(a)&&finite(b)?fmt(a,2)+"–"+fmt(b,2)+" м":finite(b)?"До "+fmt(b,2)+" м":finite(a)?"От "+fmt(a,2)+" м":""} {aquifer&&" · Водоносен пласт"}</strong>
      <p>{String(l.expected_material_bg??"")}</p>
      {Array.isArray(l.source_ids)&&<small>{l.source_ids.join(", ")}</small>}
     </div>;
    })}
    {rows(rec(h.source_fields).source_gaps).map((r,j)=>finite(r.depth_from_m)&&finite(r.depth_to_m)?<p key={j}>{fmt(r.depth_from_m,2)}–{fmt(r.depth_to_m,2)} м · Липсва описание на пласта.</p>:null)}
   </div>)}
   <p className="text-xs text-slate-600">Дълбочините се отнасят за посочените сондажи. В имота пластовете може да са на друга дълбочина.</p>
  </section>}
  <section className={card}>
   <h3 className={title}>Подземни водни тела в границите на имота · {bodies.length}</h3>
   {bodies.length>0&&<p className="text-sm">Процентите показват каква част от имота попада в очертанията на всяко водно тяло. Очертанията могат да се припокриват.</p>}
   {bodies.map((r,i)=>{
    const f=fields(r);
    const ref=waterBodies[String(r.source_file)+":"+String(r.source_feature_index)];
    const body=ref&&(!f.hydro_source_page||String(f.hydro_source_page)===String(ref.page))&&
      (!f.gwb_type_source_page||String(f.gwb_type_source_page)===String(ref.typePage))&&
      (!f.source_code||!ref.code||f.source_code===ref.code)?ref:undefined;
    const code=String(f.source_code||f.groundwater_body_code||body?.code||"");
    const name=body?.name||code||"Водно тяло "+(i+1);
    const nearby=code?groups.get(code.toUpperCase()):undefined;
    return <div key={i} className="border-t pt-2 text-sm">
     <div className="flex justify-between gap-2"><strong>{name}</strong>{finite(r.overlap_percent)&&<span>{fmt(r.overlap_percent)}%</span>}</div>
     {code&&code!==name&&<p className="text-xs text-slate-500">{code}</p>}
     {body&&<div className="my-2 space-y-1">
      <p className="font-semibold text-[#176b76]">{[body.kind,body.age].filter(Boolean).join(" · ")}</p>
      {body.detail&&<p>{body.detail}</p>}
      {body.scale&&<p className="text-xs text-slate-500">Регионална карта · {body.scale}</p>}
     </div>}
     {nearby&&<p>Близки съоръжения със същия код · {nearby.length}</p>}
     {line(f,"sondi_available_resource_l_s","Ресурс на цялото водно тяло","л/с")}
     {line(f,"sondi_active_unique_permits","Активни разрешителни")}
    </div>;
   })}
   <p className="text-sm">Минерални води · {rows(o.mineral_water).length} записа · Проучвания · {rows(o.investigations).length} записа</p>
  </section>
  <p className="text-xs text-slate-500">Басейнови дирекции · ИАОС · SONDI.BG</p>
 </div>;
}

function waterText(v:unknown){
  return typeof v==="string"&&v.trim()?v.trim():"";
}

function waterRange(values:unknown[],digits=2){
  const n=values.filter(finite);

  if(!n.length)return "";

  const low=Math.min(...n);
  const high=Math.max(...n);

  return low===high
    ?fmt(low,digits)
    :`${fmt(low,digits)}–${fmt(high,digits)}`;
}

function waterMinDistance(items:Data[]){
  const values=items.map(r=>r.distance_m).filter(finite);
  return values.length?Math.min(...values):null;
}

function waterValueRange(value:unknown){
  const r=rec(value);

  if(!finite(r.min)||!finite(r.max))return "";

  return r.min===r.max
    ?fmt(r.min,2)
    :`${fmt(r.min,2)}–${fmt(r.max,2)}`;
}

function WaterSummaryCard({
  label,value,note
}:{
  label:string;
  value:string;
  note?:string;
}){
  return (
    <div className="rounded-xl border border-[#d6e7e9] bg-[#f0f7f8] p-3">
      <div className="text-sm text-slate-600">{label}</div>
      <div className="mt-1 text-xl font-bold text-[#176b76]">
        {value}
      </div>
      {note&&(
        <div className="mt-1 text-xs text-slate-500">
          {note}
        </div>
      )}
    </div>
  );
}

function Groundwater({data}:{data:Data}){
  return <AgroGroundwaterSummaryV1 data={data}/>;
}

function AgroGroundwaterSummaryV1({data}:{data:Data}){

  const s=rec(data.water_summary);

  if(!Array.isArray(s.groundwater_bodies)){
    return <GroundwaterTechnical data={data}/>;
  }

  const bodies=rows(s.groundwater_bodies)
    .filter(b=>!finite(b.overlap_percent)||b.overlap_percent>0);

  const wells=rows(s.facility_records);

  const minerals=rows(s.mineral_sources).sort((a,b)=>
    (finite(a.distance_m)?a.distance_m:Infinity)-
    (finite(b.distance_m)?b.distance_m:Infinity)
  );

  const nearest=waterMinDistance(wells);

  const countText=String(wells.length)+
    (s.facility_result_limit_reached===true?"+":"");

  const ordered=[...bodies].sort((a,b)=>
    (finite(b.nearby_records)?b.nearby_records:0)-
    (finite(a.nearby_records)?a.nearby_records:0)
  );

  const dominant=ordered.find(b=>
    finite(b.nearby_records)&&
    b.nearby_records>0&&
    finite(rec(b.depth_m_range).min)
  );

  const depth=dominant
    ?waterValueRange(dominant.depth_m_range)
    :waterRange(wells.map(w=>w.depth_m));

  const level=dominant
    ?waterValueRange(dominant.static_level_m_range)
    :waterRange(wells.map(w=>w.static_level_m));

  const depthCount=dominant
    ?rec(dominant.depth_m_range).count
    :wells.filter(w=>finite(w.depth_m)).length;

  const levelCount=dominant
    ?rec(dominant.static_level_m_range).count
    :wells.filter(w=>finite(w.static_level_m)).length;

  const flows=wells
    .map(w=>w.registered_flow_l_s)
    .filter(finite);

  const annual=wells
    .map(w=>w.annual_authorized_volume_m3)
    .filter(finite);

  const resourceBodies=bodies.filter(b=>
    [
      b.natural_resource_l_s,
      b.available_resource_l_s,
      b.permitted_total_l_s,
      b.free_water_l_s,
      b.load_percent
    ].some(finite)
  );

  const chemicalBodies=bodies.filter(b=>
    Boolean(waterText(b.chemical_status))
  );

  const thermal=minerals.filter(m=>
    rows(m.paired_thermal_records).some(r=>
      finite(r.temperature_c)&&
      finite(r.technical_possible_flow_l_s)&&
      r.technical_possible_flow_l_s>0
    )
  );

  const radius=finite(s.search_radius_m)
    ?fmt(s.search_radius_m/1000,1)
    :"10";

  const mineralCount=String(minerals.length)+
    (s.mineral_result_limit_reached===true?"+":"");

  const section="rounded-xl border border-[#c9dce0] bg-white p-4 space-y-3";
  const heading="text-lg font-bold text-[#176b76]";
  const grid="grid grid-cols-1 gap-3 sm:grid-cols-2";
  const text="text-sm leading-6 text-slate-700";


  // SONDI_AGRO_CONCLUSION_V2
  const conclusions:string[]=[];

  const badBodies=chemicalBodies.filter(
    b=>String(b.chemical_status).trim().toLowerCase()==="лошо"
  );

  const goodBodies=chemicalBodies.filter(
    b=>String(b.chemical_status).trim().toLowerCase()==="добро"
  );

  const pollutants=Array.from(new Set(
    badBodies
      .map(b=>waterText(b.chemical_pollutants))
      .filter((v):v is string=>Boolean(v))
  ));

  const overview:string[]=[];

  if(bodies.length){
    overview.push(
      `В обхвата на имота попадат ${bodies.length} `+
      (bodies.length===1?"подземно водно тяло.":"подземни водни тела.")
    );
  }

  if(wells.length&&finite(nearest)){
    overview.push(
      `В радиус до ${radius} км са намерени ${countText} водовземни съоръжения. Най-близкото е на ${distance(nearest)}.`
    );
  }

  if(depth&&finite(depthCount)&&depthCount>0){
    overview.push(
      `Документираната дълбочина при ${fmt(depthCount,0)} съоръжения`+
      (dominant?" от най-многобройната група":"")+
      ` е ${depth} м.`
    );
  }

  if(level&&finite(levelCount)&&levelCount>0){
    overview.push(
      `Водното ниво в покой е ${level} м под терена по данни от ${fmt(levelCount,0)} съоръжения.`
    );
  }

  if(overview.length){
    conclusions.push(overview.join(" "));
  }else{
    conclusions.push(
      "В наличните регистри няма достатъчно местни данни за оценка на подземните води."
    );
  }

  if(flows.length){
    const hourly=flows.map(v=>v*3.6);
    const eightHours=flows.map(v=>v*28.8);

    conclusions.push(
      `Възможности за напояване. Регистрираните средни дебити на близките съоръжения са ${waterRange(flows,3)} л/с, или ${waterRange(hourly,2)} куб. м на час. При непрекъсната работа с такъв дебит за 8 часа биха се получили ${waterRange(eightHours,1)} куб. м вода.`
    );
  }else if(wells.length){
    conclusions.push(
      "За близките съоръжения няма достатъчно данни за дебита. Преди планиране на поливна система е необходимо да се установи какво количество вода може да осигури местният водоизточник."
    );
  }

  const useInfo:string[]=[];

  if(annual.length){
    useInfo.push(
      `Разрешените годишни количества за отделните близки съоръжения са ${waterRange(annual,0)} куб. м.`
    );
  }

  if(finite(s.actual_current_abstraction_l_s)){
    useInfo.push(
      `Отчетеният текущ добив е ${fmt(s.actual_current_abstraction_l_s,3)} л/с.`
    );
  }else if(annual.length){
    useInfo.push(
      "Липсват отделни данни за действително добитото количество."
    );
  }

  if(useInfo.length){
    conclusions.push(useInfo.join(" "));
  }

  if(chemicalBodies.length){
    const qualityText:string[]=[];

    if(badBodies.length&&goodBodies.length){
      qualityText.push(
        `Химичното състояние е добро при ${goodBodies.length} и лошо при ${badBodies.length} от подземните водни тела.`
      );
    }else if(badBodies.length){
      qualityText.push(
        badBodies.length===1
          ?"Подземното водно тяло с налична оценка е в лошо химично състояние."
          :`Лошо химично състояние е установено при ${badBodies.length} подземни водни тела.`
      );
    }else if(goodBodies.length){
      qualityText.push(
        goodBodies.length===1
          ?"Подземното водно тяло с налична оценка е в добро химично състояние."
          :`Добро химично състояние е установено при ${goodBodies.length} подземни водни тела.`
      );
    }

    if(pollutants.length){
      qualityText.push(
        `Посочени проблемни показатели – ${pollutants.join(", ")}.`
      );
    }

    if(chemicalBodies.length<bodies.length){
      qualityText.push(
        `За още ${bodies.length-chemicalBodies.length} водни тела липсва оценка.`
      );
    }

    if(badBodies.length){
      qualityText.push(
        "При планиране на напояване проверете водата от конкретния източник с лабораторен анализ, включително за посочените проблемни показатели."
      );
    }else{
      qualityText.push(
        "За избора на подходящи култури е полезно да се проверят солеността и съставът на водата от конкретния източник."
      );
    }

    conclusions.push(qualityText.join(" "));
  }else if(bodies.length){
    conclusions.push(
      "За подземните водни тела липсва потвърдена регионална химична оценка в наличните регистри."
    );
  }

  const warmSources=thermal.flatMap(m=>
    rows(m.paired_thermal_records)
      .filter(r=>
        finite(r.temperature_c)&&r.temperature_c>=30&&
        finite(r.technical_possible_flow_l_s)&&
        r.technical_possible_flow_l_s>0&&
        r.same_record_pair!==false
      )
      .map(r=>({
        distance:m.distance_m,
        temperature:r.temperature_c as number,
        flow:r.technical_possible_flow_l_s as number
      }))
  );

  if(warmSources.length){
    const strongest=[...warmSources].sort(
      (a,b)=>b.flow-a.flow
    )[0];

    const location=finite(strongest.distance)
      ?` на ${distance(strongest.distance)} от имота`
      :" в района";

    conclusions.push(
      `Минерални води. В радиус до ${radius} км има ${mineralCount} регистрирани записа. `+
      `За водоизточник${location} са документирани температура ${fmt(strongest.temperature,1)} °C и технически възможен дебит ${fmt(strongest.flow,2)} л/с (${fmt(strongest.flow*3.6,2)} куб. м на час). `+
      "Тези параметри дават основание да се проучи отопление на оранжерии, като се оценят свободният ресурс, възможността за водоползване и разходите за пренос на топлина."
    );
  }else if(minerals.length){
    conclusions.push(
      `В радиус до ${radius} км са намерени ${mineralCount} записа за минерални води. За оценка на отопление на оранжерии са необходими подходяща температура и устойчив дебит от един и същ източник.`
    );
  }

  if(wells.length&&flows.length){
    conclusions.push(
      "Обща оценка. Данните от района дават ориентир за проучване на собствен водоизточник за напояване. Реалният капацитет на имота се уточнява чрез местно проучване и водочерпене."
    );
  }else if(wells.length){
    conclusions.push(
      "Обща оценка. Наличието на водовземни съоръжения в района е основание за местно проучване на възможностите за напояване."
    );
  }


  const chemistryLabels:Record<string,string>={
    ph:"pH",
    total_mineralization_mg_l:"Минерализация",
    fluoride_mg_l:"Флуориди",
    bicarbonate_mg_l:"Хидрокарбонати",
    sodium_mg_l:"Натрий",
    calcium_mg_l:"Калций",
    magnesium_mg_l:"Магнезий",
    potassium_mg_l:"Калий",
    chloride_mg_l:"Хлориди",
    sulfate_mg_l:"Сулфати",
    nitrate_mg_l:"Нитрати",
    silicic_acid_mg_l:"Силициева киселина",
    arsenic_mg_l:"Арсен"
  };

  function mineralCard(m:Data,i:number){

    const pair=rows(m.paired_thermal_records)
      .find(r=>
        finite(r.temperature_c)&&
        finite(r.technical_possible_flow_l_s)&&
        r.technical_possible_flow_l_s>0
      );

    const temperature=pair&&finite(pair.temperature_c)
      ?pair.temperature_c:m.temperature_c;

    const flow=pair?.technical_possible_flow_l_s;

    const power=finite(temperature)&&
      temperature>=30&&finite(flow)&&flow>0
        ?4.186*flow*10:null;

    const chemistry=rows(m.chemical_records);

    return (
      <div key={i}
        className="space-y-3 rounded-xl border border-[#d9e7e7] p-3">

        <div className="flex flex-wrap justify-between gap-2">
          <strong className="text-[#176b76]">
            {waterText(m.name)||
             waterText(m.deposit)||
             "Минерален източник"}
          </strong>

          {finite(m.distance_m)&&(
            <strong>{distance(m.distance_m)}</strong>
          )}
        </div>

        {waterText(m.settlement)&&(
          <p className="text-sm text-slate-600">
            {waterText(m.settlement)}
          </p>
        )}

        <div className={grid}>

          {finite(temperature)&&(
            <WaterSummaryCard
              label="Температура"
              value={`${fmt(temperature,1)} °C`}/>
          )}

          {finite(m.depth_m)&&(
            <WaterSummaryCard
              label="Дълбочина"
              value={`${fmt(m.depth_m,2)} м`}/>
          )}

          {finite(flow)&&(
            <WaterSummaryCard
              label="Технически възможен дебит"
              value={`${fmt(flow,3)} л/с`}
              note={`${fmt(flow*3.6,2)} м³/час`}/>
          )}

          {finite(power)&&(
            <WaterSummaryCard
              label="Ориентировъчна топлинна мощност"
              value={`${fmt(power,1)} kW`}
              note="При охлаждане с 10 °C, преди загубите"/>
          )}

        </div>

        {finite(power)&&(
          <p className={text}>
            Потенциал за проучване на оранжерийно отопление.
            Реалното използване зависи от достъпа до
            източника, преноса и топлинните нужди.
          </p>
        )}

        {chemistry.length>0&&(
          <details>
            <summary className="cursor-pointer font-semibold text-[#176b76]">
              Химичен състав на източника
            </summary>

            {chemistry.map((c,j)=>{
              const values=rec(c.values);

              return (
                <div key={j} className="mt-3 space-y-2">

                  {waterText(c.date)&&(
                    <p className="text-xs text-slate-500">
                      Документ от {waterText(c.date)}
                    </p>
                  )}

                  {Object.entries(chemistryLabels)
                    .filter(([key])=>finite(values[key]))
                    .map(([key,label])=>(
                      <div key={key}
                        className="flex justify-between gap-3 border-b border-slate-100 py-1 text-sm">
                        <span>{label}</span>
                        <strong>
                          {fmt(values[key],5)}
                          {key==="ph"?"":" мг/л"}
                        </strong>
                      </div>
                    ))}

                </div>
              );
            })}
          </details>
        )}

      </div>
    );
  }

  return (
    <div className="space-y-4">

      <section className={section}>
        <h3 className={heading}>
          Подземни води около имота
        </h3>

        <div className={grid}>

          <WaterSummaryCard
            label="Подземни водни тела"
            value={String(bodies.length)}/>

          <WaterSummaryCard
            label={`Водовземни съоръжения до ${radius} км`}
            value={countText}/>

          {finite(nearest)&&(
            <WaterSummaryCard
              label="Най-близко съоръжение"
              value={distance(nearest)}/>
          )}

          {depth&&(
            <WaterSummaryCard
              label={dominant
                ?"Дълбочини в най-многобройната група"
                :"Дълбочини на съоръженията"}
              value={`${depth} м`}
              note={finite(depthCount)
                ?`По данни от ${depthCount} съоръжения`
                :undefined}/>
          )}

          {level&&(
            <WaterSummaryCard
              label="Статично водно ниво"
              value={`${level} м`}
              note={finite(levelCount)
                ?`По данни от ${levelCount} съоръжения`
                :undefined}/>
          )}

        </div>

        {dominant&&waterText(dominant.water_type)&&(
          <p className={text}>
            Преобладаваща група по брой съоръжения:
            {" "}{waterText(dominant.water_type)}
            {waterText(dominant.horizon)
              ?` · ${waterText(dominant.horizon)}`:""}
          </p>
        )}

      </section>

      {(flows.length>0||
        annual.length>0||
        resourceBodies.length>0)&&(

        <section className={section}>
          <h3 className={heading}>
            Водни количества и дебити
          </h3>

          <div className={grid}>

            {flows.length>0&&(
              <WaterSummaryCard
                label="Регистрирани средни дебити"
                value={`${waterRange(flows,3)} л/с`}
                note={`${waterRange(
                  flows.map(v=>v*3.6),2
                )} м³/час`}/>
            )}

            {annual.length>0&&(
              <WaterSummaryCard
                label="Разрешен годишен обем по съоръжения"
                value={`${waterRange(annual,1)} м³`}/>
            )}

          </div>

          {resourceBodies.map((b,i)=>(
            <div key={i}
              className="space-y-3 border-t border-slate-200 pt-3">

              <strong className="text-sm text-[#176b76]">
                {waterText(b.name)||waterText(b.code)}
              </strong>

              <div className={grid}>

                {finite(b.natural_resource_l_s)&&(
                  <WaterSummaryCard
                    label="Естествен ресурс"
                    value={`${fmt(b.natural_resource_l_s,3)} л/с`}/>
                )}

                {finite(b.available_resource_l_s)&&(
                  <WaterSummaryCard
                    label="Разполагаем ресурс"
                    value={`${fmt(b.available_resource_l_s,3)} л/с`}/>
                )}

                {finite(b.permitted_total_l_s)&&(
                  <WaterSummaryCard
                    label="Общо разрешено водовземане"
                    value={`${fmt(b.permitted_total_l_s,3)} л/с`}/>
                )}

                {finite(b.free_water_l_s)&&(
                  <WaterSummaryCard
                    label="Свободно количество по регистър"
                    value={`${fmt(b.free_water_l_s,3)} л/с`}/>
                )}

              </div>

              {finite(b.load_percent)&&(
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Натоварване на водното тяло</span>
                    <strong>{fmt(b.load_percent,1)}%</strong>
                  </div>

                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full"
                      style={{
                        width:`${Math.max(0,
                          Math.min(100,b.load_percent))}%`,
                        background:b.load_percent>=100
                          ?"#c96455":"#21858e"
                      }}/>
                  </div>
                </div>
              )}

            </div>
          ))}

          {resourceBodies.length>0&&(
            <p className="text-xs text-slate-500">
              Количествата се отнасят за цялото водно тяло.
            </p>
          )}

        </section>
      )}

      {chemicalBodies.length>0&&(
        <section className={section}>

          <h3 className={heading}>
            Химично състояние на подземните води
          </h3>

          {chemicalBodies.map((b,i)=>(
            <div key={i}
              className="flex flex-wrap justify-between gap-2 border-b border-slate-100 py-2 text-sm">

              <span>
                {waterText(b.name)||waterText(b.code)}
              </span>

              <strong className="text-[#176b76]">
                {waterText(b.chemical_status)}
                {Boolean(waterText(b.chemical_pollutants))&&(
                  <div className="mt-1 text-sm text-slate-700">
                    Проблемни показатели – {waterText(b.chemical_pollutants)}
                  </div>
                )}
              </strong>

            </div>
          ))}

        </section>
      )}

      <section className={section}>

        <h3 className={heading}>
          Минерални води и геотермален потенциал
        </h3>

        {minerals.length===0?(
          <p className={text}>
            В радиус от {radius} км няма намерени
            картографирани минерални източници.
          </p>
        ):(
          <>
            <div className={grid}>

              <WaterSummaryCard
                label={`Минерални източници до ${radius} км`}
                value={mineralCount}/>

              <WaterSummaryCard
                label="Най-близък източник"
                value={distance(waterMinDistance(minerals))}/>

            </div>

            {minerals.slice(0,2).map(mineralCard)}

            {minerals.length>2&&(
              <details>
                <summary className="cursor-pointer font-semibold text-[#176b76]">
                  Още {minerals.length-2} минерални източника
                </summary>

                <div className="mt-3 space-y-3">
                  {minerals.slice(2).map((m,i)=>
                    mineralCard(m,i+2)
                  )}
                </div>
              </details>
            )}
          </>
        )}

      </section>

      <section className="space-y-2 rounded-xl border border-[#b8dcd7] bg-[#e6f4f1] p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Заключение за имота
        </h3>

        {conclusions.map((sentence,i)=>(
          <p key={i} className={text}>{sentence}</p>
        ))}

      </section>

      <details className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <summary className="cursor-pointer font-semibold text-[#176b76]">
          Подробни данни, сондажи и геоложки профили
        </summary>

        <div className="mt-4">
          <GroundwaterTechnical data={data}/>
        </div>

      </details>

    </div>
  );
}

function SurfaceWater({data}:{data:Data}){
  const surface=rec(rec(data.surface_water_osm).surface_water);

  const [radius,setRadius]=useState("10");
  const [selected,setSelected]=useState("watercourses");

  const category=categories.find(c=>c.id===selected)??categories[0];
  const group=rec(surface[selected]);

  const countKey=radius==="1"
    ?"count_within_1km":"count_within_10km";

  const max=Math.max(1,...categories.map(c=>{
    const v=rec(surface[c.id])[countKey];
    return finite(v)?v:0;
  }));

  const records=rows(group.nearest_records).filter(row=>
    finite(row.distance_m)&&row.distance_m<=Number(radius)*1000
  );

  return (
    <div className="space-y-4">

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="text-lg font-bold text-[#176b76]">
          Повърхностни води около имота
        </h3>

        <div className="mt-3 flex gap-2">
          {["1","10"].map(r=>(
            <button key={r} onClick={()=>setRadius(r)}
              className={`rounded-lg px-4 py-2 text-sm ${
                radius===r?"bg-[#247d87] text-white":
                "border border-[#c9dce0] bg-[#f0f7f8] text-[#176b76]"
              }`}>
              До {r} км
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {categories.map(c=>{
            const item=rec(surface[c.id]);
            const count=item[countKey];

            return (
              <button key={c.id}
                onClick={()=>setSelected(c.id)}
                className={`w-full rounded-xl border p-3 text-left ${
                  selected===c.id
                    ?"border-[#21858e] bg-[#e6f3f3]"
                    :"border-[#dce8eb] bg-white"
                }`}>

                <div className="flex items-center gap-3">
                  <WaterIcon kind={c.id} color={c.color}/>

                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <strong className="text-sm text-[#176b76]">
                        {c.name}
                      </strong>
                      <strong>{fmt(count,0)}</strong>
                    </div>

                    <div className="mt-2 h-2 rounded-full bg-[#edf1f2]">
                      <div className="h-full rounded-full"
                        style={{
                          width:`${finite(count)?count/max*100:0}%`,
                          background:c.color
                        }}/>
                    </div>

                    <div className="mt-2 text-xs text-slate-500">
                      Най-близък запис: {distance(item.nearest_distance_m)}
                    </div>
                  </div>
                </div>

              </button>
            );
          })}
        </div>

      </div>

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <div className="flex items-center gap-3">
          <WaterIcon kind={category.id} color={category.color}/>
          <div>
            <h3 className="font-bold text-[#176b76]">
              {category.name}
            </h3>
            <p className="text-xs text-slate-500">
              Най-близки картографирани обекти до {radius} км
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2">

          {records.map((row,i)=>(
            <div key={i}
              className="rounded-lg border border-[#dce8eb] bg-[#f0f7f8] p-3">

              <div className="flex justify-between gap-3 text-sm">
                <strong className="text-[#176b76]">
                  {typeof row.name==="string"&&row.name
                    ?row.name
                    :waterNames[String(row.category)]??category.name}
                </strong>

                <strong>{distance(row.distance_m)}</strong>
              </div>

              {row.intermittent==="yes"&&(
                <div className="mt-1 text-xs text-slate-500">
                  Сезонно или периодично водно течение
                </div>
              )}

              {row.explicit_irrigation_tag===true&&(
                <div className="mt-1 text-xs text-[#176b76]">
                  Картографирано предназначение за напояване
                </div>
              )}

            </div>
          ))}

          {!records.length&&(
            <p className="text-sm text-slate-500">
              Няма намерени обекти в избрания радиус.
            </p>
          )}

        </div>

      </div>

      <p className="text-xs text-slate-500">
        © <a href="https://www.openstreetmap.org/copyright"
          target="_blank" rel="noreferrer"
          className="underline">OpenStreetMap contributors</a>
        {" · "}Картографски данни
      </p>

    </div>
  );
}


function agroRegionalWaterQuality(data:Data):string{
  const bodies=rows(rec(data.water_summary).groundwater_bodies)
    .filter(b=>!finite(b.overlap_percent)||b.overlap_percent>0);

  const states=bodies.map(
    b=>String(b.chemical_status??"").trim().toLowerCase()
  );

  const good=states.filter(v=>v==="добро").length;
  const bad=states.filter(v=>v==="лошо").length;

  if(!good&&!bad)return "Няма налична оценка";

  const labels:string[]=[];
  if(good)labels.push(`Добро – ${good}`);
  if(bad)labels.push(`Лошо – ${bad}`);
  if(good+bad<bodies.length){
    labels.push(`Без оценка – ${bodies.length-good-bad}`);
  }

  return labels.join(" · ");
}


function WaterResources({data}:{data:Data}){
  const [tab,setTab]=useState("groundwater");

  const regulatory=rec(data.regulatory_context);
  const availability=rec(data.availability);

  return (
    <div className="space-y-4">

      <div className="rounded-xl bg-[#e6f3f3] p-4">
        <h3 className="font-bold text-[#176b76]">
          Водни ресурси на избраната площ
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Metric name="Анализирана площ"
            value={finite(data.parcel_area_m2)
              ?data.parcel_area_m2/1000:null}
            unit="дка"/>

          <Metric name="Потвърден обем за имота"
            value={finite(availability.groundwater_supply_m3)
              ?`${fmt(availability.groundwater_supply_m3)} м³`
              :"Няма данни за потвърден обем"}/>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[
          ["groundwater","Подземни води"],
          ["surface","Повърхностни води"]
        ].map(([v,label])=>(
          <button key={v}
            onClick={()=>setTab(v)}
            className={`rounded-xl border p-3 text-sm font-bold ${
              tab===v
                ?"border-[#247d87] bg-[#247d87] text-white"
                :"border-[#c9dce0] bg-white text-[#176b76]"
            }`}>
            {label}
          </button>
        ))}
      </div>

      {tab==="groundwater"
        ?<Groundwater data={data}/>
        :<SurfaceWater data={data}/>}

      <div className="rounded-xl border border-[#c9dce0] bg-white p-4">

        <h3 className="font-bold text-[#176b76]">
          Водоползване и ограничения
        </h3>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Metric name="Санитарно-охранителни зони"
            value={regulatory.sanitary_zone_matches}/>
          <Metric name="Покритие на регистъра на зоните"
            value={regulatory.sanitary_zone_coverage==="PARTIAL"
              ?"Частично":"—"}/>
          <Metric name="Право на водовземане"
            value="Непотвърдено"/>
          <Metric name="Химично състояние на подземните водни тела" value={agroRegionalWaterQuality(data)}/>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Отчетените ресурси и разрешени количества не са
          потвърден воден запас за конкретния имот.
        </p>

      </div>

    </div>
  );
}

export default function AgroWaterPanel({cadnum}:{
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
          {loading?"Анализ на водните ресурси...":"Направи анализ"}
        </button>
      )}

      {loading&&(
        <div className="h-2 animate-pulse rounded-full bg-[#98cbd0]"/>
      )}

      {!cadnum&&(
        <p className="text-sm text-slate-500">
          Изберете кадастрален имот.
        </p>
      )}

      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}

      {data&&<WaterResources data={data}/>}

    </div>
  );
}