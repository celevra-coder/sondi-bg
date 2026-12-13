import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Сондажи за вода и кладенци",
  description: "Намери изпълнител за сондаж за вода, публикувай заявка за услуга или представи сондажните си услуги в SONDI.BG.",
  alternates: {
    canonical: "/services",
  },

  openGraph: {
    type: "website",
    locale: "bg_BG",
    siteName: "SONDI.BG",
    url: "https://www.sondi.bg/services",
    title: "Сондажи за вода и кладенци | SONDI.BG",
    description: "Намерете изпълнители за сондажи, проучвания за подземни води и кладенци във вашия район.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Сондажни услуги в SONDI.BG",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Сондажи за вода и кладенци | SONDI.BG",
    description: "Намерете изпълнител или представете своите сондажни услуги в SONDI.BG.",
    images: ["/opengraph-image"],
  },
};

export default function Layout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}