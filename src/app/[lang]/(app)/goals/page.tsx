import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { getI18n } from "@/i18n/get-dictionary";
import { GoalsPageClient } from "./goals-page-client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.goals.title };
}

export default async function GoalsPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.pages.goals.title} description={t.pages.goals.description} />
      <GoalsPageClient />
    </>
  );
}
