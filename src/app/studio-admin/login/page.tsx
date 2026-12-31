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
  searchParams: Promise<{ next?: string | string[]; mfa?: string | string[]; error?: string | string[] }>;
}) {
  const adminPath = getAdminSecretPath();
  const identity = await getAdminIdentity();
  if (identity) redirect(`${adminPath}/dashboard`);

  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const rawMfa = Array.isArray(params.mfa) ? params.mfa[0] : params.mfa;
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;

  const safeNext =
    typeof rawNext === "string" && rawNext.startsWith(`${adminPath}/`) && !rawNext.includes("//")
      ? rawNext
      : `${adminPath}/dashboard`;

  const supabaseMode = isSupabaseConfigured();
  const mockAllowed = isMockAdminAllowed();
  return (
    <LoginForm
      next={safeNext}
      initialMfa={rawMfa === "1" && supabaseMode}
      initialError={
        rawError === "forbidden"
          ? "403 Forbidden: signed-out account is not authorized as admin."
          : null
      }
      showDemoHint={!supabaseMode && mockAllowed}
      mockLocked={!supabaseMode && !mockAllowed}
      demoEmail={getAdminEmail()}
      demoPassword={mockAllowed ? getMockAdminPassword() : ""}
    />
  );
}
