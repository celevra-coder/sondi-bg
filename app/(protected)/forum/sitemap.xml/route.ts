import {
  createPublicForumClient,
  FORUM_BASE,
  FORUM_UUID,
} from "@/lib/sondi-forum-seo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const PAGE_SIZE = 500;
const MAX_URLS = 49000;
const MAX_SCANNED = 100000;

function xml(value: string) {

  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

}

function entry(
  url: string,
  modified?: string | null
) {

  const time = modified
    ? Date.parse(modified)
    : NaN;

  return (
    "<url><loc>" +
    xml(url) +
    "</loc>" +
    (
      Number.isFinite(time)
        ? "<lastmod>" +
          new Date(time).toISOString() +
          "</lastmod>"
        : ""
    ) +
    "</url>"
  );

}

export async function GET() {

  try {

    const client = createPublicForumClient();

    const categories = await client
      .from("forum_categories")
      .select("id,parent_id,slug")
      .eq("is_active", true)
      .order("id");

    if (categories.error) {
      throw new Error("CATEGORY_READ_FAILED");
    }

    const allCategories =
      categories.data ?? [];

    const categoryIds = new Set(
      allCategories.map((item) => item.id)
    );

    const visibleCategories =
      allCategories.filter(
        (item) =>
          /^[a-z0-9-]{1,100}$/.test(item.slug) &&
          (
            !item.parent_id ||
            categoryIds.has(item.parent_id)
          )
      );

    const visibleIds = new Set(
      visibleCategories.map((item) => item.id)
    );

    const entries = [
      entry(FORUM_BASE + "/forum"),
    ];

    for (const category of visibleCategories) {

      entries.push(
        entry(
          FORUM_BASE +
          "/forum/category/" +
          category.slug
        )
      );

    }

    let scanned = 0;
    let lastId: string | null = null;

    while (true) {

      let query = client
        .from("forum_topics")
        .select("id,category_id,updated_at")
        .eq("status", "published")
        .order("id")
        .limit(PAGE_SIZE);

      if (lastId) {
        query = query.gt("id", lastId);
      }

      const result = await query;

      if (result.error) {
        throw new Error("TOPIC_READ_FAILED");
      }

      const rows = result.data ?? [];

      for (const topic of rows) {

        if (
          visibleIds.has(topic.category_id) &&
          FORUM_UUID.test(topic.id)
        ) {

          entries.push(
            entry(
              FORUM_BASE +
              "/forum/topic/" +
              topic.id,
              topic.updated_at
            )
          );

        }

      }

      scanned += rows.length;

      if (
        entries.length > MAX_URLS ||
        scanned > MAX_SCANNED
      ) {
        throw new Error("SITEMAP_SHARDING_REQUIRED");
      }

      if (rows.length < PAGE_SIZE) break;

      lastId = rows[rows.length - 1].id;

    }

    return new Response(

      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      entries.join("") +
      "</urlset>",

      {
        headers: {
          "Content-Type":
            "application/xml; charset=utf-8",
          "Cache-Control":
            "public, max-age=0, s-maxage=300",
        },
      }

    );

  } catch {

    return new Response(
      "Forum sitemap temporarily unavailable.",
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": "300",
        },
      }
    );

  }

}