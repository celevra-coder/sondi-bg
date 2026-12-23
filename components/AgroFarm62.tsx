"use client";
import { agroReference, agroReferenceLabel } from "@/lib/agro/parcel-reference";

import {useEffect,useRef,useState} from "react";
import AgroIrrigationPanel from "./AgroIrrigationPanel";
import AgroAlertsPanel from "./AgroAlertsPanel";
import AgroSummary56 from "./AgroSummary56";
import {PlanContext,FarmDefaults634,type Plan} from "./FarmPlan62";
type Field={id:string,name:string,cadnum:string|null,feature_id:number|null,geometry_source:string,area_m2:number};
type Signal={count:number,start:string,end:string,cycle:string};
const fmt=(x:number)=>x.toLocaleString("bg-BG",{maximumFractionDigits:2});
const date=(v:string)=>v.split("-").reverse().join(".");
const cad=(f:Field)=>agroReference(f);
const key=(f:Field)=>f.geometry_source==="CADASTRE"&&f.cadnum?"c"+f.cadnum:f.feature_id?"f"+f.feature_id:"i"+f.id;
const btn="rounded-lg border border-[#98cbd0] bg-white px-3 py-2 text-sm text-[#176b76] disabled:opacity-50";
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Sofia"});






export default function AgroFarm62<T extends Field>({select}:{select:(f:T)=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const writing=useRef(false);
 const [saving,setSaving]=useState(false);
 const [open,setOpen]=useState(false),[fields,list]=useState<T[]>([]),[owner,identify]=useState("");
 const [msg,say]=useState(""),[query,search]=useState(""),[active,choose]=useState<T|null>(null),[tab,show]=useState(9);
 const [plans,setPlans]=useState<Record<string,Plan>>({}),[signals,setSignals]=useState<Record<string,Signal|null>>({});
 const [busy,work]=useState(false),[now,update]=useState(today);
 const scan=useRef<AbortController|null>(null);
 const [crop,setCrop]=useState(""),[stage,setStage]=useState("");
 function close(){if(writing.current)return;scan.current?.abort();ref.current?.close();setOpen(false);choose(null);list([]);identify("");setPlans({});setSignals({});search("");work(false);say("")}
 useEffect(()=>{
 if(!open)return;
 const ctrl=new AbortController();
 const timer=setInterval(()=>update(today()),60000);
 async function load(){
 let page=0,who="";
 const items:T[]=[],seen=new Set<string>();
 const loaded:Record<string,Plan>={};
 do{
 const r=await fetch("/api/agro/saved?plans=1&page="+page++,{cache:"no-store",signal:ctrl.signal});
 if(!r.ok)throw Error();
 const obj=await r.json();
 if(!obj.farmOwner||typeof obj.farmOwner!=="string"||(who&&who!==obj.farmOwner)||!Array.isArray(obj.items)||typeof obj.hasMore!=="boolean")throw Error();
 who=obj.farmOwner;
 for(const f of obj.items){
 if(!f.id||seen.has(f.id)||!Number.isFinite(f.area_m2)||f.area_m2<=0)throw Error();
 seen.add(f.id);items.push(f);
 const stored=obj.farmPlans?.[f.id];
 if(stored)loaded[f.id]=stored;
 }
 if(!obj.hasMore)break;
 if(!obj.items.length)throw Error();
 }while(!ctrl.signal.aborted);
 if(ctrl.signal.aborted)return;


 setPlans(loaded);list(items);identify(who);update(today());
 }
 void load().catch(()=>{if(!ctrl.signal.aborted)say("Не успяхме да заредим целия списък. Проверете входа в профила и отворете отново.")});
 return ()=>{clearInterval(timer);ctrl.abort();scan.current?.abort()};
 },[open]);
 const unique=[...new Map(fields.map(f=>[key(f),f])).values()];
 const cadastral=unique.filter(cad);
 const groups=new Map<string,{sum:number,n:number}>();
 let planned=0;
 for(const f of cadastral){
 const p=plans[f.id];
 if(!p||p.water===null||p.start!==now||!p.cycle)continue;
 const id=date(p.start)+" – "+date(p.end)+" · "+p.cycle;
 const g=groups.get(id)??{n:0,sum:0};g.sum+=p.water;g.n++;groups.set(id,g);planned++;
 }
 function visit(f:T,n:number){choose(f);show(n);setCrop(plans[f.id]?.crop??"");setStage(plans[f.id]?.stage??"");ref.current?.scrollTo(0,0)}
 async function remember(f:T,p:Plan|null){
 if(writing.current||!owner)return;

 writing.current=true;
 setSaving(true);
 say("Записване в профила…");

 try{
  const response=await fetch("/api/agro/saved",{
   method:"PUT",
   headers:{"Content-Type":"application/json"},
   cache:"no-store",
   body:JSON.stringify({
    id:f.id,
    owner,
    plan:p
   })
  });

  const result=await response.json();

  if(!response.ok||
     result.status!==(p?"SAVED":"REMOVED")){
   throw Error(
    (result.error??"SAVE_FAILED")+" "+
    (result.code??"")
   );
  }

  setPlans(previous=>{
   const next={...previous};

   if(p){
    next[f.id]={...p,updated:result.updated};
   }else{
    delete next[f.id];
   }

   return next;
  });

  choose(null);

  say(p
    ?"Планът е запазен успешно в профила."
    :"Планът е премахнат.");

  ref.current?.scrollTo(0,0);

 }catch(e){
  say("Неуспешен запис. "+
   (e instanceof Error?e.message:"Опитайте отново."));

  ref.current?.scrollTo(0,0);
 }finally{
  writing.current=false;
  setSaving(false);
 }
 }




 async function check(){
 if(busy)return;
 const ctrl=new AbortController();scan.current=ctrl;work(true);setSignals({});say("");
 try{
 for(const f of cadastral){
 if(ctrl.signal.aborted)break;
 const c=cad(f);
 let result:Signal|null=null;
 try{
 const r=await fetch("/api/agro/analysis?section=operational&cadnum="+encodeURIComponent(c),{signal:ctrl.signal,cache:"no-store"});
 const a=await r.json(),d=a.data;
 if(!r.ok||a.cadnum!==c||a.section!=="operational"||a.status!=="ANALYSIS_READY"||d.freshness!=="FRESH"||d.forecast_start!==today())throw Error();
 const report=[d,...Object.values(d)].find((o:any)=>o?.cadnum===c&&Array.isArray(o.alerts)&&o.alerts.length===o.alert_count);
 if(report&&typeof d.cycle==="string"&&typeof d.forecast_end==="string")result={count:report.alerts.length,start:d.forecast_start,end:d.forecast_end,cycle:d.cycle};
 }catch{}
 if(!ctrl.signal.aborted)setSignals(old=>({...old,[c]:result}));
 }
 }finally{if(scan.current===ctrl)work(false)}
 }
 const valid=Object.values(signals).filter((s):s is Signal=>!!s&&s.start===now);
 return <><button type="button" className="my-3 w-full rounded-lg bg-[#176b76] p-3 font-semibold text-white" onClick={()=>{ref.current?.showModal();setOpen(true)}}>Моето стопанство</button>
 <dialog ref={ref} aria-label="Моето стопанство" onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>e.stopPropagation()} className="m-auto max-h-[88dvh] w-[96vw] max-w-5xl overflow-y-auto rounded-2xl bg-white text-slate-700 backdrop:bg-slate-900/40">
 <header className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-[#eef8fa] p-4"><h2 className="text-lg font-bold text-[#176b76]">{active?.name??"Моето стопанство"}</h2><button type="button" className={btn} onClick={close}>Затвори</button></header>
 <div className="space-y-4 p-4 text-sm">
 {msg&&(
 <p role="status" className="rounded-lg bg-[#edf8f5] p-3 font-semibold text-[#176b76]">
 {msg}
 </p>
 )}
 {saving&&(
 <p className="text-sm text-[#176b76]">
 Изчакайте записването…
 </p>
 )}
 {!owner&&!msg&&<p>Зареждаме запазените имоти…</p>}
 {active?<><button type="button" className={btn} onClick={()=>choose(null)}>← Всички имоти</button>
 {cad(active)?<><div className="flex flex-wrap gap-2">{["Обобщение","Напояване","Предупреждения"].map((t,i)=><button type="button" key={t} className={btn} disabled={tab===[9,6,8][i]} onClick={()=>show([9,6,8][i])}>{t}</button>)}</div>
 {tab===6?<PlanContext.Provider value={p=>remember(active,p)}><p>Настройте културата и режима. Запазете избрания разчет при резултатите.</p><FarmDefaults634.Provider value={plans[active.id]??null}><AgroIrrigationPanel key={active.id} cadnum={cad(active)}/></FarmDefaults634.Provider></PlanContext.Provider>:tab===8?<AgroAlertsPanel key={active.id} cadnum={cad(active)}/>:<AgroSummary56 cadnum={cad(active)} go={n=>{if(n===6||n===8)show(n);else{select(active);close()}}}/>}</>:<>
 <p>За ръчно очертана площ можете да запишете култура и фаза. Автоматичната прогноза за такива площи предстои.</p>
 <label className="block">Култура <input className={btn} maxLength={70} value={crop} onChange={e=>setCrop(e.target.value)}/></label>
 <label className="block">Фаза <input className={btn} maxLength={70} value={stage} onChange={e=>setStage(e.target.value)}/></label>
 <button className={btn} type="button" disabled={!crop.trim()||!stage.trim()} onClick={()=>remember(active,{crop,stage,water:null,start:"",end:"",cycle:""})}>Запази</button></>}</>:owner&&<>
 <div className="grid gap-3 sm:grid-cols-3">{[["Отделни площи",unique.length],["Сбор на площите",fmt(unique.reduce((a,f)=>a+f.area_m2,0)/1000)+" дка"],["Със сигнали",valid.length?valid.filter(s=>s.count>0).length+" от "+valid.length:"Без проверка"]].map(([k,v])=><div key={k} className="rounded-xl bg-[#e6f4f2] p-4">{k}<strong className="block text-xl text-[#176b76]">{v}</strong></div>)}</div>
 <p className="text-xs">Повторен номер или идентификатор се брои веднъж. Очертаните площи се сумират поотделно. Припокриванията не са извадени.</p>
 <section className="rounded-xl border p-3"><strong>Планирана вода за изпомпване · {planned} от {cadastral.length} имота и земеделски площи</strong>
 {[...groups].map(([id,g])=><p key={id}>{id} · {g.n} бр. · <strong>{fmt(g.sum)} м³</strong></p>)}
 <p className="mt-2 text-xs text-slate-600">
 Плановете се съхраняват в личния ви профил.
 Сумират се само записаните разчети за текущия
 14-дневен период, разделени по моделни цикли.
 При нова прогноза направете ново изчисление.
 </p></section>
 <div className="flex flex-wrap gap-2"><input className={btn} aria-label="Търсене" placeholder="Име, номер или култура" value={query} onChange={e=>search(e.target.value)}/>
 <button className={btn} type="button" disabled={!cadastral.length} onClick={()=>busy?scan.current?.abort():void check()}>{busy?"Спри проверката":"Провери предупрежденията"}</button></div>
 <p role="status">Актуални справки · {valid.length} от {cadastral.length}. Броят включва условните водни сценарии.</p>
 {!fields.length&&<p>Запазете първия си имот от картата.</p>}
 {fields.filter(f=>[f.name,cad(f),plans[f.id]?.crop].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map(f=>{
 const c=cad(f),p=plans[f.id],s=signals[c];
 return <article className="space-y-2 rounded-xl border border-[#c9dce0] p-4" key={f.id}>
 <strong className="text-base text-[#176b76]">{f.name} · {fmt(f.area_m2/1000)} дка</strong>
 <p>{agroReferenceLabel(c)||"Ръчно очертана площ"} {p?" · "+p.crop+" · "+p.stage:" · Няма записана култура"}</p>
 {p&&p.water!==null&&(
 <div className="mt-3 space-y-2 rounded-xl bg-[#edf8f5] p-4">

 <h4 className="font-semibold text-[#176b76]">
 Запазен поливен план
 </h4>

 <div className="grid gap-2 sm:grid-cols-2">

 <p>
 Отглеждане · {p.environment==="greenhouse"
   ?"В оранжерия":"На открито"}
 </p>

 <p>
 Начален воден запас · {
 typeof p.fraction==="number"
 ?fmt(p.fraction*100)+"%":"—"}
 </p>

 <p>{p.method??"Методът не е посочен"}</p>

 <p>
 Ефективност · {
 typeof p.efficiency==="number"
 ?fmt(p.efficiency)+"%":"—"}
 </p>

 <p>
 Напоявана площ · {
 typeof p.area==="number"
 ?fmt(p.area/1000)+" дка":"—"}
 </p>

 <p>
 Интервал · {
 p.interval===0?"Според потребността":
 p.interval===1?"Всеки ден":
 "На всеки "+p.interval+" дни"}
 </p>

 </div>

 <p className="text-lg font-bold text-[#176b76]">
 {fmt(p.water)} м³
 </p>

 <p>{date(p.start)} – {date(p.end)}</p>

 {p.start!==now&&(
 <p className="rounded-lg bg-amber-50 p-2 text-amber-800">
 Разчетът е от предходен период.
 Обновете го с актуалната прогноза.
 </p>
 )}

 {p.updated&&(
 <p className="text-xs text-slate-500">
 Последен запис · {
 new Date(p.updated).toLocaleString("bg-BG")
 }
 </p>
 )}

 </div>
 )}
 {c&&<p>{s&&s.start===now?"Сигнали · "+s.count+" · "+date(s.start)+" – "+date(s.end)+" · "+s.cycle:s===undefined?"Предупрежденията не са проверени.":"Няма актуална справка."}</p>}
 <div className="flex flex-wrap gap-2"><button type="button" className={btn} onClick={()=>{select(f);close()}}>На картата</button>
 <button type="button" className={btn} onClick={()=>visit(f,9)}>{c?"Обобщение":"Култура и фаза"}</button>
 {c&&<><button type="button" className={btn} onClick={()=>visit(f,6)}>Напояване</button><button type="button" className={btn} onClick={()=>visit(f,8)}>Предупреждения</button></>}
 {p&&(
 <button type="button" className={btn}
 disabled={saving}
 onClick={()=>{
 if(confirm("Да премахнем ли запазения план за този имот?"))
 void remember(f,null)
 }}>
 Изчисти плана
 </button>
 )}
 </div></article>})}
 </>}</div></dialog></>
}
