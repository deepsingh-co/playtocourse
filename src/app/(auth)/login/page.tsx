import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getAuthUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to PlayToCourse to continue your lessons, notes and daily plan.",
  robots: { index: false, follow: true },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const user = await getAuthUser();
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : null;
  const nextPath = safeNextPath(rawNext);

  if (user) redirect(nextPath);

  return <AuthForm mode="login" nextPath={nextPath} />;
}
