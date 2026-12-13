import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata = withSondiPageMetadata(
  {
  "title": {
    "absolute": "Вход в SONDI.BG"
  },
  "description": "Влезте в своя акаунт в SONDI.BG и управлявайте профила, заявките и услугите си.",
  "alternates": {
    "canonical": "/login"
  }
},
  "/login"
);

export default function AuthMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
