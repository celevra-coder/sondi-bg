"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from "react";

import type {
  SondiExploreShowcaseData
} from "@/lib/sondi-explore-showcase-data";

import styles from "./SondiLivingMap.module.css";
import boundaries from "./sondi-showcase-boundaries.json";

type BoundaryGeometry = {
  type: string;
  coordinates: unknown;
};

type Coordinate = [number, number];
type Ring = Coordinate[];

function geometryRings(
  geometry: BoundaryGeometry
): Ring[] {
  if (geometry.type === "Polygon") {
    return geometry.coordinates as Ring[];
  }

  if (geometry.type === "MultiPolygon") {
    return (
      geometry.coordinates as Ring[][]
    ).flat();
  }

  return [];
}

type Point =
  SondiExploreShowcaseData["mapPoints"][number];

const categories = [
  {
    id: "danube",
    name: "Дунавски район",
    color: "#4389ff"
  },
  {
    id: "black-sea",
    name: "Черноморски район",
    color: "#16d6b1"
  },
  {
    id: "east-aegean",
    name: "Източнобеломорски район",
    color: "#28caff"
  },
  {
    id: "west-aegean",
    name: "Западнобеломорски район",
    color: "#ffce55"
  },
  {
    id: "mineral",
    name: "Минерални води",
    color: "#ff7940"
  },
  {
    id: "monitoring",
    name: "Мониторинг",
    color: "#bd87ff"
  }
];

const formatter = new Intl.NumberFormat("bg-BG");

export default function SondiLivingMap({
  points
}: {
  points: Point[];
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const [enabled, setEnabled] = useState<string[]>(
    categories.map(category => category.id)
  );

  const [visible, setVisible] = useState(false);

  const [size, setSize] = useState({
    width: 0,
    height: 0
  });

  const groups = useMemo(() =>
    categories.map(category => ({
      ...category,
      points: points.filter(
        point => point.category === category.id
      )
    })),
    [points]
  );

  const activeGroups = useMemo(() =>
    groups.filter(
      group => enabled.includes(group.id)
    ),
    [groups, enabled]
  );

  const activeCount = activeGroups.reduce(
    (total, group) => total + group.points.length,
    0
  );

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;

    function update() {
      if (!element) return;

      const rect = element.getBoundingClientRect();

      setSize({
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      });
    }

    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);

      return () =>
        window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        setVisible(
          entries.some(entry => entry.isIntersecting)
        );
      },
      { threshold: 0.05 }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;

    if (
      !element ||
      !size.width ||
      !size.height ||
      !points.length
    ) return;

    const ctx = element.getContext("2d");
    if (!ctx) return;

    const width = size.width;
    const height = size.height;

    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2
    );

    element.width = Math.round(width * dpr);
    element.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const padding = width < 600 ? 22 : 48;

    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;

    for (const point of points) {
      minLat = Math.min(minLat, point.lat);
      maxLat = Math.max(maxLat, point.lat);
      minLng = Math.min(minLng, point.lng);
      maxLng = Math.max(maxLng, point.lng);
    }

    for (
      const ring of geometryRings(boundaries.country)
    ) {
      for (const [lng, lat] of ring) {
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
      }
    }

    const meanLat = (minLat + maxLat) / 2;

    const correction = Math.cos(
      meanLat * Math.PI / 180
    );

    const geoWidth = Math.max(
      (maxLng - minLng) * correction,
      0.001
    );

    const geoHeight = Math.max(
      maxLat - minLat,
      0.001
    );

    const scale = Math.min(
      (width - padding * 2) / geoWidth,
      (height - padding * 2) / geoHeight
    );

    const offsetX =
      (width - geoWidth * scale) / 2;

    const offsetY =
      (height - geoHeight * scale) / 2;

    function project(point: Point) {
      return {
        x: offsetX +
          (point.lng - minLng) *
          correction * scale,
        y: offsetY +
          (maxLat - point.lat) * scale
      };
    }

    const cached = document.createElement("canvas");

    cached.width = element.width;
    cached.height = element.height;

    const staticCtx = cached.getContext("2d");
    if (!staticCtx) return;

    staticCtx.scale(dpr, dpr);

    staticCtx.strokeStyle = "#b5e5f00d";
    staticCtx.lineWidth = 1;

    const gridStep = 45;

    for (let x = 0; x < width; x += gridStep) {
      staticCtx.beginPath();
      staticCtx.moveTo(x, 0);
      staticCtx.lineTo(x, height);
      staticCtx.stroke();
    }

    for (let y = 0; y < height; y += gridStep) {
      staticCtx.beginPath();
      staticCtx.moveTo(0, y);
      staticCtx.lineTo(width, y);
      staticCtx.stroke();
    }

    // SONDI_SHOWCASE_BOUNDARY_RENDER_V1

    function traceGeometry(
      geometry: BoundaryGeometry
    ) {
      if (!staticCtx) return;

      staticCtx.beginPath();

      for (const ring of geometryRings(geometry)) {

        if (!ring.length) continue;

        for (let i = 0; i < ring.length; i++) {

          const [lng, lat] = ring[i];

          const position = project({
            lng,
            lat,
            category: "boundary"
          });

          if (i === 0) {
            staticCtx.moveTo(
              position.x,
              position.y
            );
          } else {
            staticCtx.lineTo(
              position.x,
              position.y
            );
          }
        }

        staticCtx.closePath();
      }
    }

    const countryGradient =
      staticCtx.createLinearGradient(
        0, 0, width, height
      );

    countryGradient.addColorStop(
      0, "#194966"
    );

    countryGradient.addColorStop(
      .38, "#145c68"
    );

    countryGradient.addColorStop(
      .72, "#164c70"
    );

    countryGradient.addColorStop(
      1, "#403f75"
    );

    staticCtx.save();

    traceGeometry(boundaries.country);

    staticCtx.fillStyle = countryGradient;

    staticCtx.shadowColor = "#32dced";
    staticCtx.shadowBlur = 23;

    staticCtx.fill("evenodd");

    staticCtx.shadowBlur = 0;

    staticCtx.restore();

    const districtPalette = [
      "#2ac8bf",
      "#438cff",
      "#7970cf",
      "#1e9fa8",
      "#51b9d1",
      "#62b5a2"
    ];

    staticCtx.save();

    for (
      let index = 0;
      index < boundaries.districts.length;
      index++
    ) {
      const district =
        boundaries.districts[index];

      traceGeometry(district.geometry);

      staticCtx.globalAlpha = .13;

      staticCtx.fillStyle =
        districtPalette[
          index % districtPalette.length
        ];

      staticCtx.fill("evenodd");

      staticCtx.globalAlpha = .62;

      staticCtx.strokeStyle = "#82dae2";

      staticCtx.lineWidth =
        width < 600 ? .45 : .65;

      staticCtx.stroke();
    }

    staticCtx.restore();

    staticCtx.save();

    traceGeometry(boundaries.country);

    staticCtx.strokeStyle = "#88f1f1";

    staticCtx.lineWidth =
      width < 600 ? 1.1 : 1.65;

    staticCtx.shadowColor = "#39dfea";

    staticCtx.shadowBlur = 9;

    staticCtx.stroke();

    staticCtx.restore();

    const pulsePoints: {
      x: number;
      y: number;
      color: string;
      phase: number;
    }[] = [];

    for (const group of activeGroups) {
      staticCtx.fillStyle = group.color;

      const special =
        group.id === "mineral" ||
        group.id === "monitoring";

      const radius = special
        ? (width < 600 ? 1.8 : 2.5)
        : (width < 600 ? 0.8 : 1.25);

      staticCtx.globalAlpha =
        special ? 0.95 : 0.68;

      staticCtx.beginPath();

      for (let index = 0;
        index < group.points.length;
        index++
      ) {
        const point = project(group.points[index]);

        staticCtx.moveTo(
          point.x + radius,
          point.y
        );

        staticCtx.arc(
          point.x,
          point.y,
          radius,
          0,
          Math.PI * 2
        );

        const step = special ? 13 : 240;

        if (index % step === 0) {
          pulsePoints.push({
            ...point,
            color: group.color,
            phase: (index * 0.137) % 1
          });
        }
      }

      staticCtx.fill();
    }

    staticCtx.globalAlpha = 1;

    const started = performance.now();

    let frame = 0;
    let lastDraw = 0;

    function draw(now: number) {
      if (!ctx) return;

      const animate =
        visible &&
        !document.hidden &&
        !reducedMotion.matches;

      const elapsed = now - started;

      ctx.clearRect(0, 0, width, height);

      ctx.globalAlpha = animate
        ? Math.min(1, 0.3 + elapsed / 1300)
        : 1;

      ctx.drawImage(
        cached,
        0,
        0,
        width,
        height
      );

      ctx.globalAlpha = 1;

      if (animate) {
        const scan =
          ((elapsed % 7000) / 7000) * width;

        const beam = ctx.createLinearGradient(
          scan - 85,
          0,
          scan + 30,
          0
        );

        beam.addColorStop(0, "#56e9ff00");
        beam.addColorStop(0.7, "#56e9ff13");
        beam.addColorStop(1, "#56e9ff00");

        ctx.fillStyle = beam;

        ctx.fillRect(
          scan - 85,
          0,
          115,
          height
        );

        for (const point of pulsePoints) {
          const phase =
            (elapsed / 2800 + point.phase) % 1;

          ctx.globalAlpha =
            (1 - phase) * 0.52;

          ctx.strokeStyle = point.color;
          ctx.lineWidth = 1.1;

          ctx.beginPath();

          ctx.arc(
            point.x,
            point.y,
            2 + phase * 14,
            0,
            Math.PI * 2
          );

          ctx.stroke();
        }

        ctx.globalAlpha = 1;
      }
    }

    function tick(now: number) {
      if (now - lastDraw >= 32) {
        draw(now);
        lastDraw = now;
      }

      if (
        visible &&
        !document.hidden &&
        !reducedMotion.matches
      ) {
        frame = requestAnimationFrame(tick);
      }
    }

    function restart() {
      cancelAnimationFrame(frame);

      draw(performance.now());

      if (
        visible &&
        !document.hidden &&
        !reducedMotion.matches
      ) {
        frame = requestAnimationFrame(tick);
      }
    }

    restart();

    document.addEventListener(
      "visibilitychange",
      restart
    );

    reducedMotion.addEventListener(
      "change",
      restart
    );

    return () => {
      cancelAnimationFrame(frame);

      document.removeEventListener(
        "visibilitychange",
        restart
      );

      reducedMotion.removeEventListener(
        "change",
        restart
      );
    };

  }, [activeGroups, size, visible, points]);

  function toggle(id: string) {
    setEnabled(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    );
  }

  return (
    <div
      ref={root}
      className={styles.root}
      data-living-map="true"
      data-point-count={activeCount}
    >
      <div className={styles.glow} aria-hidden="true" />

      <div className={styles.header}>
        <div>
          <div className={styles.kicker}>
            <span />
            ГЕОГРАФСКИ ДАННИ
          </div>

          <h3>Геологията има координати.</h3>

          <p>
            Пространствено разпределение на
            водовземните съоръжения,
            минералните води и мониторинга.
          </p>
        </div>

        <div className={styles.count}>
          <strong>
            {formatter.format(activeCount)}
          </strong>
          <span>Визуализирани записа</span>
        </div>
      </div>

      <div className={styles.mapArea}>
        <div className={styles.mapTop}>
          <span>БЪЛГАРИЯ</span>
          <span>WGS 84</span>
        </div>

        <canvas
          ref={canvas}
          className={styles.canvas}
          role="img"
          aria-label={
            `Пространствено разпределение на ` +
            `${activeCount} картографски записа`
          }
        />

        <div className={styles.mapBottom}>
          <span>Данни от регистрите на SONDI.BG</span>
          <span>Географска визуализация</span>
        </div>
      </div>

      <div className={styles.legend}>
        {groups.map(group => (
          <button
            key={group.id}
            type="button"
            aria-pressed={enabled.includes(group.id)}
            onClick={() => toggle(group.id)}
            className={styles.legendButton}
            style={{
              "--accent": group.color
            } as CSSProperties}
          >
            <span className={styles.dot} />

            <span className={styles.legendLabel}>
              {group.name}
            </span>

            <strong>
              {formatter.format(group.points.length)}
            </strong>
          </button>
        ))}
      </div>

      <p
        style={{
          fontSize: "10px",
          lineHeight: 1.6,
          color: "#a0c9d5",
          marginTop: "18px"
        }}
      >
        Географски граници: geoBoundaries
        (ADM0, 2019) и Eurostat GISCO
        (NUTS 2024, 1:1 000 000).
        Цветовете на областите са декоративни.
      </p>

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.reset}
          onClick={() =>
            setEnabled(
              categories.map(category => category.id)
            )
          }
        >
          Покажи всички категории
        </button>

        <a href="/map" className={styles.link}>
          Отвори пълната карта →
        </a>
      </div>
    </div>
  );
}