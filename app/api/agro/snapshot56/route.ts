import { validAgroReference } from "@/lib/agro/parcel-reference";
import {
  agroBackendFetch,
  agroProductionEnabled,
  agroUserAuthorized,
} from "@/lib/sondi-agro-backend";
import {readFile} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const u=new URL(req.url),cadnum=u.searchParams.get("cadnum")??"";
 const reply=(status:number,data:unknown=null)=>Response.json({status:status===200?"ANALYSIS_READY":"UNAVAILABLE",cadnum,section:"snapshot",data},{status,headers:{"Cache-Control":"no-store"}});
 if((!agroProductionEnabled() &&
      (process.env.NODE_ENV!=="development" ||
       !["localhost","127.0.0.1"].includes(u.hostname))) ||req.headers.get("sec-fetch-site")!=="same-origin"||req.headers.get("x-sondi-summary")!=="56")return reply(403);
 if(!validAgroReference(cadnum))return reply(400);
 try{
 
 let history;

 if (agroProductionEnabled()) {
   if (!(await agroUserAuthorized())) {
     return reply(401);
   }

   const response = await agroBackendFetch(
     "snapshot",
     new URLSearchParams({cadnum})
   );

   if (!response.ok) {
     return reply(response.status === 404 ? 404 : 503);
   }

   history = await response.json();

   if (
     !history ||
     history.cadnum !== cadnum ||
     !history.months ||
     typeof history.months !== "object"
   ) {
     return reply(502);
   }
 } else {
   history = JSON.parse(await readFile(join(homedir(),"SONDI_AGRO_RESEARCH","vegetation_parcel_cache_v1",cadnum,"observations.json"),"utf8"));
 }

 if(history.cadnum!==cadnum)return reply(409);
 const today=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Sofia"});
 for(const key of Object.keys(history.months).sort().reverse()){
 const v=history.months[key]?.observation;
 if(!v||!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||v.date.slice(0,7)!==key||v.date>today)continue;
 const indices={NDVI:v.indices?.NDVI,NDMI:v.indices?.NDMI};
 if(Object.values(indices).some(i=>i?.status==="AVAILABLE"&&Number.isFinite(i.mean)&&i.valid_fraction>0))return reply(200,{date:v.date,indices});
 }
 }catch{return reply(404)}
 return reply(404);
}
