import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
export const metadata = withSondiPageMetadata({
  alternates: { canonical: "/geology" },

  title: "Геология и подземни води",
  description: "Геоложка информация за скали, литология, структури, разломи и връзката им с подземните води и сондажите.",
}, "/geology");

import { redirect } from "next/navigation";

export default function GeologyPage() {
  redirect("/map");
}