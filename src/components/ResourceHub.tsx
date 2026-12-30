"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  X,
} from "lucide-react";
import { trackResourceClick } from "@/app/actions";
import { ResourceBadges } from "@/components/PlatformBadges";
import { Sticker } from "@/components/Sticker";
import { useToast } from "@/components/Toast";
import { copyToClipboard, downloadFromUrl, downloadTextFile } from "@/lib/copy";
import { RESOURCE_META, cn, safeFileName } from "@/lib/format";
import type { Resource, ResourceType } from "@/lib/types";

const MAIN_BUTTON =
  "group flex w-full items-center gap-3 rounded-xl border-brut border-ink p-3 text-left text-ink shadow-brut transition-all duration-100 hover:-translate-x-[1.5px] hover:-translate-y-[1.5px] hover:shadow-brut-hover active:translate-x-[2px] active:translate-y-[2px] active:shadow-brut-press disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-brut";

function ResourceIcon({ type, className }: { type: ResourceType; className?: string }) {
  if (type === "link") return <LinkIcon className={className} strokeWidth={2.6} aria-hidden="true" />;
  if (type === "pdf") return <FileText className={className} strokeWidth={2.6} aria-hidden="true" />;
  if (type === "image") return <ImageIcon className={className} strokeWidth={2.6} aria-hidden="true" />;
  if (type === "prompt") return <Copy className={className} strokeWidth={2.6} aria-hidden="true" />;
  return <Code2 className={className} strokeWidth={2.6} aria-hidden="true" />;
}

function ResourceButtonBody({
  resource,
  trailing,
  action,
}: {
  resource: Resource;
  trailing: "external" | "eye";
  action?: string;
}) {
  const meta = RESOURCE_META[resource.type];
  return (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm">
        <ResourceIcon type={resource.type} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-black leading-tight sm:text-[15px]">{resource.label}</span>
        <span className="mt-1 flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/75">
          {action ?? meta.action}
          <span className="hidden opacity-70 sm:inline">· {meta.sub}</span>
        </span>
      </span>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-paper transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
        {trailing === "eye" ? (
          <Eye className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
        ) : (
          <ArrowUpRight className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
        )}
      </span>
    </>
  );
}

function ModalShell({
  title,
  accent,
  onClose,
  children,
  footer,
}: {
  title: string;
  accent: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-5" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default bg-ink/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="brut-card-lg relative z-10 flex max-h-[90vh] w-full max-w-2xl animate-pop-in flex-col overflow-hidden bg-paper shadow-brut-lg">
        <div className="flex items-center justify-between gap-3 border-b-brut border-ink px-4 py-3" style={{ backgroundColor: accent }}>
          <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wide sm:text-sm">
            <span className="window-dot bg-paper" />
            {title}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
          >
            <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
          </button>
        </div>
        <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-end gap-2 border-t-brut border-ink bg-white/70 px-4 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}

export function ResourceHub({ resources }: { resources: Resource[] }) {
  const { toast } = useToast();
  const [promptModal, setPromptModal] = useState<Resource | null>(null);
  const [imageModal, setImageModal] = useState<Resource | null>(null);
  const ordered = [...resources].sort((a, b) => a.display_order - b.display_order);

  const closePrompt = useCallback(() => setPromptModal(null), []);
  const closeImage = useCallback(() => setImageModal(null), []);

  function track(resource: Resource) {
    void trackResourceClick(resource.id);
  }

  async function handlePrompt(resource: Resource) {
    track(resource);
    const ok = await copyToClipboard(resource.content ?? "");
    setPromptModal(resource);
    toast(ok ? "Prompt copied — full text opened!" : "Prompt opened below.", ok ? "success" : "info");
  }

  async function handleSkill(resource: Resource) {
    track(resource);
    const filename = resource.file_name || `${safeFileName(resource.label)}.skill.md`;
    if (resource.url) {
      const downloaded = await downloadFromUrl(resource.url, filename);
      if (downloaded) {
        toast("Skill file downloaded!", "success");
        return;
      }
      if (resource.content) {
        downloadTextFile(filename, resource.content);
        toast("Skill file downloaded!", "success");
        return;
      }
      window.open(resource.url, "_blank", "noopener,noreferrer");
      toast("Opening skill file in a new tab.", "info");
      return;
    }
    if (resource.content) {
      downloadTextFile(filename, resource.content);
      toast("Skill file downloaded!", "success");
      return;
    }
    toast("This skill has no file or content yet.", "error");
  }

  async function copySkillText(resource: Resource) {
    if (!resource.content) return;
    const ok = await copyToClipboard(resource.content);
    toast(ok ? "Skill text copied!" : "Could not copy skill text.", ok ? "success" : "error");
  }

  async function copyPromptFromModal(resource: Resource) {
    const ok = await copyToClipboard(resource.content ?? "");
    toast(ok ? "Prompt copied!" : "Could not copy prompt.", ok ? "success" : "error");
  }

  async function downloadImage(resource: Resource) {
    if (!resource.url) return;
    const filename = resource.file_name || `${safeFileName(resource.label)}.png`;
    const ok = await downloadFromUrl(resource.url, filename);
    if (ok) {
      toast("Image download started!", "success");
    } else {
      window.open(resource.url, "_blank", "noopener,noreferrer");
      toast("Opened the full-resolution image in a new tab.", "info");
    }
  }

  return (
    <section id="resources" className="brut-card scroll-mt-24 overflow-hidden" aria-labelledby="resources-heading">
      <header className="border-b-brut border-ink bg-paper px-4 py-4 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-ink/60">
              Available resources for this video
            </p>
            <h2 id="resources-heading" className="mt-1 text-xl font-black uppercase leading-tight tracking-tight sm:text-2xl">
              Download &amp; Get Resources
            </h2>
            <p className="mt-1 text-sm font-medium text-ink/70">Chunky dynamic resources ready for instant access.</p>
          </div>
          <Sticker color="#FFE14D" rotate={6} className="mt-2 hidden shrink-0 sm:inline-flex">
            {ordered.length} {ordered.length === 1 ? "Asset" : "Assets"}
          </Sticker>
        </div>
        {ordered.length > 0 ? <ResourceBadges resources={ordered} className="mt-3 sm:hidden" /> : null}
      </header>

      <div className="p-4 sm:p-5">
        {ordered.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-ink/40 bg-white/50 px-4 py-8 text-center">
            <p className="text-sm font-black uppercase">No resources attached yet</p>
            <p className="mt-1 text-sm font-medium text-ink/60">
              The creator has not attached any link, PDF, prompt, image or skill to this video.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {ordered.map((resource) => {
              const meta = RESOURCE_META[resource.type];

              if (resource.type === "link" || resource.type === "pdf") {
                const hasUrl = Boolean(resource.url);
                return (
                  <div key={resource.id}>
                    {hasUrl ? (
                      <a
                        href={resource.url ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          track(resource);
                          toast(resource.type === "pdf" ? "Opening PDF…" : "Opening link in a new tab…", "info");
                        }}
                        className={cn(MAIN_BUTTON, meta.bgClass)}
                      >
                        <ResourceButtonBody resource={resource} trailing="external" />
                      </a>
                    ) : (
                      <button type="button" disabled className={cn(MAIN_BUTTON, meta.bgClass)}>
                        <ResourceButtonBody resource={resource} trailing="external" />
                      </button>
                    )}
                  </div>
                );
              }

              if (resource.type === "prompt") {
                return (
                  <button
                    key={resource.id}
                    type="button"
                    onClick={() => void handlePrompt(resource)}
                    className={cn(MAIN_BUTTON, "bg-sun")}
                  >
                    <ResourceButtonBody resource={resource} trailing="eye" />
                  </button>
                );
              }

              if (resource.type === "image") {
                return (
                  <div key={resource.id}>
                    <button
                      type="button"
                      disabled={!resource.url}
                      onClick={() => {
                        track(resource);
                        setImageModal(resource);
                      }}
                      className={cn(MAIN_BUTTON, "bg-lav")}
                    >
                      <ResourceButtonBody resource={resource} trailing="eye" />
                    </button>
                  </div>
                );
              }

              // Skill file: direct download + optional copy of markdown text
              return (
                <div key={resource.id} className="flex flex-col gap-2">
                  <button type="button" onClick={() => void handleSkill(resource)} className={cn(MAIN_BUTTON, "bg-lime")}>
                    <ResourceButtonBody resource={resource} trailing="eye" action="GET SKILL (.MD)" />
                  </button>
                  {resource.content ? (
                    <button
                      type="button"
                      onClick={() => void copySkillText(resource)}
                      className="brut-btn brut-btn-sm self-start bg-paper px-3 py-1 text-[10px]"
                    >
                      <Copy className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                      Copy skill text
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-4 text-center text-[11px] font-semibold text-ink/55">
          Only the resources attached by the creator to this video are shown here.
        </p>
      </div>

      {promptModal ? (
        <ModalShell
          title={`Prompt · ${promptModal.label}`}
          accent="#FFE14D"
          onClose={closePrompt}
          footer={
            <>
              <button type="button" onClick={closePrompt} className="brut-btn brut-btn-sm bg-paper">
                Close
              </button>
              <button type="button" onClick={() => void copyPromptFromModal(promptModal)} className="brut-btn brut-btn-sm bg-lime">
                <Copy className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                Copy Prompt
              </button>
            </>
          }
        >
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-ink/60">
            Full prompt text — copy it into your favourite AI assistant.
          </p>
          <pre className="thin-scrollbar max-h-[52vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border-brut border-ink bg-white p-4 font-mono-code text-[13px] font-medium leading-relaxed shadow-brut-sm">
            {promptModal.content || "No prompt text was attached."}
          </pre>
        </ModalShell>
      ) : null}

      {imageModal ? (
        <ModalShell
          title={`Image · ${imageModal.label}`}
          accent="#C8A8FF"
          onClose={closeImage}
          footer={
            <>
              <a
                href={imageModal.url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="brut-btn brut-btn-sm bg-paper"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                Open Original
              </a>
              <button type="button" onClick={() => void downloadImage(imageModal)} className="brut-btn brut-btn-sm bg-lav">
                <Download className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                Download Image
              </button>
            </>
          }
        >
          <div className="overflow-hidden rounded-xl border-brut border-ink bg-white p-2 shadow-brut-sm">
            <img
              src={imageModal.url ?? ""}
              alt={imageModal.label}
              className="mx-auto max-h-[56vh] w-auto max-w-full rounded-lg object-contain"
            />
          </div>
          <p className="mt-3 text-xs font-semibold text-ink/60">
            Full-resolution preview. Use “Download Image” to save it.
          </p>
        </ModalShell>
      ) : null}
    </section>
  );
}
