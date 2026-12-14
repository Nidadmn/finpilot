import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ForecastView } from "@/features/forecast/components/forecast-view";

export const metadata: Metadata = { title: "Forecast" };

export default function ForecastPage() {
  return (
    <>
      <PageHeader
        title="Forecast"
        description="Where your balance is heading, with a cautious second opinion."
      />
      <ForecastView />
    </>
  );
}
