"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, PlusCircle } from "lucide-react";
import { bulkAddInstagramReels, type BulkReelAddedItem } from "@/app/studio-admin/actions";
import { useToast } from "@/components/Toast";
import { parseVideoUrl } from "@/lib/embedParser";

export interface InstaChannelOption {
  id: string;
  name: string;
  handle: string;
}

export function QuickBulkAddReels({
  adminPath,
  instaChannels,
}: {
  adminPath: string;
  instaChannels: InstaChannelOption[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [channelId, setChannelId] = useState(instaChannels[0]?.id ?? "");
  const [rawUrls, setRawUrls] = useState("");
  const [saving, setSaving] = useState(false);
  const [addedItems, setAddedItems] = useState<BulkReelAddedItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const previews = useMemo(() => {
    const lines = rawUrls
      .split(/[\r\n,]+/)
      .map((l) => l.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    const out: { shortcode: string; embedUrl: string; canonicalUrl: string }[] = [];
    for (const line of lines) {
      const parsed = parseVideoUrl(line);
      if (parsed.embedType === "instagram" && parsed.shortcode && parsed.embedUrl && parsed.canonicalUrl) {
        if (!seen.has(parsed.shortcode)) {
          seen.add(parsed.shortcode);
          out.push({
            shortcode: parsed.shortcode,
            embedUrl: parsed.embedUrl,
            canonicalUrl: parsed.canonicalUrl,
          });
        }
      }
    }
    return out;
  }, [rawUrls]);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (saving || !channelId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await bulkAddInstagramReels({ channel_id: channelId, raw_urls: rawUrls });
      if (!res.ok) {
        setError(res.error || "Could not add Reels.");
        toast(res.error || "Could not add Reels.", "error");
        return;
      }
      setAddedItems(res.added);
      setRawUrls("");
      toast(
        `Added ${res.added.length} Reel${res.added.length === 1 ? "" : "s"}${res.skipped.length ? ` (${res.skipped.length} duplicate skipped)` : ""}${res.invalid.length ? ` (${res.invalid.length} invalid ignored)` : ""}.`,
        "success",
      );
      router.refresh();
    } catch {
      setError("Network error while saving Reels.");
    } finally {
      setSaving(false);
    }
  }

  if (instaChannels.length === 0) return null;

  return (
    <section className="brut-card overflow-hidden" aria-labelledby="bulk-reels-heading">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-brut border-ink bg-lav px-4 py-3 sm:px-5">
        <div>
          <h2 id="bulk-reels-heading" className="text-base font-black uppercase tracking-tight sm:text-lg">
            Quick Bulk-Add Instagram Reels
          </h2>
          <p className="text-xs font-semibold text-ink/75">
            Paste 1 or multiple Reel URLs (one per line) → auto-extract shortcode, preview embeds &amp; attach resources.
          </p>
        </div>
        <span className="brut-pill bg-paper">{previews.length} ready</span>
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div>
            <label htmlFor="bulk-reel-channel" className="brut-label">
              Instagram Channel
            </label>
            <select
              id="bulk-reel-channel"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
              className="brut-input text-sm font-bold"
            >
              {instaChannels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name} ({ch.handle})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={saving || previews.length === 0}
              className="brut-btn mt-3 w-full bg-lime px-4 py-3 text-sm"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} />
                  Saving Reels…
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" strokeWidth={3} />
                  Publish {previews.length > 0 ? previews.length : ""} Reel{previews.length === 1 ? "" : "s"}
                </>
              )}
            </button>
            {error ? (
              <p role="alert" className="mt-2 rounded-lg border-2 border-ink bg-coral px-2.5 py-1.5 text-xs font-bold">
                {error}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="bulk-reel-urls" className="brut-label">
              Reel / Post URLs (one per line)
            </label>
            <textarea
              id="bulk-reel-urls"
              rows={4}
              value={rawUrls}
              onChange={(e) => setRawUrls(e.target.value)}
              placeholder={"https://www.instagram.com/reel/CODE_1/\nhttps://www.instagram.com/reel/CODE_2/"}
              className="brut-input font-mono-code text-xs leading-relaxed"
            />
          </div>
        </div>

        {/* Instant live embed previews */}
        {previews.length > 0 ? (
          <div className="mt-4 border-t-2 border-dashed border-ink/20 pt-4">
            <p className="mb-2 text-[11px] font-black uppercase tracking-wide text-ink/60">
              Live Embed Preview ({previews.length})
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {previews.slice(0, 6).map((item) => (
                <div key={item.shortcode} className="overflow-hidden rounded-xl border-2 border-ink bg-white p-2">
                  <p className="mb-1.5 truncate font-mono-code text-[10px] font-bold uppercase text-ink/65">
                    Shortcode: {item.shortcode}
                  </p>
                  <div className="relative aspect-[9/12] w-full overflow-hidden rounded-lg border border-ink/25 bg-paper">
                    <iframe
                      src={item.embedUrl}
                      title={`Preview Reel ${item.shortcode}`}
                      className="absolute inset-0 h-full w-full"
                      loading="lazy"
                      scrolling="no"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Newly saved Reels — jump straight into attaching PDF/Prompt/Skill/Link */}
        {addedItems.length > 0 ? (
          <div className="mt-4 rounded-xl border-2 border-ink bg-lime/35 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase">
              <CheckCircle2 className="h-4 w-4" strokeWidth={2.8} />
              Saved &amp; Live — attach PDF, Prompt, Skill, or Link below each Reel:
            </p>
            <div className="mt-2.5 flex flex-col gap-2">
              {addedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-ink bg-white px-3 py-2 text-xs"
                >
                  <span className="font-mono-code font-bold">{item.title}</span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/video/${item.slug}`}
                      target="_blank"
                      className="brut-pill bg-sky hover:bg-sun"
                    >
                      View Live
                    </Link>
                    <Link
                      href={`${adminPath}/edit/${item.id}`}
                      className="brut-btn brut-btn-sm bg-sun px-3 py-1 text-[10px]"
                    >
                      Attach Resources
                      <ArrowRight className="h-3 w-3" strokeWidth={3} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </form>
    </section>
  );
}
