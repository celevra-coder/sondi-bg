import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const table = "sondi_agro_saved_parcels";

const fields =
  "id,name,cadnum,feature_id,geometry_source,geometry,area_m2,purpose,created_at,updated_at";

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function validId(id: unknown): id is string {
  return typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function sameOrigin(request: NextRequest) {
  return request.headers.get("origin") === request.nextUrl.origin;
}

async function authenticated() {
  const supabase = await createClient();
  const { data: { user }, error } =
    await supabase.auth.getUser();

  return {
    supabase,
    user: error ? null : user,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user } = await authenticated();

    if (!user) {
      return reply({ error: "AUTH_REQUIRED" }, 401);
    }

    const page = Number(
      request.nextUrl.searchParams.get("page") ?? "0"
    );

    if (!Number.isSafeInteger(page) || page < 0 || page > 1000000) {
      return reply({ error: "INVALID_PAGE" }, 400);
    }

    const { data, error } = await supabase
      .from(table)
      .select(fields)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(page * 20, page * 20 + 20);

    if (error) {
      return reply({ error: "STORAGE_UNAVAILABLE" }, 503);
    }

    const rows = data ?? [];

    const farmPlans:Record<string,unknown>={};

    if(request.nextUrl.searchParams.get("plans")==="1"&&rows.length){
      const ids=rows.slice(0,20).map(row=>row.id);

      const {data:plans,error:planError}=await supabase
        .from("sondi_agro_farm_plans")
        .select("*")
        .eq("user_id",user.id)
        .in("parcel_id",ids);

      if(planError){
        return reply({error:"PLAN_STORAGE_UNAVAILABLE"},503);
      }

      for(const p of plans??[]){
        farmPlans[p.parcel_id]={
          crop:p.crop_name,
          cropId:p.crop_id,
          stage:p.crop_stage,
          water:p.gross_water_m3,
          start:p.forecast_start??"",
          end:p.forecast_end??"",
          cycle:p.forecast_cycle??"",
          environment:p.environment,
          fraction:p.initial_fraction,
          efficiency:p.irrigation_efficiency===null
            ?null:p.irrigation_efficiency*100,
          method:p.irrigation_method,
          interval:p.watering_interval,
          restore:p.restore_initial_stock,
          area:p.irrigated_area_m2,
          greenhouseEt:p.greenhouse_etc_mm_day,
          updated:p.updated_at
        };
      }
    }

    return reply({
      farmOwner: user.id,
      farmPlans,
      items: rows.slice(0,20),
      hasMore: rows.length > 20,
    });
  } catch {
    return reply({ error: "STORAGE_UNAVAILABLE" }, 503);
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return reply({ error: "INVALID_ORIGIN" }, 403);
  }

  try {
    const { supabase, user } = await authenticated();

    if (!user) {
      return reply({ error: "AUTH_REQUIRED" }, 401);
    }

    const raw = await request.text();

    if (raw.length > 2000000) {
      return reply({ error: "GEOMETRY_TOO_LARGE" }, 413);
    }

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return reply({ error: "INVALID_JSON" }, 400);
    }

    const name = typeof body?.name === "string"
      ? body.name.trim() : "";

    const p = body?.parcel;

    if (!name || name.length > 120 || !p ||
        !["Polygon","MultiPolygon"].includes(p.geometry?.type) ||
        !Array.isArray(p.geometry?.coordinates)) {
      return reply({ error: "INVALID_PARCEL" }, 400);
    }

    let source: string;
    let cadnum: string | null = null;
    let featureId: number | null = null;

    if (p.geometry_source === "USER_DRAWN") {
      source = "USER_DRAWN";
    } else if (p.geometry_source === "AGRICULTURAL_CAMPAIGN_2025") {
      source = "AGRICULTURAL_CAMPAIGN_2025";

      if (!Number.isSafeInteger(p.feature_id) || p.feature_id <= 0) {
        return reply({ error: "INVALID_FEATURE" }, 400);
      }

      featureId = p.feature_id;
    } else {
      source = "CADASTRE";

      if (typeof p.cadnum !== "string" ||
          !/^\d{5}(?:\.\d{1,10}){2}$/.test(p.cadnum)) {
        return reply({ error: "INVALID_CADNUM" }, 400);
      }

      cadnum = p.cadnum;
    }

    const { data, error } = await supabase
      .from(table)
      .insert({
        user_id: user.id,
        name,
        cadnum,
        feature_id: featureId,
        geometry_source: source,
        geometry: p.geometry,
        area_m2: 1,
        purpose: typeof p.purpose === "string"
          ? p.purpose.slice(0,200) : null,
      })
      .select(fields)
      .single();

    if (error) {
      return reply({
        error: "SAVE_FAILED_OR_INVALID_GEOMETRY"
      }, 400);
    }

    return reply({ item: data }, 201);
  } catch {
    return reply({ error: "SAVE_FAILED" }, 503);
  }
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) {
    return reply({ error: "INVALID_ORIGIN" }, 403);
  }

  try {
    const { supabase, user } = await authenticated();

    if (!user) {
      return reply({ error: "AUTH_REQUIRED" }, 401);
    }

    const body = await request.json();

    const name = typeof body?.name === "string"
      ? body.name.trim() : "";

    if (!validId(body?.id) || !name || name.length > 120) {
      return reply({ error: "INVALID_DATA" }, 400);
    }

    const { data, error } = await supabase
      .from(table)
      .update({ name })
      .eq("id", body.id)
      .eq("user_id", user.id)
      .select(fields)
      .maybeSingle();

    if (error || !data) {
      return reply({ error: "UPDATE_FAILED" }, 404);
    }

    return reply({ item: data });
  } catch {
    return reply({ error: "UPDATE_FAILED" }, 503);
  }
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) {
    return reply({ error: "INVALID_ORIGIN" }, 403);
  }

  try {
    const { supabase, user } = await authenticated();

    if (!user) {
      return reply({ error: "AUTH_REQUIRED" }, 401);
    }

    const id = request.nextUrl.searchParams.get("id");

    if (!validId(id)) {
      return reply({ error: "INVALID_ID" }, 400);
    }

    const { data, error } = await supabase
      .from(table)
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      return reply({ error: "DELETE_FAILED" }, 404);
    }

    return reply({ status: "DELETED" });
  } catch {
    return reply({ error: "DELETE_FAILED" }, 503);
  }
}

// SONDI_FARM_PERSISTENCE_632B

export async function PUT(request:NextRequest){
 try{
  if(!sameOrigin(request)){
   return reply({error:"INVALID_ORIGIN"},403);
  }

  const {supabase,user}=await authenticated();

  if(!user)return reply({error:"AUTH_REQUIRED"},401);

  const body=await request.json();

  if(!validId(body?.id)||body.owner!==user.id){
   return reply({error:"INVALID_OWNER"},403);
  }

  const {data:parcel,error:parcelError}=await supabase
   .from(table)
   .select("id,area_m2,cadnum,geometry_source")
   .eq("id",body.id)
   .eq("user_id",user.id)
   .maybeSingle();

  if(parcelError||!parcel){
   return reply({error:"PARCEL_NOT_FOUND"},404);
  }

  const plans="sondi_agro_farm_plans";

  if(body.plan===null){
   const {error}=await supabase.from(plans)
    .delete()
    .eq("user_id",user.id)
    .eq("parcel_id",body.id);

   return error
    ?reply({error:"DELETE_FAILED"},503)
    :reply({status:"REMOVED"});
  }

  const p=body.plan;

  const text=(x:unknown,max:number)=>
   typeof x==="string"&&x.trim().length>0&&x.length<=max;

  const num=(x:unknown,min:number,max:number)=>
   typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max;

  const dateOk=(x:unknown)=>
   typeof x==="string"&&
   /^\d{4}-\d{2}-\d{2}$/.test(x)&&
   Number.isFinite(Date.parse(x))&&
   new Date(x).toISOString().slice(0,10)===x;

  if(!text(p?.crop,120)||!text(p?.stage,100)){
   return reply({error:"INVALID_CROP"},400);
  }

  const calculated=p.water!==null;

  if(calculated){
   if(parcel.geometry_source!=="CADASTRE"||
      !parcel.cadnum||
      !num(p.water,0,1000000000)||
      !num(p.fraction,0,1)||
      !num(p.efficiency,1,100)||
      !num(p.area,0.01,Number(parcel.area_m2)*1.01)||
      !num(p.interval,0,14)||
      !Number.isInteger(p.interval)||
      !dateOk(p.start)||!dateOk(p.end)||
      Date.parse(p.end)-Date.parse(p.start)!==1123200000||
      !text(p.cropId,100)||
      !text(p.method,100)||
      typeof p.restore!=="boolean"||
      typeof p.cycle!=="string"||
      p.cycle.length>100||
      !["outdoor","greenhouse"].includes(p.environment)){
       return reply({error:"INVALID_PLAN"},400);
   }

   if(p.environment==="greenhouse"&&
      !num(p.greenhouseEt,0,100)){
       return reply({error:"INVALID_GREENHOUSE"},400);
   }
  }

  const row={
   user_id:user.id,
   parcel_id:parcel.id,
   crop_name:p.crop.trim(),
   crop_stage:p.stage.trim(),
   crop_id:calculated?p.cropId:null,
   environment:calculated?p.environment:null,
   initial_fraction:calculated?p.fraction:null,
   irrigation_method:calculated?p.method:null,
   irrigation_efficiency:calculated?p.efficiency/100:null,
   watering_interval:calculated?p.interval:null,
   restore_initial_stock:calculated?p.restore:null,
   irrigated_area_m2:calculated?p.area:null,
   greenhouse_etc_mm_day:
    calculated&&p.environment==="greenhouse"
     ?p.greenhouseEt:null,
   gross_water_m3:calculated?p.water:null,
   forecast_start:calculated?p.start:null,
   forecast_end:calculated?p.end:null,
   forecast_cycle:calculated?p.cycle:null
  };

  const {data,error}=await supabase.from(plans)
   .upsert(row,{onConflict:"user_id,parcel_id"})
   .select("parcel_id,updated_at")
   .single();

  if(error||!data){
   return reply({
    error:"SAVE_FAILED",
    code:error?.code??"UNKNOWN"
   },503);
  }

  return reply({
   status:"SAVED",
   updated:data.updated_at
  });

 }catch{
  return reply({error:"REQUEST_FAILED"},500);
 }
}
