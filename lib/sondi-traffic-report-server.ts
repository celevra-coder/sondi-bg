import "server-only";

import { createAdminClient } from "@/lib/supabase-admin";
import { requireAnalyticsAdmin } from "@/lib/sondi-clarity-admin";

import {
  type TrafficReport,
  periodBounds,
  selectDays
} from "./sondi-traffic-report-model";

export async function readTrafficReports(
  requested:unknown
){

  if(!(await requireAnalyticsAdmin())){
    return {status:"forbidden"} as const;
  }

  const days=selectDays(requested);

  const bounds=periodBounds(days);

  const db=createAdminClient();

  const results=await Promise.all([

    db.rpc("sondi_traffic_report",{
      p_start:bounds.start,
      p_end:bounds.end
    }),

    db.rpc("sondi_traffic_report",{
      p_start:bounds.previousStart,
      p_end:bounds.start
    })

  ]);

  if(results.some(result=>
    result.error || !result.data
  )){

    return {
      status:"unavailable",
      days,
      bounds
    } as const;
  }

  function valid(value:unknown):value is TrafficReport {

    if(!value || typeof value!=="object"){
      return false;
    }

    const item=value as Record<string,unknown>;

    return typeof item.start==="string" &&
      typeof item.end==="string" &&
      Array.isArray(item.totals) &&
      Array.isArray(item.daily) &&
      Array.isArray(item.breakdown) &&
      Array.isArray(item.campaigns);
  }

  const current=results[0].data;
  const previous=results[1].data;

  if(!valid(current) || !valid(previous)){

    return {
      status:"unavailable",
      days,
      bounds
    } as const;
  }

  return {
    status:"ready",
    days,
    bounds,
    current,
    previous
  } as const;
}
