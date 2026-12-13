import MapAnalyticsBridge from "@/components/MapAnalyticsBridge";
// SONDI_FORUM_MAP_BRIDGE_V1
import MapShareBridge from "@/app/(protected)/forum/MapShareBridge";
import { createClient } from "@/lib/supabase-server";

export const metadata = {
  alternates: { canonical: "/map" },

  title: "Карта на подземните води в България",
  description: "Интерактивна карта с данни за подземни водни тела, геология, мониторинг, водовземане, сондажи и разломи в България.",

  openGraph: {
    type: "website",
    locale: "bg_BG",
    siteName: "SONDI.BG",
    url: "https://www.sondi.bg/map",
    title: "Карта на подземните води в България | SONDI.BG",
    description: "Интерактивна карта на подземните води, сондажите, минералните води, геологията, мониторинга и разломите в България.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Карта на подземните води в България | SONDI.BG",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Карта на подземните води в България | SONDI.BG",
    description: "Интерактивна карта на подземните води, сондажите, минералните води, геологията, мониторинга и разломите в България.",
    images: ["/opengraph-image"],
  },
};

export default async function GeologyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const incoming = await searchParams;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;

  if (user) {
    const { data: adminRow } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    isAdmin = Boolean(adminRow);
  }

  const iframeParams = new URLSearchParams();

  // SONDI_FORUM_IFRAME_CONTEXT_V1

  const forumShare =
    typeof incoming.forum_share === "string"
      ? incoming.forum_share.trim()
      : "";

  if (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      forumShare
    )
  ) {
    iframeParams.set("forum_share", forumShare);
  }


  if (isAdmin) {
    iframeParams.set("admin", "1");
  }

  const lat =
    typeof incoming.lat === "string"
      ? incoming.lat.trim()
      : "";

  const lng =
    typeof incoming.lng === "string"
      ? incoming.lng.trim()
      : "";

  const label =
    typeof incoming.label === "string"
      ? incoming.label.trim()
      : "";

  const mineralId =
    typeof incoming.mineral_id === "string"
      ? incoming.mineral_id.trim()
      : "";

  const mode =
    typeof incoming.mode === "string"
      ? incoming.mode.trim()
      : "";

  const returnTo =
    typeof incoming.return === "string"
      ? incoming.return.trim()
      : "";

  if (mode) {
    iframeParams.set("mode", mode);
  }

  if (mineralId) {
    iframeParams.set(
      "mineral_id",
      mineralId
    );
  }
  if (returnTo) {
    iframeParams.set("return", returnTo);
  }

  const legalContextKeys = [
    "legal_name",
    "legal_type",
    "legal_deposit",
    "legal_section",
    "legal_settlement",
    "legal_registry",
    "legal_coord_status",
    "legal_source",
    "legal_source_date",
  ] as const;

  for (const key of legalContextKeys) {
    const rawValue = incoming[key];

    const value =
      typeof rawValue === "string"
        ? rawValue.trim()
        : "";

    if (value) {
      iframeParams.set(
        key,
        value
      );
    }
  }

  if (lat && lng) {
    iframeParams.set("lat", lat);
    iframeParams.set("lng", lng);

    if (label) {
      iframeParams.set("label", label);
    }
  }

  const iframeSrc =
    iframeParams.size > 0
      ? `/geology-map/index.html?${iframeParams.toString()}`
      : "/geology-map/index.html";

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": "https://www.sondi.bg/map#webpage",
    url: "https://www.sondi.bg/map",
    name: "\u041a\u0430\u0440\u0442\u0430 \u043d\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0432\u043e\u0434\u0438 \u0432 \u0411\u044a\u043b\u0433\u0430\u0440\u0438\u044f",
    description:
      "\u0418\u043d\u0442\u0435\u0440\u0430\u043a\u0442\u0438\u0432\u043d\u0430 \u043a\u0430\u0440\u0442\u0430 \u0441 \u0434\u0430\u043d\u043d\u0438 \u0437\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u043d\u0438 \u0442\u0435\u043b\u0430, \u0433\u0435\u043e\u043b\u043e\u0433\u0438\u044f, \u043c\u043e\u043d\u0438\u0442\u043e\u0440\u0438\u043d\u0433, \u0432\u043e\u0434\u043e\u0432\u0437\u0435\u043c\u0430\u043d\u0435, \u0441\u043e\u043d\u0434\u0430\u0436\u0438 \u0438 \u0440\u0430\u0437\u043b\u043e\u043c\u0438 \u0432 \u0411\u044a\u043b\u0433\u0430\u0440\u0438\u044f.",
    inLanguage: "bg-BG",
    isPartOf: {
      "@type": "WebSite",
      "@id": "https://www.sondi.bg/#website",
      name: "SONDI.BG",
      url: "https://www.sondi.bg",
    },
    about: {
      "@type": "Thing",
      name: "\u041f\u043e\u0434\u0437\u0435\u043c\u043d\u0438 \u0432\u043e\u0434\u0438 \u0432 \u0411\u044a\u043b\u0433\u0430\u0440\u0438\u044f",
    },
  };

  const mapSchema = {
    "@context": "https://schema.org",
    "@type": "Map",
    "@id": "https://www.sondi.bg/map#map",
    url: "https://www.sondi.bg/map",
    name: "\u0418\u043d\u0442\u0435\u0440\u0430\u043a\u0442\u0438\u0432\u043d\u0430 \u043a\u0430\u0440\u0442\u0430 \u043d\u0430 \u043f\u043e\u0434\u0437\u0435\u043c\u043d\u0438\u0442\u0435 \u0432\u043e\u0434\u0438 \u0432 \u0411\u044a\u043b\u0433\u0430\u0440\u0438\u044f",
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(mapSchema) }}
      />


      <style>{`
        @media (max-width: 1279px) {
          iframe[data-sondi-map-frame="true"] {
            top: 60px !important;
            height: calc(100dvh - 60px) !important;
          }
        }
      `}</style>

      <h1 className="sr-only">
        Карта на подземните води в България
      </h1>

      <>
          <iframe
        src={iframeSrc}
        title="Карта на подземните води"
        data-sondi-map-frame="true"
        style={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          border: 0,
        }}
      />
          <MapShareBridge />
          <MapAnalyticsBridge />
        </>
    </>
  );
}
