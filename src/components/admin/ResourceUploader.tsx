"use client";

import { useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { ResourceBadge } from "@/components/PlatformBadges";
import { RESOURCE_META, cn } from "@/lib/format";
import type { ResourceType } from "@/lib/types";

export interface EditorResource {
  key: string;
  id?: string;
  type: ResourceType;
  label: string;
  url: string;
  content: string;
  fileName: string;
  originalName: string;
  uploading: boolean;
  progress: number;
  error: string | null;
}

function makeKey(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `k-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}

export function newEditorResource(type: ResourceType): EditorResource {
  return {
    key: makeKey(),
    type,
    label: "",
    url: "",
    content: "",
    fileName: "",
    originalName: "",
    uploading: false,
    progress: 0,
    error: null,
  };
}

const ADD_BUTTONS: { type: ResourceType; label: string; className: string; icon: typeof FileText }[] = [
  { type: "pdf", label: "+ PDF", className: "bg-coral", icon: FileText },
  { type: "prompt", label: "+ PROMPT", className: "bg-sun", icon: Copy },
  { type: "image", label: "+ IMAGE", className: "bg-lav", icon: ImageIcon },
  { type: "link", label: "+ LINK / DOCS", className: "bg-sky", icon: LinkIcon },
  { type: "skill", label: "+ SKILL FILE", className: "bg-lime", icon: Code2 },
];

const LABEL_PLACEHOLDERS: Record<ResourceType, string> = {
  pdf: "e.g. AI Tools Cheat Sheet (PDF)",
  prompt: "e.g. AI Coding Workflow Prompt",
  image: "e.g. Tool Workflow Diagram",
  link: "e.g. Starter Repo & Docs",
  skill: "e.g. Cursor AI Workflow Skill",
};

export function uploadWithProgress(
  file: File,
  kind: "pdf" | "image" | "skill" | "avatar",
  onProgress: (percent: number) => void,
): Promise<{ ok: true; url: string; fileName: string } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      const body = (xhr.response || {}) as { ok?: boolean; url?: string; fileName?: string; error?: string };
      if (xhr.status >= 200 && xhr.status < 300 && body.ok && body.url) {
        onProgress(100);
        resolve({ ok: true, url: body.url, fileName: body.fileName || file.name });
      } else {
        resolve({ ok: false, error: body.error || `Upload failed (${xhr.status}).` });
      }
    };
    xhr.onerror = () => resolve({ ok: false, error: "Network error — upload could not complete." });
    xhr.send(form);
  });
}

function prettyName(stored: string): string {
  return stored.replace(/^[a-z0-9]{6,10}-[a-f0-9]{8,12}-/i, "");
}

function FileDropRow({
  resource,
  kind,
  accept,
  buttonLabel,
  hint,
  onPick,
  onClear,
}: {
  resource: EditorResource;
  kind: "pdf" | "image" | "skill";
  accept: string;
  buttonLabel: string;
  hint: string;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploaded = Boolean(resource.url) && !resource.uploading;

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          onPick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {uploaded ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-ink bg-lime/50 p-3">
          {kind === "image" ? (
            <img
              src={resource.url}
              alt=""
              className="h-16 w-16 rounded-lg border-2 border-ink bg-white object-cover"
            />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-paper">
              {kind === "pdf" ? (
                <FileText className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
              ) : (
                <Code2 className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
              )}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-ink">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              Uploaded
            </p>
            <p className="truncate font-mono-code text-[11px] font-semibold text-ink/70">
              {resource.originalName || prettyName(resource.fileName)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="brut-btn brut-btn-sm bg-paper px-2.5 py-1.5 text-[10px]"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={onClear}
              aria-label="Remove uploaded file"
              className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : resource.uploading ? (
        <div className="rounded-xl border-2 border-ink bg-white p-3">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wide">
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={3} aria-hidden="true" />
              Uploading {resource.originalName}
            </span>
            <span>{resource.progress}%</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-paper">
            <div
              className="h-full bg-lime transition-[width] duration-150"
              style={{ width: `${Math.max(6, resource.progress)}%` }}
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-ink/50 bg-white/70 px-4 py-4 text-center transition-colors hover:border-ink hover:bg-white"
        >
          <UploadCloud className="h-6 w-6" strokeWidth={2.4} aria-hidden="true" />
          <span className="text-xs font-black uppercase tracking-wide">{buttonLabel}</span>
          <span className="text-[11px] font-semibold text-ink/55">{hint}</span>
        </button>
      )}
      {resource.error ? (
        <p role="alert" className="mt-2 text-xs font-bold text-coral">
          {resource.error}
        </p>
      ) : null}
    </div>
  );
}

export function ResourceUploader({
  resources,
  onChange,
}: {
  resources: EditorResource[];
  onChange: React.Dispatch<React.SetStateAction<EditorResource[]>>;
}) {
  const labelRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // All mutations use functional updates so async upload progress / completion
  // callbacks never overwrite edits the admin made while a file was uploading.
  function addResource(type: ResourceType) {
    const draft = newEditorResource(type);
    onChange((prev) => [...prev, draft]);
    window.setTimeout(() => labelRefs.current[draft.key]?.focus(), 40);
  }

  function updateResource(key: string, patch: Partial<EditorResource>) {
    onChange((prev) => prev.map((resource) => (resource.key === key ? { ...resource, ...patch } : resource)));
  }

  function removeResource(key: string) {
    onChange((prev) => prev.filter((resource) => resource.key !== key));
  }

  function moveResource(key: string, direction: -1 | 1) {
    onChange((prev) => {
      const index = prev.findIndex((resource) => resource.key === key);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleFile(key: string, kind: "pdf" | "image" | "skill", file: File | undefined) {
    if (!file) return;
    updateResource(key, { uploading: true, progress: 0, error: null, originalName: file.name });
    const result = await uploadWithProgress(file, kind, (percent) => updateResource(key, { progress: percent }));
    if (result.ok) {
      updateResource(key, {
        uploading: false,
        progress: 100,
        url: result.url,
        fileName: result.fileName,
        error: null,
      });
    } else {
      updateResource(key, { uploading: false, progress: 0, error: result.error });
    }
  }

  function clearFile(key: string) {
    updateResource(key, { url: "", fileName: "", originalName: "", progress: 0, error: null });
  }

  return (
    <section className="brut-card overflow-hidden" aria-labelledby="resources-editor-heading">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-brut border-ink bg-white/70 px-4 py-3 sm:px-5">
        <h2 id="resources-editor-heading" className="flex items-center gap-2.5 text-base font-black uppercase tracking-tight sm:text-lg">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-ink bg-lav font-mono-code text-xs font-black">
            04
          </span>
          Dynamic Resources
        </h2>
        <span className="brut-pill bg-paper">{resources.length} attached</span>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-sm font-medium text-ink/70">
          Add only what this video actually offers. Empty types are never shown on the public page.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {ADD_BUTTONS.map((button) => {
            const Icon = button.icon;
            return (
              <button
                key={button.type}
                type="button"
                onClick={() => addResource(button.type)}
                className={cn("brut-btn brut-btn-sm px-3 py-2", button.className)}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                {button.label}
              </button>
            );
          })}
        </div>

        {resources.length === 0 ? (
          <div className="mt-5 rounded-xl border-2 border-dashed border-ink/35 bg-white/50 px-4 py-8 text-center">
            <p className="text-sm font-black uppercase">No resources attached yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm font-medium text-ink/60">
              Click one of the five buttons above to attach a PDF, prompt, image, link or skill file. You can add multiple
              of each and reorder them any time.
            </p>
          </div>
        ) : (
          <ol className="mt-5 flex flex-col gap-4">
            {resources.map((resource, index) => {
              const meta = RESOURCE_META[resource.type];
              return (
                <li
                  key={resource.key}
                  className="rounded-2xl border-brut border-ink bg-paper p-3.5 shadow-brut-sm sm:p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code text-[11px] font-black text-ink/45">#{index + 1}</span>
                      <ResourceBadge type={resource.type} />
                      <span className="hidden text-[11px] font-bold uppercase tracking-wide text-ink/50 sm:inline">
                        {meta.sub}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveResource(resource.key, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${resource.label || "resource"} up`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-white shadow-brut-sm transition-transform hover:-translate-y-0.5 disabled:opacity-35 disabled:hover:translate-y-0"
                      >
                        <ArrowUp className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveResource(resource.key, 1)}
                        disabled={index === resources.length - 1}
                        aria-label={`Move ${resource.label || "resource"} down`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-white shadow-brut-sm transition-transform hover:-translate-y-0.5 disabled:opacity-35 disabled:hover:translate-y-0"
                      >
                        <ArrowDown className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeResource(resource.key)}
                        aria-label={`Remove ${resource.label || "resource"}`}
                        className="ml-1 flex h-8 items-center gap-1 rounded-lg border-2 border-ink bg-coral px-2.5 text-[10px] font-black uppercase shadow-brut-sm transition-transform hover:-translate-y-0.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3">
                    <div>
                      <label
                        htmlFor={`res-label-${resource.key}`}
                        className="brut-label"
                      >
                        Button label
                      </label>
                      <input
                        id={`res-label-${resource.key}`}
                        ref={(node) => {
                          labelRefs.current[resource.key] = node;
                        }}
                        type="text"
                        value={resource.label}
                        maxLength={80}
                        onChange={(event) => updateResource(resource.key, { label: event.target.value })}
                        placeholder={LABEL_PLACEHOLDERS[resource.type]}
                        className="brut-input"
                      />
                    </div>

                    {(resource.type === "pdf" || resource.type === "image") && (
                      <FileDropRow
                        resource={resource}
                        kind={resource.type}
                        accept={resource.type === "pdf" ? ".pdf,application/pdf" : "image/png,image/jpeg,image/webp,image/gif"}
                        buttonLabel={resource.type === "pdf" ? "Choose PDF file" : "Choose image file"}
                        hint={
                          resource.type === "pdf"
                            ? "PDF only · up to 25 MB · opens as GET PDF"
                            : "PNG, JPG, WEBP or GIF · up to 8 MB · shown in a preview modal"
                        }
                        onPick={(file) => void handleFile(resource.key, resource.type as "pdf" | "image", file)}
                        onClear={() => clearFile(resource.key)}
                      />
                    )}

                    {resource.type === "link" && (
                      <div>
                        <label htmlFor={`res-url-${resource.key}`} className="brut-label">
                          Destination URL
                        </label>
                        <input
                          id={`res-url-${resource.key}`}
                          type="url"
                          inputMode="url"
                          value={resource.url}
                          onChange={(event) => updateResource(resource.key, { url: event.target.value })}
                          placeholder="https://github.com/your/repo"
                          className="brut-input font-mono-code text-sm"
                        />
                      </div>
                    )}

                    {resource.type === "prompt" && (
                      <div>
                        <label htmlFor={`res-prompt-${resource.key}`} className="brut-label">
                          Prompt text
                        </label>
                        <textarea
                          id={`res-prompt-${resource.key}`}
                          value={resource.content}
                          onChange={(event) => updateResource(resource.key, { content: event.target.value })}
                          rows={7}
                          placeholder="Paste the full prompt here. Visitors copy it with one click…"
                          className="brut-input thin-scrollbar resize-y font-mono-code text-[13px] leading-relaxed"
                        />
                        <p className="mt-1 text-right font-mono-code text-[10px] font-bold text-ink/50">
                          {resource.content.length.toLocaleString("en-US")} chars
                        </p>
                      </div>
                    )}

                    {resource.type === "skill" && (
                      <>
                        <FileDropRow
                          resource={resource}
                          kind="skill"
                          accept=".md,.markdown,.txt,.skill,.zip,text/markdown,text/plain,application/zip,application/x-zip-compressed"
                          buttonLabel="Upload skill file (.md / .skill / .zip)"
                          hint="Markdown, .skill or .zip · up to 15 MB · downloads as GET SKILL"
                          onPick={(file) => void handleFile(resource.key, "skill", file)}
                          onClear={() => clearFile(resource.key)}
                        />
                        <div>
                          <label htmlFor={`res-skill-${resource.key}`} className="brut-label">
                            Or paste the skill Markdown{" "}
                            <span className="font-semibold normal-case text-ink/50">(optional if a file is uploaded)</span>
                          </label>
                          <textarea
                            id={`res-skill-${resource.key}`}
                            value={resource.content}
                            onChange={(event) => updateResource(resource.key, { content: event.target.value })}
                            rows={6}
                            placeholder={"# My Skill\n\n## Steps\n1. ..."}
                            className="brut-input thin-scrollbar resize-y font-mono-code text-[13px] leading-relaxed"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

export { prettyName };
