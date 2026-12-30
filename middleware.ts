import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  // SONDI_FORUM_DISABLED_V1
  const forumPath = new URL(request.url).pathname;

  if (
    forumPath === "/forum" ||
    forumPath.startsWith("/forum/") ||
    forumPath === "/api/forum" ||
    forumPath.startsWith("/api/forum/") ||
    forumPath.startsWith("/api/cron/forum-") ||
    forumPath.startsWith("/admin/forum-")
  ) {
    return new NextResponse(null, {
      status: 410,
      headers: {
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store"
      }
    });
  }


  const pathname = request.nextUrl.pathname;
  // SONDI_REGISTERED_GEOLOGY_ACCESS_V1
    /* SONDI_PUBLIC_MAP_ASSETS_V1 */

  const sondiPublicMapAssets = new Set([
    "/geology-map/data/mineral_technical_passports.json",
    "/geology-map/data/borehole_passport_index.json",
    "/geology-map/borehole-profile.js",
    "/geology-map/borehole-passport.js",
    "/geology-map/data/active_faults_master.json",
    "/geology-map/data/active_faults_source_registry.json",
    "/geology-map/data/afg_active_faults_greece.geojson",
    "/geology-map/data/afg_active_faults_greece_source.json",
    "/geology-map/data/bd_bs_additional_groundwater_registers.json",
    "/geology-map/data/bd_bs_current_groundwater_registers.json",
    "/geology-map/data/bd_bs_groundwater_bodies.geojson",
    "/geology-map/data/bd_bs_hydrogeological_investigations.geojson",
    "/geology-map/data/bd_bs_ordinary_groundwater_wells.geojson",
    "/geology-map/data/bd_bs_regional_geology_profiles.json",
    "/geology-map/data/bd_bs_sanitary_protection_zones.geojson",
    "/geology-map/data/bd_bs_section1_profiles.json",
    "/geology-map/data/bd_bs_section2_pressure_risk.json",
    "/geology-map/data/bd_bs_section3_protected_zones.json",
    "/geology-map/data/bd_bs_section4_monitoring_status.json",
    "/geology-map/data/bd_bs_section5_environmental_objectives.json",
    "/geology-map/data/bd_bs_section7_groundwater_measures.json",
    "/geology-map/data/bd_danube_climate_scenarios.json",
    "/geology-map/data/bd_danube_current_groundwater_resource.json",
    "/geology-map/data/bd_danube_groundwater_bodies.geojson",
    "/geology-map/data/bd_danube_quantitative_monitoring.geojson",
    "/geology-map/data/bd_danube_section1_profiles.json",
    "/geology-map/data/bd_danube_section2_pressure_risk.json",
    "/geology-map/data/bd_danube_section3_protected_zones.json",
    "/geology-map/data/bd_danube_section4_monitoring_status.json",
    "/geology-map/data/bd_danube_section5_objectives.json",
    "/geology-map/data/bd_ibr_abstraction_pressure.json",
    "/geology-map/data/bd_ibr_climate_resource_forecast.json",
    "/geology-map/data/bd_ibr_diffuse_source_pressure.json",
    "/geology-map/data/bd_ibr_geology_2024_affine.json",
    "/geology-map/data/bd_ibr_geology_2024_affine.png",
    "/geology-map/data/bd_ibr_geology_direct_ids.png",
    "/geology-map/data/bd_ibr_geology_lookup.json",
    "/geology-map/data/bd_ibr_geology_reliable_ids.png",
    "/geology-map/data/bd_ibr_geology_source_obscured.png",
    "/geology-map/data/bd_ibr_groundwater_bodies.geojson",
    "/geology-map/data/bd_ibr_groundwater_bodies_enriched.geojson",
    "/geology-map/data/bd_ibr_integrated_risk_assessment.json",
    "/geology-map/data/bd_ibr_monitoring_2019_2020.geojson",
    "/geology-map/data/bd_ibr_ordinary_groundwater_wells.geojson",
    "/geology-map/data/bd_ibr_point_source_pressure.json",
    "/geology-map/data/bd_ibr_pollution_risk.json",
    "/geology-map/data/bd_ibr_quantitative_risk.json",
    "/geology-map/data/bd_ibr_section4_pro_profiles.json",
    "/geology-map/data/bd_ibr_section5_environmental_objectives.json",
    "/geology-map/data/bd_ibr_section7_groundwater_measures.json",
    "/geology-map/data/bd_ibr_significant_pressure.json",
    "/geology-map/data/bd_wabd_chemical_monitoring.geojson",
    "/geology-map/data/bd_wabd_groundwater_bodies.geojson",
    "/geology-map/data/bd_wabd_hydrogeological_investigations.geojson",
    "/geology-map/data/bd_wabd_mineral_water_facilities.geojson",
    "/geology-map/data/bd_wabd_mineral_water_facilities_master.json",
    "/geology-map/data/bd_wabd_quantitative_monitoring.geojson",
    "/geology-map/data/bd_wabd_section1_profiles.json",
    "/geology-map/data/bd_wabd_section3_protected_zones.json",
    "/geology-map/data/bd_wabd_section4_monitoring_status.json",
    "/geology-map/data/bd_wabd_section5_environmental_objectives.json",
    "/geology-map/data/gem_active_faults_bulgaria.geojson",
    "/geology-map/data/groundwater_geology_profiles.json",
    "/geology-map/data/mineral_water_free.geojson",
    "/geology-map/data/mrrb_active_faults_master.geojson",
    "/geology-map/data/plovdiv_three_maps_v1.json",
    "/geology-map/data/research_boreholes.json",
    "/geology-map/geology-ai.js",
    "/geology-map/geology-ai-multibatch.js",
    "/geology-map/index.html",
    "/geology-map/plovdiv-three-maps.js",
    "/geology-map/public-data/bd_danube_active_groundwater_facilities.geojson",
    "/geology-map/public-data/bd_danube_active_groundwater_permits.json",
    "/geology-map/public-data/bd_wabd_active_groundwater_facilities.geojson",
    "/geology-map/public-data/bd_wabd_additional_groundwater_registers.json",
    "/geology-map/public-data/bd_wabd_current_groundwater_registers.json",
    "/geology-map/public-data/bd_wabd_section2_pressure_risk.json",
    "/geology-map/public-data/bd_wabd_section7_groundwater_measures.json",
    "/geology-map/public-data/official_water_facilities.geojson",
    "/geology-map/vendor/leaflet.markercluster/leaflet.markercluster.js",
    "/geology-map/vendor/leaflet.markercluster/MarkerCluster.css",
    "/geology-map/vendor/leaflet.markercluster/MarkerCluster.Default.css",
  ]);


  /* SONDI_GR_LOCAL_MAP_ASSETS_V1 */

  const sondiGreekPreviewAssets = new Set([
    "/geology-map/gr-country-display.geojson",
    "/geology-map/gr-country-display-mask.geojson",
    "/geology-map/gr-preview.html",
    "/geology-map/gr-map-runtime.js",
    "/geology-map/gr-discovery.json",
    "/geology-map/country-config.js",
  ]);

  if (sondiGreekPreviewAssets.has(pathname)) {
    const allowed =
      process.env.SONDI_GR_ENABLED === "1" ||
      process.env.NODE_ENV === "development" &&
      process.env.SONDI_GR_PREVIEW === "1" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(
        request.nextUrl.hostname
      );

    if (!allowed) {
      return new Response("Not Found", {
        status: 404,
        headers: {
          "Cache-Control": "private, no-store",
          "X-Robots-Tag": "noindex, nofollow",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const previewResponse = NextResponse.next();

    previewResponse.headers.set(
      "Cache-Control", "private, no-store"
    );

    previewResponse.headers.set(
      "X-Robots-Tag", "noindex, nofollow"
    );

    return previewResponse;
  }

  const sondiIsPublicMapAsset =
    sondiPublicMapAssets.has(pathname);

  const sondiRegisteredMapAssets = new Set([
    "/geology-map/data/bd_danube_active_groundwater_facilities.geojson",
    "/geology-map/data/bd_danube_active_groundwater_permits.json",
    "/geology-map/data/bd_wabd_active_groundwater_facilities.geojson",
    "/geology-map/data/bd_wabd_additional_groundwater_registers.json",
    "/geology-map/data/bd_wabd_current_groundwater_registers.json",
    "/geology-map/data/bd_wabd_section2_pressure_risk.json",
    "/geology-map/data/bd_wabd_section7_groundwater_measures.json",
    "/geology-map/data/official_water_facilities.geojson",
  ]);

  const sondiIsRegisteredMapAsset =
    sondiRegisteredMapAssets.has(pathname);

  /* SONDI_PRIVATE_MAP_ASSET_BLOCK_V1 */

  if (
    pathname.startsWith("/geology-map/") && !sondiIsPublicMapAsset && !sondiIsRegisteredMapAsset) {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }


  const requiresSondiRegistration =
    pathname === "/forum/new" ||
    pathname === "/forum/profile" ||
    pathname === "/forum/notifications" ||
    pathname === "/forum/messages" ||
    pathname.startsWith("/forum/messages/") ||
    pathname.startsWith("/map/") ||
    pathname === "/mobile" ||
    pathname.startsWith("/mobile/") ||
    pathname === "/pro" ||
    pathname.startsWith("/pro/") ||
    pathname === "/depth-structure" ||
    pathname.startsWith("/depth-structure/") ||
    pathname === "/geology/report" ||
    pathname.startsWith("/geology/report/") ||
    (
      (
        pathname === "/geology-map" ||
        pathname.startsWith("/geology-map/")
      ) &&
      !sondiIsPublicMapAsset
    );

  const requiresAdminSession =
    (
      pathname === "/admin" ||
      pathname.startsWith("/admin/")
    ) &&
    pathname.replace(/\/+$/, "") !== "/admin/login";

  const isEnglishPath = pathname === "/en" || pathname.startsWith("/en/");

  const isPublicPath =
    pathname === "/" ||
    pathname === "/pricing" ||
    pathname === "/order-video" ||
    pathname === "/contact" ||
    pathname === "/content-calendar" ||
    pathname === "/content-posts" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/video-revision" ||
    pathname === "/en" ||
    pathname === "/en/pricing" ||
    pathname === "/en/login" ||
    pathname === "/en/register" ||
    pathname === "/en/dashboard" ||
    pathname === "/en/dashboard/quick-video" ||
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/api/");
    if (isPublicPath) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request,
  });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  
let user = null;

try {
  const res = (requiresSondiRegistration || requiresAdminSession) ? await supabase.auth.getUser()
    : await Promise.race([
    supabase.auth.getUser(),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
  ]);

  if (res) {
    user = res.data.user;
  }
} catch (e) {
  console.error("Middleware auth error:", e);
}
if ((requiresSondiRegistration || requiresAdminSession) && !user) {
  const destination = request.nextUrl.clone();
  destination.pathname = requiresAdminSession
    ? "/admin/login"
    : "/login";
  destination.search = "";

  const returnPath =
    request.nextUrl.pathname + request.nextUrl.search;

  destination.searchParams.set("next", returnPath);

  // SONDI_MOBILE_FIRST_LAUNCH_LANGUAGE_V1
  if (
    pathname === "/mobile" &&
    (
      process.env.SONDI_GR_ENABLED === "1" ||
      (
        process.env.NODE_ENV === "development" &&
        process.env.SONDI_GR_PREVIEW === "1"
      )
    )
  ) {
    const requestedCountry =
      request.nextUrl.searchParams.get("country");

    const savedCountry =
      request.cookies.get("sondi_mobile_country")?.value;

    const primaryLanguage = (
      request.headers.get("accept-language") || ""
    ).split(",")[0].split(";")[0].trim();

    if (requestedCountry === "GR") {
      destination.searchParams.set("lang", "el");
    } else if (requestedCountry === "BG") {
      destination.searchParams.set("lang", "bg");
    } else if (savedCountry === "GR") {
      destination.searchParams.set("lang", "el");
    } else if (savedCountry === "BG") {
      destination.searchParams.set("lang", "bg");
    } else if (/^el(?:-|$)/i.test(primaryLanguage)) {
      destination.searchParams.set("lang", "el");
    }
  }

  const loginResponse = NextResponse.redirect(destination);

  for (const cookie of response.cookies.getAll()) {
    loginResponse.cookies.set(cookie);
  }

  loginResponse.cookies.set(
    "sondi_auth_next",
    encodeURIComponent(returnPath),
    {
      path: "/",
      maxAge: 3600,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:"
    }
  );

  loginResponse.headers.set(
    "Cache-Control",
    "private, no-store"
  );

  return loginResponse;
}
const isPublicQuickDemo =
  request.nextUrl.pathname === "/dashboard/quick-video" ||
  request.nextUrl.pathname === "/en/dashboard/quick-video" ||
  (
    request.nextUrl.pathname === "/dashboard" &&
    request.nextUrl.searchParams.get("mode") === "quick"
  ) ||
  (
    request.nextUrl.pathname === "/en/dashboard" &&
    request.nextUrl.searchParams.get("mode") === "quick"
  );
// ако няма user и влиза в dashboard, позволяваме само публичния quick demo

if (
  !user &&
  (request.nextUrl.pathname.startsWith("/dashboard") ||
    request.nextUrl.pathname.startsWith("/en/dashboard")) &&
  !isPublicQuickDemo
) {
  const url = request.nextUrl.clone();
  url.pathname = request.nextUrl.pathname.startsWith("/en")
    ? "/en/login"
    : "/login";

  url.searchParams.set(
    "next",
    request.nextUrl.pathname + request.nextUrl.search
  );

  return NextResponse.redirect(url);
}
// ако е логнат и отива към login → пращаме го в dashboard
// register НЕ го пренасочваме автоматично, за да не влиза в quick mode насила
if (user && request.nextUrl.pathname === "/login") {
  const url = request.nextUrl.clone();

  const mobileNext = request.nextUrl.searchParams.get("next");

  if (
    mobileNext &&
    (
      mobileNext === "/mobile" ||
      mobileNext.startsWith("/mobile?")
    )
  ) {
    const target = new URL(mobileNext, request.nextUrl.origin);

    if (
      target.origin === request.nextUrl.origin &&
      target.pathname === "/mobile"
    ) {
      url.pathname = "/mobile";
      url.search = target.search;
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/services";
  return NextResponse.redirect(url);
}

if (user && request.nextUrl.pathname === "/en/login") {
  const url = request.nextUrl.clone();
  url.pathname = "/en";
  return NextResponse.redirect(url);
}
return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};