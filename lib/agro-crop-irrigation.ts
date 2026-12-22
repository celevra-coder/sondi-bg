// SONDI_AGRO_CROP_IRRIGATION_V1
// FAO Irrigation and Drainage Paper 56
// Tables 12 and 22.
// Screening scenarios. No field moisture measurements assumed.

export type CropProfile = {
  id:string;
  name:string;
  group:string;
  kcInitial:number;
  kcMid:number;
  kcEnd:number;
  rootMin:number;
  rootMax:number;
  depletion:number;
};

export type CropStage =
  "initial"|"development"|"mid"|"late";

export type CropWeather = {
  date:string;
  et0:number;
  rain:number;
  minTemperature?:number;
};

export type CropSoil = {
  depth:number;
  capacity:number;
};

function crop(
  id:string,
  name:string,
  group:string,
  kcInitial:number,
  kcMid:number,
  kcEnd:number,
  rootMin:number,
  rootMax:number,
  depletion:number
):CropProfile{
  return {
    id,name,group,
    kcInitial,kcMid,kcEnd,
    rootMin,rootMax,depletion
  };
}

const vegetables="Зеленчуци";
const fields="Полски култури";
const fruit="Трайни насаждения";

export const AGRO_CROPS:CropProfile[]=[

  crop("tomato","Домати",vegetables,
    0.60,1.15,0.80,70,150,0.40),

  crop("pepper","Пипер",vegetables,
    0.60,1.05,0.90,50,100,0.30),

  crop("cucumber","Краставици",vegetables,
    0.60,1.00,0.75,70,120,0.50),

  crop("potato","Картофи",vegetables,
    0.50,1.15,0.75,40,60,0.35),

  crop("carrot","Моркови",vegetables,
    0.70,1.05,0.95,50,100,0.35),

  crop("onion","Лук за глави",vegetables,
    0.70,1.05,0.75,30,60,0.30),

  crop("cabbage","Зеле",vegetables,
    0.70,1.05,0.95,50,80,0.45),

  crop("lettuce","Марули",vegetables,
    0.70,1.00,0.95,30,50,0.30),

  crop("watermelon","Дини",vegetables,
    0.40,1.00,0.75,80,150,0.40),

  crop("green_bean","Зелен фасул",vegetables,
    0.50,1.05,0.90,50,70,0.45),

  crop("maize","Царевица за зърно",fields,
    0.30,1.20,0.60,100,170,0.55),

  crop("wheat","Пролетна пшеница",fields,
    0.30,1.15,0.30,100,150,0.55),

  crop("winter_wheat","Зимна пшеница – незамръзнала почва",fields,
    0.70,1.15,0.30,150,180,0.55),

  crop("barley","Ечемик",fields,
    0.30,1.15,0.25,100,150,0.55),

  crop("sunflower","Слънчоглед",fields,
    0.35,1.10,0.35,80,150,0.45),

  crop("rapeseed","Рапица",fields,
    0.35,1.10,0.35,100,150,0.60),

  crop("soybean","Соя",fields,
    0.40,1.15,0.50,60,130,0.50),

  crop("beans","Фасул за зърно",fields,
    0.40,1.15,0.35,60,90,0.45),

  crop("grape_wine","Винени лозя",fruit,
    0.30,0.70,0.45,100,200,0.45),

  crop("grape_table","Десертни лозя",fruit,
    0.30,0.85,0.45,100,200,0.35),

  crop("apple","Ябълки",fruit,
    0.45,0.95,0.70,100,200,0.50),

  crop("pear","Круши",fruit,
    0.45,0.95,0.70,100,200,0.50),

  crop("cherry","Череши",fruit,
    0.45,0.95,0.70,100,200,0.50),

  crop("peach","Праскови",fruit,
    0.45,0.90,0.65,100,200,0.50),

  crop("apricot","Кайсии",fruit,
    0.45,0.90,0.65,100,200,0.50),

  crop("strawberry","Ягоди",fruit,
    0.40,0.85,0.75,20,30,0.20),

  crop("olive","Маслини – 40–60% покритие",fruit,
    0.65,0.70,0.70,120,170,0.65),

  crop("walnut","Орехи",fruit,
    0.50,1.10,0.65,170,240,0.50)
];

export const CROP_STAGES:{
  id:CropStage;
  name:string;
}[]=[
  {id:"initial",name:"Начален растеж"},
  {id:"development",name:"Развитие на растенията"},
  {id:"mid",name:"Активна вегетация"},
  {id:"late",name:"Узряване / край на сезона"}
];

export function cropKc(
  c:CropProfile,
  stage:CropStage
):number{
  switch(stage){
    case "initial":return c.kcInitial;
    case "development":
      return (c.kcInitial+c.kcMid)/2;
    case "mid":return c.kcMid;
    case "late":
      return (c.kcMid+c.kcEnd)/2;
  }
}

export function estimateCropDepth(
  c:CropProfile,
  stage:CropStage
):number{
  const perennial=c.group===fruit&&c.id!=="strawberry";

  if(perennial)return c.rootMin;

  if(stage==="initial"){
    return Math.min(30,c.rootMin);
  }

  if(stage==="development"){
    return (Math.min(30,c.rootMin)+c.rootMin)/2;
  }

  return c.rootMin;
}

export function cropSoilCapacity(
  layers:CropSoil[],
  wantedDepth:number
){
  const valid=layers.filter(
    x=>Number.isFinite(x.depth)&&
       Number.isFinite(x.capacity)&&
       x.depth>0&&x.capacity>0
  ).sort((a,b)=>a.depth-b.depth);

  if(!valid.length){
    throw new Error("SOIL_DATA_UNAVAILABLE");
  }

  if(!Number.isFinite(wantedDepth)||wantedDepth<=0){
    throw new Error("INVALID_ROOT_DEPTH");
  }

  let previousDepth=0;
  let previousCapacity=0;

  for(const layer of valid){

    if(layer.depth===previousDepth){
      if(Math.abs(layer.capacity-previousCapacity)>0.0001)
        throw new Error("CONFLICTING_SOIL_CAPACITY");
      continue;
    }

    if(layer.capacity<previousCapacity){
      throw new Error("INVALID_SOIL_CAPACITY");
    }

    if(wantedDepth<=layer.depth){
      const fraction=
        (wantedDepth-previousDepth)/
        (layer.depth-previousDepth);

      return {
        capacity:
          previousCapacity+
          fraction*(layer.capacity-previousCapacity),
        depth:wantedDepth,
        limited:false,
        interpolated:wantedDepth!==layer.depth
      };
    }

    previousDepth=layer.depth;
    previousCapacity=layer.capacity;
  }

  return {
    capacity:previousCapacity,
    depth:previousDepth,
    limited:true,
    interpolated:false
  };
}

export type CropInput={
  cropId:string;
  stage:CropStage;
  areaM2:number;
  weather:CropWeather[];
  soil:CropSoil[];
  initialFraction:number;
  efficiency:number;
  environment:"outdoor"|"greenhouse";
  greenhouseEtcMmDay?:number;
  rootDepthCm?:number;
  runoffFraction?:number;
  intervalDays?:number;
  restoreInitialStock?:boolean;
  wettedFraction?:number;
};

export function calculateCropIrrigation(input:CropInput){

  const c=AGRO_CROPS.find(x=>x.id===input.cropId);

  if(!c)throw new Error("UNKNOWN_CROP");

  if(!CROP_STAGES.some(s=>s.id===input.stage))
    throw new Error("INVALID_STAGE");

  if(!Number.isFinite(input.areaM2)||input.areaM2<=0)
    throw new Error("INVALID_AREA");

  if(!Number.isFinite(input.initialFraction)||
     input.initialFraction<0||
     input.initialFraction>1)
    throw new Error("INVALID_INITIAL_STORAGE");

  if(!Number.isFinite(input.efficiency)||
     input.efficiency<=0||
     input.efficiency>1)
    throw new Error("INVALID_EFFICIENCY");

  if(!input.weather.length)
    throw new Error("NO_FORECAST");

  const indoor=input.environment==="greenhouse";

  if(indoor&&(
    typeof input.greenhouseEtcMmDay!=="number"||
    !Number.isFinite(input.greenhouseEtcMmDay)||
    input.greenhouseEtcMmDay<0
  )){
    throw new Error("GREENHOUSE_ETC_REQUIRED");
  }

  const runoff=input.runoffFraction??0.10;

  if(!Number.isFinite(runoff)||runoff<0||runoff>1)
    throw new Error("INVALID_RUNOFF");

  const requestedDepth=
    input.rootDepthCm??estimateCropDepth(c,input.stage);

  const soil=cropSoilCapacity(
    input.soil,requestedDepth
  );

  const wettedFraction=input.wettedFraction??1;

  if(
    !Number.isFinite(wettedFraction)||
    wettedFraction<=0||
    wettedFraction>1
  ){
    throw new Error("INVALID_WETTED_FRACTION");
  }

  const capacity=soil.capacity*wettedFraction;
  const kc=cropKc(c,input.stage);

  let storage=capacity*input.initialFraction;
  let maxError=0;
  let previousDate=0;

  const intervalDays=input.intervalDays??0;

  if(
    !Number.isInteger(intervalDays)||
    intervalDays<0||
    intervalDays>14
  ){
    throw new Error("INVALID_IRRIGATION_INTERVAL");
  }

  const daily=input.weather.map((w,dayIndex)=>{

    const timestamp=Date.parse(w.date+"T00:00:00Z");

    if(!Number.isFinite(timestamp)||
       new Date(timestamp).toISOString().slice(0,10)!==w.date||
       (previousDate&&timestamp-previousDate!==86400000)){
      throw new Error("INVALID_FORECAST_DATES");
    }

    previousDate=timestamp;

    if(!indoor&&(
       !Number.isFinite(w.et0)||w.et0<0||
       !Number.isFinite(w.rain)||w.rain<0
    )){
      throw new Error("INVALID_WEATHER");
    }

    const before=storage;
    const rain=indoor?0:w.rain*wettedFraction;
    const runoffMm=rain*runoff;
    const infiltration=rain-runoffMm;

    const drainage=Math.max(
      0,storage+infiltration-capacity
    );

    storage=Math.min(
      capacity,storage+infiltration
    );

    const initialTopUp=
      dayIndex===0&&intervalDays>0&&input.restoreInitialStock
        ?Math.max(0,capacity-storage):0;

    storage+=initialTopUp;

    const etc=indoor
      ?Number(input.greenhouseEtcMmDay)
      :w.et0*kc;

    const p=Math.min(
      0.80,Math.max(0.10,c.depletion+0.04*(5-etc))
    );

    const threshold=capacity*(1-p);

    const ks=Math.min(
      1,storage/threshold
    );

    const actualEt=Math.min(
      storage,etc*ks
    );

    storage-=actualEt;

    // SONDI_AGRO_STRESS_V2
    const storageBeforeIrrigation=storage;

    const thresholdRisk=
      storageBeforeIrrigation<threshold-0.0000001;

    const reducedConsumption=
      etc-actualEt>0.001;

    const stressRisk=
      thresholdRisk||reducedConsumption;

    const due=intervalDays===0
      ?storage<threshold
      :(dayIndex+1)%intervalDays===0||
        dayIndex===input.weather.length-1;

    const target=intervalDays===0
      ?capacity
      :input.restoreInitialStock
        ?capacity
        :capacity*input.initialFraction;

    const scheduledNet=due
      ?Math.max(0,target-storage):0;

    const net=initialTopUp+scheduledNet;

    storage+=scheduledNet;

    const gross=net/input.efficiency;

    const error=
      before+rain+net-
      runoffMm-drainage-actualEt-storage;

    maxError=Math.max(maxError,Math.abs(error));

    if(Math.abs(error)>1e-7||
       storage< -1e-7||
       storage>capacity+1e-7){
      throw new Error("WATER_BALANCE_ERROR");
    }

    return {
      date:w.date,
      initial_top_up_mm:initialTopUp,
      scheduled_net_mm:scheduledNet,
      precipitation_mm:rain,
      effective_rain_mm:infiltration-drainage,
      potential_crop_et_mm:etc,
      actual_crop_et_mm:actualEt,
      storage_before_irrigation_mm:
        storageBeforeIrrigation,
      stress_threshold_mm:threshold,
      threshold_risk:thresholdRisk,
      consumption_reduced:reducedConsumption,
      stress_risk:stressRisk,
      storage_mm:storage,
      storage_percent:storage/capacity*100,
      depletion_fraction:p,
      net_mm:net,
      gross_mm:gross,
      volume_m3:gross*input.areaM2/1000,
      useful_m3:net*input.areaM2/1000,
      frost_warning:!indoor&&
        typeof w.minTemperature==="number"&&
        w.minTemperature<=0
    };
  });

  const total=daily.reduce(
    (sum,d)=>sum+d.volume_m3,0
  );

  const useful=daily.reduce(
    (sum,d)=>sum+d.useful_m3,0
  );

  const peak=Math.max(
    0,...daily.map(d=>d.volume_m3)
  );

  const events=daily.filter(d=>d.volume_m3>0);

  const firstEvent=events[0];

  let initialRefillMm=0;
  let remainingInitialDeficit=
    capacity*(1-input.initialFraction);

  for(const day of daily){
    remainingInitialDeficit=Math.max(
      0,
      remainingInitialDeficit-
      Math.max(0,day.effective_rain_mm-day.actual_crop_et_mm)
    );

    if(day.net_mm>0){
      if(intervalDays===0){
        initialRefillMm=Math.min(
          remainingInitialDeficit,day.net_mm
        );
      }
      break;
    }
  }

  if(intervalDays>0&&input.restoreInitialStock){
    initialRefillMm=daily[0]?.initial_top_up_mm??0;
  }

  const potentialTotal=daily.reduce(
    (sum,d)=>sum+d.potential_crop_et_mm,0
  );

  const actualTotal=daily.reduce(
    (sum,d)=>sum+d.actual_crop_et_mm,0
  );

  const stressDays=daily.filter(
    d=>d.stress_risk
  ).length;

  const thresholdDays=daily.filter(
    d=>d.threshold_risk
  ).length;

  const reducedDays=daily.filter(
    d=>d.consumption_reduced
  ).length;

  const firstRisk=daily.find(d=>d.stress_risk);

  const peakRegularGross=daily.reduce(
    (peak,d)=>Math.max(
      peak,
      d.scheduled_net_mm*input.areaM2/
      1000/input.efficiency
    ),0
  );

  return {
    irrigation_interval_days:intervalDays,
    initial_stock_restored:
      intervalDays>0&&Boolean(input.restoreInitialStock),
    initial_refill_gross_m3:
      initialRefillMm*input.areaM2/1000/input.efficiency,
    initial_refill_net_m3:
      initialRefillMm*input.areaM2/1000,
    potential_consumption_m3:
      potentialTotal*input.areaM2/1000,
    actual_consumption_m3:
      actualTotal*input.areaM2/1000,
    stress_days:stressDays,
    threshold_risk_days:thresholdDays,
    reduced_consumption_days:reducedDays,
    first_risk_date:firstRisk?.date??null,
    peak_regular_gross_m3:peakRegularGross,
    season_first_event:firstEvent?.date??null,
    crop:c,
    stage:input.stage,
    environment:input.environment,
    kc:indoor?null:kc,
    requested_root_depth_cm:requestedDepth,
    root_depth_cm:soil.depth,
    soil_depth_limited:soil.limited,
    soil_capacity_interpolated:soil.interpolated,
    capacity_mm:capacity,
    full_soil_capacity_mm:soil.capacity,
    wetted_fraction:wettedFraction,
    initial_fraction:input.initialFraction,
    irrigation_efficiency:input.efficiency,
    period_gross_irrigation_m3:total,
    useful_water_m3:useful,
    losses_m3:total-useful,
    peak_daily_irrigation_m3:peak,
    average_daily_irrigation_m3:total/daily.length,
    irrigation_days:events.length,
    first_irrigation_date:events[0]?.date??null,
    daily_requirements:daily,
    frost_days:daily.filter(d=>d.frost_warning).length,
    forecast_days:daily.length,
    balance_error_mm:maxError,
    peak_required_flow_l_s:{
      "8":peak/(8*3.6),
      "12":peak/(12*3.6),
      "24":peak/(24*3.6)
    },
    scenario_only:true
  };
}


// SONDI_AGRO_DRIP_V1
export function calculateDripHydraulics(
  count:number,
  emitterLph:number,
  volumeM3:number,
  sourceLps?:number
){
  if(
    !Number.isSafeInteger(count)||count<=0||
    !Number.isFinite(emitterLph)||emitterLph<=0||
    !Number.isFinite(volumeM3)||volumeM3<0||
    (sourceLps!==undefined&&(
      !Number.isFinite(sourceLps)||sourceLps<=0
    ))
  ){
    throw new Error("INVALID_DRIP_INPUT");
  }

  const totalLph=count*emitterLph;
  const totalM3h=totalLph/1000;

  if(!Number.isFinite(totalLph)||totalM3h<=0){
    throw new Error("INVALID_DRIP_FLOW");
  }

  const sourceM3h=sourceLps===undefined
    ?null:sourceLps*3.6;

  return {
    emitter_count:count,
    emitter_lph:emitterLph,
    system_lph:totalLph,
    system_m3h:totalM3h,
    system_lps:totalLph/3600,
    irrigation_hours:volumeM3/totalM3h,
    pump_hours:sourceM3h===null
      ?null:volumeM3/sourceM3h,
    direct_supply_possible:sourceM3h===null
      ?null:sourceM3h>=totalM3h,
    source_m3h:sourceM3h,
    maximum_simultaneous_emitters:sourceM3h===null
      ?null:Math.floor(sourceM3h*1000/emitterLph)
  };
}
