import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = withSondiPageMetadata(
  {
  "title": {
    "absolute": "Достъп до експертни анализи | SONDI.BG"
  },
  "description": "Управление на достъпа до експертните геоложки анализи в SONDI.BG.",
  "alternates": {
    "canonical": "/expert-access"
  },
  "robots": {
    "index": false,
    "follow": false
  }
},
  "/expert-access"
);

export default function Layout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}