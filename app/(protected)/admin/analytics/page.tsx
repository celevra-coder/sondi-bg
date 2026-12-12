import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SondiAdminNavigation from "@/components/SondiAdminNavigation";
import { requireAnalyticsAdmin } from "@/lib/sondi-clarity-admin";
import AnalyticsDashboard from "./AnalyticsDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title:"Анализ на посещаемостта | SONDI.BG",
  robots:{index:false,follow:false}
};

export default async function AnalyticsPage() {
  if (!(await requireAnalyticsAdmin())) notFound();

  return (
    <>
      <SondiAdminNavigation active="analytics"/>
      <main data-clarity-mask="true" className="min-h-screen bg-[#f2f8f8] px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <>
  <a
    href="/admin/analytics/native"
    style={{
      display:"inline-block",
      margin:"16px 0",
      padding:"12px 20px",
      borderRadius:12,
      background:"#164e63",
      color:"#ffffff",
      fontWeight:700,
      textDecoration:"none"
    }}
  >
    SONDI Analytics - собствена статистика
  </a>

<a
  href="/admin/analytics/traffic"
  className="ml-3 inline-block rounded-xl bg-[#177f98] px-5 py-3 font-bold text-white"
>
  Traffic Analytics - посещаемост и реклами
</a>

<AnalyticsDashboard/>
</>
        </div>
      </main>
    </>
  );
}
