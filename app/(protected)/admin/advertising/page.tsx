import SondiAdminNavigation from "@/components/SondiAdminNavigation";

import type { Metadata } from "next";
import Link from "next/link";
import AdvertisingBanners from "./AdvertisingBanners";
import AdvertisingStatistics from "./AdvertisingStatistics";

import {
  requireAdvertisingAdmin,
} from "@/lib/sondi-advertising-admin";

import {
  saveAdvertisingSettings,
  saveAdvertiser,
  saveAdCampaign,
  saveAdPlacement,
} from "./actions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Рекламен мениджър | SONDI.BG",
  robots: {
    index: false,
    follow: false,
  },
};

const inputClass =
  "mt-1 w-full rounded-xl border border-[#cbdedf] bg-white px-3 py-2.5 text-sm text-[#123c48]";

const cardClass =
  "rounded-2xl border border-[#d9e7e9] bg-white p-5 shadow-sm";

const buttonClass =
  "rounded-xl bg-[#177f98] px-5 py-3 text-sm font-bold text-white hover:bg-[#14596a]";

const labelClass =
  "block text-sm font-semibold text-[#365d66]";

type Advertiser = {
  id: string;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  internal_notes: string;
  is_active: boolean;
};

type Campaign = {
  id: string;
  advertiser_id: string;
  name: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  priority: number;
  internal_notes: string;
};

const statuses = [
  ["draft", "Чернова"],
  ["active", "Активна"],
  ["paused", "На пауза"],
  ["completed", "Приключила"],
  ["archived", "Архивирана"],
];

const modes = [
  ["off", "Изключена"],
  ["direct", "Директна реклама"],
  ["adsense", "Google AdSense"],
  ["auto", "Автоматичен режим"],
];

function AdvertiserForm({
  advertiser,
}: {
  advertiser?: Advertiser;
}) {

  return (

    <form
      action={saveAdvertiser}
      className="grid gap-4"
    >

      {advertiser && (
        <input
          type="hidden"
          name="id"
          value={advertiser.id}
        />
      )}

      <label className={labelClass}>
        Фирма / рекламодател
        <input
          name="name"
          required
          maxLength={200}
          defaultValue={advertiser?.name ?? ""}
          className={inputClass}
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2">

        <label className={labelClass}>
          Лице за контакт
          <input
            name="contact_name"
            defaultValue={advertiser?.contact_name ?? ""}
            className={inputClass}
          />
        </label>

        <label className={labelClass}>
          Телефон
          <input
            name="contact_phone"
            type="tel"
            defaultValue={advertiser?.contact_phone ?? ""}
            className={inputClass}
          />
        </label>

        <label className={labelClass}>
          Имейл
          <input
            name="contact_email"
            type="email"
            defaultValue={advertiser?.contact_email ?? ""}
            className={inputClass}
          />
        </label>

        <label className={labelClass}>
          Уебсайт
          <input
            name="website_url"
            type="url"
            placeholder="https://"
            defaultValue={advertiser?.website_url ?? ""}
            className={inputClass}
          />
        </label>

      </div>

      <label className={labelClass}>
        Вътрешни бележки
        <textarea
          name="internal_notes"
          rows={3}
          maxLength={10000}
          defaultValue={advertiser?.internal_notes ?? ""}
          className={inputClass}
        />
      </label>

      <label className="flex items-center gap-2 text-sm">

        <input
          type="checkbox"
          name="is_active"
          defaultChecked={advertiser?.is_active ?? true}
        />

        Активен рекламодател

      </label>

      <button className={buttonClass} type="submit">
        {advertiser
          ? "Запази промените"
          : "Добави рекламодател"}
      </button>

    </form>

  );
}

function CampaignForm({
  advertisers,
  campaign,
}: {
  advertisers: Advertiser[];
  campaign?: Campaign;
}) {

  return (

    <form action={saveAdCampaign} className="grid gap-4">

      {campaign && (
        <input
          type="hidden"
          name="id"
          value={campaign.id}
        />
      )}

      <label className={labelClass}>

        Рекламодател

        <select
          name="advertiser_id"
          required
          defaultValue={campaign?.advertiser_id ?? ""}
          className={inputClass}
        >

          <option value="">Избери рекламодател</option>

          {advertisers.map((item) => (

            <option key={item.id} value={item.id}>

              {item.name}
              {!item.is_active ? " (неактивен)" : ""}

            </option>

          ))}

        </select>

      </label>

      <label className={labelClass}>
        Име на кампанията
        <input
          name="name"
          required
          maxLength={200}
          defaultValue={campaign?.name ?? ""}
          className={inputClass}
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2">

        <label className={labelClass}>
          Начална дата
          <input
            type="date"
            name="starts_at"
            defaultValue={
              campaign?.starts_at?.slice(0, 10) ?? ""
            }
            className={inputClass}
          />
        </label>

        <label className={labelClass}>
          Крайна дата (без включване)
          <input
            type="date"
            name="ends_at"
            defaultValue={
              campaign?.ends_at?.slice(0, 10) ?? ""
            }
            className={inputClass}
          />
        </label>

        <label className={labelClass}>
          Статус

          <select
            name="status"
            defaultValue={campaign?.status ?? "draft"}
            className={inputClass}
          >
            {statuses.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>

        </label>

        <label className={labelClass}>
          Приоритет
          <input
            type="number"
            name="priority"
            min={1}
            max={1000}
            required
            defaultValue={campaign?.priority ?? 100}
            className={inputClass}
          />
        </label>

      </div>

      <p className="text-xs text-[#60757b]">
        Датите се обработват в UTC.
        Празна дата означава неограничен период
        в съответната посока.
        По-високият приоритет има предимство.
      </p>

      <label className={labelClass}>
        Вътрешни бележки
        <textarea
          name="internal_notes"
          rows={3}
          maxLength={10000}
          defaultValue={campaign?.internal_notes ?? ""}
          className={inputClass}
        />
      </label>

      <button
        type="submit"
        disabled={!advertisers.length}
        className={buttonClass + " disabled:opacity-40"}
      >
        {campaign
          ? "Запази кампанията"
          : "Създай кампания"}
      </button>

    </form>

  );
}

export default async function AdvertisingAdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    period?: string;
    campaign?: string;
    success?: string;
    error?: string;
  }>;
}) {

  const { admin } =
    await requireAdvertisingAdmin();

  const query = await searchParams;

  const tabs = [
    ["overview", "Общ преглед"],
    ["advertisers", "Рекламодатели"],
    ["campaigns", "Кампании"],
    ["placements", "Рекламни позиции"],
    ["creatives", "Банери"],
    ["stats", "Статистика"],
    ["settings", "Настройки"],
  ];

  const tab = tabs.some(
    ([key]) => key === query.tab
  )
    ? query.tab
    : "overview";

  const [
    settingsResult,
    advertisersResult,
    campaignsResult,
    placementsResult,
    creativesResult,
  ] = await Promise.all([

    admin
      .from("sondi_ad_settings")
      .select("*")
      .eq("id", 1)
      .single(),

    admin
      .from("sondi_advertisers")
      .select("*")
      .order("name")
      .limit(200),

    admin
      .from("sondi_ad_campaigns")
      .select("*")
      .order("created_at", {
        ascending: false,
      })
      .limit(200),

    admin
      .from("sondi_ad_placements")
      .select("*")
      .order("sort_order"),

    admin
      .from("sondi_ad_creatives")
      .select("id", {
        count: "exact",
        head: true,
      }),

  ]);

  const loadError =
    settingsResult.error ||
    advertisersResult.error ||
    campaignsResult.error ||
    placementsResult.error ||
    creativesResult.error;

  if (loadError || !settingsResult.data) {

    return (
      <main className="mx-auto max-w-5xl p-8">
        <h1 className="text-2xl font-bold">
          Рекламен мениджър
        </h1>
        <p className="mt-4 text-red-700">
          Рекламните данни временно не могат
          да бъдат заредени.
        </p>
      </main>
    );

  }

  const settings = settingsResult.data;

  const advertisers =
    (advertisersResult.data ?? []) as Advertiser[];

  const campaigns =
    (campaignsResult.data ?? []) as Campaign[];

  const placements =
    placementsResult.data ?? [];

  const now = Date.now();

  const activeCampaigns = campaigns.filter(
    (item) =>
      item.status === "active" &&
      advertisers.some(
        (advertiser) =>
          advertiser.id === item.advertiser_id &&
          advertiser.is_active
      ) &&
      (
        !item.starts_at ||
        Date.parse(item.starts_at) <= now
      ) &&
      (
        !item.ends_at ||
        Date.parse(item.ends_at) > now
      )
  );

  return (

    <>
    <SondiAdminNavigation active="advertising" />
    <main className="min-h-screen bg-[#f2f8f8] px-4 py-8">

      <div className="mx-auto max-w-7xl">

        <header className="rounded-3xl bg-gradient-to-br from-[#123c48] to-[#177f98] p-7 text-white">

          <div className="text-xs font-bold tracking-widest text-[#b8e4ed]">
            SONDI.BG / ADMIN
          </div>

          <h1 className="mt-3 text-3xl font-bold">
            Рекламен мениджър
          </h1>

          <p className="mt-2 text-sm text-[#d9eef2]">
            Централизирано управление на рекламите
            в целия портал.
          </p>



        </header>

        <nav className="my-6 flex flex-wrap gap-2">

          {tabs.map(([key, title]) => (

            <Link

              key={key}

              href={
                "/admin/advertising?tab=" + key
              }

              className={
                "rounded-xl px-4 py-3 text-sm font-bold " +
                (
                  tab === key
                    ? "bg-[#177f98] text-white"
                    : "border border-[#d9e7e9] bg-white text-[#14596a]"
                )
              }

            >
              {title}
            </Link>

          ))}

        </nav>

        {query.success && (

          <p role="status" className="mb-5 rounded-xl bg-green-50 p-4 text-green-800">

            {query.success.slice(0, 300)}

          </p>

        )}

        {query.error && (

          <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-red-800">

            {query.error.slice(0, 300)}

          </p>

        )}

        {tab === "overview" && (

          <div className="grid gap-4">

            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">

              {[
                ["Рекламодатели", advertisers.length],
                ["Кампании в активен период", activeCampaigns.length],
                ["Рекламни позиции", placements.length],
                ["Банери", creativesResult.count ?? 0],
              ].map(([label, value]) => (

                <div key={label} className={cardClass}>

                  <div className="text-sm text-[#60757b]">
                    {label}
                  </div>

                  <div className="mt-2 text-3xl font-black text-[#177f98]">
                    {value}
                  </div>

                </div>

              ))}

            </section>

            <section className={cardClass}>

              <h2 className="text-xl font-bold text-[#123c48]">
                Състояние на рекламната система
              </h2>

              <dl className="mt-5 grid gap-3">

                <div className="flex justify-between gap-3">

                  <dt>Централизирани реклами</dt>

                  <dd className="font-bold">
                    {settings.advertising_enabled
                      ? "Включени"
                      : "Изключени"}
                  </dd>

                </div>

                <div className="flex justify-between gap-3">

                  <dt>Директни кампании</dt>

                  <dd className="font-bold">
                    {settings.direct_ads_enabled
                      ? "Разрешени"
                      : "Изключени"}
                  </dd>

                </div>

                <div className="flex justify-between gap-3">

                  <dt>Управлявани AdSense позиции</dt>

                  <dd className="font-bold">
                    {settings.adsense_enabled
                      ? "Разрешени"
                      : "Изключени"}
                  </dd>

                </div>

              </dl>

            </section>

          </div>

        )}

        {tab === "advertisers" && (

          <div className="grid gap-4 lg:grid-cols-2">

            <section className={cardClass}>

              <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                Нов рекламодател
              </h2>

              <AdvertiserForm />

            </section>

            <section className={cardClass}>

              <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                Регистрирани рекламодатели
              </h2>

              {!advertisers.length && (
                <p className="text-sm text-[#60757b]">
                  Все още няма рекламодатели.
                </p>
              )}

              {advertisers.map((item) => (

                <details
                  key={item.id}
                  className="mb-3 rounded-xl border border-[#d9e7e9] p-4"
                >

                  <summary className="cursor-pointer font-bold text-[#14596a]">

                    {item.name}
                    {!item.is_active ? " (неактивен)" : ""}

                  </summary>

                  <div className="mt-5">

                    <AdvertiserForm advertiser={item} />

                  </div>

                </details>

              ))}

            </section>

          </div>

        )}

        {tab === "campaigns" && (

          <div className="grid gap-4 lg:grid-cols-2">

            <section className={cardClass}>

              <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                Нова рекламна кампания
              </h2>

              <CampaignForm advertisers={advertisers} />

            </section>

            <section className={cardClass}>

              <h2 className="mb-5 text-xl font-bold text-[#14596a]">
                Регистрирани кампании
              </h2>

              {!campaigns.length && (

                <p className="text-sm text-[#60757b]">
                  Все още няма кампании.
                </p>

              )}

              {campaigns.map((item) => (

                <details
                  key={item.id}
                  className="mb-3 rounded-xl border border-[#d9e7e9] p-4"
                >

                  <summary className="cursor-pointer font-bold text-[#14596a]">

                    {item.name}
                    {" – "}
                    {statuses.find(
                      ([key]) => key === item.status
                    )?.[1] ?? item.status}

                  </summary>

                  <div className="mt-5">

                    <CampaignForm
                      advertisers={advertisers}
                      campaign={item}
                    />

                  </div>

                </details>

              ))}

            </section>

          </div>

        )}

        {tab === "placements" && (

          <div className="grid gap-4 md:grid-cols-2">

            {placements.map((item) => (

              <section key={item.id} className={cardClass}>

                <h2 className="text-lg font-bold text-[#14596a]">
                  {item.name}
                </h2>

                <p className="mt-2 text-sm text-[#60757b]">
                  {item.description}
                </p>

                <p className="mt-2 text-xs text-[#60757b]">
                  {item.width} × {item.height} px
                  {" · "}
                  {item.placement_key}
                </p>

                <form action={saveAdPlacement} className="mt-5 grid gap-4">

                  <input
                    type="hidden"
                    name="id"
                    value={item.id}
                  />

                  <label className={labelClass}>

                    Режим

                    <select
                      name="mode"
                      defaultValue={item.mode}
                      className={inputClass}
                    >

                      {modes.map(([key, title]) => (

                        <option key={key} value={key}>
                          {title}
                        </option>

                      ))}

                    </select>

                  </label>

                  <label className={labelClass}>
                    AdSense Slot ID
                    <input
                      name="adsense_slot_id"
                      inputMode="numeric"
                      maxLength={20}
                      defaultValue={item.adsense_slot_id ?? ""}
                      className={inputClass}
                    />
                  </label>

                  <label className="flex items-center gap-2 text-sm">

                    <input
                      type="checkbox"
                      name="is_enabled"
                      defaultChecked={item.is_enabled}
                    />

                    Активна позиция

                  </label>

                  <button type="submit" className={buttonClass}>
                    Запази позицията
                  </button>

                </form>

              </section>

            ))}

          </div>

        )}

        {tab === "settings" && (

          <section className={cardClass + " max-w-3xl"}>

            <h2 className="mb-5 text-xl font-bold text-[#14596a]">
              Глобални рекламни настройки
            </h2>

            <form action={saveAdvertisingSettings} className="grid gap-5">

              <label className="flex items-center gap-3">

                <input
                  type="checkbox"
                  name="advertising_enabled"
                  defaultChecked={settings.advertising_enabled}
                />

                Включи централизираната рекламна система

              </label>

              <label className="flex items-center gap-3">

                <input
                  type="checkbox"
                  name="direct_ads_enabled"
                  defaultChecked={settings.direct_ads_enabled}
                />

                Разреши директните реклами

              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="adsense_enabled"
                  defaultChecked={settings.adsense_enabled}
                />
                Разреши Google AdSense
              </label>

              <label className={labelClass}>

                AdSense Publisher ID

                <input
                  name="adsense_publisher_id"
                  maxLength={40}
                  defaultValue={settings.adsense_publisher_id ?? ""}
                  className={inputClass}
                />

              </label>

              <p className="rounded-xl bg-[#f2f8f8] p-4 text-sm text-[#60757b]">

                AdSense се управлява от този панел.
                Показването на реклами зависи от одобрението
                на Google и приложимото рекламно съгласие.

              </p>

              <button type="submit" className={buttonClass}>
                Запази настройките
              </button>

            </form>

          </section>

        )}

        {tab === "creatives" && (

          <AdvertisingBanners />

        )}

        {tab === "stats" && (

          <AdvertisingStatistics
            period={query.period}
            campaign={query.campaign}
          />

        )}

      </div>

    </main>
    </>

  );
}