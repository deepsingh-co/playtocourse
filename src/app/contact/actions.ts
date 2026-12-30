"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/config";
import { readMockDb, writeMockDb } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ContactMessage } from "@/lib/types";

export interface ContactInput {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Honeypot field — real visitors never see or fill this. */
  website?: string;
}

export interface ContactResult {
  ok: boolean;
  error?: string;
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface RateStore {
  __ptcContactRate?: Map<string, number[]>;
}

/** Best-effort in-memory rate limit (per server instance). */
function checkRateLimit(key: string): boolean {
  const store = globalThis as unknown as RateStore;
  if (!store.__ptcContactRate) store.__ptcContactRate = new Map();
  const map = store.__ptcContactRate;
  const now = Date.now();
  const recent = (map.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    map.set(key, recent);
    return false;
  }
  recent.push(now);
  map.set(key, recent);
  // Keep the map from growing without bound.
  if (map.size > 5000) {
    for (const [k, list] of map) {
      if (list.every((t) => now - t >= WINDOW_MS)) map.delete(k);
    }
  }
  return true;
}

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "";
}

export async function submitContactMessage(input: ContactInput): Promise<ContactResult> {
  try {
    if (!input || typeof input !== "object") return { ok: false, error: "Invalid form submission." };

    // Honeypot: silently accept bot submissions without storing them.
    if (typeof input.website === "string" && input.website.trim() !== "") {
      return { ok: true };
    }

    const name = clean(input.name, 100);
    const email = clean(input.email, 160).toLowerCase();
    const subject = clean(input.subject, 160);
    const message = clean(input.message, 3000);

    if (name.length < 2) return { ok: false, error: "Please enter your name (at least 2 characters)." };
    if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address so we can reply." };
    if (subject.length < 2) return { ok: false, error: "Add a short subject (at least 2 characters)." };
    if (message.length < 10) return { ok: false, error: "Tell us a little more — at least 10 characters." };

    let ip = "local";
    try {
      const headerList = await headers();
      const forwarded = headerList.get("x-forwarded-for") ?? headerList.get("x-real-ip") ?? "";
      ip = forwarded.split(",")[0]?.trim() || "local";
    } catch {
      ip = "local";
    }
    if (!checkRateLimit(ip)) {
      return { ok: false, error: "Too many messages in a short time. Please wait a few minutes and try again." };
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const res = await supabase
        .from("contact_messages")
        .insert({ name, email, subject, message, is_read: false });
      if (res.error) {
        return {
          ok: false,
          error: "The contact inbox is temporarily unavailable. Please try again in a few minutes.",
        };
      }
      return { ok: true };
    }

    const db = readMockDb();
    const row: ContactMessage = {
      id: randomUUID(),
      name,
      email,
      subject,
      message,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    db.messages.push(row);
    writeMockDb(db);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not send your message right now. Please try again." };
  }
}
