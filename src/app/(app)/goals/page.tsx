import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { GoalsPageClient } from "./goals-page-client";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <>
      <PageHeader
        title="Goals"
        description="What you are saving for, and the pace to get there."
      />
      <GoalsPageClient />
    </>
  );
}
