"use client";

import {
  useEffect,
  useId,
  useRef,
  useState
} from "react";

import type {
  SondiExploreBoreholeProfile
} from "@/lib/sondi-explore-borehole-profiles";

import styles from "./SondiLivingBorehole.module.css";

type Profile = SondiExploreBoreholeProfile;

const number = new Intl.NumberFormat("bg-BG", {
  maximumFractionDigits: 2
});

const shortNames: Record<string, string> = {
  "YAM-IZGREV-368": "Изгрев",
  "BG-KAMENAR-B53": "Каменар",
  "PLD-Z055": "Гулийна баня",
  "SOF-CITY-KRIVINA-C58HG": "Кривина",
  "LOVECH-020": "Крушуна",
  "R1-GOLITSA-2007": "Голица"
};

function safeSourceUrl(value: string) {
  try {
    const url = new URL(value);

    return ["https:", "http:"].includes(
      url.protocol
    ) ? url.href : null;
  } catch {
    return null;
  }
}

export default function SondiLivingBorehole({
  profiles
}: {
  profiles: Profile[];
}) {
  const root = useRef<HTMLElement>(null);

  const patternId = useId().replace(
    /[^a-zA-Z0-9_-]/g, ""
  );

  const [selected, setSelected] = useState(0);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  const position = useRef(0);

  const profile = profiles[selected];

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
      { threshold: .12 }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function update() {
      setReduced(query.matches);

      if (query.matches) {
        setPlaying(false);
      }
    }

    function updateVisibility() {
      setPageVisible(!document.hidden);
    }

    update();
    updateVisibility();

    query.addEventListener("change", update);

    document.addEventListener(
      "visibilitychange",
      updateVisibility
    );

    return () => {
      query.removeEventListener("change", update);

      document.removeEventListener(
        "visibilitychange",
        updateVisibility
      );
    };
  }, []);

  useEffect(() => {

    if (
      !profile ||
      !playing ||
      !visible ||
      !pageVisible ||
      reduced
    ) return;

    let frame = 0;
    let last = performance.now();
    let lastUpdate = 0;
    let endHold = 0;

    function tick(now: number) {

      const delta = Math.min(now - last, 100);
      last = now;

      if (position.current < 1) {

        position.current = Math.min(
          1,
          position.current + delta / 15000
        );

        if (now - lastUpdate > 45 ||
            position.current === 1) {

          setProgress(position.current);
          lastUpdate = now;
        }

      } else {

        endHold += delta;

        if (endHold >= 3200) {
          position.current = 0;
          setProgress(0);

          setSelected(
            current => (current + 1) % profiles.length
          );

          return;
        }
      }

      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);

  }, [
    selected,
    playing,
    visible,
    reduced,
    pageVisible,
    profile,
    profiles.length
  ]);

  function choose(index: number) {
    position.current = 0;
    setProgress(0);
    setPlaying(false);
    setSelected(index);
  }

  function seek(value: number) {
    position.current = value;
    setProgress(value);
    setPlaying(false);
  }

  if (!profile) return null;

  const total = profile.totalDepthM;
  const depth = progress * total;

  const active = profile.intervals.filter(
    (interval: Profile["intervals"][number]) =>
      depth >= interval.from &&
      (
        depth < interval.to ||
        (
          depth === total &&
          interval.to === total
        )
      )
  );

  const current = active[0];

  const columnTop = 42;
  const columnHeight = 500;

  const y = (value: number) =>
    columnTop + value / total * columnHeight;

  const ticks = Array.from(
    { length: 6 },
    (_, index) => total * index / 5
  );

  return (
    <section
      ref={root}
      className={styles.root}
      data-living-borehole="true"
      data-profile-id={profile.id}
      data-playing={
        playing &&
        visible &&
        pageVisible &&
        !reduced ? "true" : "false"
      }
      aria-label="Интерактивни сондажни профили"
    >

      <div className={styles.heading}>
        <div className={styles.kicker}>
          <span />
          ПОД ЗЕМНАТА ПОВЪРХНОСТ
        </div>

        <h3>История, записана в скалите.</h3>

        <p>
          Разгледайте действителни сондажни профили
          и документирани геоложки пластове
          от различни части на България.
        </p>
      </div>

      <div className={styles.navigation}>
        {profiles.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === index}
            className={styles.profileButton}
            onClick={() => choose(index)}
          >
            <strong>
              {shortNames[item.id] || item.name}
            </strong>

            <span>
              {number.format(item.totalDepthM)} м
            </span>
          </button>
        ))}
      </div>

      <div className={styles.stage}>

        <div className={styles.columnArea}>

          <svg
            viewBox="0 0 400 585"
            className={styles.column}
            role="img"
            aria-label={
              `Литоложка колонка на ${profile.name}, ` +
              `${number.format(total)} метра`
            }
          >
            <defs>

              <pattern
                id={`${patternId}-stone`}
                width="18"
                height="14"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 5 L7 2 L13 7 L18 3 M2 13 L9 9 L16 14"
                  fill="none"
                  stroke="#102333"
                  strokeOpacity=".24"
                  strokeWidth=".7"
                />

                <circle
                  cx="5"
                  cy="7"
                  r="1"
                  fill="#ffffff"
                  opacity=".3"
                />

                <circle
                  cx="14"
                  cy="3"
                  r=".8"
                  fill="#ffffff"
                  opacity=".4"
                />
              </pattern>

              <pattern
                id={`${patternId}-gap`}
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect
                  width="10"
                  height="10"
                  fill="#263544"
                />

                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="10"
                  stroke="#92a5b7"
                  strokeOpacity=".45"
                  strokeWidth="2"
                />
              </pattern>

              <linearGradient
                id={`${patternId}-volume`}
              >
                <stop offset="0%" stopColor="#000000" stopOpacity=".32" />
                <stop offset="24%" stopColor="#ffffff" stopOpacity=".14" />
                <stop offset="58%" stopColor="#ffffff" stopOpacity=".05" />
                <stop offset="100%" stopColor="#000000" stopOpacity=".38" />
              </linearGradient>

              <linearGradient
                id={`${patternId}-surface`}
              >
                <stop offset="0%" stopColor="#67b6a0" />
                <stop offset="100%" stopColor="#c3e3a8" />
              </linearGradient>

              <filter
                id={`${patternId}-glow`}
                x="-100%"
                y="-100%"
                width="300%"
                height="300%"
              >
                <feGaussianBlur stdDeviation="3" />
              </filter>

            </defs>

            <rect
              x="110"
              y={columnTop}
              width="230"
              height={columnHeight}
              fill={`url(#${patternId}-gap)`}
            />

            {ticks.map((tick, index) => (
              <g key={index}>

                <line
                  x1="82"
                  x2="340"
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke="#9bd1db"
                  strokeOpacity=".25"
                  strokeDasharray="3 5"
                />

                <text
                  x="75"
                  y={y(tick) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#badbe4"
                >
                  {number.format(tick)} м
                </text>

              </g>
            ))}

            {profile.intervals.map(
              (interval: Profile["intervals"][number], index: number) => {

              const top = y(interval.from);

              const height =
                y(interval.to) - top;

              return (
                <g
                  key={`${interval.id}-${index}`}
                  onClick={() =>
                    seek(
                      (interval.from + interval.to) /
                      2 / total
                    )
                  }
                  className={styles.layer}
                >

                  <title>{`${interval.material}: ${number.format(interval.from)}–${number.format(interval.to)} м`}</title>

                  <rect
                    x="110"
                    y={top}
                    width="230"
                    height={height}
                    fill={interval.color}
                  />

                  <rect
                    x="110"
                    y={top}
                    width="230"
                    height={height}
                    fill={`url(#${patternId}-stone)`}
                  />

                  <line
                    x1="110"
                    x2="340"
                    y1={top}
                    y2={top}
                    stroke="#ffffff"
                    strokeOpacity=".45"
                    strokeWidth=".7"
                    strokeDasharray={
                      interval.approximate
                        ? "4 3" : undefined
                    }
                  />

                  {active.includes(interval) && (
                    <rect
                      x="110"
                      y={top}
                      width="230"
                      height={height}
                      fill="#ffffff"
                      opacity=".12"
                    />
                  )}

                </g>
              );
            })}

            {profile.gaps.map(
              (gap, index) => (
                <rect
                  key={`gap-${index}`}
                  x="110"
                  y={y(gap.from)}
                  width="230"
                  height={y(gap.to) - y(gap.from)}
                  fill={`url(#${patternId}-gap)`}
                >
                  <title>{`Няма налични литоложки данни: ${number.format(gap.from)}–${number.format(gap.to)} м`}</title>
                </rect>
              )
            )}

            {profile.overlaps.map(
              (overlap, index) => (
                <rect
                  key={`overlap-${index}`}
                  x="110"
                  y={y(overlap.from)}
                  width="230"
                  height={
                    y(overlap.to) - y(overlap.from)
                  }
                  fill="#d64ce4"
                  opacity=".5"
                >
                  <title>
                    Припокриващи се интервали
                  </title>
                </rect>
              )
            )}

            <rect
              x="110"
              y={columnTop}
              width="230"
              height={columnHeight}
              fill={`url(#${patternId}-volume)`}
              pointerEvents="none"
            />

            <rect
              x="108"
              y="34"
              width="234"
              height="8"
              rx="3"
              fill={`url(#${patternId}-surface)`}
            />

            <text
              x="225"
              y="24"
              textAnchor="middle"
              fill="#a6e3d1"
              fontSize="10"
              letterSpacing="2"
            >
              ПОВЪРХНОСТ
            </text>

            <line
              x1="225"
              x2="225"
              y1={columnTop}
              y2={y(depth)}
              stroke="#072d3b"
              strokeWidth="8"
              strokeOpacity=".7"
              pointerEvents="none"
            />

            <line
              x1="225"
              x2="225"
              y1={columnTop}
              y2={y(depth)}
              stroke="#a2fbff"
              strokeWidth="2"
              strokeDasharray="6 4"
              pointerEvents="none"
            />

            <line
              x1="96"
              x2="355"
              y1={y(depth)}
              y2={y(depth)}
              stroke="#58f6ff"
              strokeWidth="6"
              filter={`url(#${patternId}-glow)`}
              pointerEvents="none"
            />

            <line
              x1="96"
              x2="355"
              y1={y(depth)}
              y2={y(depth)}
              stroke="#bafcff"
              strokeWidth="1.6"
              pointerEvents="none"
            />

            <circle
              cx="225"
              cy={y(depth)}
              r="6"
              fill="#ecffff"
              stroke="#15bfdf"
              strokeWidth="3"
              pointerEvents="none"
            />

            <text
              x="225"
              y="568"
              textAnchor="middle"
              fill="#b9dbe5"
              fontSize="11"
            >
              Крайна дълбочина: {number.format(total)} м
            </text>

          </svg>

          <div className={styles.controls}>
            <button
              type="button"
              className={styles.playButton}
              disabled={reduced}
              onClick={() => setPlaying(value => !value)}
            >
              {playing && !reduced
                ? "Ⅱ Пауза"
                : "▶ Автоматично"}
            </button>

            <label className={styles.rangeLabel}>
              Дълбочина

              <input
                type="range"
                min="0"
                max="1000"
                step="1"
                value={Math.round(progress * 1000)}
                onChange={event =>
                  seek(Number(event.target.value) / 1000)
                }
                aria-label="Избери дълбочина"
              />
            </label>
          </div>

        </div>

        <div className={styles.information}>

          <span className={styles.region}>
            {profile.region}
          </span>

          <h4>{profile.name}</h4>

          <div className={styles.depthReadout}>
            {number.format(depth)}
            <small> м</small>
          </div>

          <div className={styles.depthCaption}>
            ИЗБРАНА ДЪЛБОЧИНА
          </div>

          <div className={styles.materialPanel}>

            <span className={styles.panelLabel}>
              ЛИТОЛОЖКИ ИНТЕРВАЛ
            </span>

            {active.length > 1 ? (

              <p>
                Припокриващи се документални интервали:
                {" "}
                {active.map(
                  item => item.material
                ).join("; ")}
              </p>

            ) : current ? (

              <>
                <span
                  className={styles.materialSwatch}
                  style={{ background: current.color }}
                />

                <strong>{current.material}</strong>

                <p>
                  {number.format(current.from)}
                  –
                  {number.format(current.to)} м
                </p>

                {current.stratigraphy && (
                  <p>{current.stratigraphy}</p>
                )}

                {current.approximate && (
                  <span className={styles.notice}>
                    Приблизителни граници,
                    извлечени графично от източника.
                  </span>
                )}
              </>

            ) : (

              <strong>
                Няма налични литоложки данни
                за тази дълбочина.
              </strong>

            )}
          </div>

          <div className={styles.statistics}>

            <div>
              <strong>{number.format(total)} м</strong>
              <span>Обща дълбочина</span>
            </div>

            <div>
              <strong>{profile.intervals.length}</strong>
              <span>Литоложки интервала</span>
            </div>

            <div>
              <strong>
                {number.format(profile.coveragePercent)}%
              </strong>

              <span>Документално покритие</span>
            </div>

            {profile.technicalTemperatureC !== null && (
              <div>
                <strong className={styles.thermal}>
                  {number.format(
                    profile.technicalTemperatureC
                  )}°C
                </strong>

                <span>Техническа температура</span>
              </div>
            )}

            {profile.technicalPossibleFlowLs !== null && (
              <div>
                <strong className={styles.water}>
                  {number.format(
                    profile.technicalPossibleFlowLs
                  )} л/сек
                </strong>

                <span>Технически възможен дебит</span>
              </div>
            )}

          </div>

          {profile.coordinateStatus !== "OFFICIAL_EXACT" && (
            <p className={styles.notice}>
              Точното местоположение на съоръжението
              не е потвърдено в наличния запис.
            </p>
          )}

          {profile.gaps.length > 0 && (
            <div className={styles.notice}>
              Липсващи литоложки данни:
              {" "}
              {profile.gaps.map(
                gap =>
                  `${number.format(gap.from)}–` +
                  `${number.format(gap.to)} м`
              ).join("; ")}.
            </div>
          )}

          <details className={styles.sourceDetails}>
            <summary>
              Документални източници
            </summary>

            {profile.sources.map(source => {

              const url = safeSourceUrl(source.url);

              return (
                <div key={source.id}>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {source.title || source.id}
                    </a>
                  ) : (
                    <span>
                      {source.title || source.id}
                    </span>
                  )}

                  {source.institution && (
                    <p>{source.institution}</p>
                  )}
                </div>
              );
            })}
          </details>

        </div>

      </div>

      <p className={styles.note}>
        Вертикалният мащаб съответства на
        дълбочината на избрания сондаж.
        Цветовете и текстурите са илюстративни.
        Щрихованите участъци означават липса
        на налични литоложки данни.
        Визуализацията не представлява прогноза
        за наличие на вода в друг имот.
      </p>

    </section>
  );
}