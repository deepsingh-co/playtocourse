import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminSecretPath } from "@/lib/config";
import { getUnreadMessageCount } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin Console", template: "%s — Admin Console" },
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const identity = await requireAdmin();
  let unreadMessages = 0;
  try {
    unreadMessages = await getUnreadMessageCount();
  } catch {
    unreadMessages = 0;
  }
  return (
    <AdminShell
      adminPath={getAdminSecretPath()}
      email={identity.email}
      mode={identity.mode}
      unreadMessages={unreadMessages}
    >
      {children}
    </AdminShell>
  );
}
