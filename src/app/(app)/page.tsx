import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/states";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Your money at a glance." />
      <Card>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Summary cards and charts are coming soon. Meanwhile, see your{" "}
          <Link href="/transactions" className="font-medium text-emerald-700 underline">
            transactions
          </Link>
          .
        </p>
      </Card>
    </>
  );
}
