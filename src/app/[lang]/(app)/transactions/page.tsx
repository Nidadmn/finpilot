import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/ui/states";
import { getI18n } from "@/i18n/get-dictionary";
import { TransactionsPageClient } from "./transactions-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.transactions.title };
}

export default async function TransactionsPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader
        title={t.pages.transactions.title}
        description={t.pages.transactions.description}
      />
      {/* The client part reads the URL, so it streams in after the static shell. */}
      <Suspense fallback={<TableSkeleton rows={5} label={t.common.loading} />}>
        <TransactionsPageClient />
      </Suspense>
    </>
  );
}
