import type { TrafficPayload } from "./sondi-traffic-payload";

export type RegisteredTrafficCampaign = {
  key: string;
  source: TrafficPayload["source"];
  channel: TrafficPayload["channel"];
  active: boolean;
};

export const TRAFFIC_CAMPAIGN_REGISTRY:
  readonly RegisteredTrafficCampaign[] = [

  {
    key:"sondi_fb_20261204",
    source:"facebook",
    channel:"paid_social",
    active:true
  }
];

export function resolveTrafficCampaign(
  search: string,
  attribution: Pick<TrafficPayload,"source" | "channel">,
  registry: readonly RegisteredTrafficCampaign[] =
    TRAFFIC_CAMPAIGN_REGISTRY
): string | undefined {

  if (typeof search !== "string" ||
      search.length > 4096) {
    return undefined;
  }

  const params = new URLSearchParams(search);
  const values = params.getAll("utm_campaign");

  if (values.length !== 1) {
    return undefined;
  }

  const key = values[0];

  if (!/^[a-z0-9_-]{1,64}$/.test(key)) {
    return undefined;
  }

  const matches = registry.filter(
    campaign => campaign.key === key &&
      campaign.active &&
      campaign.source === attribution.source &&
      campaign.channel === attribution.channel
  );

  return matches.length === 1
    ? matches[0].key
    : undefined;
}


export function campaignChannel(
  source: TrafficPayload["source"]
): TrafficPayload["channel"] {

  if ([
    "facebook","instagram","youtube",
    "linkedin","tiktok"
  ].includes(source)){
    return "paid_social";
  }

  if (["google","bing"].includes(source)){
    return "paid_search";
  }

  return "paid_other";
}

export function readCampaignCandidate(
  search: string,
  attribution: Pick<TrafficPayload,"source" | "channel">
): string | undefined {

  if(search.length>4096) return undefined;

  if(![
    "paid_social","paid_search","paid_other"
  ].includes(attribution.channel)){
    return undefined;
  }

  if(campaignChannel(attribution.source)!==
     attribution.channel){
    return undefined;
  }

  const values=new URLSearchParams(search)
    .getAll("utm_campaign");

  if(values.length!==1) return undefined;

  return /^[a-z0-9_-]{1,64}$/.test(values[0])
    ? values[0]:undefined;
}

export function verifyCampaignCandidate(
  candidate: string | undefined,
  attribution: Pick<TrafficPayload,"source" | "channel">,
  registry: readonly RegisteredTrafficCampaign[]
): string | undefined {

  if(!candidate) return undefined;

  const matches=registry.filter(item=>
    item.key===candidate &&
    item.source===attribution.source &&
    item.channel===attribution.channel &&
    item.active===true
  );

  return matches.length===1
    ? matches[0].key:undefined;
}

export function parsePublicCampaignRegistry(
  value: unknown
): RegisteredTrafficCampaign[] | null {

  if(!Array.isArray(value) || value.length>500){
    return null;
  }

  const sources=[
    "facebook","instagram","google","bing",
    "youtube","linkedin","tiktok","chatgpt",
    "other_referral"
  ];

  const result:RegisteredTrafficCampaign[]=[];

  const keys=new Set<string>();

  for(const entry of value){

    if(!entry ||
      typeof entry.key!=="string" ||
      !/^[a-z0-9_-]{1,64}$/.test(entry.key) ||
      !sources.includes(entry.source) ||
      entry.active!==true ||
      entry.channel!==campaignChannel(entry.source) ||
      keys.has(entry.key)){
      return null;
    }

    keys.add(entry.key);

    result.push({
      key:entry.key,
      source:entry.source,
      channel:entry.channel,
      active:true
    });
  }

  return result;
}
