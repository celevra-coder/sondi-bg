import "server-only";
import fs from "node:fs";
import path from "node:path";
import { resolveNationalContactEvidence } from "./sondi-national-evidence-engine";
import { getNationalBoreholeIndex } from "./sondi-national-borehole-index";
import { isNationalDocumentedLithologyInterval } from "./sondi-national-evidence-categories";
import { getMappedGemFaultsBetweenPoints } from "./fault-spatial-profile";
import { lunaResearchDataVersion } from "./sondi-luna-hydrogeological-orchestrator";

// SONDI_HYDROGEOLOGICAL_EVIDENCE_V1
// Independent deterministic evidence preparation.
// No AI requests and no changes to the depth-analysis engine.


type Fact = {
  id: string;
  kind: "BOREHOLE" | "WELL" | "GEOLOGICAL_SECTION" | "DOCUMENTED_DEPTH_STUDY";
  distance_km: number;
  coordinate_proof: string;
  fault_crosses: boolean | null;
  intervals: Array<{ from_m: number; to_m: number; material: string; source_ids: string[] }>;
};
export type HydrogeologicalContext = {
  latitude: number;
  longitude: number;
  regionalParagraphs: string[];
  extraRegionalParagraphs: string[];
  mapStatus: string;
  mapUnit: string | null;
  spatialDescriptions: string[];
  nearbyResearch: Array<{ distanceKm: number; sources: string[]; scope: string }>;
  sheetCandidates: Array<{ name: string; materials: string[]; scope: string }>;
  existingConditionalRows: Array<{ depth: string; material: string; evidence: string }>;
  analogueContext?: Array<Record<string,unknown>>;
};

const RADIUS_KM = 20;
const distanceKm = (a:number,b:number,c:number,d:number) => {
  const r=Math.PI/180, p=(c-a)*r, q=(d-b)*r;
  const h=Math.sin(p/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(q/2)**2;
  return 12742.0176*Math.asin(Math.min(1,Math.sqrt(h)));
};
const safe = (s:string,max=600) => s.replace(/\s+/gu," ").trim().slice(0,max);
const bounded = (a:string[],n:number) => [...new Set(a.map(x=>safe(x)).filter(Boolean))].slice(0,n);
function collectEvidence(lat:number,lon:number):Fact[] {
  const facts:Fact[]=[];
  for (const hole of getNationalBoreholeIndex()) {
    if(hole.coordinate_status!=="OFFICIAL_EXACT"||hole.latitude===null||hole.longitude===null)continue;
    const d=distanceKm(lat,lon,hole.latitude,hole.longitude);
    if(d>RADIUS_KM)continue;
    // SONDI_NATIONAL_EVIDENCE_SHARED_CONTRACT_V1
    const intervals=hole.intervals.filter(x=>
      isNationalDocumentedLithologyInterval(x)
    ).map(x=>({from_m:x.from_m!,to_m:x.to_m!,material:safe(x.material_bg,350),source_ids:x.source_ids.slice(0,5)}));
    if(!intervals.length)continue;
    const fault=getMappedGemFaultsBetweenPoints(lat,lon,hole.latitude,hole.longitude);
    facts.push({id:hole.id,kind:"BOREHOLE",distance_km:+d.toFixed(3),coordinate_proof:"OFFICIAL_EXACT",
      fault_crosses:fault?fault.intersects_mapped_gem_fault:null,intervals});
  }
  // Other verified evidence kinds share the same nationally curated registry.
  // It is currently empty; no regional research is silently promoted to precise data.
  const file=path.join(process.cwd(),"data","soil-lithology","national_verified_depth_sources.json");
  if(fs.existsSync(file))try {
    const data:unknown=JSON.parse(fs.readFileSync(file,"utf8"));
    if(Array.isArray(data))for(const x of data){
      if(!x||typeof x!=="object")continue;
      const e=x as Record<string,unknown>;
      if(!["BOREHOLE","WELL","GEOLOGICAL_SECTION","DOCUMENTED_DEPTH_STUDY"].includes(String(e.kind)))continue;
      if(!["OFFICIAL_EXACT","SURVEYED","VERIFIED_GEOREFERENCE"].includes(String(e.coordinate_proof)))continue;
      if(e.interval_verified!==true||typeof e.id!=="string"||typeof e.independent_source_id!=="string")continue;
      const la=Number(e.latitude),lo=Number(e.longitude),a=Number(e.from_m),b=Number(e.to_m);
      if(!Number.isFinite(la)||la<40||la>45||!Number.isFinite(lo)||lo<20||lo>30||!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||typeof e.material_bg!=="string"||!Array.isArray(e.source_ids)||!e.source_ids.length)continue;
      const d=distanceKm(lat,lon,la,lo);if(d>RADIUS_KM)continue;
      const id=e.independent_source_id;
      const fault=getMappedGemFaultsBetweenPoints(lat,lon,la,lo);
      const existing=facts.find(f=>f.id===id);
      const interval={from_m:a,to_m:b,material:safe(e.material_bg,350),source_ids:(e.source_ids as unknown[]).filter((v):v is string=>typeof v==="string").slice(0,5)};
      if(!interval.source_ids.length)continue;
      if(existing){existing.intervals.push(interval);continue;}
      facts.push({id,kind:e.kind as Fact["kind"],distance_km:+d.toFixed(3),coordinate_proof:String(e.coordinate_proof),fault_crosses:fault?fault.intersects_mapped_gem_fault:null,intervals:[interval]});
    }
  }catch{/* Invalid optional registry must not break the client. */}
  return facts.sort((a,b)=>a.distance_km-b.distance_km).slice(0,30).map(f=>({...f,intervals:f.intervals.slice(0,75)}));
}


export async function buildHydrogeologicalScientificEvidence(
  ctx: HydrogeologicalContext,
  official: Record<string, unknown>,
  geological: Record<string, unknown>
) {
  if (
    !Number.isFinite(ctx.latitude) ||
    !Number.isFinite(ctx.longitude) ||
    Math.abs(ctx.latitude) > 90 ||
    Math.abs(ctx.longitude) > 180
  ) {
    throw new Error("INVALID_HYDROGEOLOGICAL_COORDINATES");
  }

  const started = performance.now();


  const facts=collectEvidence(ctx.latitude,ctx.longitude);
  // SONDI_LUNA_CONTACT_EVIDENCE_BRIDGE_V9
  const contactEvidence=resolveNationalContactEvidence(ctx.latitude,ctx.longitude);
  if(process.env.NODE_ENV!=="production"){
    console.info("[SONDI_HYDRO_EVIDENCE] CONTACT_EVIDENCE",
      "DOCUMENTED="+contactEvidence.documented_contacts.length,
      "SPATIAL="+contactEvidence.spatial_contact_research.length);
  }
  // SONDI_LUNA_SOFIAPLAN_MAP_V14
  // A mapped engineering zone is not a measured depth contact.
  const sofiaZonesV14:Array<{
    objectid:unknown;
    code:unknown;
    geological_region:unknown;
    original_description:unknown;
    mapped_water_context:unknown;
  }> = [];

  let sofiaMapStatusV14="NOT_AVAILABLE";

  try {
    const {readFileSync}=await import("node:fs");
    const sourcePath=process.cwd()+
      "/data/soil-lithology/research/sofia_city/"+
      "sofia_city_sofiaplan_engineering_geology_106_v1.json";

    const geo=JSON.parse(readFileSync(sourcePath,"utf8")) as {
      status?:string;
      features?:Array<{
        attributes?:Record<string,unknown>;
        geometry?:{rings?:number[][][]};
      }>;
    };

    sofiaMapStatusV14=geo.status??"UNKNOWN";

    const x=ctx.longitude;
    const y=ctx.latitude;

    for(const feature of geo.features??[]){
      let inside=false;

      // Even-odd polygon test also handles interior holes.
      for(const ring of feature.geometry?.rings??[]){
        if(!Array.isArray(ring)||ring.length<3)continue;

        let crossed=false;

        for(let i=0,j=ring.length-1;i<ring.length;j=i++){
          const a=ring[i];
          const b=ring[j];

          if(!a||!b)continue;

          const ax=a[0],ay=a[1],bx=b[0],by=b[1];

          if(![ax,ay,bx,by].every(Number.isFinite))continue;

          if((ay>y)!==(by>y) &&
             x<(bx-ax)*(y-ay)/(by-ay)+ax){
            crossed=!crossed;
          }
        }

        if(crossed)inside=!inside;
      }

      if(!inside)continue;

      const a=feature.attributes??{};

      sofiaZonesV14.push({
        objectid:a.objectid??null,
        code:a.type_??null,
        geological_region:a.region??null,
        original_description:a.legenda??null,
        mapped_water_context:a.water??null
      });
    }

    if(process.env.NODE_ENV!=="production"){
      console.info(
        "[SONDI_HYDRO_EVIDENCE] SOFIAPLAN_MAP_V14",
        "MATCHED="+sofiaZonesV14.length,
        "STATUS="+sofiaMapStatusV14
      );
    }
  }catch(error){
    if(process.env.NODE_ENV!=="production"){
      console.warn(
        "[SONDI_HYDRO_EVIDENCE] SOFIAPLAN_MAP_V14_UNAVAILABLE",
        error instanceof Error?error.message:"UNKNOWN"
      );
    }
  }
  // SONDI_LUNA_INDEPENDENT_EVIDENCE_V16
  const {evaluateIndependentEvidenceV16}=
    await import("./sondi-luna-independent-evidence-v16");

  const independentEvidenceV16=evaluateIndependentEvidenceV16({
    mappedUnit:ctx.mapStatus==="DIRECT"?ctx.mapUnit:null,
    mappedStatus:ctx.mapStatus,
    documentedContacts:contactEvidence.documented_contacts,
    spatialContacts:contactEvidence.spatial_contact_research,
    surfaceZones:sofiaZonesV14
  });

  if(process.env.NODE_ENV!=="production"){
    console.info("[SONDI_HYDRO_EVIDENCE] INDEPENDENT_EVIDENCE_V16",
      "DOCUMENTED="+independentEvidenceV16.scientific_readiness.documented_reference_count,
      "SPATIAL="+independentEvidenceV16.scientific_readiness.exploratory_contact_count,
      "MAP_ZONES="+independentEvidenceV16.scientific_readiness.mapped_surface_zone_count,
      "APPROVED="+independentEvidenceV16.scientific_readiness.independently_approved_contact_count);
  }
  // SONDI_LUNA_VERTICAL_EVIDENCE_V16_2
  const {assessLunaVerticalEvidenceV16}=
    await import("./sondi-luna-vertical-evidence-v16");

  const verticalEvidenceV16=assessLunaVerticalEvidenceV16(
    ctx.latitude,ctx.longitude
  );

  if(process.env.NODE_ENV!=="production"){
    console.info(
      "[SONDI_HYDRO_EVIDENCE] VERTICAL_EVIDENCE_V16_2",
      verticalEvidenceV16.availability.join(" "),
      "DEPTH_APPROVED=false"
    );
  }


  const evidence = {
    nationalVerticalEvidenceV16:verticalEvidenceV16,
    independentGeologicalEvidenceV16:independentEvidenceV16,
    coordinate:{latitude:ctx.latitude,longitude:ctx.longitude},
    verifiedDepthObservationsInSearchArea:facts,
    nationalContactEvidence:{
      documented_contacts:contactEvidence.documented_contacts,
      spatial_contact_research:contactEvidence.spatial_contact_research,
      evidence_scope:"RESEARCH_CONTROLS_NOT_MEASURED_AT_TARGET",
      interpretation_owner:"AI",
      instructions:[
        "Independently assess geological and structural continuity.",
        "Distinguish measured contacts from conditional projections.",
        "Assess stratigraphy, mapped geology, faults and source limitations.",
        "Do not automatically transfer a borehole contact to the target.",
        "Research-only controls are not verified target depths.",
        "Explain uncertainty when a conditional depth inference is defensible."
      ]
    },
    contactEvidenceBridgeVersion:"SONDI_LUNA_CONTACT_EVIDENCE_BRIDGE_V9",
    lunaValidationContract:"SONDI_HYDROGEOLOGICAL_CONTRACT_V1",
    exactGeologicalUnit:ctx.mapStatus==="DIRECT"?ctx.mapUnit:null,
    geologicalMapStatus:ctx.mapStatus,
    sofiaEngineeringGeologyResearchV14:{
      dataset:"SOFIA_CITY_SOFIAPLAN_ENGINEERING_GEOLOGY_V1",
      map_status:sofiaMapStatusV14,
      matched_zones:sofiaZonesV14,
      scientific_scope:"RESEARCH_ONLY_SURFACE_ENGINEERING_GEOLOGY",
      source_kind:"GEOREFERENCED_ENGINEERING_GEOLOGICAL_POLYGONS",
      interpretation_rules:[
        "These zones describe mapped engineering geological conditions.",
        "A mapped unit does not prove a subsurface depth boundary.",
        "Mapped water context is not a guaranteed water strike.",
        "Compare this evidence with stratigraphy, sections and structural controls.",
        "Do not present research-only map information as verified depth."
      ]
    },
    existingConditionalReferenceWindows:ctx.existingConditionalRows.slice(0,9),
    rankedGeologicalAnalogues:ctx.analogueContext?.slice(0,10)??[],
    localRegionalEvidence:bounded([...ctx.regionalParagraphs,...ctx.extraRegionalParagraphs],12),
    geologicalSpatialResearch:bounded(ctx.spatialDescriptions,7),
    researchOnlyNearbyCells:ctx.nearbyResearch.slice(0,7).map(x=>({distance_km:x.distanceKm,evidence_scope:x.scope,source_descriptions:bounded(x.sources,5)})),
    undigitizedMapSheetContextNotPointVerified:ctx.sheetCandidates.slice(0,6).map(x=>({sheet:x.name,materials:bounded(x.materials,8),scope:x.scope})),
    researchDataVersion:lunaResearchDataVersion(),request:"INDEPENDENT_EVIDENCE_BASED_HYDROGEOLOGICAL_SYNTHESIS"
  };


  const result = {
    ...evidence,
    official,
    geological
  };

  console.info(
    "[SONDI_HYDRO_EVIDENCE] READY",
    "OBSERVATIONS=" + facts.length,
    "DOCUMENTED_CONTACTS=" + contactEvidence.documented_contacts.length,
    "SPATIAL_CONTACTS=" + contactEvidence.spatial_contact_research.length,
    "SOFIA_ZONES=" + sofiaZonesV14.length,
    "ELAPSED_MS=" + Math.round(performance.now() - started)
  );

  return result;
}
