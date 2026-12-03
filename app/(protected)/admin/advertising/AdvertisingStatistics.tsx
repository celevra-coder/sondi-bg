import Link from "next/link";

import {
  advertisingCTR,
  loadAdvertisingStatistics,
} from "@/lib/sondi-advertising-stats";

const card =
  "rounded-2xl border border-[#d9e7e9] bg-white p-5 shadow-sm";

const formatter =
  new Intl.NumberFormat("bg-BG");

type StatsRow = {
  id: string;
  name: string;
  impressions: number;
  clicks: number;
};

function number(value: number) {

  return formatter.format(value);

}

function percent(
  impressions: number,
  clicks: number
) {

  if (!impressions) return "—";

  return advertisingCTR(
    impressions,
    clicks
  ).toLocaleString("bg-BG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + "%";
}

function StatisticsTable({
  title,
  firstColumn,
  rows,
}: {
  title: string;
  firstColumn: string;
  rows: StatsRow[];
}) {

  return (

    <section className={card}>

      <h2 className="mb-5 text-lg font-bold text-[#14596a]">
        {title}
      </h2>

      {!rows.length ? (

        <p className="text-sm text-[#60757b]">
          Няма отчетени събития за периода.
        </p>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-[#f2f8f8] text-[#365d66]">

              <tr>

                <th className="p-3">
                  {firstColumn}
                </th>

                <th className="p-3 text-right">
                  Показвания
                </th>

                <th className="p-3 text-right">
                  Кликове
                </th>

                <th className="p-3 text-right">
                  CTR
                </th>

              </tr>

            </thead>

            <tbody>

              {rows.map((row) => (

                <tr
                  key={row.id}
                  className="border-b border-[#e1eded]"
                >

                  <td className="p-3 font-semibold text-[#14596a]">
                    {row.name}
                  </td>

                  <td className="p-3 text-right tabular-nums">
                    {number(row.impressions)}
                  </td>

                  <td className="p-3 text-right tabular-nums">
                    {number(row.clicks)}
                  </td>

                  <td className="p-3 text-right tabular-nums">
                    {percent(
                      row.impressions,
                      row.clicks
                    )}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </section>

  );
}

export default async function AdvertisingStatistics({
  period,
  campaign,
}: {
  period?: string;
  campaign?: string;
}) {

  const stats =
    await loadAdvertisingStatistics(
      period,
      campaign
    );

  const maximum = Math.max(
    1,
    ...stats.daily.map(
      (item) => item.impressions
    )
  );

  const dailyRows = stats.daily.map(
    (item) => ({
      ...item,
      name: new Date(
        item.id + "T12:00:00Z"
      ).toLocaleDateString("bg-BG", {
        timeZone: "Europe/Sofia",
      }),
    })
  );

  const exportParams =
    new URLSearchParams({
      period: String(stats.period),
    });

  if (stats.campaignId) {

    exportParams.set(
      "campaign",
      stats.campaignId
    );

  }

  return (

    <div className="grid gap-5">

      <section className={card}>

        <h2 className="mb-4 text-xl font-bold text-[#14596a]">
          Рекламна статистика
        </h2>

        <form
          method="get"
          action="/admin/advertising"
          className="flex flex-wrap items-end gap-3"
        >

          <input
            type="hidden"
            name="tab"
            value="stats"
          />

          <label className="grid gap-1 text-sm font-semibold">

            Период

            <select
              name="period"
              defaultValue={String(stats.period)}
              className="rounded-xl border border-[#cbdedf] bg-white p-3"
            >

              <option value="7">
                Последни 7 дни
              </option>

              <option value="30">
                Последни 30 дни
              </option>

              <option value="90">
                Последни 90 дни
              </option>

            </select>

          </label>

          <label className="grid min-w-0 flex-1 gap-1 text-sm font-semibold">

            Кампания

            <select
              name="campaign"
              defaultValue={stats.campaignId ?? ""}
              className="rounded-xl border border-[#cbdedf] bg-white p-3"
            >

              <option value="">
                Всички кампании
              </option>

              {stats.campaigns.map((item) => (

                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.name}
                </option>

              ))}

            </select>

          </label>

          <button
            type="submit"
            className="rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white"
          >

            Покажи справка

          </button>

          {stats.complete && (

            <Link
              href={
                "/api/advertising/admin/export?" +
                exportParams.toString()
              }
              prefetch={false}
              className="rounded-xl border border-[#cbdedf] px-5 py-3 text-sm font-bold text-[#14596a]"
            >

              Изтегли CSV

            </Link>

          )}

        </form>

        <p className="mt-4 text-xs text-[#60757b]">

          {stats.from} – {stats.to}
          {" · "}
          Europe/Sofia
          {" · "}
          Включително текущия ден

        </p>

        {!stats.complete && (

          <p role="alert" className="mt-4 text-sm font-semibold text-red-700">

            Справката надхвърля допустимия обем.
            Изберете по-кратък период или конкретна
            кампания. Показаните стойности са непълни.

          </p>

        )}

      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">

        {[
          [
            "Видими показвания",
            number(stats.totals.impressions),
          ],
          [
            "Кликове",
            number(stats.totals.clicks),
          ],
          [
            "CTR",
            percent(
              stats.totals.impressions,
              stats.totals.clicks
            ),
          ],
          [
            "Дни в справката",
            String(stats.period),
          ],
        ].map(([label, value]) => (

          <div
            key={label}
            className={card}
          >

            <div className="text-sm text-[#60757b]">
              {label}
            </div>

            <div className="mt-2 text-3xl font-black tabular-nums text-[#177f98]">
              {value}
            </div>

          </div>

        ))}

      </section>

      <section className={card}>

        <h2 className="mb-5 text-lg font-bold text-[#14596a]">

          Показвания по дни

        </h2>

        {stats.totals.impressions === 0 ? (

          <div className="rounded-xl bg-[#f2f8f8] p-8 text-center text-sm text-[#60757b]">

            Все още няма отчетени показвания
            за избрания период.

          </div>

        ) : (

          <div className="overflow-x-auto">

            <div
              className="flex h-52 items-end gap-1"
              style={{
                minWidth: Math.max(
                  320,
                  stats.daily.length * 22
                ),
              }}
            >

              {stats.daily.map((day) => (

                <div
                  key={day.id}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                  title={
                    day.id +
                    ": " +
                    number(day.impressions) +
                    " показвания, " +
                    number(day.clicks) +
                    " клика"
                  }
                >

                  <div
                    className="w-full max-w-[40px] rounded-t-md bg-[#177f98]"
                    style={{
                      height:
                        day.impressions /
                        maximum *
                        85 +
                        "%",
                    }}
                  />

                  <span className="mt-2 text-[9px] text-[#60757b]">

                    {day.id.slice(8, 10)}

                  </span>

                </div>

              ))}

            </div>

          </div>

        )}

      </section>

      <StatisticsTable
        title="Ефективност по кампании"
        firstColumn="Кампания"
        rows={stats.byCampaign}
      />

      <StatisticsTable
        title="Ефективност по рекламодатели"
        firstColumn="Рекламодател"
        rows={stats.byAdvertiser}
      />

      <StatisticsTable
        title="Ефективност по рекламни позиции"
        firstColumn="Позиция"
        rows={stats.byPlacement}
      />

      <StatisticsTable
        title="Дневна разбивка"
        firstColumn="Дата"
        rows={dailyRows}
      />

      <section className={card}>

        <h2 className="font-bold text-[#14596a]">

          Методика на отчитане

        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#60757b]">

          Статистиката включва само директните
          рекламни кампании на SONDI.BG.
          Показванията се отчитат при поне 50%
          видимост за една секунда.
          CTR представлява съотношението
          между кликове и показвания.
          Данните не представляват брой
          уникални посетители и не са
          независимо одитирани за невалиден трафик.

        </p>

      </section>

    </div>

  );
}