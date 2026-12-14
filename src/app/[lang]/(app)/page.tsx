import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/ui/states";
import { getI18n } from "@/i18n/get-dictionary";
import { DashboardPageClient } from "./dashboard-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.dashboard.title };
}

export default async function DashboardPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader
        title={t.pages.dashboard.title}
        description={t.pages.dashboard.description}
      />
      {/* The client part reads the URL, so it streams in after the static shell. */}
      <Suspense fallback={<TableSkeleton rows={3} label={t.common.loading} />}>
        <DashboardPageClient />
      </Suspense>
    </>
  );
}
