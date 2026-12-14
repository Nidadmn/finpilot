import { AccountMenu } from "@/components/layout/account-menu";
import { Brand } from "@/components/layout/brand";
import { DemoPanel } from "@/components/layout/demo-panel";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { ThemeSwitch } from "@/components/layout/theme-switch";
import { VerifyEmailBanner } from "@/features/auth/components/verify-email-banner";
import { getI18n } from "@/i18n/get-dictionary";

export default async function AppLayout({ children }: LayoutProps<"/[lang]">) {
  const { t } = await getI18n();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:shadow-pop"
      >
        {t.shell.skipToContent}
      </a>

      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:px-4 lg:py-5">
        <div className="mb-8 px-2">
          <Brand />
        </div>
        <SidebarNav />
        <div className="mt-auto">
          <DemoPanel />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-10">
          <MobileNav />
          <div className="lg:hidden">
            <Brand compact />
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitch />
            <ThemeSwitch />
            <AccountMenu />
          </div>
        </header>
        <main id="content" className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-7xl">
            <VerifyEmailBanner />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
