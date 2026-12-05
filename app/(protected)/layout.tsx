import AnalyticsConsent from "@/components/AnalyticsConsent";
import NativeAnalyticsRouteTracker from "@/components/NativeAnalyticsRouteTracker";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import SiteShell from "@/components/SiteShell";
import AnalysisEnhancements from "@/components/AnalysisEnhancements";
import AdSenseGate from "@/components/AdSenseGate";
import LunaAssistantHost from "@/components/luna/LunaAssistantHost";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic"],
});


const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.sondi.bg/#organization",
      name: "SONDI.BG",
      alternateName: "Sondi.bg",
      url: "https://www.sondi.bg/",
    },
    {
      "@type": "WebSite",
      "@id": "https://www.sondi.bg/#website",
      url: "https://www.sondi.bg/",
      name: "SONDI.BG",
      alternateName: "Sondi.bg",
      inLanguage: "bg-BG",
      publisher: {
        "@id": "https://www.sondi.bg/#organization",
      },
    },
  ],
};

export const metadata: Metadata = {
  other: {
    "google-adsense-account": "ca-pub-9282527731238854",
  },
  metadataBase: new URL("https://www.sondi.bg"),

  title: {
    default: "Sondi.bg — Подземни води, геология и сондажи",
    template: "%s | Sondi.bg",
  },

  description:
    "Информационна и професионална платформа за подземни води, геология, мониторинг и сондажи в България.",

  openGraph: {
    type: "website",
    locale: "bg_BG",
    url: "https://www.sondi.bg",
    siteName: "Sondi.bg",
    title: "Sondi.bg — Подземни води, геология и сондажи",
    description:
      "Карти, данни, анализи и професионална информация за подземните води, геологията и сондажите в България.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Sondi.bg — Подземни води, геология и сондажи",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Sondi.bg — Подземни води, геология и сондажи",
    description:
      "Карти, данни, анализи и професионална информация за подземните води, геологията и сондажите в България.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bg"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteStructuredData).replace(/</g, "\u003c"),
          }}
        />
        <SiteShell>{children}</SiteShell>
        <AnalysisEnhancements />

        <AdSenseGate />
        {process.env.SONDI_LUNA_ASSISTANT_ENABLED === "1" && <LunaAssistantHost /> }
        <AnalyticsConsent />
        <NativeAnalyticsRouteTracker />
      </body>
    </html>
  );
}