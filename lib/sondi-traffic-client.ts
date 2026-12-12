// SONDI_TRAFFIC_CLIENT_V1

import {
  readCampaignCandidate,
  verifyCampaignCandidate,
  parsePublicCampaignRegistry,
  type RegisteredTrafficCampaign
} from "./sondi-traffic-campaigns";

import {
  classifyTraffic,
  classifyTrafficSection
} from "./sondi-traffic-policy";

import {
  validateTrafficPayload,
  type TrafficPayload
} from "./sondi-traffic-payload";

import {
  ANALYTICS_CONSENT_KEY,
  isSensitiveAnalyticsPath,
  inspectAnalyticsCampaignUrl
} from "./sondi-analytics-policy";

type LandingContext = {
  source: TrafficPayload["source"];
  channel: TrafficPayload["channel"];
  section: TrafficPayload["section"];
  platform: TrafficPayload["platform"];
  campaign_key?: string;
};

let initialContext: LandingContext | null = null;
let initialCaptured = false;

let lastObservedPath = "";
let landingStarted = false;
let firstPageObserved = false;
let revision = 0;

const pendingRequests = new Set<AbortController>();

let registryPromise:
  Promise<RegisteredTrafficCampaign[] | null> | null = null;

async function getCampaignRegistry(){

  if(!hasConsent()) return null;

  if(registryPromise) return registryPromise;

  const controller=new AbortController();

  const registryRevision=revision;

  pendingRequests.add(controller);

  const timeout=window.setTimeout(
    ()=>controller.abort(),3000
  );

  const request=(async()=>{

    try{

      const response=await fetch(
        "/api/traffic/campaigns",
        {
          method:"GET",
          credentials:"same-origin",
          cache:"no-store",
          referrerPolicy:"no-referrer",
          headers:{
            "x-sondi-analytics-consent":"granted"
          },
          signal:controller.signal
        }
      );

      if(!response.ok ||
         !hasConsent() ||
         registryRevision!==revision){
        return null;
      }

      const result=parsePublicCampaignRegistry(
        await response.json()
      );

      if(!hasConsent() ||
         controller.signal.aborted ||
         registryRevision!==revision){
        return null;
      }

      return result;

    }catch{

      return null;

    }finally{

      window.clearTimeout(timeout);

      pendingRequests.delete(controller);
    }

  })();

  registryPromise=request;

  void request.then(result=>{

    if(result===null &&
       registryPromise===request){
      registryPromise=null;
    }
  });

  return request;
}

function hasConsent(): boolean {

  try{

    if(typeof window==="undefined"){
      return false;
    }

    if(window.top!==window){
      return false;
    }

    if(window.localStorage.getItem(
      "sondi_traffic_notice_v1"
    )!=="granted"){
      return false;
    }

    if(!document.cookie.split(";").some(
      item=>item.trim()==="sondi_traffic_notice_v1=granted"
    )){
      return false;
    }

  }catch{

    return false;
  }


  try {

    return typeof window !== "undefined" &&
      ["sondi.bg","www.sondi.bg"]
        .includes(window.location.hostname) &&
      window.localStorage.getItem(
        ANALYTICS_CONSENT_KEY
      ) === "granted" &&
      !isSensitiveAnalyticsPath(
        window.location.pathname
      );

  } catch {
    return false;
  }
}

function platform(): TrafficPayload["platform"] {

  const ua = navigator.userAgent || "";

  if (/ipad|tablet/i.test(ua)) return "tablet";

  if (/android/i.test(ua) &&
      !/mobile/i.test(ua)) return "tablet";

  if (/mobile|iphone|ipod/i.test(ua)){
    return "mobile_web";
  }

  return ua ? "desktop" : "unknown";
}

export function cancelTrafficTracking() {

  revision++;

  for(const controller of pendingRequests){
    controller.abort();
  }

  pendingRequests.clear();

  registryPromise=null;

  initialContext=null;

  // Clear attribution, but do not manufacture a
  // second external landing in the same document.

  initialCaptured=firstPageObserved || landingStarted;

  lastObservedPath="";
}

export function captureTrafficLanding(): boolean {

  if (!hasConsent()) return false;

  if (initialCaptured) {
    return initialContext !== null;
  }

  initialCaptured = true;

  const pathname = window.location.pathname;

  const section = classifyTrafficSection(pathname) as TrafficPayload["section"] | null;

  if (!section) return false;

  const inspected = inspectAnalyticsCampaignUrl(
    window.location.search,
    window.location.hash
  );

  if (!inspected.safe) return false;

  const attribution = classifyTraffic(
    window.location.search,
    document.referrer || ""
  );

  // Do not store raw URLs, query values or click IDs.
  // Campaign mapping will use a controlled registry.

  const campaignKey = readCampaignCandidate(
    window.location.search,
    attribution
  );

  initialContext = {
    ...attribution,
    section,
    platform:platform(),
    ...(campaignKey
      ? {campaign_key:campaignKey}
      : {})
  };

  return true;
}

async function sendTrafficEvent(
  payload: TrafficPayload,
  currentRevision: number
): Promise<boolean> {

  if (!hasConsent() ||
      currentRevision !== revision ||
      !validateTrafficPayload(payload)) {
    return false;
  }

  let verifiedPayload=payload;

  if(payload.campaign_key){

    const registry=await getCampaignRegistry();

    if(!hasConsent() || currentRevision!==revision){
      return false;
    }

    const {
      campaign_key:candidate,
      ...base
    }=payload;

    const verified=verifyCampaignCandidate(
      candidate,
      payload,
      registry ?? []
    );

    verifiedPayload=verified
      ? {...base,campaign_key:verified}
      : base;
  }

  if(!validateTrafficPayload(verifiedPayload)){
    return false;
  }

  const controller = new AbortController();

  pendingRequests.add(controller);

  try {

    for(let attempt=0;attempt<2;attempt++){

      if (!hasConsent() ||
          currentRevision !== revision ||
          controller.signal.aborted) {
        return false;
      }

      try {

        const response = await fetch(
          "/api/traffic/events",
          {
            method:"POST",
            credentials:"same-origin",
            cache:"no-store",
            referrerPolicy:"no-referrer",
            headers:{
              "Content-Type":"application/json",
              "x-sondi-analytics-consent":"granted"
            },
            body:JSON.stringify(verifiedPayload),
            signal:controller.signal,
            keepalive:true
          }
        );

        if (response.status === 204){
          return currentRevision === revision;
        }

        if (response.status !== 503 ||
            attempt === 1){
          return false;
        }

      } catch {

        if (controller.signal.aborted ||
            attempt === 1){
          return false;
        }
      }

      await new Promise<void>(
        resolve => window.setTimeout(resolve,500)
      );
    }

    return false;

  } finally {

    pendingRequests.delete(controller);
  }
}


export async function trackTrafficPage(
  pathname: string
): Promise<boolean> {

  if (!hasConsent()) return false;

  if (pathname !== window.location.pathname){
    return false;
  }

  const section = classifyTrafficSection(pathname) as TrafficPayload["section"] | null;

  if (!section){
    lastObservedPath = "";
    return false;
  }

  if (!inspectAnalyticsCampaignUrl(
    window.location.search,
    window.location.hash
  ).safe){
    lastObservedPath = "";
    return false;
  }

  if (!initialCaptured){
    captureTrafficLanding();
  }

  if (pathname === lastObservedPath){
    return false;
  }

  const currentRevision = revision;

  const context: LandingContext =
    !firstPageObserved && initialContext
      ? initialContext
      : {
          source:"internal",
          channel:"internal",
          section,
          platform:platform()
        };

  // Reserve the navigation synchronously.
  // Network completion order must not affect
  // page observation order.

  lastObservedPath = pathname;
  firstPageObserved = true;

  let landing: TrafficPayload | null = null;

  if (
    !landingStarted &&
    initialContext &&
    initialContext.source !== "internal"
  ){

    landing = {
      event_id:crypto.randomUUID(),
      event_name:"landing_view",
      ...initialContext
    };

    // Reserve the landing before any asynchronous work.
    landingStarted = true;
  }

  const pageView: TrafficPayload = {
    event_id:crypto.randomUUID(),
    event_name:"page_view",
    ...context,
    section
  };

  const landingPromise = landing
    ? sendTrafficEvent(landing,currentRevision)
    : Promise.resolve(true);

  const pagePromise = sendTrafficEvent(
    pageView,currentRevision
  );

  const [,pageAccepted] = await Promise.all([
    landingPromise,
    pagePromise
  ]);

  return (
    currentRevision === revision &&
    hasConsent() &&
    pageAccepted
  );
}
