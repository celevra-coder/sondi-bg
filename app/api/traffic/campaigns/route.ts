import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-admin";

import {
  campaignChannel,
  parsePublicCampaignRegistry
} from "@/lib/sondi-traffic-campaigns";

import type {
  TrafficPayload
} from "@/lib/sondi-traffic-payload";

export const dynamic="force-dynamic";
export const runtime="nodejs";

const headers={
  "Cache-Control":"private, no-store",
  "X-Robots-Tag":"noindex, nofollow"
};

export async function GET(request:NextRequest){

  if(
    request.cookies.get(
      "sondi_traffic_notice_v1"
    )?.value!=="granted"
  ){
    return new Response(null,{
      status:403,
      headers:{"Cache-Control":"private, no-store"}
    });
  }


  if(process.env.NEXT_PUBLIC_SONDI_TRAFFIC_ENABLED!=="true"){
    return new NextResponse(null,{status:404,headers});
  }

  if(![
    "https://sondi.bg","https://www.sondi.bg"
  ].includes(request.nextUrl.origin)){
    return new NextResponse(null,{status:403,headers});
  }

  if(request.headers.get("sec-fetch-site")!=="same-origin"){
    return new NextResponse(null,{status:403,headers});
  }

  if(
    request.headers.get("x-sondi-analytics-consent")!=="granted" ||
    request.cookies.get("sondi_analytics_consent_v2")?.value!=="granted"
  ){
    return new NextResponse(null,{status:403,headers});
  }

  try{

    const db=createAdminClient();

    const result=await db
      .from("sondi_traffic_campaigns")
      .select("campaign_key,source")
      .eq("active",true)
      .order("campaign_key")
      .limit(501);

    if(result.error || !result.data ||
       result.data.length>500){
      return new NextResponse(null,{status:503,headers});
    }

    const registry=parsePublicCampaignRegistry(
      result.data.map(row=>({

        key:row.campaign_key,

        source:row.source,

        channel:campaignChannel(
          row.source as TrafficPayload["source"]
        ),

        active:true
      }))
    );

    if(!registry){
      return new NextResponse(null,{status:503,headers});
    }

    return NextResponse.json(registry,{headers});

  }catch{

    return new NextResponse(null,{status:503,headers});
  }
}
