import {NextRequest,NextResponse} from "next/server";
import {resolveNationalDepthLithology} from "../../../lib/sondi-national-depth-engine";
import {resolveNationalInterimPolicy} from "../../../lib/sondi-national-interim-policy";
export const runtime="nodejs";
export async function POST(request:NextRequest) {
  if(process.env.NODE_ENV==="production") return NextResponse.json({error:"LOCAL_ONLY"},{status:404});
  const token=process.env.SONDI_AI_TEST_TOKEN;
  if(!token || request.headers.get("x-sondi-ai-test-token")!==token) return NextResponse.json({error:"FORBIDDEN"},{status:403});
  let v:unknown;
  try{v=await request.json();}catch{return NextResponse.json({error:"BAD_JSON"},{status:400});}
  if(!v || typeof v!=="object")return NextResponse.json({error:"BAD_INPUT"},{status:400});
  const o=v as Record<string,unknown>;
  const latitude=Number(o.latitude),longitude=Number(o.longitude),depthM=Number(o.depthM);
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||!Number.isFinite(depthM)||latitude<40||latitude>45||longitude<20||longitude>30||depthM<0||depthM>3000)return NextResponse.json({error:"INVALID_COORDS_OR_DEPTH"},{status:400});
  const input={latitude,longitude,depthM};
  const baseline=resolveNationalDepthLithology(input);
  const result=resolveNationalInterimPolicy(input,baseline);
  return NextResponse.json(result);
}
