import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata = withSondiPageMetadata(
  {
  "title": {
    "absolute": "Създаване на нова парола | SONDI.BG"
  },
  "description": "Задайте нова парола за своя акаунт в SONDI.BG.",
  "alternates": {
    "canonical": "/reset-password"
  },
  "robots": {
    "index": false,
    "follow": true
  }
},
  "/reset-password"
);

export default function AuthMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
