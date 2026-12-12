"use server";

import { revalidatePath } from "next/cache";
import { redirect,notFound } from "next/navigation";

import {
  requireAnalyticsAdmin
} from "@/lib/sondi-clarity-admin";

import {
  createAdminClient
} from "@/lib/supabase-admin";

import {
  validCampaignKey,
  validCampaignName,
  validCampaignSource,
  validDate,
  parseMoney,
  parseCount
} from "@/lib/sondi-traffic-management-policy";

import {
  localDay
} from "@/lib/sondi-traffic-report-model";

import {
  CSV_LIMIT,
  parseFacebookCsv
} from "@/lib/sondi-facebook-csv";

const route="/admin/analytics/traffic/campaigns";

async function authorize(){

  if(!(await requireAnalyticsAdmin())){
    notFound();
  }

  return createAdminClient();
}

function finish(message:string):never {

  revalidatePath(route);
  revalidatePath("/admin/analytics/traffic");

  redirect(route+"?result="+
    encodeURIComponent(message));
}

export async function createCampaign(
  data:FormData
){

  const db=await authorize();

  const key=data.get("campaign_key");
  const name=data.get("campaign_name");
  const source=data.get("source");

  if(!validCampaignKey(key) ||
     !validCampaignName(name) ||
     !validCampaignSource(source)){
    finish("invalid");
  }

  const result=await db
    .from("sondi_traffic_campaigns")
    .insert({
      campaign_key:key,
      campaign_name:name.trim(),
      source,
      active:true
    });

  if(result.error){

    finish(
      result.error.code==="23505"
        ?"duplicate":"error"
    );
  }

  finish("campaign_saved");
}

export async function changeCampaignStatus(
  data:FormData
){

  const db=await authorize();

  const key=data.get("campaign_key");
  const status=data.get("active");

  if(!validCampaignKey(key) ||
    !["true","false"].includes(String(status))){
    finish("invalid");
  }

  const result=await db
    .from("sondi_traffic_campaigns")
    .update({
      active:status==="true"
    })
    .eq("campaign_key",key)
    .select("campaign_key")
    .maybeSingle();

  if(result.error || !result.data){
    finish("error");
  }

  finish("campaign_updated");
}

export async function saveDailyCost(
  data:FormData
){

  const db=await authorize();

  const key=data.get("campaign_key");
  const day=data.get("day");

  const cents=parseMoney(data.get("spend"));

  const landings=parseCount(
    data.get("reported_landing_views")
  );

  const clicks=parseCount(
    data.get("reported_link_clicks")
  );

  const impressions=parseCount(
    data.get("reported_impressions")
  );

  if(
    !validCampaignKey(key) ||
    !validDate(day) ||
    day>localDay() ||
    cents===null ||
    landings===undefined ||
    clicks===undefined ||
    impressions===undefined
  ){

    finish("invalid");
  }

  const campaign=await db
    .from("sondi_traffic_campaigns")
    .select("campaign_key")
    .eq("campaign_key",key)
    .maybeSingle();

  if(campaign.error || !campaign.data){
    finish("error");
  }

  const result=await db
    .from("sondi_traffic_ad_costs")
    .upsert({

      day,

      campaign_key:key,

      spend_cents:cents,

      currency:"EUR",

      reported_landing_views:landings,

      reported_link_clicks:clicks,

      reported_impressions:impressions,

      updated_at:new Date().toISOString()

    },{
      onConflict:"day,campaign_key"
    });

  if(result.error){
    finish("error");
  }

  finish("cost_saved");
}

export async function importFacebookCsv(
  data:FormData
){

  const db=await authorize();

  const key=data.get("campaign_key");
  const sourceName=data.get("source_campaign");
  const text=data.get("csv_text");

  if(!validCampaignKey(key) ||
     typeof sourceName!=="string" ||
     typeof text!=="string" ||
     new TextEncoder().encode(text).length>CSV_LIMIT ||
     data.get("confirm")!=="yes"){
    finish("csv_invalid");
  }

  let rows;

  try{

    rows=parseFacebookCsv(text)
      .filter(row=>row.campaign_name===sourceName);

  }catch{

    finish("csv_invalid");
  }

  if(!rows.length ||
     rows.length>366 ||
     rows.some(row=>row.day>localDay())){
    finish("csv_invalid");
  }

  const campaign=await db
    .from("sondi_traffic_campaigns")
    .select("campaign_key,source")
    .eq("campaign_key",key)
    .maybeSingle();

  if(campaign.error ||
     !campaign.data ||
     !["facebook","instagram"].includes(
       campaign.data.source
     )){
    finish("csv_invalid");
  }

  const now=new Date().toISOString();

  const values=rows.map(row=>({

    day:row.day,

    campaign_key:key,

    spend_cents:row.spend_cents,

    currency:"EUR",

    reported_landing_views:
      row.reported_landing_views,

    reported_link_clicks:
      row.reported_link_clicks,

    reported_impressions:
      row.reported_impressions,

    updated_at:now
  }));

  const result=await db
    .from("sondi_traffic_ad_costs")
    .upsert(values,{
      onConflict:"day,campaign_key"
    });

  if(result.error){
    finish("error");
  }

  finish("csv_saved");
}
