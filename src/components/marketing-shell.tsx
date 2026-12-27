import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getAuthUser } from "@/lib/auth/session";

export async function MarketingShell({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();
  return (
    <div id="top" className="flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader signedIn={Boolean(user)} />
      <main id="main" className="flex-1 pb-4 pt-32 md:pt-40">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
