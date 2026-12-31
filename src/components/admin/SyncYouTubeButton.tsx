"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useToast } from "@/components/Toast";
import { cn } from "@/lib/format";
import type { YouTubeSyncSummary } from "@/lib/youtubeSync";

export function SyncYouTubeButton({
  className,
  label = "Sync YouTube Videos",
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [syncing, setSyncing] = useState(false);
  const [summary, setSummary] = useState<YouTubeSyncSummary | null>(null);

  async function runSync() {
    if (syncing) return;
    setSyncing(true);
    setSummary(null);
    try {
      const res = await fetch("/api/admin/sync-youtube", {
        method: "GET",
        cache: "no-store",
      });
      const data = (await res.json()) as YouTubeSyncSummary;
      setSummary(data);
      if (res.ok && data.ok) {
        toast(
          `Synced ${data.succeededChannels}/${data.totalChannels} YouTube channels: ${data.totalAdded} added, ${data.totalUpdated} updated.`,
          "success",
        );
        router.refresh();
      } else {
        toast(data.error || "YouTube sync failed.", "error");
      }
    } catch {
      toast("Network error while syncing YouTube RSS feeds.", "error");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <button
        type="button"
        onClick={() => void runSync()}
        disabled={syncing}
        className={cn("brut-btn bg-sky px-4 py-3 text-sm", className)}
      >
        {syncing ? (
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} aria-hidden="true" />
        ) : (
          <RefreshCw className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
        )}
        {syncing ? "Syncing RSS Feeds…" : label}
      </button>

      {summary ? (
        <div className="brut-card w-full max-w-md bg-white p-3 text-left text-xs shadow-brut-sm">
          <div className="flex items-center justify-between gap-2 font-black uppercase">
            <span>
              Sync result: +{summary.totalAdded} new · {summary.totalExisting} existing
            </span>
            <button
              type="button"
              onClick={() => setSummary(null)}
              className="text-[10px] font-bold underline"
            >
              Dismiss
            </button>
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {summary.channels.map((ch) => (
              <li
                key={ch.channelId}
                className="flex items-start gap-1.5 rounded-lg border border-ink/20 bg-paper px-2 py-1.5"
              >
                {ch.ok ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={2.8} />
                ) : (
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-coral" strokeWidth={2.8} />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {ch.handle}{" "}
                    <span className="font-mono-code text-[10px] font-semibold text-ink/60">
                      {ch.ok ? `(+${ch.added} / ${ch.feedCount} in feed)` : ""}
                    </span>
                  </p>
                  {ch.error ? <p className="text-[11px] font-semibold text-coral">{ch.error}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
