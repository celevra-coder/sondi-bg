export const TRAFFIC_PERIODS = [1,7,30,90,365] as const;

export type TrafficReport = {
  start:string;
  end:string;

  totals:{
    event_name:string;
    total:number;
  }[];

  daily:{
    day:string;
    event_name:string;
    total:number;
  }[];

  breakdown:{
    dimension:string;
    key:string;
    total:number;
  }[];

  campaigns:{
    campaign_key:string;
    campaign_name:string;
    source:string;
    active:boolean;
    own_landings:number|null;
    spend_cents:number|null;
    reported_landings:number|null;
    reported_clicks:number|null;
    cost_days:number|null;
  }[];
};

export function localDay(now = new Date()):string {

  const parts=new Intl.DateTimeFormat("en-CA",{
    timeZone:"Europe/Sofia",
    year:"numeric",
    month:"2-digit",
    day:"2-digit"
  }).formatToParts(now);

  const value=(key:string)=>
    parts.find(p=>p.type===key)?.value ?? "";

  return [
    value("year"),value("month"),value("day")
  ].join("-");
}

export function shiftDay(day:string,offset:number){

  const date=new Date(day+"T12:00:00Z");

  date.setUTCDate(date.getUTCDate()+offset);

  return date.toISOString().slice(0,10);
}

export function selectDays(value:unknown){

  const n=Number(value);

  return TRAFFIC_PERIODS.some(day=>day===n)
    ? n:30;
}

export function periodBounds(
  days:number,
  today=localDay()
){

  const end=days===1
    ? shiftDay(today,1)
    : today;

  const start=shiftDay(end,-days);

  return {
    start,
    end,
    previousStart:shiftDay(start,-days)
  };
}

export function total(
  report:TrafficReport,
  eventName:string
):number|null {

  const row=report.totals.find(
    item=>item.event_name===eventName
  );

  return row ? Number(row.total):null;
}

export function sumDimension(
  report:TrafficReport,
  dimension:string,
  keys:string[]
):number|null {

  const rows=report.breakdown.filter(
    item=>item.dimension===dimension &&
      keys.includes(item.key)
  );

  return rows.length
    ? rows.reduce((sum,row)=>
        sum+Number(row.total),0)
    : null;
}

export function percentChange(
  current:number|null,
  previous:number|null
):number|null {

  if(current===null ||
     previous===null ||
     previous<=0) return null;

  return (current-previous)/previous*100;
}

export function unitCost(
  cents:number|null,
  count:number|null
):number|null {

  if(cents===null ||
     count===null ||
     count<=0) return null;

  return cents/100/count;
}
