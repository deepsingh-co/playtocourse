/**
 * Helpers for the Markdown blog posts: SEO excerpts, reading time, heading
 * anchors and the table of contents. Shared by the renderer, the admin editor
 * and the public blog pages so ids always match.
 */

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Strip inline markdown syntax (bold, italics, code, links, images). */
export function stripInlineMarkdown(text: string): string {
  return normalizeWhitespace(
    text
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/~~([^~]+)~~/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/_([^_]+)_/g, "$1"),
  );
}

/** Strip every markdown construct to produce clean plain-text excerpts. */
export function markdownToPlainText(markdown: string): string {
  const withoutCode = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`\n]*`/g, " ");
  const lines = withoutCode.replace(/\r\n/g, "\n").split("\n");
  const plainLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Table separator rows (| --- | --- |)
    if (/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(trimmed)) continue;
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) continue;
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      plainLines.push(
        trimmed
          .slice(1, -1)
          .split("|")
          .map((cell) => stripInlineMarkdown(cell))
          .filter(Boolean)
          .join(" · "),
      );
      continue;
    }
    plainLines.push(
      stripInlineMarkdown(
        trimmed
          .replace(/^#{1,6}\s+/, "")
          .replace(/^>\s?/, "")
          .replace(/^([-*+]|\d+[.)])\s+/, ""),
      ),
    );
  }
  return normalizeWhitespace(plainLines.join(" "));
}

/** Short, readable excerpt for cards, meta descriptions and structured data. */
export function excerptFromText(markdown: string, maxLength = 140): string {
  const text = markdownToPlainText(markdown);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > maxLength * 0.55 ? lastSpace : maxLength).trim()}…`;
}

export interface TextStats {
  words: number;
  minutes: number;
}

/** Word count + reading time (≈200 words per minute). */
export function contentStats(markdown: string): TextStats {
  const plain = markdownToPlainText(markdown);
  const words = plain ? plain.split(" ").filter(Boolean).length : 0;
  return { words, minutes: Math.max(1, Math.round(words / 200)) };
}

export function slugifyHeading(text: string): string {
  const base = stripInlineMarkdown(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return base || "section";
}

/** Deterministic heading id generator (duplicate headings get -2, -3, …). */
export function nextHeadingId(text: string, seen: Map<string, number>): string {
  const base = slugifyHeading(text);
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

/**
 * Table of contents for a post. `#`, `##` → level 2, `###` → level 3 (matches
 * how MarkdownLite renders article headings). Fenced code blocks are ignored.
 */
export function extractHeadings(markdown: string): TocHeading[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const seen = new Map<string, number>();
  const headings: TocHeading[] = [];
  let inFence = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const text = stripInlineMarkdown(match[2]);
    if (!text) continue;
    const id = nextHeadingId(match[2], seen);
    headings.push({ id, text, level: match[1].length === 3 ? 3 : 2 });
  }
  return headings;
}

/** Pick a clean meta description: hand-written excerpt first, then the body. */
export function metaDescription(excerpt: string, blogContent: string, maxLength = 158): string {
  const explicit = normalizeWhitespace(excerpt);
  if (explicit) return explicit.length > maxLength ? excerptFromText(explicit, maxLength) : explicit;
  return excerptFromText(blogContent, maxLength);
}

/**
 * Pull a FAQ block out of a post for FAQPage structured data. Any H2 whose
 * title mentions "FAQ" / "questions" is scanned for `### Question` + answer.
 */
export function extractFaq(markdown: string): { question: string; answer: string }[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const faq: { question: string; answer: string }[] = [];
  let inFaqSection = false;
  let inFence = false;
  let current: { question: string; answer: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const answer = markdownToPlainText(current.answer.join("\n"));
    if (current.question && answer) faq.push({ question: current.question, answer });
    current = null;
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      if (current) current.answer.push(line);
      continue;
    }
    if (inFence) {
      if (current) current.answer.push(line);
      continue;
    }
    const h2 = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (h2) {
      flush();
      inFaqSection = /faq|frequently asked|common questions/i.test(stripInlineMarkdown(h2[1]));
      continue;
    }
    if (!inFaqSection) continue;
    const h3 = /^###\s+(.+?)\s*#*\s*$/.exec(line);
    if (h3) {
      flush();
      current = { question: stripInlineMarkdown(h3[1]), answer: [] };
      continue;
    }
    if (current && line.trim()) current.answer.push(line);
  }
  flush();
  return faq;
}

/** Split an article into sections at every H2-style heading (used for FAQs etc.). */
export function splitMarkdownSections(markdown: string): { heading: string | null; body: string }[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const sections: { heading: string | null; body: string }[] = [{ heading: null, body: "" }];
  let inFence = false;
  for (const line of lines) {
    if (line.trim().startsWith("```")) inFence = !inFence;
    const heading = !inFence ? /^(#{1,2})\s+(.+?)\s*#*\s*$/.exec(line) : null;
    if (heading) {
      sections.push({ heading: stripInlineMarkdown(heading[2]), body: "" });
    } else {
      sections[sections.length - 1].body += `${line}\n`;
    }
  }
  return sections;
}
