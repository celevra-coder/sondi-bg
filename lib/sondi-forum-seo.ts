import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Metadata } from "next";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const FORUM_BASE =
  "https://www.sondi.bg";

export const FORUM_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createPublicForumClient() {

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: "no-store",
          }),
      },
    }
  );

}

export function forumDescription(
  value: string,
  maximum = 155
) {

  const text = value
    .replace(/\s+/g, " ")
    .trim();

  const characters = Array.from(text);

  if (characters.length <= maximum) {
    return text;
  }

  return characters
    .slice(0, maximum - 1)
    .join("")
    .trimEnd() + "…";

}

export function forumPageNumber(
  value: unknown
) {

  const number = Number(value || 1);

  return Number.isSafeInteger(number)
    ? Math.max(1, Math.min(10000, number))
    : 1;

}

export function forumCanonical(
  path: string,
  page = 1
) {

  return FORUM_BASE + path +
    (page > 1 ? "?page=" + page : "");

}

export function forumMetadata(
  title: string,
  description: string,
  url: string,
  indexable = true
): Metadata {

  return withSondiPageMetadata({
    title: { absolute: title },
    description,

    alternates: {
      canonical: url,
    },

    robots: {
      index: indexable,
      follow: true,
    },

    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: "SONDI.BG",
      locale: "bg_BG",
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  }, url);

}

export async function loadPublicForumCategory(
  slug: string
) {

  if (!/^[a-z0-9-]{1,100}$/.test(slug)) {
    return null;
  }

  const client = createPublicForumClient();

  const result = await client
    .from("forum_categories")
    .select("id,parent_id,name,slug,description")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (result.error) {
    throw new Error("FORUM_SEO_CATEGORY_FAILED");
  }

  if (!result.data) return null;

  if (result.data.parent_id) {

    const parent = await client
      .from("forum_categories")
      .select("id")
      .eq("id", result.data.parent_id)
      .eq("is_active", true)
      .maybeSingle();

    if (parent.error) {
      throw new Error("FORUM_SEO_PARENT_FAILED");
    }

    if (!parent.data) return null;

  }

  return result.data;

}

export async function loadPublicForumTopic(
  id: string
) {

  if (!FORUM_UUID.test(id)) return null;

  const client = createPublicForumClient();

  const result = await client
    .from("forum_topics")
    .select(
      "id,title,body,created_at,updated_at,category:forum_categories!inner(slug,is_active)"
    )
    .eq("id", id)
    .eq("status", "published")
    .eq("category.is_active", true)
    .maybeSingle();

  if (result.error) {
    throw new Error("FORUM_SEO_TOPIC_FAILED");
  }

  if (!result.data) return null;

  const category = Array.isArray(result.data.category)
    ? result.data.category[0]
    : result.data.category;

  if (!category?.slug) return null;

  if (!(await loadPublicForumCategory(category.slug))) {
    return null;
  }

  return result.data;

}

export function safeForumJsonLd(value: unknown) {

  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

}