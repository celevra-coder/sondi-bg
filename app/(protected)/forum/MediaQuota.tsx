import { createClient } from "@/lib/supabase-server";

export default async function MediaQuota() {

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "forum_my_media_usage"
  );

  const usage = Array.isArray(data)
    ? data[0]
    : data;

  if (error || !usage) {
    return (
      <p className="mt-4 text-xs text-[#60757b]">
        Информацията за пространството временно не е достъпна.
      </p>
    );
  }

  const used = Number(usage.used_bytes);
  const quota = Number(usage.quota_bytes);
  const reserved = Number(usage.avatar_reserved_bytes);

  if (
    !Number.isFinite(used) ||
    !Number.isFinite(quota) ||
    !Number.isFinite(reserved) ||
    quota <= reserved
  ) {
    return null;
  }

  const available = quota - reserved;

  const percent = Math.max(
    0,
    Math.min(
      100,
      Math.round(used / available * 100)
    )
  );

  const mib = (bytes: number) =>
    (bytes / 1048576).toLocaleString(
      "bg-BG",
      { maximumFractionDigits: 2 }
    );

  return (
    <section className="mt-5 rounded-xl border border-[#d9e7e9] bg-[#f5fafa] p-4">

      <div className="flex flex-wrap justify-between gap-2 text-sm">

        <strong className="text-[#14596a]">
          Пространство за снимки
        </strong>

        <span className="text-[#60757b]">
          {mib(used)} / {mib(available)} MiB
        </span>

      </div>

      <div
        role="progressbar"
        aria-label="Използвано пространство за снимки"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#dce9ec]"
      >
        <div
          style={{ width: percent + "%" }}
          className={
            "h-full rounded-full " +
            (
              percent >= 90
                ? "bg-amber-600"
                : "bg-[#177f98]"
            )
          }
        />
      </div>

      <p className="mt-2 text-xs text-[#60757b]">
        {Number(usage.attachments_count)} снимки.
        От общата квота 0,5 MiB са запазени за аватар.
      </p>

      <p className="mt-1 text-xs text-[#60757b]">
        Това ограничение не се отнася до анализите и PDF документите.
      </p>

    </section>
  );
}