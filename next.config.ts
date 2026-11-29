import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.18"],

  serverExternalPackages: [
    "@sparticuz/chromium",
    "puppeteer-core",
  ],

  outputFileTracingIncludes: {
    // SONDI_78EW_NATIONAL_SOIL_RASTERS
    "/depth-structure": [
      "./data/soil-lithology/runtime/soilgrids/index.json",
      "./data/soil-lithology/runtime/soilgrids/tiles/**/*.tif",
      "./data/soil-lithology/runtime/soilgrids/extended/**/*.tif",
      "./data/soil-lithology/runtime/wrb/index.json",
      "./data/soil-lithology/runtime/wrb/*.bin.gz",
      "./data/soil-lithology/runtime/hwsd2/index.json",
      "./data/soil-lithology/runtime/hwsd2/bulgaria.bil",
      "./data/soil-lithology/runtime/hwsd2/profiles.json.gz",
    ],
    "/api/expert-pdf/render-save": [
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
    "/pro": [
      "./data/surface-water-wetness/**/*.tif",
      "./data/soil-lithology/runtime/soilgrids/index.json",
      "./data/soil-lithology/runtime/soilgrids/tiles/**/*.tif",
      "./data/soil-lithology/runtime/soilgrids/extended/**/*.tif",
      "./data/soil-lithology/runtime/wrb/index.json",
      "./data/soil-lithology/runtime/wrb/*.bin.gz",
      "./data/soil-lithology/runtime/hwsd2/index.json",
      "./data/soil-lithology/runtime/hwsd2/bulgaria.bil",
      "./data/soil-lithology/runtime/hwsd2/profiles.json.gz",
    ],
  },

  outputFileTracingExcludes: {
    // SONDI_EXPERT_STATIC_ASSET_OPTIMIZATION_V1
    "/pro": [
      "./public/videos/**/*",
      "./public/audio/**/*",
      "./public/showcase/**/*",
      "./public/guides/**/*",
      "./public/knowledge/**/*",
      "./public/settlements/**/*",
      "./public/geology-map/index.before-*.html",
      "./public/geology-map/index.before-*.html.bak",
      "./public/geology-map/index.html.before-*.bak",
      "./public/geology-map/index.html.bak-*",
    ],
    "/api/provider-register": [
      "./data/surface-water-wetness/**/*",
    ],
    "/knowledge/practice/property-conclusions": [
      "./data/surface-water-wetness/**/*",
    ],
    "/knowledge/practice/protection-zones": [
      "./data/surface-water-wetness/**/*",
    ],
    "/services/provider/[id]": [
      "./data/surface-water-wetness/**/*",
    ],
  },
};

export default nextConfig;