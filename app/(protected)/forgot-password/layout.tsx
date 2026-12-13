import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata = withSondiPageMetadata(
  {
  "title": {
    "absolute": "Забравена парола | SONDI.BG"
  },
  "description": "Възстановете достъпа до своя акаунт в SONDI.BG чрез електронната си поща.",
  "alternates": {
    "canonical": "/forgot-password"
  },
  "robots": {
    "index": false,
    "follow": true
  }
},
  "/forgot-password"
);

export default function AuthMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
