import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import type { Metadata } from "next";
import MobileApp from "./MobileApp";

export const metadata: Metadata = withSondiPageMetadata(
  {
  "title": {
    "absolute": "SONDI.BG Mobile"
  },
  "description": "Мобилният интерфейс на SONDI.BG за карти, подземни води и геоложка информация.",
  "alternates": {
    "canonical": "/mobile"
  },
  "robots": {
    "index": false,
    "follow": false
  }
},
  "/mobile"
);

export default function MobilePage() {
  return <MobileApp />;
}