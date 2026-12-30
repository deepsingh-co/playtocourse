import type { Platform, ResourceType } from "@/lib/types";

export const PALETTE = {
  ink: "#111111",
  paper: "#FBFBF5",
  lime: "#B8F836",
  sun: "#FFE14D",
  coral: "#FF5C77",
  sky: "#4BE3FF",
  lav: "#C8A8FF",
} as const;

export const ACCENT_CHOICES: { name: string; value: string }[] = [
  { name: "Lime", value: "#B8F836" },
  { name: "Sunshine", value: "#FFE14D" },
  { name: "Coral", value: "#FF5C77" },
  { name: "Sky", value: "#4BE3FF" },
  { name: "Lavender", value: "#C8A8FF" },
];

export const RESOURCE_META: Record<
  ResourceType,
  { short: string; action: string; sub: string; color: string; bgClass: string }
> = {
  link: { short: "LINK", action: "GET LINK", sub: "Direct URL", color: "#4BE3FF", bgClass: "bg-sky" },
  pdf: { short: "PDF", action: "GET PDF", sub: "Cheat Sheet", color: "#FF5C77", bgClass: "bg-coral" },
  image: { short: "IMAGE", action: "GET IMAGE", sub: "Full-res preview", color: "#C8A8FF", bgClass: "bg-lav" },
  prompt: { short: "PROMPT", action: "COPY PROMPT", sub: "AI Prompt", color: "#FFE14D", bgClass: "bg-sun" },
  skill: { short: "SKILL", action: "GET SKILL (.MD)", sub: "Markdown", color: "#B8F836", bgClass: "bg-lime" },
};

export const RESOURCE_TYPES: ResourceType[] = ["pdf", "prompt", "image", "link", "skill"];

export const PLATFORM_LABEL: Record<Platform, string> = {
  insta: "Instagram",
  youtube: "YouTube",
};

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatCompact(n: number): string {
  const num = Number.isFinite(n) ? n : 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(num);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "";
  const seconds = Math.max(1, Math.floor((Date.now() - d) / 1000));
  const units: [number, string][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.345, "week"],
    [12, "month"],
  ];
  let value = seconds;
  let unit = "second";
  for (const [factor, name] of units) {
    if (value < factor) break;
    value = value / factor;
    unit = name;
  }
  const rounded = Math.floor(value);
  return `${rounded} ${unit}${rounded === 1 ? "" : "s"} ago`;
}

/** Strip markdown noise to produce short, readable excerpts. */
export function excerptFromScript(script: string, maxLength = 118): string {
  const text = script
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[\s>*\-+]+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 60 ? lastSpace : maxLength).trim()}…`;
}

export function scriptStats(script: string): { words: number; minutes: number } {
  const words = script
    .replace(/[#>*`_\-\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return { words, minutes: Math.max(1, Math.round(words / 160)) };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "post";
}

export function platformFromHandle(handle: string): string {
  return handle.trim().replace(/^@+/, "");
}

/** Example handle/formatting helper: keeps a single leading @. */
export function withAt(handle: string): string {
  return `@${handle.trim().replace(/^@+/, "")}`;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeAssetUrl(raw: string): boolean {
  if (raw.startsWith("data:image/") || raw.startsWith("data:application/pdf")) return true;
  if (raw.startsWith("/")) return !raw.startsWith("//");
  return isSafeHttpUrl(raw);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function safeFileName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "file";
}

export function normalizeHexColor(value: string, fallback = "#FFE14D"): string {
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

export function resourceCounts(resources: { type: ResourceType }[]): Record<ResourceType, number> {
  const counts: Record<ResourceType, number> = { link: 0, pdf: 0, image: 0, prompt: 0, skill: 0 };
  for (const r of resources) counts[r.type] += 1;
  return counts;
}
