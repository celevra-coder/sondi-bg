import * as THREE from "three";

export type TerrainColorMode=
  "elevation"|"slope"|"aspect";

export type TerrainLegendItem={
  label:string;
  color:string;
  value?:number;
};

export type TerrainLegend={
  title:string;
  unit:string;
  minimum:number|null;
  maximum:number|null;
  items:TerrainLegendItem[];
  continuous:boolean;
  missingVertices:number;
};

export const TERRAIN_MODES=[
  {id:"elevation",label:"Височина"},
  {id:"slope",label:"Наклон"},
  {id:"aspect",label:"Изложение"}
] as const;

export const TERRAIN_HEIGHT_COLORS=[
  "#236b48",
  "#57965a",
  "#91b968",
  "#c8cc83",
  "#e3d19a",
  "#d6ac70",
  "#b98250",
  "#83563b"
];

export const TERRAIN_SLOPE_COLORS=[
  "#29855d",
  "#7eb75e",
  "#d0cf58",
  "#eca44d",
  "#d9663f",
  "#aa3638",
  "#702f42"
];

export const TERRAIN_ASPECT=[
  {label:"Север",short:"С",color:"#2867ac"},
  {label:"Североизток",short:"СИ",color:"#28a1c0"},
  {label:"Изток",short:"И",color:"#36a77d"},
  {label:"Югоизток",short:"ЮИ",color:"#b0ba4c"},
  {label:"Юг",short:"Ю",color:"#efad3b"},
  {label:"Югозапад",short:"ЮЗ",color:"#dc7045"},
  {label:"Запад",short:"З",color:"#aa5486"},
  {label:"Северозапад",short:"СЗ",color:"#725cb0"}
];

export const TERRAIN_MISSING_COLOR="#a8b3b8";

const slopeStops=[0,2,5,10,15,25,40];

function format(value:number,digits=1){
  return value.toLocaleString("bg-BG",{
    maximumFractionDigits:digits
  });
}

function clamp(value:number,min:number,max:number){
  return Math.min(max,Math.max(min,value));
}

function gradient(
  colors:string[],
  fraction:number
){
  const t=clamp(fraction,0,1)*(colors.length-1);

  const first=Math.floor(t);
  const second=Math.min(first+1,colors.length-1);

  return new THREE.Color(colors[first]).lerp(
    new THREE.Color(colors[second]),
    t-first
  );
}

function slopeColor(value:number){
  const v=Math.max(0,value);

  for(let i=1;i<slopeStops.length;i++){
    if(v<=slopeStops[i]){
      const fraction=
        (v-slopeStops[i-1])/
        (slopeStops[i]-slopeStops[i-1]);

      return new THREE.Color(
        TERRAIN_SLOPE_COLORS[i-1]
      ).lerp(
        new THREE.Color(TERRAIN_SLOPE_COLORS[i]),
        fraction
      );
    }
  }

  return new THREE.Color(
    TERRAIN_SLOPE_COLORS[
      TERRAIN_SLOPE_COLORS.length-1
    ]
  );
}

export function terrainAspectIndex(angle:number){
  if(!Number.isFinite(angle))return -1;

  const normalized=((angle%360)+360)%360;

  return Math.floor((normalized+22.5)/45)%8;
}

export function terrainAspectName(angle:number|null){
  if(angle===null||!Number.isFinite(angle)){
    return "Без определено изложение";
  }

  const index=terrainAspectIndex(angle);

  return TERRAIN_ASPECT[index]?.label??
    "Без определено изложение";
}

export function applyTerrainColors(
  geometry:THREE.BufferGeometry,
  mode:TerrainColorMode
):TerrainLegend{

  const attribute=geometry.getAttribute(mode);

  if(!attribute||attribute.count===0){
    throw new Error("TERRAIN_COLOR_ATTRIBUTE_MISSING");
  }

  const validAttribute=
    mode==="slope"
      ?geometry.getAttribute("slopeValid")
      :mode==="aspect"
        ?geometry.getAttribute("aspectValid")
        :null;

  let minimum=Infinity;
  let maximum=-Infinity;
  let missingVertices=0;

  const count=attribute.count;

  const valid=(i:number)=>{
    const value=attribute.getX(i);

    return Number.isFinite(value)&&
      (!validAttribute||validAttribute.getX(i)>0.5);
  };

  for(let i=0;i<count;i++){
    if(!valid(i)){
      missingVertices++;
      continue;
    }

    const value=attribute.getX(i);

    minimum=Math.min(minimum,value);
    maximum=Math.max(maximum,value);
  }

  const hasData=Number.isFinite(minimum)&&
    Number.isFinite(maximum);

  const values=new Float32Array(count*3);

  for(let i=0;i<count;i++){
    let color:THREE.Color;

    if(!valid(i)||!hasData){
      color=new THREE.Color(TERRAIN_MISSING_COLOR);
    }else{
      const value=attribute.getX(i);

      if(mode==="elevation"){
        const fraction=maximum>minimum
          ?(value-minimum)/(maximum-minimum)
          :0.5;

        color=gradient(
          TERRAIN_HEIGHT_COLORS,
          fraction
        );
      }else if(mode==="slope"){
        color=slopeColor(value);
      }else{
        const index=terrainAspectIndex(value);

        color=new THREE.Color(
          TERRAIN_ASPECT[index]?.color??
          TERRAIN_MISSING_COLOR
        );
      }
    }

    values[i*3]=color.r;
    values[i*3+1]=color.g;
    values[i*3+2]=color.b;
  }

  const existing=geometry.getAttribute("color");

  if(existing&&existing.count===count&&existing.itemSize===3){
    for(let i=0;i<count;i++){
      existing.setXYZ(
        i,
        values[i*3],
        values[i*3+1],
        values[i*3+2]
      );
    }

    existing.needsUpdate=true;
  }else{
    geometry.setAttribute(
      "color",
      new THREE.BufferAttribute(values,3)
    );
  }

  let items:TerrainLegendItem[]=[];

  if(hasData&&mode==="elevation"){
    items=maximum===minimum
      ?[{
        label:format(minimum)+" м",
        color:"#"+gradient(
          TERRAIN_HEIGHT_COLORS,0.5
        ).getHexString(),
        value:minimum
      }]
      :TERRAIN_HEIGHT_COLORS.map((color,i)=>{
        const fraction=i/(TERRAIN_HEIGHT_COLORS.length-1);

        const value=minimum+
          fraction*(maximum-minimum);

        return {
          label:format(value)+" м",
          color,
          value
        };
      });
  }

  if(hasData&&mode==="slope"){
    items=TERRAIN_SLOPE_COLORS.map((color,i)=>({
      label:i===slopeStops.length-1
        ?`${slopeStops[i]}°+`
        :`${slopeStops[i]}°`,
      color,
      value:slopeStops[i]
    }));
  }

  if(hasData&&mode==="aspect"){
    items=TERRAIN_ASPECT.map(item=>({
      label:item.label,
      color:item.color
    }));
  }

  if(missingVertices>0){
    items.push({
      label:mode==="aspect"
        ?"Без определено изложение"
        :"Няма данни",
      color:TERRAIN_MISSING_COLOR
    });
  }

  return {
    title:mode==="elevation"
      ?"Надморска височина"
      :mode==="slope"
        ?"Наклон на терена"
        :"Изложение на склоновете",
    unit:mode==="elevation"?"м":"°",
    minimum:hasData?minimum:null,
    maximum:hasData?maximum:null,
    items,
    continuous:mode!=="aspect",
    missingVertices
  };
}

export function createTerrainMaterial(){
  return new THREE.MeshStandardMaterial({
    vertexColors:true,
    roughness:0.92,
    metalness:0,
    flatShading:false,
    side:THREE.DoubleSide
  });
}

export function createTerrainLights(){
  const group=new THREE.Group();

  const hemisphere=new THREE.HemisphereLight(
    0xffffff,
    0xd9e1d3,
    1.65
  );

  const sunlight=new THREE.DirectionalLight(
    0xfff4df,
    1.85
  );

  sunlight.position.set(-120,200,90);

  const fill=new THREE.DirectionalLight(
    0xd9edff,
    0.55
  );

  fill.position.set(100,70,-100);

  group.add(hemisphere,sunlight,fill);

  return group;
}