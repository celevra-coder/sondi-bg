import "server-only";

import {
  requireAdvertisingAdmin,
} from "@/lib/sondi-advertising-admin";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_SIZE = 500;

const MAX_ROWS = 100000;

type Counters = {
  impressions: number;
  clicks: number;
};

type NamedCounters = Counters & {
  id: string;
  name: string;
};

function safeCount(value: unknown) {

  const result = Number(value);

  if (
    !Number.isSafeInteger(result) ||
    result < 0
  ) {
    throw new Error("INVALID_AD_COUNTER");
  }

  return result;
}

function add(
  target: Counters,
  impressions: number,
  clicks: number
) {

  target.impressions = safeCount(
    target.impressions + impressions
  );

  target.clicks = safeCount(
    target.clicks + clicks
  );
}

function aggregate(
  target: Map<string, NamedCounters>,
  id: string,
  name: string,
  impressions: number,
  clicks: number
) {

  let row = target.get(id);

  if (!row) {

    row = {
      id,
      name,
      impressions: 0,
      clicks: 0,
    };

    target.set(id, row);
  }

  add(row, impressions, clicks);
}

function sofiaToday() {

  const parts =
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

  function part(type: string) {

    return parts.find(
      (item) => item.type === type
    )?.value ?? "";
  }

  return (
    part("year") + "-" +
    part("month") + "-" +
    part("day")
  );
}

function shiftDate(
  date: string,
  offset: number
) {

  const value = new Date(
    date + "T12:00:00.000Z"
  );

  value.setUTCDate(
    value.getUTCDate() + offset
  );

  return value
    .toISOString()
    .slice(0, 10);
}

export function advertisingCTR(
  impressions: number,
  clicks: number
) {

  return impressions > 0
    ? clicks / impressions * 100
    : 0;
}

export async function loadAdvertisingStatistics(
  requestedPeriod?: unknown,
  requestedCampaign?: unknown
) {

  const { admin } =
    await requireAdvertisingAdmin();

  const rawPeriod =
    Number(requestedPeriod);

  const period =
    [7, 30, 90].includes(rawPeriod)
      ? rawPeriod
      : 30;

  const campaignId =
    typeof requestedCampaign === "string" &&
    UUID.test(requestedCampaign)
      ? requestedCampaign
      : null;

  const today = sofiaToday();

  const from = shiftDate(
    today,
    -(period - 1)
  );

  const [
    campaignsResult,
    advertisersResult,
    placementsResult,
  ] = await Promise.all([

    admin
      .from("sondi_ad_campaigns")
      .select("id,name,advertiser_id")
      .order("name")
      .limit(1000),

    admin
      .from("sondi_advertisers")
      .select("id,name")
      .limit(1000),

    admin
      .from("sondi_ad_placements")
      .select("id,name")
      .limit(1000),

  ]);

  if (
    campaignsResult.error ||
    advertisersResult.error ||
    placementsResult.error
  ) {
    throw new Error("AD_STATISTICS_METADATA_FAILED");
  }

  const campaigns =
    campaignsResult.data ?? [];

  const campaignMap = new Map(
    campaigns.map(
      (item) => [item.id, item]
    )
  );

  const advertiserMap = new Map(
    (advertisersResult.data ?? []).map(
      (item) => [item.id, item.name]
    )
  );

  const placementMap = new Map(
    (placementsResult.data ?? []).map(
      (item) => [item.id, item.name]
    )
  );

  const totals: Counters = {
    impressions: 0,
    clicks: 0,
  };

  const days = new Map<
    string,
    NamedCounters
  >();

  for (
    let offset = 0;
    offset < period;
    offset++
  ) {

    const date = shiftDate(from, offset);

    days.set(date, {
      id: date,
      name: date,
      impressions: 0,
      clicks: 0,
    });

  }

  const campaignTotals =
    new Map<string, NamedCounters>();

  const advertiserTotals =
    new Map<string, NamedCounters>();

  const placementTotals =
    new Map<string, NamedCounters>();

  let processed = 0;

  let complete = true;

  while (processed < MAX_ROWS) {

    let request = admin
      .from("sondi_ad_daily_stats")
      .select(
        "stat_date,campaign_id,creative_id,placement_id,impressions,clicks"
      )
      .gte("stat_date", from)
      .lte("stat_date", today)
      .order("stat_date")
      .order("creative_id")
      .order("placement_id")
      .range(
        processed,
        processed + PAGE_SIZE - 1
      );

    if (campaignId) {

      request = request.eq(
        "campaign_id",
        campaignId
      );

    }

    const result = await request;

    if (result.error) {
      throw new Error(
        "AD_STATISTICS_LOAD_FAILED"
      );
    }

    const rows = result.data ?? [];

    for (const row of rows) {

      const impressions =
        safeCount(row.impressions);

      const clicks =
        safeCount(row.clicks);

      add(
        totals,
        impressions,
        clicks
      );

      const day =
        days.get(row.stat_date);

      if (day) {

        add(
          day,
          impressions,
          clicks
        );

      }

      const campaign =
        campaignMap.get(
          row.campaign_id
        );

      aggregate(

        campaignTotals,

        row.campaign_id,

        campaign?.name ??
          row.campaign_id,

        impressions,

        clicks

      );

      const advertiserId =
        campaign?.advertiser_id ??
        "unknown";

      aggregate(

        advertiserTotals,

        advertiserId,

        advertiserMap.get(
          advertiserId
        ) ?? "Неустановен рекламодател",

        impressions,

        clicks

      );

      aggregate(

        placementTotals,

        row.placement_id,

        placementMap.get(
          row.placement_id
        ) ?? row.placement_id,

        impressions,

        clicks

      );

    }

    processed += rows.length;

    if (rows.length < PAGE_SIZE) {

      break;

    }

    if (processed >= MAX_ROWS) {

      complete = false;

    }

  }

  function sorted(
    rows: Map<string, NamedCounters>
  ) {

    return Array
      .from(rows.values())
      .sort(
        (a, b) =>
          b.impressions - a.impressions ||
          b.clicks - a.clicks
      );
  }

  return {

    period,

    from,

    to: today,

    campaignId,

    campaigns,

    totals,

    ctr: advertisingCTR(
      totals.impressions,
      totals.clicks
    ),

    daily: Array.from(
      days.values()
    ),

    byCampaign:
      sorted(campaignTotals),

    byAdvertiser:
      sorted(advertiserTotals),

    byPlacement:
      sorted(placementTotals),

    processed,

    complete,

  };
}