import { validAgroReference } from "@/lib/agro/parcel-reference";
import {
  agroBackendFetch,
  agroProductionEnabled,
  agroUserAuthorized,
} from "@/lib/sondi-agro-backend";
import {execFile} from "node:child_process";
import {homedir} from "node:os";
import {join} from "node:path";
export const runtime="nodejs";
export const dynamic="force-dynamic";
let busy=false;
export async function GET(req:Request){
  const u=new URL(req.url);
  const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
  if((!agroProductionEnabled() &&
      (process.env.NODE_ENV!=="development" ||
       !["localhost","127.0.0.1"].includes(u.hostname))) ||
     req.headers.get("x-sondi-map")!=="53"||req.headers.get("sec-fetch-site")!=="same-origin")
    return reply({error:"LOCAL_ONLY"},403);
  const id=u.searchParams.get("id")||"",date=u.searchParams.get("date")||"";
  if(!validAgroReference(id)||!/^\d{4}-\d{2}-\d{2}$/.test(date))return reply({error:"INPUT"},400);
  
  if (agroProductionEnabled()) {
    if (!(await agroUserAuthorized())) {
      return reply({error:"AUTH_REQUIRED"},401);
    }

    try {
      const response = await agroBackendFetch(
        "pixels",
        new URLSearchParams({id,date})
      );

      if (!response.ok) {
        return reply(
          {error:"MAP_UNAVAILABLE"},
          [400,404,422,429].includes(response.status)
            ? response.status
            : 503
        );
      }

      const data = await response.json();

      if (
        !data ||
        data.error ||
        data.cad !== id ||
        data.date !== date
      ) {
        return reply({error:"MISMATCH"},422);
      }

      return reply(data);

    } catch {
      return reply({error:"MAP_PROCESS"},503);
    }
  }

  if(busy)return reply({error:"BUSY"},429);
  busy=true;
  const root=join(homedir(),"SONDI_AGRO_RESEARCH");
  try{
    return await new Promise<Response>(resolve=>{
      execFile(join(root,"gis_env","Scripts","python.exe"),
        ["-B","-X","utf8",join(root,"sondi_pixels_53.py"),id,date],
        {windowsHide:true,cwd:root,timeout:140000,maxBuffer:16000000,encoding:"utf8"},
        (err,out)=>{
          try{
            const data=JSON.parse(out);
            if(err||data.error||data.cad!==id||data.date!==date)return resolve(reply({error:data.error||"MISMATCH"},422));
            resolve(reply(data));
          }catch{resolve(reply({error:"MAP_PROCESS"},503))}
        });
    });
  }finally{busy=false}
}
