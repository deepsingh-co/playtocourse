import { SecurityMfaManager } from "@/components/admin/SecurityMfaManager";
import { requireAdmin } from "@/lib/admin-auth";
import { isSupabaseConfigured } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata = { title: "Security & 2FA" };

export default async function AdminSecurityPage() {
  const identity = await requireAdmin();
  return (
    <SecurityMfaManager
      supabaseMode={isSupabaseConfigured()}
      email={identity.email}
      aal={identity.aal}
    />
  );
}
