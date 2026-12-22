"use client";

import {useEffect,useSyncExternalStore} from "react";

type CropSummary={
  cadnum:string;
  crop:string;
  start:string;
  end:string;
  cycle:string;
  total:number;
  refill:number;
  stress:number;
  days:number;
  greenhouse:boolean;
};

let current:CropSummary|null=null;

const listeners=new Set<()=>void>();

function subscribe(listener:()=>void){
  listeners.add(listener);
  return ()=>{listeners.delete(listener);};
}

function publish(value:CropSummary|null){
  if(JSON.stringify(current)===JSON.stringify(value))return;
  current=value;
  listeners.forEach(listener=>listener());
}

function snapshot(){
  return current;
}

function serverSnapshot(){
  return null;
}

function numberText(value:number){
  return value.toLocaleString("bg-BG",{
    maximumFractionDigits:1
  });
}

function daysText(value:number){
  return `${value} ${value===1?"ден":"дни"}`;
}

export function AgroCropPublisher493({
  cadnum,crop,start,end,cycle,total,refill,
  stress,days,greenhouse
}:{
  cadnum:string;
  crop:string;
  start:string;
  end:string;
  cycle:string;
  total:unknown;
  refill:unknown;
  stress:unknown;
  days:unknown;
  greenhouse:boolean;
}){
  useEffect(()=>{
    if(
      !cadnum||!crop||!start||!end||
      typeof total!=="number"||!Number.isFinite(total)||total<0||
      typeof refill!=="number"||!Number.isFinite(refill)||refill<0||
      typeof stress!=="number"||!Number.isInteger(stress)||stress<0||
      typeof days!=="number"||!Number.isInteger(days)||days<0
    ){
      publish(null);
      return;
    }

    publish({
      cadnum,crop,start,end,cycle,total,refill,
      stress,days,greenhouse
    });
  },[
    cadnum,crop,start,end,cycle,total,refill,
    stress,days,greenhouse
  ]);

  return null;
}

export function AgroCropSummary493({
  cadnum,start,end,cycle
}:{
  cadnum:string;
  start:string;
  end:string;
  cycle:string;
}){
  const value=useSyncExternalStore(
    subscribe,snapshot,serverSnapshot
  );

  if(
    !value||
    value.cadnum!==cadnum||
    value.start!==start||
    value.end!==end||
    (value.cycle&&cycle&&
      Date.parse(value.cycle)!==Date.parse(cycle))
  )return null;

  const regular=Math.max(0,value.total-value.refill);

  return (
    <section className="rounded-2xl border border-[#b9dcd8] bg-[#eaf6f5] p-4">
      <h3 className="text-lg font-bold text-[#176b76]">
        Последен изчислен план за {value.crop}
      </h3>

      <p className="mt-1 text-sm text-slate-600">
        {value.greenhouse?"Оранжерийно отглеждане":"На открито"}
      </p>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          ["Общо вода за изпомпване",numberText(value.total)+" м³"],
          ["За първоначално овлажняване",numberText(value.refill)+" м³"],
          ["Останало количество за поливане",numberText(regular)+" м³"],
          ["Дни с поливане",daysText(value.days)]
        ].map(([label,text])=>(
          <div key={label} className="rounded-xl bg-white p-3">
            <div className="text-xs text-slate-600">{label}</div>
            <div className="mt-1 text-xl font-bold text-[#176b76]">
              {text}
            </div>
          </div>
        ))}
      </div>

      <div className={
        value.stress>0
          ?"mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"
          :"mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"
      }>
        {value.stress>0?(
          <>
            <strong>Възможен недостиг на вода през {daysText(value.stress)}.</strong>
            <p className="mt-1">
              Проверете почвената влага и преценете дали
              избраният режим на поливане е подходящ.
            </p>
          </>
        ):(
          <strong>
            При избрания сценарий моделът не отчита
            дни с воден стрес.
          </strong>
        )}
      </div>

      <p className="mt-3 text-xs leading-5 text-slate-600">
        Обобщението използва последния изчислен план от
        „Напояване“ за този имот и период.
        Началната влажност е зададена по сценарий.
        Общите водни предупреждения по-долу разглеждат
        отделни примерни коренови дълбочини.
      </p>
    </section>
  );
}