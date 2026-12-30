"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCheck,
  Clock,
  Inbox,
  Mail,
  MailOpen,
  Reply,
  Trash2,
  X,
} from "lucide-react";
import { deleteMessage, markAllMessagesRead, setMessageRead } from "@/app/studio-admin/actions";
import { useToast } from "@/components/Toast";
import { cn, formatDate, timeAgo } from "@/lib/format";
import type { ContactMessage } from "@/lib/types";

type Filter = "all" | "unread";

export function MessagesTable({ rows }: { rows: ContactMessage[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [, startTransition] = useTransition();

  const unreadCount = useMemo(() => rows.filter((row) => !row.is_read).length, [rows]);
  const visible = useMemo(
    () => (filter === "unread" ? rows.filter((row) => !row.is_read) : rows),
    [rows, filter],
  );

  async function toggleRead(message: ContactMessage) {
    if (busyId) return;
    setBusyId(message.id);
    const result = await setMessageRead(message.id, !message.is_read);
    setBusyId(null);
    if (result.ok) {
      toast(message.is_read ? "Marked as unread." : "Marked as read.", "success");
      startTransition(() => router.refresh());
    } else {
      toast(result.error || "Could not update the message.", "error");
    }
  }

  async function markAll() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    const result = await markAllMessagesRead();
    setMarkingAll(false);
    if (result.ok) {
      toast("All messages marked as read.", "success");
      startTransition(() => router.refresh());
    } else {
      toast(result.error || "Could not update messages.", "error");
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    const result = await deleteMessage(pendingDelete.id);
    setDeleting(false);
    if (result.ok) {
      toast("Message deleted.", "success");
      setPendingDelete(null);
      startTransition(() => router.refresh());
    } else {
      toast(result.error || "Could not delete the message.", "error");
    }
  }

  if (rows.length === 0) {
    return (
      <div className="brut-card flex flex-col items-center px-5 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-brut border-ink bg-lav shadow-brut">
          <Inbox className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-black uppercase tracking-tight">No messages yet</h2>
        <p className="mt-1.5 max-w-sm text-sm font-medium text-ink/65">
          When someone submits the contact form on the public site, their message lands here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-full border-brut border-ink bg-paper p-1 shadow-brut-sm" role="group" aria-label="Filter messages">
          <button
            type="button"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
            className={cn(
              "rounded-full border-2 px-3.5 py-1.5 text-xs font-black uppercase leading-none tracking-wide transition-colors",
              filter === "all" ? "border-ink bg-sun" : "border-transparent hover:bg-white",
            )}
          >
            All ({rows.length})
          </button>
          <button
            type="button"
            aria-pressed={filter === "unread"}
            onClick={() => setFilter("unread")}
            className={cn(
              "rounded-full border-2 px-3.5 py-1.5 text-xs font-black uppercase leading-none tracking-wide transition-colors",
              filter === "unread" ? "border-ink bg-lime" : "border-transparent hover:bg-white",
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void markAll()}
          disabled={unreadCount === 0 || markingAll}
          className="brut-btn brut-btn-sm bg-paper px-3.5 py-2 text-[11px]"
        >
          <CheckCheck className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
          {markingAll ? "Marking…" : "Mark all read"}
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="brut-card mt-5 flex flex-col items-center px-5 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border-brut border-ink bg-lime shadow-brut-sm">
            <CheckCheck className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
          </span>
          <p className="mt-3 text-lg font-black uppercase tracking-tight">Inbox zero on unread</p>
          <p className="mt-1 text-sm font-medium text-ink/65">Every message has been read. Switch to “All” to see the archive.</p>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-4">
          {visible.map((message) => (
            <article
              key={message.id}
              className={cn(
                "brut-card overflow-hidden transition-colors",
                message.is_read ? "bg-paper" : "bg-white",
              )}
              aria-label={`Message from ${message.name}`}
            >
              <div
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink px-4 py-2.5",
                  message.is_read ? "bg-paper" : "bg-lime",
                )}
              >
                <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-black uppercase tracking-wide">
                  {message.is_read ? (
                    <MailOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={2.8} aria-hidden="true" />
                  ) : (
                    <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={2.8} aria-hidden="true" />
                  )}
                  <span className="truncate">{message.name}</span>
                  <span className="font-mono-code text-[10px] font-bold normal-case tracking-normal text-ink/60">
                    {message.email}
                  </span>
                </p>
                <p className="flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/55">
                  <Clock className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                  <span title={new Date(message.created_at).toLocaleString("en-US")}>
                    {formatDate(message.created_at)} · {timeAgo(message.created_at)}
                  </span>
                  {!message.is_read ? <span className="brut-pill ml-1 bg-coral px-2 py-0.5 text-[9px]">New</span> : null}
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <h3 className="text-base font-black leading-snug tracking-tight sm:text-lg">{message.subject}</h3>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-ink/80">
                  {message.message}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-ink/20 pt-3.5">
                  <a
                    href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                    className="brut-btn brut-btn-sm bg-sky px-3 py-1.5 text-[10px]"
                  >
                    <Reply className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    Reply by email
                  </a>
                  <button
                    type="button"
                    onClick={() => void toggleRead(message)}
                    disabled={busyId === message.id}
                    className="brut-btn brut-btn-sm bg-sun px-3 py-1.5 text-[10px]"
                  >
                    <MailOpen className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    {busyId === message.id ? "Saving…" : message.is_read ? "Mark unread" : "Mark read"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(message)}
                    className="brut-btn brut-btn-sm ml-auto bg-coral px-3 py-1.5 text-[10px]"
                  >
                    <Trash2 className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {pendingDelete ? (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Confirm delete message">
          <button
            type="button"
            aria-label="Cancel delete"
            className="absolute inset-0 cursor-default bg-ink/60 backdrop-blur-[2px]"
            onClick={() => (deleting ? undefined : setPendingDelete(null))}
          />
          <div className="brut-card-lg relative z-10 w-full max-w-md animate-pop-in overflow-hidden bg-paper">
            <div className="flex items-center justify-between border-b-brut border-ink bg-coral px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-black uppercase tracking-wide">
                <AlertTriangle className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Delete this message?
              </p>
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm disabled:opacity-50"
              >
                <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              </button>
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-sm font-medium leading-relaxed text-ink/80">
                Delete the message <strong className="font-black text-ink">“{pendingDelete.subject}”</strong> from{" "}
                {pendingDelete.name} ({pendingDelete.email})? This cannot be undone.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  disabled={deleting}
                  className="brut-btn bg-paper px-4 py-2.5"
                >
                  Keep Message
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete()}
                  disabled={deleting}
                  className="brut-btn bg-coral px-4 py-2.5"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  {deleting ? "Deleting…" : "Yes, Delete Message"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
