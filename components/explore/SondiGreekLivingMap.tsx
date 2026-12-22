
"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./SondiGreekLivingMap.module.css";
import nationalOutline from "@/data/greece/gr-home-outline.json";

const categories = [
  ["boreholes", "Γεωτρήσεις", "#42d5ed"],
  ["wells", "Πηγάδια", "#7ee4ae"],
  ["springs", "Πηγές", "#9ebdff"],
  ["thermal", "Γεωθερμία", "#ffad68"],
  ["monitoring", "Παρακολούθηση", "#d6a5ff"],
  ["profiles", "Λιθολογία", "#f7e28e"]
] as const;

export default function SondiGreekLivingMap({
  groups
}: {
  groups: Record<string, number[]>
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState("all");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => setVisible(entries.some(e => e.isIntersecting))
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !visible) return;

    function draw() {
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = rect.width;
      const h = rect.height;
      if (!w || !h) return;

      element.width = Math.round(w * dpr);
      element.height = Math.round(h * dpr);

      const ctx = element.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const west = 18.5;
      const east = 30.5;
      const south = 34;
      const north = 42.5;
      const factor = Math.cos(38.5 * Math.PI / 180);
      const scale = Math.min(
        (w - 30) / ((east-west)*factor),
        (h - 30) / (north-south)
      );
      const x = (lon: number) =>
        w/2 + (lon-(west+east)/2)*scale*factor;
      const y = (lat: number) =>
        h/2 - (lat-(south+north)/2)*scale;

      ctx.strokeStyle = "#b7e9ff15";
      ctx.lineWidth = 1;

      for (let lon=20; lon<=30; lon+=2) {
        ctx.beginPath();
        ctx.moveTo(x(lon), y(south));
        ctx.lineTo(x(lon), y(north));
        ctx.stroke();
      }

      for (let lat=35; lat<=42; lat++) {
        ctx.beginPath();
        ctx.moveTo(x(west), y(lat));
        ctx.lineTo(x(east), y(lat));
        ctx.stroke();
      }

      
      // SONDI_GR_HOME_OUTLINE_V1
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#69aeb31c";
      ctx.strokeStyle = "#82e6f4a0";
      ctx.shadowColor = "#46d5ee";
      ctx.shadowBlur = 7;
      ctx.lineWidth = 0.8;

      for (const polygon of nationalOutline) {
        ctx.beginPath();

        for (const ring of polygon) {
          if (!ring.length) continue;

          ctx.moveTo(x(ring[0][0]), y(ring[0][1]));

          for (let i = 1; i < ring.length; i++) {
            ctx.lineTo(x(ring[i][0]), y(ring[i][1]));
          }

          ctx.closePath();
        }

        ctx.fill("evenodd");
        ctx.stroke();
      }

      ctx.shadowBlur = 0;

      for (const [key, , color] of categories) {
        if (active !== "all" && active !== key) continue;

        const points = groups[key] || [];
        ctx.fillStyle = color;
        ctx.globalAlpha =
          active === "all"
            ? (key === "boreholes" ? .42 : .65)
            : .9;
        const size = active === "all"
          ? (key === "boreholes" ? .85 : 1.6)
          : (key === "profiles" ? 3.2 : 2.2);

        for (let i=0; i<points.length; i+=2) {
          ctx.fillRect(x(points[i]), y(points[i+1]), size, size);
        }
      }

      ctx.globalAlpha = 1;
    }

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [active, groups, visible]);

  const count = active === "all"
    ? Object.entries(groups)
        .filter(([key]) => key !== "profiles")
        .reduce((s, [, p]) => s + p.length/2, 0)
    : (groups[active]?.length || 0)/2;

  return (
    <section className={styles.root} data-gr-living-map>
      <div className={styles.kicker}>ΕΛΛΑΔΑ · ΓΕΩΧΩΡΙΚΑ ΔΕΔΟΜΕΝΑ</div>
      <h3>Ένας ζωντανός χάρτης.</h3>
      <p>{new Intl.NumberFormat("el-GR").format(count)} καταγραφές</p>

      <canvas
        ref={canvas}
        className={styles.canvas}
        aria-label="Χωρική κατανομή υδρογεωλογικών καταγραφών"
      />

      <div className={styles.filters}>
        <button
          type="button"
          aria-pressed={active === "all"}
          onClick={() => setActive("all")}
        >Όλα</button>

        {categories.map(([key, label, color]) => (
          <button
            key={key}
            type="button"
            aria-pressed={active === key}
            onClick={() => setActive(key)}
          >
            <i style={{background: color}} />
            {label}
            <span className={styles.categoryCount}>
              {new Intl.NumberFormat("el-GR").format(
                (groups[key]?.length || 0)/2
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
