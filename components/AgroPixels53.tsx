"use client";
import {useState,useId} from "react";
type Cell=[string,number,number|null];
type Layer={cells:Cell[],res:number,mean:number,coverage:number,lo:number,hi:number,sectors:number[]};
type MapData={north:number,rgb:[string,string][],scenes:string[],joint:null|{area:number,common:number,d:string,sectors:number[]},layers:Record<string,Layer>,width:number,height:number,total:number,outline:string};
const fmt=(n:number,d=3)=>n.toLocaleString("bg-BG",{maximumFractionDigits:d});
export default function AgroPixels53({cad,date,id,mean}:{cad:string,date:string,id:string,mean:number|null}){
  const [data,setData]=useState<MapData|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [selection,choose]=useState({id,i:-1});
  const pick=selection.id===id?selection.i:-1;
  const setPick=(i:number)=>choose({id,i});
  const [opacity,fade]=useState(75),[fixed,setFixed]=useState(false),[mark,highlight]=useState(false);
  const pattern="h"+useId().replace(/[^a-zA-Z0-9]/g,"");
  async function load(){
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/agro/pixels53?"+new URLSearchParams({id:cad,date}),{headers:{"x-sondi-map":"53"},cache:"no-store"});
      const result=await response.json();
      if(!response.ok||result.cad!==cad||result.date!==date)throw Error(result.error||"DATA");
      setData(result);
    }catch(e){setError(e instanceof Error?e.message:"API")}
    finally{setBusy(false)}
  }
  if(!date||!cad||mean===null)return null;
  const l=data?.layers[id];
  const title="Карта на имота · "+id+" · "+date.split("-").reverse().join(".");
  if(!data)return <section className="rounded-xl border border-[#c9dce0] p-4">
    <button type="button" className="rounded-lg bg-[#247d87] px-4 py-3 font-semibold text-white" disabled={busy} onClick={load}>
      {busy?"Проверка на пикселите…":title}
    </button>
    <p className="mt-2 text-xs text-slate-600" role="status">{error?
      "Картата е недостъпна. Код "+error:"При първо отваряне се проверяват метаданните на Sentinel-2."}</p>
  </section>;
  if(!l||Math.abs(l.mean-mean)>0.00001)return <p>Липсва съвпадаща карта за този показател.</p>;
  const [subject,palette,limits]=styles[id];
  const colors=[...palette,"#cbd5e1"];
  const [a,b]=fixed?limits:[l.lo,l.hi];
  const x=a+(b-a)/3,y=b-(b-a)/3;
  const zone=(v:number|null)=>v===null?5:v<a?0:v>b?4:a===b?2:v<x?1:v<y?2:3;
  const areas=[0,0,0,0,0,0];
  for(const [,w,v] of l.cells)areas[zone(v)]+=w;
  const labels=["< "+fmt(a,5),fmt(a,5)+" – "+fmt(x,5),a===b?"= "+fmt(a,5):fmt(x,5)+" – "+fmt(y,5),fmt(y,5)+" – "+fmt(b,5),"> "+fmt(b,5),"Без данни"];
  const dim=Math.max(data.width,data.height), pad=dim*.04;
  const cell=l.cells[pick],joint=data.joint;
  const desc=(c:Cell)=>(c[2]===null?"Без данни":id+" "+fmt(c[2],4))+" · "+fmt(c[1],1)+" м² в имота";
  const alpha=data.rgb.length?opacity:100;
  const pct=(w:number)=>fmt(100*w/data.total,1)+"%";
  const low=l.sectors.reduce((a,b)=>a+b,0);
  return <section className="space-y-3 rounded-2xl border border-[#c9dce0] bg-white p-4">
    <h3 className="font-bold text-[#176b76]">{title}</h3>
    <p className="text-sm">{subject} · Средно {fmt(l.mean,4)} · Пиксел {l.res} м · Валидна площ {fmt(100*l.coverage,1)}%</p>
    <div className="flex flex-wrap gap-2 text-sm">{["Разлики в имота","Фиксирана скала"].map((t,i)=>
      <button type="button" key={t} aria-pressed={fixed===!!i} onClick={()=>setFixed(!!i)} className={"rounded-lg border px-3 py-2 "+(fixed===!!i?"bg-[#176b76] text-white":"bg-white")}>{t}</button>)}</div>
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <div className="relative">
        <svg className="w-full rounded-xl bg-slate-50" style={{height:310}} aria-label={title} viewBox={[-pad,-pad,data.width+2*pad,data.height+2*pad].join(" ")}>
          <defs><pattern id={pattern} patternUnits="userSpaceOnUse" width={dim/45} height={dim/45} patternTransform="rotate(45)"><path d={"M0 0 V"+dim/45} stroke="#db1475" strokeWidth={dim/65}/></pattern></defs>
          <path d={data.outline} fill="#cbd5e1" fillRule="evenodd"/>
          {data.rgb.map(([d,c],i)=><path key={"r"+i} d={d} fill={c} fillRule="evenodd"/>)}
          <g opacity={alpha/100}>
          {l.cells.map((c,i)=><path key={i} d={c[0]} fillRule="evenodd" fill={colors[zone(c[2])]} stroke="white" strokeWidth={dim/1700}
            onPointerEnter={()=>setPick(i)} onClick={()=>setPick(i)}><title>{desc(c)}</title></path>)}
          </g>
          {mark&&joint&&<path d={joint.d} fill={"url(#"+pattern+")"} fillRule="evenodd" stroke="#95144e" strokeWidth={dim/300} pointerEvents="none"/>}
          <path d={data.outline} fill="none" stroke="#173a43" strokeWidth={dim/260} pointerEvents="none"/>
          {cell&&alpha>0&&<path d={cell[0]} fill="none" stroke="#141628" strokeWidth={dim/170} pointerEvents="none"/>}
        </svg>
        <div className="pointer-events-none absolute right-1 top-1 rounded bg-white/90 p-1 text-center text-xs font-bold" title="Север">С<div style={{transform:"rotate("+data.north+"deg)",fontSize:21}}>↑</div></div>
        </div>
        <p className="my-2 text-sm">{cell?desc(cell):"Посочете или докоснете пиксел."}</p>
        {data.rgb.length?<label className="block rounded-xl bg-slate-50 p-3 text-sm">
          Видимост на слоя {id} · {alpha}%
          <input className="block w-full accent-[#176b76]" type="range" min="0" max="100" step="5" value={alpha} onChange={e=>fade(Number(e.target.value))}/>
          <span className="flex justify-between"><span>Снимка RGB</span><span>{id}</span></span>
          <span className="mt-2 block text-xs">Фон от същото наблюдение на Sentinel-2 · 10 м. Контрастът е усилен. Сивото обозначава липсващи данни.</span>
        </label>:<p>Няма валидни RGB пиксели.</p>}
      </div>
      <div className="space-y-2 text-sm">
        <h4 className="font-semibold">{subject} · {fixed?"фиксирани граници":"спрямо имота"}</h4>
        {areas.map((w,i)=>w>0&&<div key={i} className="flex flex-wrap justify-between gap-1 border-b border-slate-200 py-2">
          <span><span style={{background:colors[i]}} className="mr-2 inline-block h-3 w-3 rounded-sm"/>{["Най-ниски","Ниски","Средни","Високи","Най-високи","Без данни"][i]}<small className="block">{i<5?labels[i]:""}</small></span>
          <strong>{fmt(w/1000)} дка · {pct(w)}</strong>
        </div>)}
        <p className="text-xs leading-5 text-slate-600">{fixed?"Границите за този индекс са еднакви за всички дати и имоти. Те служат за визуално сравнение.":"Цветовете се определят от P10 и P90 и три равни интервала между тях. Дори малки разлики могат да изглеждат големи."} Процентите са от целия имот. Цветът сам по себе си не доказва проблем с културата.</p>
      </div>
    </div>
    <div className="space-y-2 rounded-xl bg-[#edf8f5] p-3 text-sm">
      <h4 className="font-bold text-[#176b76]">Къде да огледате имота</h4>
      <p>{low>.01?id+" е под местния праг P10 ("+fmt(l.lo,5)+") върху "+fmt(low,1)+" м². "+where(l.sectors):"Няма отделена площ под P10 за "+id+"."}</p>
      {joint&&joint.common>.01?<><p>Зеленина (NDVI) и влага в растителността (NDMI) · общо валидно покритие {pct(joint.common)}. Сравняваме 10 и 20 м пиксели по действителното им застъпване.</p>
      {joint.area>.01?<><p>Огледайте първо {fmt(joint.area,1)} м² ({pct(joint.area)}), където и двата индекса са под своите P10 за тази дата. {where(joint.sectors)}</p>
      <label className="block font-semibold"><input type="checkbox" checked={mark} onChange={e=>highlight(e.target.checked)}/> Покажи съвпадението с розов щрих</label></>:<p>В общата валидна площ няма съвпадение под двата прага P10.</p>}</>:<p>Липсва обща валидна площ за сравнение на NDVI и NDMI.</p>}
      <p className="text-xs">Огледът винаги използва относителните прагове. Проверете гъстотата на посева, оголената почва и влагата на място. От тези индекси не може да се определи нужда от поливане.</p>
    </div>
    <details className="text-xs"><summary>Източник и сцени</summary>{data.scenes.map(s=><p className="break-all" key={s}>{s}</p>)}</details>
  </section>
}
function where(parts:number[]){
  const max=Math.max(...parts),i=parts.indexOf(max);
  if(parts.filter(v=>Math.abs(v-max)<.01).length>1)return "Площта е разпределена в няколко сектора без ясен водещ сектор.";
  return "Най-голям дял има "+["северозападният сектор","северният сектор","североизточният сектор","западният сектор","центърът","източният сектор","югозападният сектор","южният сектор","югоизточният сектор"][i]+" ("+fmt(max,1)+" м² по ориентировъчна мрежа 3 × 3).";
}
const green=["#98502c","#ecc675","#bedb88","#519e60","#105443"];
const styles:Record<string,[string,string[],number[]]>={
 NDVI:["Зеленина",green,[.2,.8]],
 SAVI:["Зеленина с корекция за почвата",green,[.1,.7]],
 EVI:["Усилен индекс на растителността",green,[.1,.7]],
 NDRE:["Индекс на червения ръб",["#97402a","#e9ac62","#efdf97","#71b891","#094857"],[.1,.55]],
 BSI:["Сигнал за оголена почва",["#125a59","#83b6a1","#efe4bc","#d59652","#803c20"],[-.3,.3]],
 NDMI:["Влага в растителността",["#a25326","#e1bd6e","#cce7dd","#5fa2c7","#144580"],[-.3,.3]],
 NDWI:["Спектрален сигнал за открита вода",["#855837","#d1c5a6","#bde9ef","#3699cb","#17386e"],[-.5,.1]]
};
