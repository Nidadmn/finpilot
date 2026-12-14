import { SidebarNav } from "@/components/layout/sidebar-nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b border-zinc-200 bg-white px-4 py-4 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-4 flex items-center justify-between md:mb-8 md:block">
          <p className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Fin<span className="text-emerald-600">Pilot</span>
          </p>
          <p className="text-xs text-zinc-500 md:mt-1">Demo data</p>
        </div>
        <SidebarNav />
      </aside>
      <main className="min-w-0 flex-1 bg-zinc-50 px-4 py-6 md:px-8 md:py-8 dark:bg-black">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
