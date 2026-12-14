import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { RecurringPageClient } from "./recurring-page-client";

export const metadata: Metadata = { title: "Recurring" };

export default function RecurringPage() {
  return (
    <>
      <PageHeader
        title="Recurring"
        description="Rent, salary and subscriptions, and when each is next due."
      />
      <RecurringPageClient />
    </>
  );
}
