"use client";

import {createContext,useContext} from "react";

export type Plan={
 crop:string;
 stage:string;
 water:number|null;
 start:string;
 end:string;
 cycle:string;
 cropId?:string;
 environment?:string;
 fraction?:number;
 efficiency?:number;
 method?:string;
 interval?:number;
 restore?:boolean;
 area?:number;
 greenhouseEt?:number;
 updated?:string;
};

export const PlanContext=
 createContext<null|((p:Plan)=>void)>(null);

export function SavePlan62({
 crop,dates,total,cycle,stage,cropId,
 environment,fraction,efficiency,area,
 interval,restore,greenhouseEt
}:{
 crop:unknown;
 dates:unknown;
 total:unknown;
 cycle:unknown;
 stage:string;
 cropId:string;
 environment:string;
 fraction:number;
 efficiency:number;
 area:number;
 interval:number;
 restore:boolean;
 greenhouseEt:number;
}){
 const save=useContext(PlanContext);

 if(!save||typeof crop!=="string"||!crop.trim())
  return null;

 const method=
  efficiency===60?"Повърхностно напояване":
  efficiency===75?"Дъждуване":
  efficiency===85?"Стандартен модел":
  efficiency===90?"Капково напояване":
  efficiency===100?"Теоретично без загуби":
  "Друг режим";

 if(!Array.isArray(dates)||
    dates.length!==14||
    !dates.every((d,i)=>
      typeof d==="string"&&
      Number.isFinite(Date.parse(d))&&
      Date.parse(d)===Date.parse(dates[0])+86400000*i
    )||
    typeof total!=="number"||
    !Number.isFinite(total)||total<0||
    !Number.isFinite(area)||area<=0||
    !Number.isFinite(fraction)||
    !stage.trim()||!cropId.trim()){
  return <p className="text-sm text-amber-800">
   За запазване е необходим пълен разчет за 14 дни.
  </p>;
 }

 return (
  <section className="my-4 space-y-3 rounded-xl border border-[#98cbd0] bg-white p-4 text-sm">
   <h3 className="font-bold text-[#176b76]">
    План за моето стопанство
   </h3>

   <p>Култура · <strong>{crop}</strong></p>
   <p>Фаза · <strong>{stage}</strong></p>

   <p>
    Отглеждане · {environment==="greenhouse"
     ?"В оранжерия":"На открито"}
   </p>

   <p>
    Начален воден запас · {Math.round(fraction*100)}%
   </p>

   <p>{method} · {efficiency}% ефективност</p>

   <p>
    Вода за изпомпване · <strong>
    {total.toLocaleString("bg-BG",{
      maximumFractionDigits:1
    })} м³
    </strong>
   </p>

   <button
    type="button"
    className="w-full rounded-lg bg-[#176b76] px-4 py-3 font-semibold text-white"
    onClick={()=>save({
     crop,
     stage,
     cropId,
     environment,
     fraction,
     efficiency,
     method,
     area,
     interval,
     restore,
     greenhouseEt,
     water:total,
     start:dates[0],
     end:dates[13],
     cycle:typeof cycle==="string"?cycle:""
    })}>
    Запази плана в профила
   </button>

   <p className="text-xs text-slate-500">
    Новият запис заменя предишния план за този имот.
   </p>
  </section>
 );
}


// SONDI_PLAN_DEFAULTS_634
export const FarmDefaults634=
 createContext<Plan|null|undefined>(undefined);
