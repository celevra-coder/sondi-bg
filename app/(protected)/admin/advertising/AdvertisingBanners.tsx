import {
  requireAdvertisingAdmin,
} from "@/lib/sondi-advertising-admin";

import BannerImageInput from "./BannerImageInput";

import {
  uploadAdvertisingBanner,
  saveAdvertisingBanner,
  addAdvertisingTarget,
  changeAdvertisingTarget,
} from "./banner-actions";

const card =
  "rounded-2xl border border-[#d9e7e9] bg-white p-5 shadow-sm";

const input =
  "mt-1 w-full rounded-xl border border-[#cbdedf] bg-white px-3 py-2.5 text-sm text-[#123c48]";

const button =
  "rounded-xl bg-[#177f98] px-4 py-2.5 text-sm font-bold text-white";

const label =
  "block text-sm font-semibold text-[#365d66]";

export default async function AdvertisingBanners() {

  const { admin } =
    await requireAdvertisingAdmin();

  const [
    campaignsResult,
    creativesResult,
    placementsResult,
    categoriesResult,
    targetsResult,
  ] = await Promise.all([

    admin
      .from("sondi_ad_campaigns")
      .select("id,name,status")
      .order("name")
      .limit(200),

    admin
      .from("sondi_ad_creatives")
      .select(
        "id,campaign_id,name,storage_path,destination_url,alt_text,width,height,file_size,is_enabled"
      )
      .order("created_at", {
        ascending: false,
      })
      .limit(100),

    admin
      .from("sondi_ad_placements")
      .select(
        "id,name,surface,width,height,is_enabled"
      )
      .order("sort_order"),

    admin
      .from("forum_categories")
      .select("id,name,parent_id")
      .eq("is_active", true)
      .order("sort_order"),

    admin
      .from("sondi_ad_campaign_targets")
      .select(
        "id,creative_id,placement_id,forum_category_id,is_enabled"
      )
      .limit(1000),

  ]);

  if (
    campaignsResult.error ||
    creativesResult.error ||
    placementsResult.error ||
    categoriesResult.error ||
    targetsResult.error
  ) {

    return (
      <section className={card}>
        <p className="text-red-700">
          Рекламните банери временно не могат
          да бъдат заредени.
        </p>
      </section>
    );

  }

  const campaigns =
    campaignsResult.data ?? [];

  const creatives =
    creativesResult.data ?? [];

  const placements =
    placementsResult.data ?? [];

  const categories =
    categoriesResult.data ?? [];

  const targets =
    targetsResult.data ?? [];

  const uploadCampaigns =
    campaigns.filter(
      (item) => item.status !== "archived"
    );

  const activeCategories =
    categories.filter(
      (item) =>
        !item.parent_id ||
        categories.some(
          (parent) => parent.id === item.parent_id
        )
    );

  const previews = new Map<string, string>();

  // Only authenticated administrators reach this code.

  for (let offset = 0; offset < creatives.length; offset += 10) {

    await Promise.all(
      creatives
        .slice(offset, offset + 10)
        .map(async (item) => {

          if (
            !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i
              .test(item.storage_path)
          ) return;

          const signed = await admin.storage
            .from("sondi-ad-banners")
            .createSignedUrl(
              item.storage_path,
              900
            );

          if (
            !signed.error &&
            signed.data?.signedUrl
          ) {

            previews.set(
              item.id,
              signed.data.signedUrl
            );

          }

        })
    );

  }

  return (

    <div className="grid gap-5">

      <section className={card}>

        <h2 className="mb-5 text-xl font-bold text-[#14596a]">
          Качи нов рекламен банер
        </h2>

        {!uploadCampaigns.length ? (

          <p className="text-sm text-[#60757b]">
            Първо създайте рекламодател
            и рекламна кампания.
          </p>

        ) : (

          <form
            action={uploadAdvertisingBanner}
            className="grid gap-4"
          >

            <label className={label}>
              Кампания

              <select
                name="campaign_id"
                required
                className={input}
                defaultValue=""
              >
                <option value="">
                  Избери кампания
                </option>

                {uploadCampaigns.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.name}
                  </option>
                ))}

              </select>
            </label>

            <label className={label}>
              Име на банера

              <input
                name="name"
                required
                maxLength={160}
                className={input}
              />
            </label>

            <label className={label}>
              Адрес при натискане

              <input
                name="destination_url"
                type="url"
                required
                maxLength={2048}
                placeholder="https://"
                className={input}
              />
            </label>

            <label className={label}>
              Описание на изображението

              <input
                name="alt_text"
                maxLength={300}
                className={input}
              />
            </label>

            <p className="text-xs text-[#60757b]">
              JPG, PNG или WebP до 20 MB.
              Изображението се оптимизира автоматично
              преди изпращане.
              Новият банер остава изключен,
              докато не го активирате.
            </p>

            <BannerImageInput />

          </form>

        )}

      </section>

      <section className={card}>

        <h2 className="mb-5 text-xl font-bold text-[#14596a]">
          Регистрирани рекламни банери
        </h2>

        {!creatives.length && (
          <p className="text-sm text-[#60757b]">
            Все още няма качени банери.
          </p>
        )}

        {creatives.map((item) => {

          const preview =
            previews.get(item.id);

          const ownTargets =
            targets.filter(
              (target) =>
                target.creative_id === item.id
            );

          return (

            <details
              key={item.id}
              className="mb-4 rounded-2xl border border-[#d9e7e9] p-4"
            >

              <summary className="cursor-pointer font-bold text-[#14596a]">

                {item.name}
                {" · "}
                {item.is_enabled
                  ? "Активен"
                  : "Изключен"}

              </summary>

              <div className="mt-5 grid gap-5">

                <p className="text-sm text-[#60757b]">

                  Кампания: {
                    campaigns.find(
                      (campaign) =>
                        campaign.id === item.campaign_id
                    )?.name ?? item.campaign_id
                  }

                  {" · "}
                  {item.width} × {item.height} px
                  {" · "}
                  {Math.ceil(item.file_size / 1024)} KB

                </p>

                {preview && (

                  <div className="rounded-xl bg-[#f2f8f8] p-4">

                    {/* eslint-disable-next-line @next/next/no-img-element */}

                    <img
                      src={preview}
                      alt={item.alt_text || item.name}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="mx-auto max-h-72 max-w-full object-contain"
                    />

                  </div>

                )}

                <form
                  action={saveAdvertisingBanner}
                  className="grid gap-3"
                >

                  <input
                    type="hidden"
                    name="id"
                    value={item.id}
                  />

                  <label className={label}>
                    Име

                    <input
                      name="name"
                      required
                      maxLength={160}
                      defaultValue={item.name}
                      className={input}
                    />
                  </label>

                  <label className={label}>
                    Рекламен линк

                    <input
                      name="destination_url"
                      type="url"
                      required
                      maxLength={2048}
                      defaultValue={item.destination_url}
                      className={input}
                    />
                  </label>

                  <label className={label}>
                    Описание

                    <input
                      name="alt_text"
                      maxLength={300}
                      defaultValue={item.alt_text}
                      className={input}
                    />
                  </label>

                  <label className="flex items-center gap-2 text-sm">

                    <input
                      type="checkbox"
                      name="is_enabled"
                      defaultChecked={item.is_enabled}
                    />

                    Активен банер

                  </label>

                  <button
                    type="submit"
                    className={button}
                  >
                    Запази банера
                  </button>

                </form>

                <div className="border-t border-[#d9e7e9] pt-5">

                  <h3 className="mb-4 font-bold text-[#14596a]">
                    Рекламни позиции и области
                  </h3>

                  {!ownTargets.length && (

                    <p className="mb-4 text-sm text-[#60757b]">
                      Няма избрани рекламни позиции.
                    </p>

                  )}

                  {ownTargets.map((target) => {

                    const placement =
                      placements.find(
                        (value) =>
                          value.id === target.placement_id
                      );

                    const category =
                      categories.find(
                        (value) =>
                          value.id === target.forum_category_id
                      );

                    return (

                      <div
                        key={target.id}
                        className="mb-3 rounded-xl border border-[#d9e7e9] p-3"
                      >

                        <div className="text-sm font-bold text-[#14596a]">

                          {placement?.name ?? "Позиция"}

                        </div>

                        <p className="mt-1 text-xs text-[#60757b]">

                          {target.forum_category_id
                            ? category?.name ?? "Неактивна категория"
                            : "Без регионално ограничение"}

                          {" · "}

                          {target.is_enabled
                            ? "Разрешено"
                            : "Изключено"}

                        </p>

                        <form
                          action={changeAdvertisingTarget}
                          className="mt-3 flex flex-wrap gap-2"
                        >

                          <input
                            type="hidden"
                            name="id"
                            value={target.id}
                          />

                          <button
                            name="operation"
                            value={
                              target.is_enabled
                                ? "disable"
                                : "enable"
                            }
                            className="rounded-lg border border-[#cbdedf] px-3 py-2 text-xs font-bold"
                          >
                            {target.is_enabled
                              ? "Изключи"
                              : "Включи"}
                          </button>

                          <button
                            name="operation"
                            value="remove"
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700"
                          >
                            Премахни насочването
                          </button>

                        </form>

                      </div>

                    );

                  })}

                  <form
                    action={addAdvertisingTarget}
                    className="mt-5 grid gap-3 rounded-xl bg-[#f2f8f8] p-4"
                  >

                    <input
                      type="hidden"
                      name="creative_id"
                      value={item.id}
                    />

                    <label className={label}>
                      Рекламна позиция

                      <select
                        name="placement_id"
                        required
                        defaultValue=""
                        className={input}
                      >

                        <option value="">
                          Избери позиция
                        </option>

                        {placements.map((value) => (

                          <option
                            key={value.id}
                            value={value.id}
                          >

                            {value.name}
                            {" · "}
                            {value.width} × {value.height}

                          </option>

                        ))}

                      </select>
                    </label>

                    <label className={label}>
                      Категория или област

                      <select
                        name="forum_category_id"
                        defaultValue=""
                        className={input}
                      >

                        <option value="">
                          Без регионално ограничение
                        </option>

                        {activeCategories.map((value) => (

                          <option
                            key={value.id}
                            value={value.id}
                          >

                            {value.parent_id ? "— " : ""}
                            {value.name}

                          </option>

                        ))}

                      </select>
                    </label>

                    <p className="text-xs text-[#60757b]">
                      Регионалното насочване е достъпно
                      в страниците на категории и дискусии.
                      За началните позиции изберете
                      без регионално ограничение.
                    </p>

                    <button
                      type="submit"
                      className={button}
                    >
                      Добави рекламна позиция
                    </button>

                  </form>

                </div>

              </div>

            </details>

          );

        })}

      </section>

    </div>

  );
}