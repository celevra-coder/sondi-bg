
"use client";

import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import data from "@/data/greece/gr-home-salinity.json";

const options = [
  ["ec_low","Χαμηλή αγωγιμότητα","#168b65"],
  ["ec_moderate","Μέτρια αγωγιμότητα","#d19a23"],
  ["ec_high","Υψηλή αγωγιμότητα","#d74444"],
  ["cl_high","Υψηλά χλωριόντα","#a74b93"],
  ["sar","Διαθέσιμος δείκτης SAR","#2379b8"],
  ["coastal","Παράκτιες ενδείξεις","#df7137"]
] as const;

type Group = typeof options[number][0];

const explanations: Record<Group,string> = {
  ec_low:
    "Χαμηλότερη συγκέντρωση διαλυμένων αλάτων σύμφωνα με τις διαθέσιμες ιστορικές μετρήσεις.",
  ec_moderate:
    "Η χρήση για άρδευση εξαρτάται από την καλλιέργεια, το έδαφος και τη διαχείριση των αλάτων.",
  ec_high:
    "Αυξημένη ηλεκτρική αγωγιμότητα. Απαιτείται αξιολόγηση της καταλληλότητας για άρδευση.",
  cl_high:
    "Αυξημένα χλωριόντα, με πιθανές επιπτώσεις σε ευαίσθητες καλλιέργειες.",
  sar:
    "Ο δείκτης SAR βοηθά στην αξιολόγηση της επίδρασης του νατρίου στη δομή του εδάφους.",
  coastal:
    "Αυξημένη αγωγιμότητα ή χλωριόντα σε απόσταση έως 5 km από την ακτή. Δεν αποδεικνύουν από μόνα τους θαλάσσια διείσδυση."
};

export default function SondiGreekSalinity(){

  const [selected,setSelected] =
    useState<Group>("ec_high");

  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(()=>{

    const element = canvas.current;

    if(!element) return;

    const draw = ()=>{

      const bounds = element.getBoundingClientRect();

      const dpr = Math.min(window.devicePixelRatio || 1,2);

      element.width = Math.max(1,bounds.width*dpr);
      element.height = Math.max(1,bounds.height*dpr);

      const ctx = element.getContext("2d");

      if(!ctx) return;

      ctx.scale(dpr,dpr);

      const w = bounds.width;
      const h = bounds.height;

      ctx.fillStyle = "#e5f2f5";
      ctx.fillRect(0,0,w,h);

      const west = 18.5;
      const east = 30.5;
      const south = 34;
      const north = 42.5;

      const sx = (w-30)/(east-west);
      const sy = (h-30)/(north-south);

      ctx.strokeStyle = "#c8dfe5";
      ctx.lineWidth = 0.6;

      for(let lon=20;lon<=30;lon+=2){

        const x = 15+(lon-west)*sx;

        ctx.beginPath();
        ctx.moveTo(x,15);
        ctx.lineTo(x,h-15);
        ctx.stroke();
      }

      for(let lat=34;lat<=42;lat+=2){

        const y = 15+(north-lat)*sy;

        ctx.beginPath();
        ctx.moveTo(15,y);
        ctx.lineTo(w-15,y);
        ctx.stroke();
      }

      const values = data.groups[selected];

      ctx.fillStyle =
        options.find(item=>item[0]===selected)?.[2]
        || "#16879c";

      ctx.globalAlpha = 0.72;

      for(let i=0;i<values.length;i+=2){

        const x = 15+(values[i]-west)*sx;
        const y = 15+(north-values[i+1])*sy;

        ctx.beginPath();
        ctx.arc(x,y,1.8,0,Math.PI*2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    };

    draw();

    const observer = new ResizeObserver(draw);

    observer.observe(element);

    return ()=>observer.disconnect();

  },[selected]);

  return (
    <section
      data-gr-home-salinity="true"
      className="mx-auto max-w-[1320px] px-5 py-12 md:px-8"
    >
      <div className="overflow-hidden rounded-[30px] border border-[#b9dbe3] bg-[#edf7f8] p-5 text-[#163f49] shadow-sm md:p-9">

        <div className="text-xs font-semibold tracking-widest text-[#16879c]">
          SONDI · ΕΛΛΑΔΑ
        </div>

        <h2 className="mt-3 text-3xl font-semibold md:text-5xl">
          Υφαλμύρωση και χημική σύσταση
        </h2>

        <p className="mt-4 max-w-3xl leading-relaxed text-[#41636c]">
          Εξερευνήστε ιστορικά δεδομένα για την ποιότητα
          των υπόγειων υδάτων, την άρδευση και τη
          συγκέντρωση διαλυμένων αλάτων στην Ελλάδα.
        </p>

        <div className="my-7 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["41.491","Σημεία χημικών δεδομένων"],
            ["41.455","Σημεία αγωγιμότητας"],
            ["9.853","Σημεία με δείκτη SAR"],
            ["14","Δείκτες στον χάρτη"]
          ].map(([value,label])=>(
            <div key={label} className="rounded-2xl border border-[#c6e0e5] bg-white/80 p-4">
              <div className="text-2xl font-semibold text-[#117c8c]">
                {value}
              </div>
              <div className="mt-1 text-sm">{label}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">

          <div className="overflow-hidden rounded-2xl border border-[#c0dce3] bg-[#e5f2f5]">

            <canvas
              ref={canvas}
              aria-label="Γεωγραφική κατανομή χημικών μετρήσεων"
              className="block h-[340px] w-full md:h-[420px]"
            />

            <div className="border-t border-[#c0dce3] px-4 py-3 text-xs">
              Γεωγραφική κατανομή ιστορικών σημείων
            </div>

          </div>

          <div className="flex flex-col gap-3">

            {options.map(([key,label,color])=>(
              <button
                key={key}
                type="button"
                aria-pressed={selected===key}
                data-gr-home-chemical-filter={key}
                onClick={()=>setSelected(key)}
                className={
                  "flex items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm transition " +
                  (selected===key
                    ?"border-[#16879c] bg-white shadow-sm"
                    :"border-[#c6e0e5] bg-white/50 hover:bg-white")
                }
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{background:color}}
                  />
                  {label}
                </span>

                <strong>
                  {data.counts[key].toLocaleString("el-GR")}
                </strong>

              </button>
            ))}

            <p
              data-gr-home-chemical-explanation
              className="rounded-xl bg-white/80 p-4 text-sm leading-relaxed"
            >
              {explanations[selected]}
            </p>

            <Link
              href="/gr/map"
              className="rounded-xl bg-[#137d8d] px-5 py-4 text-center font-semibold text-white"
            >
              Εξερευνήστε τον χάρτη
            </Link>

          </div>
        </div>

        <p className="mt-5 text-xs leading-relaxed text-[#526e75]">
          Οι κατηγορίες βασίζονται σε ιστορικές παρατηρήσεις
          και ενδεικτικά όρια άρδευσης. Οι μονάδες ορισμένων
          παραμέτρων είναι υπό επιβεβαίωση.
        </p>

      </div>
    </section>
  );
}
