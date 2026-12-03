import {
  isSondiAdvertisingEligible,
} from "@/lib/sondi-advertising-eligibility";

import SondiAdSenseUnit from "@/components/SondiAdSenseUnit";

import {
  getManagedAdSenseSettings,
} from "@/lib/sondi-adsense-settings";

import SondiAdTracker from "@/components/SondiAdTracker";
import {
  createAdExposureToken,
} from "@/lib/sondi-ad-event-tracking";

import {
  resolveSondiAdvertisement,
} from "@/lib/sondi-advertising";

type Props = {

  placement: string;

  category?: string | null;

  className?: string;

};

export default async function SondiAdSlot({

  placement,

  category,

  className = "",

}: Props) {

  if (!(await isSondiAdvertisingEligible())) return null;

  const ad = await resolveSondiAdvertisement(
    placement,
    category
  );

  if (ad.mode === "off") {

    return null;

  }

  // AdSense activation is deliberately deferred
  // until the existing eligibility and consent
  // mechanisms have been integrated.

  if (ad.mode === "adsense") {

    const settings =
      await getManagedAdSenseSettings();

    if (
      !settings.enabled ||
      ad.publisher_id !== settings.publisher
    ) return null;

    return (

      <SondiAdSenseUnit

        key={ad.placement_id + ":" + ad.slot_id}

        publisher={ad.publisher_id}

        slot={ad.slot_id}

        className={className}

      />

    );

  }

  const token = createAdExposureToken(
    ad.creative_id,
    ad.placement_id,
    category
  );

  return (

    <SondiAdTracker token={token}>

    <aside

      aria-label="Реклама"

      data-sondi-ad-placement={placement}

      className={
        "my-5 min-w-0 overflow-hidden rounded-xl border border-[#d9e7e9] bg-white p-3 " +
        className
      }

    >

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">

        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#60757b]">

          Реклама

        </span>

        {ad.advertiser_name && (

          <span className="text-xs text-[#60757b]">

            {ad.advertiser_name}

          </span>

        )}

      </div>

      <a

        href={ad.destination_url}

        target="_blank"

        rel="sponsored noopener noreferrer"

        referrerPolicy="no-referrer"

        className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#177f98]"

      >

        {/* eslint-disable-next-line @next/next/no-img-element */}

        <img

          src={ad.image_url}

          alt={
            ad.alt_text ||
            `Реклама: ${ad.advertiser_name}`
          }

          width={ad.width}

          height={ad.height}

          loading="lazy"

          decoding="async"

          referrerPolicy="no-referrer"

          className="mx-auto block h-auto max-w-full rounded-lg object-contain"

        />

      </a>

    </aside>

    </SondiAdTracker>

  );
}