import type { Metadata } from "next";
import LegalWizard from "./LegalWizard";

export const metadata: Metadata = {
  title:
    { absolute: "\u0417\u0430\u043a\u043e\u043d\u043e\u0432\u0430 \u043f\u0440\u043e\u0432\u0435\u0440\u043a\u0430 \u0437\u0430 \u0441\u043e\u043d\u0434\u0430\u0436 | SONDI.BG" },
  description:
    "\u0418\u043d\u0442\u0435\u0440\u0430\u043a\u0442\u0438\u0432\u0435\u043d \u043f\u043e\u043c\u043e\u0449\u043d\u0438\u043a \u0437\u0430 \u0437\u0430\u043a\u043e\u043d\u043e\u0432\u0438\u0442\u0435 \u0441\u0442\u044a\u043f\u043a\u0438 \u043f\u0440\u0438 \u0441\u043e\u043d\u0434\u0430\u0436\u0438 \u0438 \u0432\u043e\u0434\u043e\u0432\u0437\u0435\u043c\u0430\u043d\u0435.",
  alternates: { canonical: "/legal" },

  openGraph: {
    type: "website",
    locale: "bg_BG",
    siteName: "SONDI.BG",
    url: "https://www.sondi.bg/legal",
    title: "Законова проверка за сондаж | SONDI.BG",
    description: "Интерактивен помощник за законовите стъпки при сондажи и водовземане в България.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Законова проверка за сондаж | SONDI.BG",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Законова проверка за сондаж | SONDI.BG",
    description: "Интерактивен помощник за законовите стъпки при сондажи и водовземане в България.",
    images: ["/opengraph-image"],
  },
};

export default function LegalPage() {
  return <LegalWizard />;
}
