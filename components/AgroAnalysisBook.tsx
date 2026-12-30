"use client";
import { agroReferenceLabel, agroReference } from "@/lib/agro/parcel-reference";

import {PlanContext,type Plan} from "./FarmPlan62";
import AgroSummary56 from "./AgroSummary56";

import {useState,useEffect,useRef} from "react";
import {ChevronLeft,ChevronRight,X,BookOpen} from "lucide-react";
import AgroScientificPanels from "@/components/AgroScientificPanels";
import AgroClimatePanels from "@/components/AgroClimatePanels";
import AgroVegetationPanel from "@/components/AgroVegetationPanel";
import AgroWaterPanel from "@/components/AgroWaterPanel";
import AgroIrrigationPanel from "@/components/AgroIrrigationPanel";
import AgroForecastPanel from "@/components/AgroForecastPanel";
import AgroAlertsPanel from "@/components/AgroAlertsPanel";

const pages=[
  "Почви",
  "Релеф",
  "Исторически климат",
  "Сезонен климат",
  "Растителност",
  "Водни ресурси",
  "Напояване",
  "Прогнози",
  "Предупреждения",
  "Обобщение"
];


// SONDI_DIRECT_PLAN_633

function DirectIrrigation633({cadnum}:{cadnum:string}){
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState("");
 const [failed,setFailed]=useState(false);
 const locked=useRef(false);

 async function saveDirect(p:Plan){
  if(locked.current)return;

  locked.current=true;
  setSaving(true);
  setFailed(false);
  setMessage("Проверяваме запазените имоти…");

  try{
   if(!cadnum){
    throw Error("Изберете земеделска площ или кадастрален имот.");
   }

   let page=0;
   let owner="";
   const matches:{
    id:string;
    name:string;
    existing:boolean;
   }[]=[];

   const seen=new Set<string>();

   while(true){
    const response=await fetch(
     "/api/agro/saved?plans=1&page="+page,
     {cache:"no-store"}
    );

    if(response.status===401){
     throw Error("Влезте в профила си, за да запазите плана.");
    }

    if(!response.ok){
     throw Error("Списъкът с имоти временно е недостъпен.");
    }

    const data=await response.json();

    if(!Array.isArray(data.items)||
       typeof data.farmOwner!=="string"||
       !data.farmOwner||
       typeof data.hasMore!=="boolean"||
       (owner&&owner!==data.farmOwner)){
     throw Error("Профилът не може да бъде потвърден.");
    }

    owner=data.farmOwner;

    for(const item of data.items){
     if(!item.id||seen.has(item.id)){
      throw Error("Списъкът с имоти е променен. Опитайте отново.");
     }

     seen.add(item.id);

     if(agroReference(item)===cadnum){
      matches.push({
       id:item.id,
       name:item.name,
       existing:Boolean(data.farmPlans?.[item.id])
      });
     }
    }

    if(!data.hasMore)break;

    if(!data.items.length){
     throw Error("Непълен списък с имоти.");
    }

    page++;
   }

   if(!matches.length){
    throw Error(
     "Първо запазете имота от секция „Моите имоти“. След това натиснете отново бутона за запис на плана."
    );
   }

   if(matches.length>1){
    throw Error(
     "Имотът е запазен повече от веднъж. Изберете конкретния запис от „Моето стопанство“."
    );
   }

   const selected=matches[0];

   if(selected.existing){
    const accepted=window.confirm(
     "За „"+selected.name+
     "“ вече има запазен план. Да го заменим ли с новия?"
    );

    if(!accepted){
     setMessage("Предишният план е запазен.");
     return;
    }
   }

   setMessage("Записване в профила…");

   const response=await fetch("/api/agro/saved",{
    method:"PUT",
    headers:{"Content-Type":"application/json"},
    cache:"no-store",
    body:JSON.stringify({
     id:selected.id,
     owner,
     plan:p
    })
   });

   const result=await response.json();

   if(!response.ok||result.status!=="SAVED"){
    throw Error(
     "Записът не е потвърден. "+
     (result.error??"Опитайте отново.")
    );
   }

   setMessage(
    "Планът за „"+selected.name+
    "“ е запазен успешно в „Моето стопанство“."
   );

  }catch(e){
   setFailed(true);
   setMessage(
    e instanceof Error
     ?e.message
     :"Възникна грешка при записването."
   );
  }finally{
   locked.current=false;
   setSaving(false);
  }
 }

 return (
  <PlanContext.Provider value={saveDirect}>
   <div className="space-y-3">
    {message&&(
     <div
      role={failed?"alert":"status"}
      className={
       "sticky top-0 z-30 rounded-xl border p-3 text-sm font-semibold shadow-sm "+
       (failed
        ?"border-amber-300 bg-amber-50 text-amber-900"
        :"border-[#98cbd0] bg-[#e6f4f2] text-[#176b76]")
      }>
      {message}
      {!saving&&(
       <button
        type="button"
        aria-label="Скрий съобщението"
        className="ml-3 font-bold"
        onClick={()=>setMessage("")}>
        ×
       </button>
      )}
     </div>
    )}

    <AgroIrrigationPanel cadnum={cadnum}/>
   </div>
  </PlanContext.Provider>
 );
}


export default function AgroAnalysisBook({
  cadnum,selected,selectionKey,authorizeAnalysis,openRequest=0
}:{
  cadnum:string;
  selected:boolean;
  selectionKey:string;
  authorizeAnalysis?:()=>Promise<boolean>;
  openRequest?:number;
}) {
  const [opened,setOpened]=useState(false);
  const [checkingAuth,setCheckingAuth]=useState(false);
  const activeSelection=useRef(selectionKey);
  activeSelection.current=selectionKey;

  async function openAnalysis(){
    if(checkingAuth)return;

    const requestedSelection=selectionKey;
    setCheckingAuth(true);

    try{
      const allowed=authorizeAnalysis
        ? await authorizeAnalysis()
        : true;

      if(
        allowed &&
        activeSelection.current===requestedSelection
      ){
        setOpened(true);
      }
    }finally{
      setCheckingAuth(false);
    }
  }
  const [page,setPage]=useState(0);
  const body=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    setOpened(false);
    setPage(0);
  },[selectionKey]);

  useEffect(()=>{
    if(openRequest>0 && selected){
      void openAnalysis();
    }
  },[openRequest]);

  useEffect(()=>{
    body.current?.scrollTo({top:0});
  },[page]);

  useEffect(()=>{
    if(!opened)return;

    function keyboard(e:KeyboardEvent){
      const target=e.target as HTMLElement|null;
      if(target?.matches("input,textarea,select")||
         target?.isContentEditable)return;

      if(e.key==="Escape")setOpened(false);
      if(e.key==="ArrowLeft")setPage(p=>Math.max(0,p-1));
      if(e.key==="ArrowRight")setPage(p=>Math.min(pages.length-1,p+1));
    }

    window.addEventListener("keydown",keyboard);
    return ()=>window.removeEventListener("keydown",keyboard);
  },[opened]);

  return (
    <div data-sondi-agro-book="1" className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[65vh] min-h-[480px] lg:h-[80vh]">

      {!opened&&selected&&(
        <button
          data-sondi-agro-book-launch="1"
          onClick={()=>void openAnalysis()}
          disabled={checkingAuth}
          aria-busy={checkingAuth}
          className="pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-xl bg-[#247d87] px-5 py-3 font-semibold text-white shadow-xl"
        >
          <BookOpen size={20}/>
          Анализ на имота
        </button>
      )}

      {opened&&(
        <div className="absolute inset-2 flex items-center justify-center sm:inset-5">
          <section className="pointer-events-auto flex h-full w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-[#98cbd0] bg-white shadow-2xl">

            <header className="shrink-0 border-b border-[#c9dce0] bg-[#f0f7f8] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold tracking-widest text-[#21858e]">
                    SONDI AGRO
                  </div>
                  <div className="text-xs text-slate-500">
                    {agroReferenceLabel(cadnum)||"Избрана земеделска площ"}
                  </div>
                </div>

                {page!==9&&<button type="button" className="ml-auto mr-2 rounded-lg bg-[#176b76] px-3 py-2 text-xs font-bold text-white" onClick={()=>setPage(9)}>Обобщение</button>}
                <button aria-label="Затвори"
                  onClick={()=>setOpened(false)}
                  className="rounded-full p-2 text-[#176b76] hover:bg-[#dceced]">
                  <X size={22}/>
                </button>
              </div>

              <h2 className="mt-2 text-2xl font-bold text-[#176b76]">
                {pages[page]}
              </h2>
            </header>

            <div className="flex min-h-0 flex-1">

              <button
                aria-label="Предишна страница"
                disabled={page===0}
                onClick={()=>setPage(p=>p-1)}
                className="hidden w-11 shrink-0 items-center justify-center text-[#21858e] hover:bg-[#f0f7f8] disabled:opacity-20 sm:flex">
                <ChevronLeft size={32}/>
              </button>

              <div ref={body}
                className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5">

                <div key={page} className="agro-book-page">

                  {page===9?(
                    <AgroSummary56 key={cadnum} cadnum={cadnum} go={setPage}/>
                  ):page<2?(
                    <AgroScientificPanels
                      cadnum={cadnum}
                      activeSection={page===0?"soil":"terrain"}
                    />
                                    ):page===2||page===3?(
                    <AgroClimatePanels
                      key={`${cadnum}-${page}`}
                      cadnum={cadnum}
                      section={page===2?"historical_climate":"seasonal_climate"}
                    />
                  ):page===4?(
                    <AgroVegetationPanel key={cadnum} cadnum={cadnum}/>
                  ):page===5?(
                    <AgroWaterPanel key={cadnum} cadnum={cadnum}/>
                  ):page===6?(
                    <DirectIrrigation633 key={cadnum} cadnum={cadnum}/>
                  ):page===7?(
                    <AgroForecastPanel key={cadnum} cadnum={cadnum}/>
                  ):page===8?(
                    <AgroAlertsPanel key={cadnum} cadnum={cadnum}/>
                  ):(
                    <div className="rounded-xl bg-[#f0f7f8] p-8 text-center">
                      <h3 className="font-semibold text-[#176b76]">
                        {pages[page]}
                      </h3>
                      <p className="mt-3 text-sm text-slate-500">
                        Предстои свързване на анализа.
                      </p>
                    </div>
                  )}

                </div>
              </div>

              <button
                aria-label="Следваща страница"
                disabled={page===pages.length-1}
                onClick={()=>setPage(p=>p+1)}
                className="hidden w-11 shrink-0 items-center justify-center text-[#21858e] hover:bg-[#f0f7f8] disabled:opacity-20 sm:flex">
                <ChevronRight size={32}/>
              </button>

            </div>

            <footer className="shrink-0 border-t border-[#c9dce0] bg-[#f0f7f8] p-3">

              <div className="flex items-center justify-between gap-2">
                <button disabled={page===0}
                  onClick={()=>setPage(p=>p-1)}
                  className="flex items-center rounded-lg border border-[#98cbd0] bg-white px-2 py-2 text-sm text-[#176b76] disabled:opacity-30">
                  <ChevronLeft size={18}/> Назад
                </button>

                <select
                  aria-label="Аналитична страница"
                  value={page}
                  onChange={e=>setPage(Number(e.target.value))}
                  className="min-w-0 max-w-[45%] rounded-lg border border-[#98cbd0] bg-white p-2 text-xs text-[#176b76]">
                  {pages.map((name,i)=>(
                    <option key={name} value={i}>
                      {i+1}/{pages.length} · {name}
                    </option>
                  ))}
                </select>

                <button disabled={page===pages.length-1}
                  onClick={()=>setPage(p=>p+1)}
                  className="flex items-center rounded-lg bg-[#247d87] px-2 py-2 text-sm text-white disabled:opacity-30">
                  Напред <ChevronRight size={18}/>
                </button>
              </div>

              <div className="mt-3 flex justify-center gap-3">
                {pages.map((name,i)=>(
                  <button key={name} title={name}
                    aria-label={name}
                    onClick={()=>setPage(i)}
                    className={`h-3 rounded-full transition-all ${
                      page===i?"w-6 bg-[#21858e]":"w-3 bg-[#c9dce0]"
                    }`}
                  />
                ))}
              </div>

            </footer>
          </section>
        </div>
      )}

      <style>{`
        .agro-book-page{animation:agroBookIn .24s ease-out}
        @keyframes agroBookIn{
          from{opacity:0;transform:translateX(12px)}
          to{opacity:1;transform:translateX(0)}
        }
        @media(prefers-reduced-motion:reduce){
          .agro-book-page{animation:none}
        }
      `}</style>
    </div>
  );
}