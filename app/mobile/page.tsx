import type { Metadata } from "next";
import MobileApp from "./MobileApp";

export const metadata: Metadata = {
  title: "SONDI.BG Mobile",
  robots: { index: false, follow: false },
};

export default function MobilePage() {
  return <MobileApp />;
}