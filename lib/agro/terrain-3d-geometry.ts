import * as THREE from "three";
import earcut from "earcut";

export type TerrainValue=number|null;
export type TerrainMatrix=TerrainValue[][];
export type TerrainXY=[number,number];

export type Terrain3DData={
  status:string;
  cadnum:string;
  source:string;
  nominal_resolution_m:number;
  parcel_area_m2:number;
  geometry:{
    type:"Polygon"|"MultiPolygon";
    coordinates:TerrainXY[][]|TerrainXY[][][];
  };
  bounds_m:number[];
  grid:{
    rows:number;
    cols:number;
    x_m:TerrainMatrix;
    y_m:TerrainMatrix;
    elevation_m:TerrainMatrix;
    slope_deg:TerrainMatrix;
    slope_percent:TerrainMatrix;
    aspect_deg:TerrainMatrix;
    parcel_intersection_mask:number[][];
    valid_parcel_cells:number;
    missing_parcel_cells:number;
  };
  parcel_elevation:{
    minimum:number;
    maximum:number;
    range:number;
  };
};

type Point={
  x:number;
  y:number;
};

type Vertex=Point&{
  h:number;
  slope:TerrainValue;
  aspect:TerrainValue;
};

type Triangle=[Point,Point,Point];

function finite(v:unknown):v is number{
  return typeof v==="number"&&Number.isFinite(v);
}

function cross(a:Point,b:Point,c:Point){
  return (b.x-a.x)*(c.y-a.y)-
    (b.y-a.y)*(c.x-a.x);
}

function triangleArea(a:Point,b:Point,c:Point){
  return Math.abs(cross(a,b,c))*0.5;
}

function bounds(points:Point[]){
  let minX=Infinity,minY=Infinity;
  let maxX=-Infinity,maxY=-Infinity;

  for(const p of points){
    minX=Math.min(minX,p.x);
    minY=Math.min(minY,p.y);
    maxX=Math.max(maxX,p.x);
    maxY=Math.max(maxY,p.y);
  }

  return {minX,minY,maxX,maxY};
}

function intersectLine(
  p:Point,q:Point,a:Point,b:Point
):Point{
  const d1=cross(a,b,p);
  const d2=cross(a,b,q);
  const denominator=d1-d2;

  if(Math.abs(denominator)<1e-14)return p;

  const t=Math.max(0,Math.min(1,d1/denominator));

  return {
    x:p.x+(q.x-p.x)*t,
    y:p.y+(q.y-p.y)*t
  };
}

function clipTriangle(
  subject:Triangle,
  clip:Triangle
):Point[]{
  let output:Point[]=[...subject];

  const orientation=cross(
    clip[0],clip[1],clip[2]
  )>=0?1:-1;

  for(let i=0;i<3;i++){
    const a=clip[i];
    const b=clip[(i+1)%3];

    const input=output;
    output=[];

    if(!input.length)break;

    let previous=input[input.length-1];

    for(const current of input){
      const currentInside=
        orientation*cross(a,b,current)>=-1e-9;

      const previousInside=
        orientation*cross(a,b,previous)>=-1e-9;

      if(currentInside){
        if(!previousInside){
          output.push(
            intersectLine(previous,current,a,b)
          );
        }
        output.push(current);
      }else if(previousInside){
        output.push(
          intersectLine(previous,current,a,b)
        );
      }

      previous=current;
    }
  }

  return output;
}

function interpolate(
  p:Point,
  a:Vertex,b:Vertex,c:Vertex
):Vertex{
  const denominator=cross(a,b,c);

  if(Math.abs(denominator)<1e-12){
    throw new Error("DEGENERATE_TERRAIN_TRIANGLE");
  }

  const wa=cross(p,b,c)/denominator;
  const wb=cross(a,p,c)/denominator;
  const wc=1-wa-wb;

  const h=wa*a.h+wb*b.h+wc*c.h;

  const slope=
    finite(a.slope)&&finite(b.slope)&&finite(c.slope)
      ?wa*a.slope+wb*b.slope+wc*c.slope
      :null;

  let aspect:TerrainValue=null;

  if(finite(a.aspect)&&finite(b.aspect)&&finite(c.aspect)){
    const rad=Math.PI/180;

    const east=
      wa*Math.sin(a.aspect*rad)+
      wb*Math.sin(b.aspect*rad)+
      wc*Math.sin(c.aspect*rad);

    const north=
      wa*Math.cos(a.aspect*rad)+
      wb*Math.cos(b.aspect*rad)+
      wc*Math.cos(c.aspect*rad);

    if(Math.hypot(east,north)>1e-8){
      aspect=(Math.atan2(east,north)/rad+360)%360;
    }
  }

  return {
    x:p.x,
    y:p.y,
    h,
    slope,
    aspect
  };
}

function triangulateParcel(data:Terrain3DData){
  const polygons:TerrainXY[][][]=
    data.geometry.type==="Polygon"
      ?[data.geometry.coordinates as TerrainXY[][]]
      :data.geometry.coordinates as TerrainXY[][][];

  const triangles:Triangle[]=[];

  for(const polygon of polygons){
    const points:Point[]=[];
    const flattened:number[]=[];
    const holes:number[]=[];

    for(let i=0;i<polygon.length;i++){
      const ring=polygon[i].slice();

      if(ring.length>1){
        const first=ring[0];
        const last=ring[ring.length-1];

        if(first[0]===last[0]&&first[1]===last[1]){
          ring.pop();
        }
      }

      if(ring.length<3){
        throw new Error("INVALID_PARCEL_RING");
      }

      if(i>0)holes.push(points.length);

      for(const xy of ring){
        if(!finite(xy[0])||!finite(xy[1])){
          throw new Error("INVALID_PARCEL_COORDINATE");
        }

        points.push({x:xy[0],y:xy[1]});
        flattened.push(xy[0],xy[1]);
      }
    }

    const indices=earcut(flattened,holes,2);

    for(let i=0;i<indices.length;i+=3){
      const a=points[indices[i]];
      const b=points[indices[i+1]];
      const c=points[indices[i+2]];

      if(triangleArea(a,b,c)>1e-10){
        triangles.push([a,b,c]);
      }
    }
  }

  if(!triangles.length){
    throw new Error("PARCEL_TRIANGULATION_FAILED");
  }

  return triangles;
}

export function buildTerrainGeometry(data:Terrain3DData){
  if(data.status!=="TERRAIN_3D_READY"){
    throw new Error("TERRAIN_DATA_NOT_READY");
  }

  const g=data.grid;

  if(
    !Number.isInteger(g.rows)||
    !Number.isInteger(g.cols)||
    g.rows<2||g.cols<2||
    g.rows*g.cols>100000
  ){
    throw new Error("INVALID_TERRAIN_GRID");
  }

  const matrices=[
    g.x_m,g.y_m,g.elevation_m,
    g.slope_deg,g.aspect_deg
  ];

  for(const matrix of matrices){
    if(
      !Array.isArray(matrix)||
      matrix.length!==g.rows||
      matrix.some(r=>!Array.isArray(r)||r.length!==g.cols)
    ){
      throw new Error("INVALID_MATRIX_DIMENSIONS");
    }
  }

  const parcelTriangles=triangulateParcel(data);

  const parcelParts=parcelTriangles.map(t=>({
    triangle:t,
    box:bounds(t)
  }));

  const parcelArea=parcelTriangles.reduce(
    (sum,t)=>sum+triangleArea(t[0],t[1],t[2]),0
  );

  if(
    !finite(data.parcel_area_m2)||
    data.parcel_area_m2<=0||
    Math.abs(parcelArea-data.parcel_area_m2)>
      Math.max(0.1,data.parcel_area_m2*0.0001)
  ){
    throw new Error("PARCEL_TRIANGULATION_AREA_MISMATCH");
  }

  const positions:number[]=[];
  const elevations:number[]=[];
  const slopes:number[]=[];
  const aspects:number[]=[];
  const slopeValid:number[]=[];
  const aspectValid:number[]=[];
  const indices:number[]=[];

  const vertexLookup=new Map<string,number>();

  let surfaceArea2D=0;
  let minimum=Infinity;
  let maximum=-Infinity;

  let minPoint:Vertex|null=null;
  let maxPoint:Vertex|null=null;

  const baseHeight=data.parcel_elevation.minimum;

  if(!finite(baseHeight)){
    throw new Error("INVALID_BASE_HEIGHT");
  }

  function gridVertex(row:number,col:number):Vertex|null{
    const x=g.x_m[row][col];
    const y=g.y_m[row][col];
    const h=g.elevation_m[row][col];

    if(!finite(x)||!finite(y)||!finite(h))return null;

    return {
      x,y,h,
      slope:g.slope_deg[row][col],
      aspect:g.aspect_deg[row][col]
    };
  }

  function addVertex(v:Vertex){
    const key=[
      Math.round(v.x*100000),
      Math.round(v.y*100000),
      Math.round(v.h*100000)
    ].join(":");

    const existing=vertexLookup.get(key);

    if(existing!==undefined)return existing;

    const index=elevations.length;

    positions.push(
      v.x,
      v.h-baseHeight,
      -v.y
    );

    elevations.push(v.h);
    slopes.push(finite(v.slope)?v.slope:0);
    aspects.push(finite(v.aspect)?v.aspect:0);
    slopeValid.push(finite(v.slope)?1:0);
    aspectValid.push(finite(v.aspect)?1:0);

    if(v.h<minimum){
      minimum=v.h;
      minPoint=v;
    }

    if(v.h>maximum){
      maximum=v.h;
      maxPoint=v;
    }

    vertexLookup.set(key,index);
    return index;
  }

  function processTriangle(
    a:Vertex|null,
    b:Vertex|null,
    c:Vertex|null
  ){
    if(!a||!b||!c)return;

    const tri:Triangle=[a,b,c];
    const box=bounds(tri);

    for(const part of parcelParts){
      const other=part.box;

      if(
        other.maxX<box.minX||
        other.minX>box.maxX||
        other.maxY<box.minY||
        other.minY>box.maxY
      )continue;

      const clipped=clipTriangle(tri,part.triangle);

      if(clipped.length<3)continue;

      const first=interpolate(clipped[0],a,b,c);

      for(let i=1;i<clipped.length-1;i++){
        const second=interpolate(clipped[i],a,b,c);
        const third=interpolate(clipped[i+1],a,b,c);

        const area=triangleArea(first,second,third);

        if(area<1e-8)continue;

        const ia=addVertex(first);
        const ib=addVertex(second);
        const ic=addVertex(third);

        if(ia===ib||ib===ic||ic===ia)continue;

        if(cross(first,second,third)>0){
          indices.push(ia,ib,ic);
        }else{
          indices.push(ia,ic,ib);
        }

        surfaceArea2D+=area;
      }
    }
  }

  for(let r=0;r<g.rows-1;r++){
    for(let c=0;c<g.cols-1;c++){
      const a=gridVertex(r,c);
      const b=gridVertex(r,c+1);
      const d=gridVertex(r+1,c);
      const e=gridVertex(r+1,c+1);

      processTriangle(a,b,e);
      processTriangle(a,e,d);
    }
  }

  if(!positions.length||!indices.length){
    throw new Error("EMPTY_TERRAIN_SURFACE");
  }

  const coverage=100*surfaceArea2D/parcelArea;

  if(coverage>100.01){
    throw new Error("TERRAIN_SURFACE_OVERLAP");
  }

  const geometry=new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions,3)
  );

  geometry.setAttribute(
    "elevation",
    new THREE.Float32BufferAttribute(elevations,1)
  );

  geometry.setAttribute(
    "slope",
    new THREE.Float32BufferAttribute(slopes,1)
  );

  geometry.setAttribute(
    "aspect",
    new THREE.Float32BufferAttribute(aspects,1)
  );

  geometry.setAttribute(
    "slopeValid",
    new THREE.Float32BufferAttribute(slopeValid,1)
  );

  geometry.setAttribute(
    "aspectValid",
    new THREE.Float32BufferAttribute(aspectValid,1)
  );

  geometry.setIndex(indices);

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return {
    geometry,
    baseHeight,
    minimum,
    maximum,
    minPoint:minPoint as Vertex|null,
    maxPoint:maxPoint as Vertex|null,
    parcelArea,
    surfaceArea2D,
    coveragePercent:coverage,
    vertexCount:elevations.length,
    triangleCount:indices.length/3,
    parcelTriangleCount:parcelTriangles.length,
    verticalScale:1
  };
}

export function setTerrainVerticalScale(
  mesh:THREE.Mesh,
  scale:number
){
  if(!finite(scale)||scale<1||scale>20){
    throw new Error("INVALID_VERTICAL_SCALE");
  }

  mesh.scale.y=scale;
  mesh.updateMatrixWorld(true);
}