import type { Platform } from "@/lib/types";

/** One downloadable file option shown to the visitor. */
export interface DownloadFormat {
  id: string;
  label: string;
  quality: string;
  ext: string;
  kind: "file" | "merge";
  sizeBytes: number | null;
  /** Signed, same-origin URL that streams the file as an attachment. */
  downloadUrl: string;
  /** Extra human note, e.g. "Video + audio merged on the fly". */
  note?: string;
}

export interface ThumbnailOption {
  id: string;
  label: string;
  width: number;
  height: number | null;
  ext: string;
  /** Signed same-origin URL for display (inline). */
  previewUrl: string;
  /** Signed same-origin URL that downloads the image as an attachment. */
  downloadUrl: string;
}

export interface ResolveResult {
  ok: true;
  platform: Platform;
  source: "youtube" | "instagram";
  id: string;
  title: string;
  author: string | null;
  durationSeconds: number | null;
  sourceUrl: string;
  thumbnailUrl: string | null;
  thumbnails: ThumbnailOption[];
  formats: DownloadFormat[];
  notices: string[];
  engine: "innertube" | "yt-dlp";
}

export interface ResolveError {
  ok: false;
  error: string;
  code?: string;
  hint?: string;
}

export type ResolveResponse = ResolveResult | ResolveError;

export interface FileTokenPayload {
  k: "f" | "t";
  u: string;
  n: string;
  e: number;
  /** Extra upstream headers preset: "yt" for googlevideo (UA + Referer), "ig" for Instagram CDN. */
  h?: "yt" | "ig";
}

export interface MergeTokenPayload {
  k: "m";
  v: string;
  a: string;
  n: string;
  e: number;
}

export type DownloadTokenPayload = FileTokenPayload | MergeTokenPayload;
