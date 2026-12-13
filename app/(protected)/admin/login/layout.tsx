import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata =
  withSondiPageMetadata(
  {
  "title": {
    "absolute": "Административен вход | SONDI.BG"
  },
  "description": "Вход в административния център на SONDI.BG.",
  "alternates": {
    "canonical": "/admin/login"
  },
  "robots": {
    "index": false,
    "follow": false
  }
},
  "/admin/login"
);

export default function UtilityMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
