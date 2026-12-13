import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";

export const metadata: Metadata = withSondiPageMetadata(
  {
  "title": {
    "absolute": "Регистрация в SONDI.BG"
  },
  "description": "Създайте акаунт в SONDI.BG за публикуване на заявки, предлагане на услуги и участие в платформата.",
  "alternates": {
    "canonical": "/register"
  }
},
  "/register"
);

export default function AuthMetadataLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
