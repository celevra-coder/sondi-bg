import {
  advertisingCTR,
  loadAdvertisingStatistics,
} from "@/lib/sondi-advertising-stats";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const maxDuration = 30;

function csvCell(value: unknown) {

  let text = String(value ?? "");

  // Prevent spreadsheet formula injection.

  if (/^[\s]*[=+\-@]/.test(text)) {

    text = "'" + text;

  }

  return (
    '"' +
    text.replace(/"/g, '""') +
    '"'
  );
}

export async function GET(
  request: Request
) {

  const params =
    new URL(request.url).searchParams;

  // The shared loader verifies admin authorization
  // before performing any privileged database query.

  const stats =
    await loadAdvertisingStatistics(

      params.get("period"),

      params.get("campaign")

    );

  if (!stats.complete) {

    return new Response(
      "Report too large. Select a smaller period.",
      {
        status: 413,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );

  }

  const rows: unknown[][] = [

    [
      "Справка",
      "Наименование",
      "Показвания",
      "Кликове",
      "CTR (%)",
    ],

    [
      "Период",
      stats.from + " - " + stats.to,
      stats.totals.impressions,
      stats.totals.clicks,
      stats.totals.impressions
        ? stats.ctr.toFixed(2)
        : "",
    ],

  ];

  const groups = [

    {
      name: "Кампания",
      rows: stats.byCampaign,
    },

    {
      name: "Рекламодател",
      rows: stats.byAdvertiser,
    },

    {
      name: "Рекламна позиция",
      rows: stats.byPlacement,
    },

    {
      name: "Дневна статистика",
      rows: stats.daily,
    },

  ];

  for (const group of groups) {

    for (const item of group.rows) {

      rows.push([

        group.name,

        item.name,

        item.impressions,

        item.clicks,

        item.impressions

          ? advertisingCTR(
              item.impressions,
              item.clicks
            ).toFixed(2)

          : "",

      ]);

    }

  }

  const csv =
    "\uFEFF" +
    rows
      .map(
        (row) =>
          row.map(csvCell).join(";")
      )
      .join("\r\n");

  return new Response(csv, {

    headers: {

      "Content-Type":
        "text/csv; charset=utf-8",

      "Content-Disposition":
        'attachment; filename="SONDI-ad-statistics-' +
        stats.from +
        "_" +
        stats.to +
        '.csv"',

      "Cache-Control":
        "private, no-store",

      "X-Content-Type-Options":
        "nosniff",

      "X-Robots-Tag":
        "noindex, nofollow",

    },

  });
}