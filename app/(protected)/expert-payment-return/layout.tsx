import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata =
  withSondiPageMetadata(
  {
  "title": {
    "absolute": "Статус на плащането | SONDI.BG"
  },
  "description": "Проверка на състоянието на плащането за експертни услуги.",
  "alternates": {
    "canonical": "/expert-payment-return"
  },
  "robots": {
    "index": false,
    "follow": false
  }
},
  "/expert-payment-return"
);

export default function UtilityMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
