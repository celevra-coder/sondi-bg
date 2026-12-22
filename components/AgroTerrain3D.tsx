"use client";

import {useEffect,useRef,useState} from "react";

import type {
  Terrain3DData
} from "@/lib/agro/terrain-3d-geometry";

import type {
  TerrainColorMode,
  TerrainLegend
} from "@/lib/agro/terrain-3d-colors";

type ControlsApi={
  mode:(value:TerrainColorMode)=>void;
  scale:(value:number)=>void;
  reset:()=>void;
  top:()=>void;
  rotate:(value:boolean)=>void;
  zoom:(factor:number)=>void;
  resize:()=>void;
};

const modes=[
  {id:"elevation",label:"Височина"},
  {id:"slope",label:"Наклон"},
  {id:"aspect",label:"Изложение"}
] as const;

function fmt(value:number|null,digits=1){
  return typeof value==="number"&&Number.isFinite(value)
    ?value.toLocaleString("bg-BG",{
      maximumFractionDigits:digits
    })
    :"—";
}

export default function AgroTerrain3D({
  cadnum
}:{
  cadnum:string;
}){
  const [opened,setOpened]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [mode,setMode]=useState<TerrainColorMode>("elevation");
  const [scale,setScale]=useState(2);
  const [rotation,setRotation]=useState(false);
  const [legend,setLegend]=useState<TerrainLegend|null>(null);
  const [fullscreen,setFullscreen]=useState(false);
  const [retry,setRetry]=useState(0);

  const host=useRef<HTMLDivElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const tooltip=useRef<HTMLDivElement>(null);
  const actions=useRef<ControlsApi|null>(null);

  const currentMode=useRef<TerrainColorMode>("elevation");
  const currentScale=useRef(2);

  useEffect(()=>{
    function changed(){
      setFullscreen(
        document.fullscreenElement===panel.current
      );

      requestAnimationFrame(()=>{
        actions.current?.resize();
      });
    }

    document.addEventListener("fullscreenchange",changed);

    return ()=>{
      document.removeEventListener("fullscreenchange",changed);
    };
  },[]);

  useEffect(()=>{
    if(!opened||!cadnum)return;

    const container=host.current;

    if(!container)return;

    const controller=new AbortController();
    let disposed=false;
    const cleanup:Array<()=>void>=[];

    function release(){
      while(cleanup.length){
        try{
          cleanup.pop()?.();
        }catch{}
      }
    }

    async function initialize(element:HTMLDivElement){

      setError("");
      setLoading(true);
      setLegend(null);
      setRotation(false);

      try{
        const [
          THREE,
          controlsModule,
          geometryModule,
          colorModule,
          response
        ]=await Promise.all([
          import("three"),
          import("three/addons/controls/OrbitControls.js"),
          import("@/lib/agro/terrain-3d-geometry"),
          import("@/lib/agro/terrain-3d-colors"),
          fetch(
            `/api/agro/analysis?cadnum=${encodeURIComponent(cadnum)}&section=terrain_3d`,
            {
              cache:"no-store",
              signal:controller.signal
            }
          )
        ]);

        if(disposed)return;

        if(!response.ok){
          throw new Error("TERRAIN_REQUEST_FAILED");
        }

        const result=await response.json();

        if(disposed)return;

        if(
          result.status!=="ANALYSIS_READY"||
          result.section!=="terrain_3d"||
          result.cadnum!==cadnum||
          result.data?.cadnum!==cadnum||
          result.data?.status!=="TERRAIN_3D_READY"
        ){
          throw new Error("INVALID_TERRAIN_RESPONSE");
        }

        const data=result.data as Terrain3DData;

        const model=geometryModule.buildTerrainGeometry(data);

        const geometry=model.geometry;

        cleanup.push(()=>geometry.dispose());

        const scene=new THREE.Scene();

        scene.background=new THREE.Color("#edf5f6");

        const renderer=new THREE.WebGLRenderer({
          antialias:true,
          alpha:false,
          powerPreference:"high-performance"
        });

        cleanup.push(()=>{
          renderer.dispose();
          renderer.domElement.remove();
        });

        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio||1,2)
        );

        renderer.outputColorSpace=THREE.SRGBColorSpace;

        renderer.domElement.style.display="block";
        renderer.domElement.style.width="100%";
        renderer.domElement.style.height="100%";
        renderer.domElement.style.touchAction="none";

        element.replaceChildren(renderer.domElement);

        const camera=new THREE.PerspectiveCamera(
          42,1,0.1,100000
        );

        const controls=new controlsModule.OrbitControls(
          camera,
          renderer.domElement
        );

        cleanup.push(()=>controls.dispose());

        controls.enableDamping=true;
        controls.dampingFactor=0.08;
        controls.enablePan=true;
        controls.enableZoom=true;
        controls.enableRotate=true;
        controls.maxPolarAngle=Math.PI/2-0.025;
        controls.minPolarAngle=0.005;
        controls.autoRotateSpeed=1.1;

        const material=colorModule.createTerrainMaterial();

        cleanup.push(()=>material.dispose());

        const mesh=new THREE.Mesh(
          geometry,
          material
        );

        scene.add(mesh);

        const lightGroup=colorModule.createTerrainLights();

        scene.add(lightGroup);

        function applyColors(value:TerrainColorMode){
          const next=colorModule.applyTerrainColors(
            geometry,value
          );

          if(!disposed)setLegend(next);
        }

        applyColors(currentMode.current);

        const box=geometry.boundingBox;

        if(!box){
          throw new Error("MISSING_TERRAIN_BOUNDS");
        }

        const size=box.getSize(new THREE.Vector3());
        const center=box.getCenter(new THREE.Vector3());

        const horizontal=Math.max(size.x,size.z,1);

        const boundaryMap=new Map<
          string,
          {a:number;b:number;count:number}
        >();

        const indices=geometry.index;
        const positions=geometry.getAttribute("position");

        if(!indices){
          throw new Error("MISSING_TERRAIN_INDICES");
        }

        function addEdge(a:number,b:number){
          const key=a<b?`${a}:${b}`:`${b}:${a}`;
          const existing=boundaryMap.get(key);

          if(existing){
            existing.count++;
          }else{
            boundaryMap.set(key,{a,b,count:1});
          }
        }

        for(let i=0;i<indices.count;i+=3){
          const a=indices.getX(i);
          const b=indices.getX(i+1);
          const c=indices.getX(i+2);

          addEdge(a,b);
          addEdge(b,c);
          addEdge(c,a);
        }

        const edgePositions:number[]=[];

        boundaryMap.forEach(edge=>{
          if(edge.count!==1)return;

          for(const index of [edge.a,edge.b]){
            edgePositions.push(
              positions.getX(index),
              positions.getY(index)+horizontal*0.0008,
              positions.getZ(index)
            );
          }
        });

        const edgeGeometry=new THREE.BufferGeometry();

        edgeGeometry.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(edgePositions,3)
        );

        const edgeMaterial=new THREE.LineBasicMaterial({
          color:"#155b64",
          transparent:true,
          opacity:0.95
        });

        const outline=new THREE.LineSegments(
          edgeGeometry,edgeMaterial
        );

        mesh.add(outline);

        cleanup.push(()=>{
          edgeGeometry.dispose();
          edgeMaterial.dispose();
        });

        function target(){
          return new THREE.Vector3(
            center.x,
            center.y*currentScale.current,
            center.z
          );
        }

        function fit(top=false){
          const t=target();

          const fullHeight=size.y*currentScale.current;

          const radius=Math.max(
            1,
            Math.sqrt(
              size.x*size.x+
              size.z*size.z+
              fullHeight*fullHeight
            )/2
          );

          const verticalFov=THREE.MathUtils.degToRad(camera.fov);

          const horizontalFov=2*Math.atan(
            Math.tan(verticalFov/2)*camera.aspect
          );

          const distance=radius/
            Math.sin(Math.min(verticalFov,horizontalFov)/2)*1.13;

          controls.target.copy(t);

          const direction=top
            ?new THREE.Vector3(0,1,0.006)
            :new THREE.Vector3(0.85,0.9,1.15);

          direction.normalize().multiplyScalar(distance);

          camera.position.copy(t).add(direction);

          camera.near=Math.max(0.01,distance/10000);
          camera.far=Math.max(distance*100,1000);

          controls.minDistance=Math.max(0.5,radius*0.15);
          controls.maxDistance=distance*5;

          camera.updateProjectionMatrix();
          camera.lookAt(t);
          controls.update();
        }

        function resize(){
          const width=Math.max(element.clientWidth,1);
          const height=Math.max(element.clientHeight,1);

          camera.aspect=width/height;
          camera.updateProjectionMatrix();

          renderer.setSize(width,height,false);
        }

        resize();

        geometryModule.setTerrainVerticalScale(
          mesh,currentScale.current
        );

        fit();

        const observer=new ResizeObserver(()=>{
          if(disposed)return;
          resize();
        });

        observer.observe(element);

        cleanup.push(()=>observer.disconnect());

        const raycaster=new THREE.Raycaster();
        const pointer=new THREE.Vector2();

        function inspect(event:PointerEvent){
          const tip=tooltip.current;

          if(!tip||event.buttons!==0)return;

          const rect=renderer.domElement.getBoundingClientRect();

          if(!rect.width||!rect.height)return;

          pointer.x=
            ((event.clientX-rect.left)/rect.width)*2-1;

          pointer.y=
            -((event.clientY-rect.top)/rect.height)*2+1;

          raycaster.setFromCamera(pointer,camera);

          const hit=raycaster.intersectObject(mesh,false)[0];

          if(!hit){
            tip.style.display="none";
            return;
          }

          const local=mesh.worldToLocal(hit.point.clone());
          const elevation=local.y+model.baseHeight;

          tip.textContent=`${fmt(elevation,2)} м`;

          tip.style.display="block";

          tip.style.left=`${Math.max(
            5,
            Math.min(
              event.clientX-rect.left+12,
              rect.width-105
            )
          )}px`;

          tip.style.top=`${Math.max(
            5,
            event.clientY-rect.top-35
          )}px`;
        }

        function hideTip(){
          if(tooltip.current){
            tooltip.current.style.display="none";
          }
        }

        renderer.domElement.addEventListener(
          "pointermove",inspect
        );

        renderer.domElement.addEventListener(
          "pointerleave",hideTip
        );

        renderer.domElement.addEventListener(
          "pointerdown",hideTip
        );

        cleanup.push(()=>{
          renderer.domElement.removeEventListener(
            "pointermove",inspect
          );

          renderer.domElement.removeEventListener(
            "pointerleave",hideTip
          );

          renderer.domElement.removeEventListener(
            "pointerdown",hideTip
          );
        });

        actions.current={
          mode(value){
            applyColors(value);
          },

          scale(value){
            geometryModule.setTerrainVerticalScale(
              mesh,value
            );

            controls.target.copy(target());
            controls.update();
          },

          reset(){
            controls.autoRotate=false;
            fit();
          },

          top(){
            controls.autoRotate=false;
            fit(true);
          },

          rotate(value){
            controls.autoRotate=value;
          },

          zoom(factor){
            const offset=camera.position.clone().sub(
              controls.target
            );

            const next=THREE.MathUtils.clamp(
              offset.length()*factor,
              controls.minDistance,
              controls.maxDistance
            );

            offset.setLength(next);

            camera.position.copy(
              controls.target
            ).add(offset);

            controls.update();
          },

          resize
        };

        let frame=0;

        function animate(){
          if(disposed)return;

          controls.update();
          renderer.render(scene,camera);

          frame=requestAnimationFrame(animate);
        }

        animate();

        cleanup.push(()=>cancelAnimationFrame(frame));

        if(!disposed){
          setLoading(false);
        }

      }catch(err){
        if(disposed)return;

        release();

        actions.current=null;

        console.error("AGRO_TERRAIN_3D",err);

        setError(
          "Триизмерният модел не може да бъде зареден. Проверете връзката и поддръжката на WebGL."
        );

        setLoading(false);
      }
    }

    void initialize(container);

    return ()=>{
      disposed=true;
      controller.abort();
      actions.current=null;
      release();
    };

  },[opened,cadnum,retry]);

  function changeMode(value:TerrainColorMode){
    currentMode.current=value;
    setMode(value);
    actions.current?.mode(value);
  }

  function changeScale(value:number){
    currentScale.current=value;
    setScale(value);
    actions.current?.scale(value);
  }

  async function toggleFullscreen(){
    try{
      if(document.fullscreenElement){
        await document.exitFullscreen();
      }else if(panel.current?.requestFullscreen){
        await panel.current.requestFullscreen();
      }
    }catch{
      setError("Целият екран не е достъпен в този браузър.");
    }
  }

  const buttonClass=
    "rounded-lg border border-[#c9dce0] bg-white px-3 py-2 text-xs font-semibold text-[#176b76] transition hover:bg-[#eaf5f5]";

  const activeClass=
    "rounded-lg border border-[#247d87] bg-[#247d87] px-3 py-2 text-xs font-semibold text-white";

  return (
    <section
      ref={panel}
      className={`min-w-0 overflow-hidden rounded-2xl border border-[#c9dce0] bg-white ${
        fullscreen?"flex h-screen flex-col overflow-y-auto":""
      }`}>

      <div className="flex flex-wrap items-center justify-between gap-3 p-4">

        <div>
          <h3 className="text-lg font-bold text-[#176b76]">
            3D модел на имота
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Интерактивен изглед на релефа
          </p>
        </div>

        <button type="button"
          className="rounded-xl bg-[#247d87] px-5 py-3 text-sm font-semibold text-white hover:bg-[#176b76]"
          onClick={()=>{
            if(fullscreen&&document.fullscreenElement){
              void document.exitFullscreen();
            }
            setOpened(v=>!v);
          }}>
          {opened?"Скрий модела":"Отвори 3D модела"}
        </button>

      </div>

      {opened&&(
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">

            <div className="flex flex-wrap gap-2">
              {modes.map(item=>(
                <button key={item.id}
                  type="button"
                  aria-pressed={mode===item.id}
                  className={mode===item.id?activeClass:buttonClass}
                  onClick={()=>changeMode(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">
                Вертикален мащаб
              </span>

              {[1,2,5,10].map(value=>(
                <button key={value}
                  type="button"
                  aria-pressed={scale===value}
                  className={scale===value?activeClass:buttonClass}
                  onClick={()=>changeScale(value)}>
                  ×{value}
                </button>
              ))}
            </div>
          </div>

          <div className={`relative min-h-[300px] overflow-hidden bg-[#edf5f6] ${
            fullscreen?"flex-1":"h-[360px] sm:h-[480px]"
          }`}>

            <div ref={host} className="absolute inset-0"/>

            <div ref={tooltip}
              className="pointer-events-none absolute z-10 hidden rounded-lg bg-[#123e46] px-3 py-2 text-xs font-semibold text-white shadow-lg"/>

            {loading&&(
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#edf5f6]">

                <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#c9dce0] border-t-[#247d87]"/>

                <div className="text-sm font-medium text-[#176b76]">
                  Изграждане на триизмерния релеф...
                </div>

              </div>
            )}

            {!loading&&!error&&(
              <>
                <div className="absolute right-3 top-3 flex flex-col gap-2">

                  <button type="button"
                    aria-label="Приближи"
                    className="h-10 w-10 rounded-xl bg-white text-xl font-bold text-[#176b76] shadow-md"
                    onClick={()=>actions.current?.zoom(0.8)}>
                    +
                  </button>

                  <button type="button"
                    aria-label="Отдалечи"
                    className="h-10 w-10 rounded-xl bg-white text-xl font-bold text-[#176b76] shadow-md"
                    onClick={()=>actions.current?.zoom(1.25)}>
                    −
                  </button>

                </div>

                <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/90 px-3 py-2 text-xs text-slate-600 shadow-sm">
                  Мащаб по височина ×{scale}
                </div>
              </>
            )}

            {error&&(
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#edf5f6] p-5 text-center">

                <p className="text-sm text-slate-600">{error}</p>

                <button type="button"
                  className={activeClass}
                  onClick={()=>setRetry(v=>v+1)}>
                  Опитай отново
                </button>

              </div>
            )}

          </div>

          <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">

            <button type="button"
              className={rotation?activeClass:buttonClass}
              onClick={()=>{
                const next=!rotation;
                setRotation(next);
                actions.current?.rotate(next);
              }}>
              {rotation?"Спри въртенето":"Автоматично въртене"}
            </button>

            <button type="button"
              className={buttonClass}
              onClick={()=>{
                setRotation(false);
                actions.current?.top();
              }}>
              Изглед отгоре
            </button>

            <button type="button"
              className={buttonClass}
              onClick={()=>{
                setRotation(false);
                actions.current?.reset();
              }}>
              Начален изглед
            </button>

            <button type="button"
              className={buttonClass}
              onClick={()=>void toggleFullscreen()}>
              {fullscreen?"Изход от цял екран":"Цял екран"}
            </button>

          </div>

          {legend&&(
            <div className="space-y-3 p-4">

              <div className="text-sm font-semibold text-[#176b76]">
                {legend.title}
              </div>

              {legend.continuous?(
                <>
                  <div className="h-4 rounded-full"
                    style={{
                      background:legend.items.filter(
                        item=>item.value!==undefined
                      ).length>1
                        ?`linear-gradient(to right, ${
                          legend.items
                            .filter(item=>item.value!==undefined)
                            .map(item=>item.color)
                            .join(",")
                        })`
                        :legend.items[0]?.color
                    }}/>

                  <div className="flex justify-between gap-2 text-xs text-slate-600">

                    <span>
                      {legend.items.find(
                        item=>item.value!==undefined
                      )?.label??"—"}
                    </span>

                    <span>
                      {legend.items.filter(
                        item=>item.value!==undefined
                      ).slice(-1)[0]?.label??"—"}
                    </span>

                  </div>

                  {legend.missingVertices>0&&(
                    <span className="text-xs text-slate-500">
                      Сиво — няма данни
                    </span>
                  )}

                </>
              ):(
                <div className="flex flex-wrap gap-x-5 gap-y-3">
                  {legend.items.map(item=>(
                    <div key={item.label}
                      className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="h-3 w-3 rounded-sm"
                        style={{backgroundColor:item.color}}/>
                      {item.label}
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs leading-5 text-slate-500">
                Завъртете с мишката или с пръст.
                Приближете с колелцето или с два пръста.
              </p>

            </div>
          )}
        </>
      )}
    </section>
  );
}