import { Brand } from "@/components/layout/brand";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { ThemeSwitch } from "@/components/layout/theme-switch";
import { getI18n } from "@/i18n/get-dictionary";

/** Sign-in and sign-up: a centred card, no app navigation. */
export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <Brand />
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitch />
          <ThemeSwitch />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-8 pb-16 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-pop sm:p-8">
          {children}
        </div>
      </main>
      <p className="pb-6 text-center text-xs text-ink-3">{t.meta.description}</p>
    </div>
  );
}
