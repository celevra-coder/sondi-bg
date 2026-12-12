export const CAMPAIGN_SOURCES = [
  "facebook","instagram","google","bing",
  "youtube","linkedin","tiktok","chatgpt",
  "other_referral"
] as const;

export function validCampaignKey(
  value:unknown
):value is string {

  return typeof value==="string" &&
    /^[a-z0-9_-]{1,64}$/.test(value);
}

export function validCampaignName(
  value:unknown
):value is string {

  return typeof value==="string" &&
    value.trim().length>=1 &&
    value.trim().length<=200;
}

export function validCampaignSource(
  value:unknown
):boolean {

  return typeof value==="string" &&
    (CAMPAIGN_SOURCES as readonly string[])
      .includes(value);
}

export function validDate(
  value:unknown
):value is string {

  if(typeof value!=="string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)){
    return false;
  }

  const parsed=new Date(value+"T12:00:00Z");

  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0,10)===value;
}

export function parseMoney(
  value:unknown
):number|null {

  if(typeof value!=="string") return null;

  const normalized=value.trim().replace(",",".");

  if(!/^\d{1,7}(\.\d{1,2})?$/.test(normalized)){
    return null;
  }

  const [whole,fraction=""]=normalized.split(".");

  const cents=Number(whole)*100+
    Number(fraction.padEnd(2,"0"));

  return Number.isSafeInteger(cents)
    ? cents:null;
}

export function parseCount(
  value:unknown
):number|null|undefined {

  if(value==null || value==="") return null;

  if(typeof value!=="string" ||
    !/^\d{1,12}$/.test(value)){
    return undefined;
  }

  const n=Number(value);

  return Number.isSafeInteger(n)
    ? n:undefined;
}

export function campaignUrl(
  key:string,
  source:string
):string|null {

  if(!validCampaignKey(key) ||
    !validCampaignSource(source)){
    return null;
  }

  const social=[
    "facebook","instagram","youtube",
    "linkedin","tiktok"
  ];

  const medium=social.includes(source)
    ?"paid_social"
    :["google","bing"].includes(source)
      ?"paid_search":"paid";

  const params=new URLSearchParams({
    utm_source:source,
    utm_medium:medium,
    utm_campaign:key
  });

  return "https://www.sondi.bg/?"+
    params.toString();
}
