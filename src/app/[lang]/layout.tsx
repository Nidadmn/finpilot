import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { LOCALES } from "@/i18n/config";
import { getI18n } from "@/i18n/get-dictionary";
import { I18nProvider } from "@/i18n/i18n-provider";
import { themeScript } from "@/lib/theme/theme";
import "../globals.css";
import { Providers } from "../providers";

// latin-ext carries the Turkish letters (ş, ğ, ı, İ); without it they fall back.
const sans = Geist({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin", "latin-ext"] });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getI18n();
  return {
    title: { template: "%s · FinPilot", default: "FinPilot" },
    description: t.meta.description,
    alternates: {
      languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])),
    },
    openGraph: { locale: locale === "tr" ? "tr_TR" : "en_GB" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale } = await getI18n();
  return (
    // The theme script sets the class before React hydrates; that is expected.
    <html
      lang={locale}
      className={`${sans.variable} ${mono.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <I18nProvider locale={locale}>
          <Providers>{children}</Providers>
        </I18nProvider>
      </body>
    </html>
  );
}
