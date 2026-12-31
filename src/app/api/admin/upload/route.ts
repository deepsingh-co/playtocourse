import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { NOINDEX_HEADERS, requireAdminApi } from "@/lib/admin-auth";
import { isSupabaseConfigured } from "@/lib/config";
import { safeFileName } from "@/lib/format";
import { getMockUploadsDir } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RESOURCES_BUCKET = "ptc-resources";
const AVATARS_BUCKET = "ptc-avatars";

type UploadKind = "pdf" | "image" | "avatar" | "skill";

interface KindRule {
  maxBytes: number;
  mime: Set<string>;
  ext: Set<string>;
}

const RULES: Record<UploadKind, KindRule> = {
  pdf: {
    maxBytes: 25 * 1024 * 1024,
    mime: new Set(["application/pdf"]),
    ext: new Set(["pdf"]),
  },
  image: {
    maxBytes: 8 * 1024 * 1024,
    mime: new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]),
    ext: new Set(["png", "jpg", "jpeg", "webp", "gif"]),
  },
  avatar: {
    maxBytes: 5 * 1024 * 1024,
    mime: new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]),
    ext: new Set(["png", "jpg", "jpeg", "webp", "gif"]),
  },
  skill: {
    maxBytes: 15 * 1024 * 1024,
    mime: new Set([
      "text/markdown",
      "text/plain",
      "text/x-markdown",
      "application/zip",
      "application/x-zip-compressed",
      "application/octet-stream",
      "",
    ]),
    ext: new Set(["md", "markdown", "txt", "skill", "zip"]),
  },
};

function extensionOf(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : "";
}

function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status, headers: NOINDEX_HEADERS });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("Invalid upload payload.");
  }

  const file = form.get("file");
  const kindRaw = String(form.get("kind") ?? "");
  if (!(file instanceof File)) return fail("Choose a file to upload.");
  if (!(kindRaw in RULES)) return fail("Unsupported upload type.");
  const kind = kindRaw as UploadKind;
  const rule = RULES[kind];

  if (file.size === 0) return fail("The selected file is empty.");
  if (file.size > rule.maxBytes) {
    return fail(`File is too large. Max ${Math.round(rule.maxBytes / (1024 * 1024))} MB for this type.`, 413);
  }

  const originalName = (file.name || "file").slice(0, 140);
  const ext = extensionOf(originalName);
  const mime = (file.type || "").toLowerCase();
  const genericMime = !mime || mime === "application/octet-stream";
  const typeOk = genericMime || rule.mime.has(mime);
  if (!rule.ext.has(ext) || !typeOk) {
    const allowed = [...rule.ext].map((e) => `.${e}`).join(", ");
    return fail(`That file type is not allowed here. Use: ${allowed}.`, 415);
  }

  const EXT_MIME: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    md: "text/markdown; charset=utf-8",
    markdown: "text/markdown; charset=utf-8",
    txt: "text/plain; charset=utf-8",
    skill: "text/markdown; charset=utf-8",
    zip: "application/zip",
  };

  const contentType =
    kind === "pdf"
      ? "application/pdf"
      : EXT_MIME[ext] || "application/octet-stream";

  const cleanName =
    path
      .basename(originalName)
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
      .trim()
      .slice(0, 120) || "file";
  const base = safeFileName(originalName);
  const storedName = `${Date.now().toString(36)}-${randomBytes(5).toString("hex")}-${base}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const bucket = kind === "avatar" ? AVATARS_BUCKET : RESOURCES_BUCKET;
      const objectPath = kind === "avatar" ? `avatars/${storedName}` : `uploads/${storedName}`;
      const { error } = await supabase.storage.from(bucket).upload(objectPath, bytes, {
        contentType,
        cacheControl: "31536000",
        upsert: false,
      });
      if (error) return fail(`Upload failed: ${error.message}`, 500);
      const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
      return NextResponse.json(
        {
          ok: true,
          url: data.publicUrl,
          fileName: cleanName,
          storedName,
          originalName: cleanName,
          size: file.size,
          contentType,
        },
        { headers: NOINDEX_HEADERS },
      );
    } catch (error) {
      return fail(error instanceof Error ? `Upload failed: ${error.message}` : "Upload failed.", 500);
    }
  }

  try {
    const dir = getMockUploadsDir();
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, storedName), bytes);
    return NextResponse.json(
      {
        ok: true,
        url: `/api/files/${encodeURIComponent(storedName)}`,
        fileName: cleanName,
        storedName,
        originalName: cleanName,
        size: file.size,
        contentType,
      },
      { headers: NOINDEX_HEADERS },
    );
  } catch (error) {
    return fail(error instanceof Error ? `Upload failed: ${error.message}` : "Upload failed.", 500);
  }
}
