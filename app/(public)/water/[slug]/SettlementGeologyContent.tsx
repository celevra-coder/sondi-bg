import "server-only";
import { getFaultSpatialProfile } from "@/lib/fault-spatial-profile";
import { getSondiRegionalReport } from "@/lib/sondi-regional-report";
import { getSettlementBySlug } from "@/lib/settlements";
import { getGeologyAtLocation } from "@/lib/geology-location";
import { getNationalGwbGeologyContext } from "@/lib/sondi-national-gwb-geology-context";
import { getNationalBoreholeIndex } from "@/lib/sondi-national-borehole-index";
import { getMineralWaterAreaProfile, getMineralWaterProfile } from "@/lib/mineral-water-profile";

function distanceKm(a: number, b: number, c: number, d: number) {
  const rad = Math.PI / 180;
  const h =
    Math.sin((c - a) * rad / 2) ** 2 +
    Math.cos(a * rad) * Math.cos(c * rad) *
    Math.sin((d - b) * rad / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function fmt(n: number) {
  return n.toLocaleString("bg-BG", {
    maximumFractionDigits: 2,
  });
}

export default function SettlementGeologyContent({
  slug,
}: {
  slug: string;
}) {
  const place = getSettlementBySlug(slug);
  if (!place) return null;

  const { lat, lon, name } = place;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const geology = getGeologyAtLocation(lat, lon);
  const bodies = getNationalGwbGeologyContext(lat, lon);
  const mineral = getMineralWaterAreaProfile(lat, lon);
  const faults = getFaultSpatialProfile(lat, lon);
  const regional = getSondiRegionalReport(lat, lon)
    .filter(card => card.paragraphs.length > 0 && card.sources.length > 0)
    .slice(0, 3);

  const nearbyFaults = faults?.nearbyGem.slice(0, 3) ?? [];
  const corridors = faults?.mrrbAtPoint ?? [];

  const facilities = mineral.nearbyFacilities
    .filter(f => f.coordinateStatus === "OFFICIAL_EXACT")
    .slice(0, 5);

  const holes = getNationalBoreholeIndex()
    .flatMap(hole => {
      if (
        hole.coordinate_status !== "OFFICIAL_EXACT" ||
        hole.latitude === null ||
        hole.longitude === null
      ) return [];

      const distance = distanceKm(
        lat, lon, hole.latitude, hole.longitude
      );

      if (distance > 30) return [];

      const intervals = hole.intervals.filter(i =>
        i.interval_status === null &&
        i.from_m !== null &&
        i.to_m !== null &&
        [
          "borehole_exact",
          "documented_borehole_log",
          "regional_documented_interval",
          "borehole_exact_partial_column",
        ].includes(i.evidence_level ?? "")
      );

      if (!intervals.length) return [];

      return [{
        id: hole.id,
        distance,
        depth: Math.max(...intervals.map(i => i.to_m!)),
        materials: [...new Set(
          intervals.map(i => i.material_bg)
        )].slice(0, 5),
        sources: [...new Set(
          intervals.flatMap(i => i.source_ids)
        )],
      }];
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 5);

  const unit =
    geology.status === "DIRECT" ||
    geology.status === "GAP_FILL"
      ? geology.unit
      : null;

  if (!unit && !bodies.length && !facilities.length && !holes.length && !regional.length && !nearbyFaults.length && !corridors.length) {
    return null;
  }

  return (
    <section className="border-t border-[#dbe8eb] bg-[#f6fbfc]">
      <div className="mx-auto max-w-[1320px] px-7 py-12 lg:px-10 lg:py-16">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#657e84]">
          Геоложки данни от SONDI.BG
        </p>

        <h2 className="mt-3 text-3xl font-black text-[#153d47]">
          Геология и подземни води в района на {name}
        </h2>

        <p className="mt-4 leading-7 text-[#4f6970]">
          Анализът е изготвен по координатите на населеното място
          и наличните картографски и документални данни.
          Той представя регионален контекст, а не проучване
          на конкретен имот.
        </p>

        <div className="mt-8 grid gap-6">

          {(nearbyFaults.length > 0 || corridors.length > 0) && (
            <article className="rounded-[22px] border border-[#dbe8eb] bg-white p-6">
              <h3 className="text-xl font-bold text-[#153d47]">
                Геоложки разломи и разломни коридори
              </h3>

              {nearbyFaults.map((fault, index) => (
                <div key={`${fault.bgcs}-${index}`} className="mt-4">
                  <p className="font-semibold">
                    {String(
                      fault.properties.name ??
                      fault.properties.Name ??
                      fault.properties.fault_name ??
                      fault.bgcs ??
                      "Картографиран разлом"
                    )}
                  </p>
                  <p className="mt-2 leading-7">
                    Приблизително разстояние до картографираната
                    разломна линия: {fmt(fault.distanceKm)} км.
                  </p>
                </div>
              ))}

              {corridors.length > 0 && (
                <div className="mt-4">
                  <p className="font-semibold">
                    Референтната точка попада в картографиран
                    разломен коридор на МРРБ.
                  </p>
                  {corridors.slice(0, 3).map((corridor, index) => (
                    <p key={index} className="mt-2">
                      {corridor.master?.mrrbName ??
                        corridor.master?.scientificName ??
                        "Разломен коридор"}
                    </p>
                  ))}
                </div>
              )}

              <p className="mt-4 text-sm text-[#657e84]">
                Източници: GEM и МРРБ, според представените данни.
                Близостта до разлом не доказва наличие на
                подземна или минерална вода.
              </p>

              <a href="/knowledge/geology/faults-fractures-groundwater"
                 className="mt-4 inline-block font-semibold underline">
                Как разломите влияят върху подземните води
              </a>
            </article>
          )}

          {regional.length > 0 && (
            <article className="rounded-[22px] border border-[#dbe8eb] bg-white p-6">
              <h3 className="text-xl font-bold text-[#153d47]">
                Регионални геоложки проучвания
              </h3>

              {regional.map((card, index) => (
                <div key={`${card.id}-${index}`} className="mt-5 border-t border-[#dbe8eb] pt-4">
                  <h4 className="font-bold text-[#244b55]">
                    {card.title}
                  </h4>
                  {card.paragraphs.slice(0, 3).map((paragraph, i) => (
                    <p key={i} className="mt-3 leading-7 text-[#4f6970]">
                      {paragraph}
                    </p>
                  ))}
                  <p className="mt-3 text-sm text-[#657e84]">
                    Източници: {card.sources.join("; ")}
                  </p>
                </div>
              ))}

              <p className="mt-4 text-sm text-[#657e84]">
                Регионалните сведения не представляват
                потвърден геоложки разрез за конкретен имот.
              </p>

              <a href="/knowledge/geology"
                 className="mt-4 inline-block font-semibold underline">
                Повече за геоложкия строеж
              </a>
            </article>
          )}

          {unit && (
            <article className="rounded-[22px] border border-[#dbe8eb] bg-white p-6">
              <h3 className="text-xl font-bold text-[#153d47]">
                Геоложки строеж
              </h3>
              <p className="mt-3 leading-7 text-[#4f6970]">
                Картографирана геоложка единица при референтната
                точка на {name}: {unit.name_bg}.
                {unit.code && ` Код: ${unit.code}.`}
              </p>
              {geology.status === "GAP_FILL" && (
                <p className="mt-2 text-sm">
                  Картографска интерпретация в зона с попълнени
                  липсващи данни.
                </p>
              )}
              {geology.source && (
                <p className="mt-3 text-sm text-[#657e84]">
                  Източник: {geology.source}
                  {geology.sourceScale && `; ${geology.sourceScale}`}
                </p>
              )}
            </article>
          )}

          {bodies.length > 0 && (
            <article className="rounded-[22px] border border-[#dbe8eb] bg-white p-6">
              <h3 className="text-xl font-bold text-[#153d47]">
                Подземни водни тела
              </h3>
              {bodies.map(body => (
                <div key={body.code} className="mt-5 border-t border-[#dbe8eb] pt-4">
                  <h4 className="font-bold text-[#244b55]">
                    {body.name}
                  </h4>
                  <p className="mt-1 text-sm">{body.code}</p>
                  <dl className="mt-3 space-y-2 leading-7 text-[#4f6970]">
                    {[
                      ["Тип водоносен комплекс", body.aquifer_type],
                      ["Тип вода", body.water_type],
                      ["Хидрогеоложки хоризонт", body.horizon],
                      ["Литология", body.lithology],
                      ["Литостратиграфски единици", body.lithostratigraphic_units],
                      ["Тектонска единица", body.tectonic_unit],
                    ].filter(([, value]) => Boolean(value))
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt className="inline font-semibold">{label}: </dt>
                          <dd className="inline">{value}</dd>
                        </div>
                      ))}
                  </dl>
                  {body.source && (
                    <p className="mt-3 text-sm text-[#657e84]">
                      Източник: {body.source}
                    </p>
                  )}
                </div>
              ))}
            </article>
          )}

          {facilities.length > 0 && (
            <article className="rounded-[22px] border border-[#dbe8eb] bg-white p-6">
              <h3 className="text-xl font-bold text-[#153d47]">
                Минерални води около {name}
              </h3>
              <p className="mt-3 leading-7">
                Документирани съоръжения в радиус до 30 км
                от референтната точка.
              </p>
              {facilities.map(f => {
                const profile = getMineralWaterProfile(f.mineralId);
                return (
                  <div key={f.mineralId} className="mt-5 border-t border-[#dbe8eb] pt-4">
                    <h4 className="font-bold">{f.name}</h4>
                    <p className="mt-2 leading-7">
                      {f.settlement && `${f.settlement}. `}
                      Разстояние по права линия: {fmt(f.distanceKm)} км.
                      {f.deposit && ` Находище: ${f.deposit}.`}
                      {f.temperatureC !== null &&
                        ` Документирана температура: ${fmt(f.temperatureC)} °C.`}
                      {f.depthM !== null &&
                        ` Дълбочина на съоръжението: ${fmt(f.depthM)} м.`}
                    </p>
                    {!!profile?.sources.length && (
                      <p className="mt-2 text-sm text-[#657e84]">
                        Източници: {profile.sources.join("; ")}
                      </p>
                    )}
                  </div>
                );
              })}
              <p className="mt-5 text-sm text-[#657e84]">
                Температурите и дълбочините се отнасят до
                описаните съоръжения, а не до произволен имот.
              </p>
            </article>
          )}

          {holes.length > 0 && (
            <article className="rounded-[22px] border border-[#dbe8eb] bg-white p-6">
              <h3 className="text-xl font-bold text-[#153d47]">
                Документирани проучвателни сондажи
              </h3>
              {holes.map(hole => (
                <div key={hole.id} className="mt-5 border-t border-[#dbe8eb] pt-4">
                  <h4 className="font-bold">{hole.id}</h4>
                  <p className="mt-2 leading-7">
                    Разстояние: {fmt(hole.distance)} км.
                    Максимална дълбочина на показаните
                    документирани интервали: {fmt(hole.depth)} м.
                  </p>
                  <p className="mt-2 leading-7">
                    Описани материали: {hole.materials.join("; ")}.
                  </p>
                  {!!hole.sources.length && (
                    <p className="mt-2 text-sm text-[#657e84]">
                      Референции: {hole.sources.join("; ")}
                    </p>
                  )}
                </div>
              ))}
              <p className="mt-5 text-sm text-[#657e84]">
                Сондажните колонки описват собствените си
                местоположения. Те не определят автоматично
                дълбочината на водата в {name}.
              </p>
            </article>
          )}

        </div>

        <a
          href="/map"
          className="mt-8 inline-flex rounded-xl bg-[#153d47] px-6 py-3 font-bold text-white"
        >
          Разгледайте геоложките карти на SONDI.BG
        </a>
      </div>
    </section>
  );
}