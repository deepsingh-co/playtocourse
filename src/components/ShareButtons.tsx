"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";
import { useToast } from "@/components/Toast";
import { copyToClipboard } from "@/lib/copy";

export function ShareButtons({
  url,
  title,
  className,
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const targets = [
    { label: "Share on X", short: "X", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, bg: "bg-paper" },
    { label: "Share on WhatsApp", short: "WA", href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, bg: "bg-lime" },
    { label: "Share on LinkedIn", short: "IN", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, bg: "bg-sky" },
    { label: "Share on Facebook", short: "FB", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, bg: "bg-lav" },
  ];

  async function copyLink() {
    const ok = await copyToClipboard(url);
    setCopied(ok);
    toast(ok ? "Guide link copied!" : "Could not copy the link.", ok ? "success" : "error");
    if (ok) {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => void copyLink()} className="brut-btn brut-btn-sm bg-sun px-3 py-2 text-[10px]">
          {copied ? (
            <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
          ) : (
            <Link2 className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
          )}
          {copied ? "Copied!" : "Copy link"}
        </button>
        {targets.map((target) => (
          <a
            key={target.short}
            href={target.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={target.label}
            title={target.label}
            className={`brut-btn brut-btn-sm px-2.5 py-2 font-mono-code text-[10px] ${target.bg}`}
          >
            {target.short}
          </a>
        ))}
      </div>
    </div>
  );
}
