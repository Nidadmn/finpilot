import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/features/auth/components/auth-form";
import { getI18n } from "@/i18n/get-dictionary";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.pages.signup.title, description: t.pages.signup.description };
}

export default function SignupPage() {
  return (
    // The form reads ?next= from the URL, so it streams in after the static shell.
    <Suspense>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
