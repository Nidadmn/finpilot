import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { getI18n } from "@/i18n/get-dictionary";
import { ForecastView } from "@/features/forecast/components/forecast-view";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.forecast.title };
}

export default async function ForecastPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader
        title={t.pages.forecast.title}
        description={t.pages.forecast.description}
      />
      <ForecastView />
    </>
  );
}
