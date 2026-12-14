import Link from "next/link";
import { getI18n } from "@/i18n/get-dictionary";

export default async function NotFound() {
  const { t, href } = await getI18n();
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-sm text-center">
        <p className="text-sm font-semibold text-brand">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          {t.notFound.title}
        </h1>
        <p className="mt-2 text-sm text-ink-3">{t.notFound.description}</p>
        <Link
          href={href("/")}
          className="mt-6 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-ink hover:bg-brand-strong"
        >
          {t.notFound.back}
        </Link>
      </div>
    </main>
  );
}
