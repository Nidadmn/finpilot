import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { getI18n } from "@/i18n/get-dictionary";
import { RecurringPageClient } from "./recurring-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.recurring.title };
}

export default async function RecurringPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader
        title={t.pages.recurring.title}
        description={t.pages.recurring.description}
      />
      <RecurringPageClient />
    </>
  );
}
