"use client";

import { Copy, NotebookPen } from "lucide-react";
import { MarkdownLite } from "@/components/MarkdownLite";
import { useToast } from "@/components/Toast";
import { copyToClipboard } from "@/lib/copy";
import { scriptStats } from "@/lib/format";

export function ScriptCard({ script, title = "Video Description & Notes" }: { script: string; title?: string }) {
  const { toast } = useToast();
  const stats = scriptStats(script);

  async function handleCopy() {
    const ok = await copyToClipboard(script);
    toast(ok ? "Copied to clipboard!" : "Could not copy — select the text manually.", ok ? "success" : "error");
  }

  return (
    <section className="brut-card overflow-hidden" aria-labelledby="script-heading">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-brut border-ink bg-sun px-4 py-3 sm:px-5">
        <h2 id="script-heading" className="flex items-center gap-2 text-base font-black uppercase tracking-tight sm:text-lg">
          <NotebookPen className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
          {title}
        </h2>
        {script.trim() ? (
          <button type="button" onClick={handleCopy} className="brut-btn brut-btn-sm bg-paper">
            <Copy className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
            Copy Text
          </button>
        ) : null}
      </header>

      <div className="thin-scrollbar max-h-[460px] overflow-y-auto bg-paper p-4 sm:p-5">
        {script.trim() ? (
          <MarkdownLite content={script} />
        ) : (
          <p className="text-sm font-medium italic text-ink/55">No description attached to this video yet.</p>
        )}
      </div>

      {script.trim() ? (
        <footer className="flex flex-wrap items-center gap-2 border-t-brut border-ink bg-white/70 px-4 py-3 sm:px-5">
          <span className="brut-pill bg-paper">{stats.words} words</span>
          <span className="brut-pill bg-paper">~{stats.minutes} min read</span>
        </footer>
      ) : null}
    </section>
  );
}
