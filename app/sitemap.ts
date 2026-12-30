import type { MetadataRoute } from "next";
import fs from "node:fs";
import path from "node:path";
import { getPublicBoreholeSlugs } from "@/lib/sondi-public-boreholes";
import { getIndexableMineralDepositSlugs } from "@/lib/sondi-public-mineral-registry";

const BASE_URL = "https://www.sondi.bg";

const EXCLUDED_PREFIXES = [
  "/delete-account",
  "/account",
  "/admin",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/pro",
  "/expert-access",
  "/geology/report",
  "/forum/new",
  "/forum/profile",
  "/forum/notifications",
  "/forum/admin",
];

function getPageRoutes(dir: string, appDir: string): string[] {
  const routes: string[] = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (
        entry.name.startsWith("[") ||
        (entry.name.startsWith("(") && entry.name !== "(public)") ||
        entry.name.startsWith("_")
      ) {
        continue;
      }

      routes.push(...getPageRoutes(fullPath, appDir));
      continue;
    }

    if (entry.name !== "page.tsx") {
      continue;
    }

    const relativeDir = path.relative(appDir, dir);
    const route =
      relativeDir === "" || relativeDir === "(public)"
        ? "/"
        : "/" + relativeDir.split(path.sep).filter((part) => part !== "(public)").join("/");

    const excluded =
      route === "/geology" ||
      EXCLUDED_PREFIXES.some(
        (prefix) => route === prefix || route.startsWith(prefix + "/"),
      );

    if (!excluded) {
      routes.push(route);
    }
  }

  return routes;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const appDir = path.join(
    process.cwd(),
    "app",
  );

  const routes = Array.from(
    new Set(
      [
        "/",
        "/map",
        "/services",
        "/legal",
        ...getPageRoutes(appDir, appDir),
      ],
    ),
  ).sort();

  const staticEntries: MetadataRoute.Sitemap =
    routes.map((route) => ({
      url:
        route === "/"
          ? BASE_URL
          : `${BASE_URL}${route}`,
      changeFrequency:
        route === "/"
          ? "daily"
          : route.startsWith("/knowledge/")
            ? "monthly"
            : "weekly",
      priority:
        route === "/"
          ? 1
          : route === "/map" ||
              route === "/explore" ||
              route === "/water"
            ? 0.9
            : route.startsWith("/knowledge/")
              ? 0.7
              : 0.8,
    }));


  // Forum categories and topics use /forum/sitemap.xml.

  return [
    ...getIndexableMineralDepositSlugs().map(slug => ({
      url: `${BASE_URL}/mineral-waters/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...getPublicBoreholeSlugs().map((slug) => ({
      url: `${BASE_URL}/boreholes/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...staticEntries.filter((entry) => {
      const path = new URL(entry.url).pathname;
      return path !== "/forum" && !path.startsWith("/forum/");
    }),
  ];
}
