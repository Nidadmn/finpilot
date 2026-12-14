import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/ui/states";
import { BudgetsPageClient } from "./budgets-page-client";

export const metadata: Metadata = { title: "Budgets" };

export default function BudgetsPage() {
  return (
    <>
      <PageHeader title="Budgets" description="Monthly spending limits per category." />
      <Suspense fallback={<TableSkeleton rows={4} label="Loading budgets" />}>
        <BudgetsPageClient />
      </Suspense>
    </>
  );
}
