import { MessagesTable } from "@/components/admin/MessagesTable";
import { requireAdmin } from "@/lib/admin-auth";
import { getMessagesForAdmin } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata = { title: "Messages" };

export default async function AdminMessagesPage() {
  await requireAdmin();
  const messages = await getMessagesForAdmin();
  const unread = messages.filter((message) => !message.is_read).length;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-ink/55">
            Contact form inbox
          </p>
          <h1 className="mt-1.5 text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">
            Messages
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-ink/70">
            Messages sent from the public contact page. Reply directly by email, then mark them as read.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="brut-pill bg-sun shadow-brut-sm">{messages.length} total</span>
          <span className="brut-pill bg-lime shadow-brut-sm">{unread} unread</span>
        </div>
      </div>

      <div className="mt-6">
        <MessagesTable rows={messages} />
      </div>
    </div>
  );
}
