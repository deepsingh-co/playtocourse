import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminIdentity } from "@/lib/admin-auth";
import {
  getAdminEmail,
  getAdminSecretPath,
  getMockAdminPassword,
  isMockAdminAllowed,
  isSupabaseConfigured,
} from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const adminPath = getAdminSecretPath();
  const identity = await getAdminIdentity();
  if (identity) redirect(`${adminPath}/dashboard`);

  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const safeNext =
    typeof rawNext === "string" && rawNext.startsWith(`${adminPath}/`) && !rawNext.includes("//")
      ? rawNext
      : `${adminPath}/dashboard`;

  const supabaseMode = isSupabaseConfigured();
  const mockAllowed = isMockAdminAllowed();
  return (
    <LoginForm
      next={safeNext}
      showDemoHint={!supabaseMode && mockAllowed}
      mockLocked={!supabaseMode && !mockAllowed}
      demoEmail={getAdminEmail()}
      demoPassword={mockAllowed ? getMockAdminPassword() : ""}
    />
  );
}
