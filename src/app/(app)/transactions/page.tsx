import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/ui/states";
import { TransactionsPageClient } from "./transactions-page-client";

export const metadata: Metadata = { title: "Transactions" };

export default function TransactionsPage() {
  return (
    <>
      <PageHeader
        title="Transactions"
        description="Every income and expense, newest first."
      />
      {/* The client part reads the URL, so it streams in after the static shell. */}
      <Suspense fallback={<TableSkeleton label="Loading transactions" />}>
        <TransactionsPageClient />
      </Suspense>
    </>
  );
}
