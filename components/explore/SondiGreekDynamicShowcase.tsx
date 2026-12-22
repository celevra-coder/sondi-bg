"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties
} from "react";



import styles from "./SondiDynamicShowcase.module.css";




import SondiGreekLivingMap from "./SondiGreekLivingMap";
import SondiGreekLivingBorehole from "./SondiGreekLivingBorehole";

import type {
  SondiExploreBoreholeProfile
} from "@/lib/sondi-explore-borehole-profiles";

// SONDI_EXHIBITION_INTEGRATION_V1

type Metrics = Record<string, number>;

const formatter = new Intl.NumberFormat("el-GR");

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
        ? display.toLocaleString("el-GR", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
          })
        : formatter.format(Math.round(display))}
      {suffix}
    </span>
  );
}

export default function SondiGreekDynamicShowcase({
  metrics,
  mapPoints,
  profiles
}: {
  metrics: Metrics;
  mapPoints: Record<string, number[]>;
  profiles: SondiExploreBoreholeProfile[];
}) {

  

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
      value: metrics.geothermalBoreholes,
      label: "Γεωθερμικές γεωτρήσεις",
      color: "#e76d27",
      symbol: "thermal"
    },
    {
      value: metrics.geothermalFields,
      label: "Γεωθερμικά πεδία",
      color: "#c7841b",
      symbol: "thermal"
    },
    {
      value: metrics.groundwaterBodies,
      label: "Υπόγεια υδατικά συστήματα",
      color: "#1978d2",
      symbol: "water"
    },
    {
      value: metrics.geologicalPolygons,
      label: "Γεωλογικά πολύγωνα",
      color: "#ce5262",
      symbol: "fault"
    },
    {
      value: metrics.monitoringPoints,
      label: "Σταθμοί παρακολούθησης",
      color: "#008e83",
      symbol: "monitoring"
    },
    {
      value: metrics.wells,
      label: "Καταγεγραμμένα πηγάδια",
      color: "#7860bd",
      symbol: "document"
    }
  ];

  return (
    <section
      ref={root}
      className={styles.root}
      data-showcase-visible={visible ? "true" : "false"}
      aria-label="Επιστημονικά και γεωλογικά δεδομένα SONDI"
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
            ΕΘΝΙΚΑ ΓΕΩΛΟΓΙΚΑ ΔΕΔΟΜΕΝΑ
          </div>

          <h2>
            Ελλάδα.
            <br />
            <span>Κάτω από την επιφάνεια.</span>
          </h2>

          <p>
            Μια διαφορετική ματιά στο υπέδαφος. Γεωλογία, υπόγεια ύδατα, γεωθερμικοί πόροι και επιστημονικά δεδομένα σε μία διαδραστική πλατφόρμα.
          </p>
        </div>

        <div className={styles.mainStatistic}>
          <div className={styles.orbit} aria-hidden="true" />
          <div className={styles.orbitSecond} aria-hidden="true" />
          <div className={styles.orbitThird} aria-hidden="true" />

          <div className={styles.statContent}>
            <div className={styles.statCaption}>
              14 ΥΔΑΤΙΚΑ ΔΙΑΜΕΡΙΣΜΑΤΑ
            </div>

            <div className={styles.primaryNumber}>
              <AnimatedNumber
                value={metrics.registeredBoreholes}
                active={visible}
              />
            </div>

            <h3>
              Καταγεγραμμένες γεωτρήσεις
            </h3>

            <p>
              Δεδομένα από το εθνικό μητρώο γεωτρήσεων.
            </p>

            <a href="/gr/map" className={styles.mapLink}>
              Εξερευνήστε τον διαδραστικό χάρτη
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <div className={styles.exhibitionMap}>
          <SondiGreekLivingMap groups={mapPoints} />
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
              ΕΠΙΣΤΗΜΟΝΙΚΗ ΒΑΣΗ
            </div>

            <h3>
              Ταξίδι
              <br />
              στο βάθος.
            </h3>

            <p>
              Καταγεγραμμένα προφίλ γεωτρήσεων, γεωλογικά στρώματα και λιθολογικά διαστήματα.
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
                Προφίλ με λιθολογικά δεδομένα
              </span>
            </div>

            <div>
              <strong>
                <AnimatedNumber
                  value={metrics.lithologyIntervals}
                  active={visible}
                />
              </strong>
              <span>Λιθολογικά διαστήματα</span>
            </div>

            <div>
              <strong>
                <AnimatedNumber
                  value={metrics.documentedDepthM / 1000}
                  decimals={2}
                  suffix=" km"
                  active={visible}
                />
              </strong>
              <span>
                Συνολικό βάθος ελεγμένων προφίλ
              </span>
            </div>

            {metrics.maximumDepthM !== null && (
              <div>
                <strong>
                  <AnimatedNumber
                    value={metrics.maximumDepthM}
                    suffix=" m"
                    active={visible}
                  />
                </strong>
                <span>Μέγιστο βάθος ελεγμένου προφίλ</span>
              </div>
            )}

          </div>
        </div>

        <div className={styles.exhibitionBorehole}>
          <SondiGreekLivingBorehole profiles={profiles} />
        </div>

        <p className={styles.dataNote}>
          Τα στοιχεία προέρχονται από επεξεργασμένα μητρώα. Ο αριθμός καταγραφών δεν αντιστοιχεί απαραίτητα σε μοναδικές εγκαταστάσεις.
        </p>

      </div>
    </section>
  );
}