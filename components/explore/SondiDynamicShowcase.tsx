"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties
} from "react";

import type {
  SondiExploreShowcaseData
} from "@/lib/sondi-explore-showcase-data";

import styles from "./SondiDynamicShowcase.module.css";
import {
  unpackShowcasePoints,
  type PackedShowcasePoints
} from "@/lib/sondi-showcase-point-codec";

import {
  useMemo as usePointMemo
} from "react";

import SondiLivingMap from "./SondiLivingMap";
import SondiLivingBorehole from "./SondiLivingBorehole";

import type {
  SondiExploreBoreholeProfile
} from "@/lib/sondi-explore-borehole-profiles";

// SONDI_EXHIBITION_INTEGRATION_V1

type Metrics = SondiExploreShowcaseData["metrics"];

const formatter = new Intl.NumberFormat("bg-BG");

function AnimatedNumber({
  value,
  active,
  decimals = 0,
  suffix = ""
}: {
  value: number;
  active: boolean;
  decimals?: number;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!active) return;

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const start = performance.now();

    function animate(now: number) {
      const progress = Math.min(
        (now - start) / 1600,
        1
      );

      const eased = 1 - Math.pow(1 - progress, 4);

      setDisplay(value * eased);

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      }
    }

    frame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(frame);
  }, [value, active]);

  return (
    <span>
      {decimals
        ? display.toLocaleString("bg-BG", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
          })
        : formatter.format(Math.round(display))}
      {suffix}
    </span>
  );
}

export default function SondiDynamicShowcase({
  metrics,
  mapPoints,
  profiles
}: {
  metrics: Metrics;
  mapPoints: PackedShowcasePoints;
  profiles: SondiExploreBoreholeProfile[];
}) {

  const decodedMapPoints = usePointMemo(
    () => unpackShowcasePoints(mapPoints),
    [mapPoints]
  );

  const root = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = root.current;
    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const features = [
    {
      value: metrics.mineralFacilities,
      label: "Минерални съоръжения",
      color: "#e76d27",
      symbol: "thermal"
    },
    {
      value: metrics.mineralDeposits,
      label: "Минерални находища",
      color: "#c7841b",
      symbol: "thermal"
    },
    {
      value: metrics.groundwaterBodyRecords,
      label: "Записа за подземни водни тела",
      color: "#1978d2",
      symbol: "water"
    },
    {
      value: metrics.activeFaultRecords,
      label: "Записа за активни разломи",
      color: "#ce5262",
      symbol: "fault"
    },
    {
      value: metrics.monitoringRecords,
      label: "Мониторингови записа",
      color: "#008e83",
      symbol: "monitoring"
    },
    {
      value: metrics.lithologySources,
      label: "Източника в литоложката база",
      color: "#7860bd",
      symbol: "document"
    }
  ];

  return (
    <section
      ref={root}
      className={styles.root}
      data-showcase-visible={visible ? "true" : "false"}
      aria-label="Научни и геоложки данни на SONDI.BG"
    >
      <div className={styles.ambient} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <div className={styles.content}>

        <div className={styles.introduction}>
          <div className={styles.eyebrow}>
            <span className={styles.liveDot} />
            НАЦИОНАЛНА ГЕОЛОЖКА ИНФОРМАЦИЯ
          </div>

          <h2>
            България.
            <br />
            <span>Под повърхността.</span>
          </h2>

          <p>
            Един различен поглед към земните недра.
            Геология, подземни води, минерални ресурси
            и документирани научни данни, обединени
            в една интерактивна платформа.
          </p>
        </div>

        <div className={styles.mainStatistic}>
          <div className={styles.orbit} aria-hidden="true" />
          <div className={styles.orbitSecond} aria-hidden="true" />
          <div className={styles.orbitThird} aria-hidden="true" />

          <div className={styles.statContent}>
            <div className={styles.statCaption}>
              ЧЕТИРИ БАСЕЙНОВИ РАЙОНА
            </div>

            <div className={styles.primaryNumber}>
              <AnimatedNumber
                value={metrics.groundwaterFacilityRecords}
                active={visible}
              />
            </div>

            <h3>
              Записа на водовземни съоръжения
            </h3>

            <p>
              Данни от обработените регистри
              на басейновите дирекции.
            </p>

            <a href="/map" className={styles.mapLink}>
              Разгледай интерактивната карта
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div className={styles.exhibitionMap}>
          <SondiLivingMap points={decodedMapPoints} />
        </div>

        <div className={styles.featureRibbon}>
          {features.map((feature, index) => (
            <div
              key={feature.label}
              className={styles.feature}
              style={{
                "--accent": feature.color,
                "--delay": `${index * 100}ms`
              } as CSSProperties}
            >
              <span className={styles.featureSignal} />

              <strong>
                <AnimatedNumber
                  value={feature.value}
                  active={visible}
                />
              </strong>

              <span>{feature.label}</span>
            </div>
          ))}
        </div>

        <div className={styles.depthSection}>
          <div className={styles.depthIntro}>
            <div className={styles.eyebrow}>
              НАУЧНА ОСНОВА
            </div>

            <h3>
              Пътешествие
              <br />
              в дълбочина.
            </h3>

            <p>
              Документирани сондажни профили,
              геоложки пластове и литоложки интервали
              от националната научна база.
            </p>
          </div>

          <div className={styles.depthMetrics}>

            <div>
              <strong>
                <AnimatedNumber
                  value={metrics.boreholeRecords}
                  active={visible}
                />
              </strong>
              <span>
                Сондажни записа в литоложката база
              </span>
            </div>

            <div>
              <strong>
                <AnimatedNumber
                  value={metrics.lithologyIntervals}
                  active={visible}
                />
              </strong>
              <span>Литоложки интервала</span>
            </div>

            <div>
              <strong>
                <AnimatedNumber
                  value={metrics.documentedDepthM / 1000}
                  decimals={2}
                  suffix=" км"
                  active={visible}
                />
              </strong>
              <span>
                Сумарна документирана дълбочина
              </span>
            </div>

            {metrics.maximumDepthM !== null && (
              <div>
                <strong>
                  <AnimatedNumber
                    value={metrics.maximumDepthM}
                    suffix=" м"
                    active={visible}
                  />
                </strong>
                <span>Най-дълбок сондажен запис</span>
              </div>
            )}

          </div>
        </div>

        <div className={styles.exhibitionBorehole}>
          <SondiLivingBorehole profiles={profiles} />
        </div>

        <p className={styles.dataNote}>
          Показателите се извличат от избраните
          обработени регистри на SONDI.BG.
          Броят на записите не означава непременно
          брой уникални физически съоръжения.
        </p>

      </div>
    </section>
  );
}