import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/ui/states";
import { DashboardPageClient } from "./dashboard-page-client";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Your money at a glance." />
      <Suspense fallback={<TableSkeleton rows={3} label="Loading summary" />}>
        <DashboardPageClient />
      </Suspense>
    </>
  );
}
