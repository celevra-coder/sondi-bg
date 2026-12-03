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
          <AnalyticsDashboard/>
        </div>
      </main>
    </>
  );
}