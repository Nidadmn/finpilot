import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/ui/states";
import { getI18n } from "@/i18n/get-dictionary";
import { BudgetsPageClient } from "./budgets-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.budgets.title };
}

export default async function BudgetsPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader
        title={t.pages.budgets.title}
        description={t.pages.budgets.description}
      />
      {/* The client part reads the URL, so it streams in after the static shell. */}
      <Suspense fallback={<TableSkeleton rows={4} label={t.common.loading} />}>
        <BudgetsPageClient />
      </Suspense>
    </>
  );
}
