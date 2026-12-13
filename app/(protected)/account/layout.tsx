import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata =
  withSondiPageMetadata(
  {
  "title": {
    "absolute": "Моят профил | SONDI.BG"
  },
  "description": "Управление на профила, заявките и запазените анализи в SONDI.BG.",
  "alternates": {
    "canonical": "/account"
  },
  "robots": {
    "index": false,
    "follow": false
  }
},
  "/account"
);

export default function UtilityMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
