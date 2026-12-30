import type { ReactNode } from "react";
import { nextHeadingId } from "@/lib/blog";
import { cn } from "@/lib/format";

function safeHref(raw: string): string | null {
  const url = raw.trim();
  if (/^https?:\/\//i.test(url) || url.startsWith("/")) return url;
  if (/^mailto:[^\s]+@[^\s]+$/i.test(url)) return url;
  return null;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const regex = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|\*[^*\n]+\*|~~[^~\n]+~~)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith("**")) {
      nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`")) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith("~~")) {
      nodes.push(<del key={key}>{token.slice(2, -2)}</del>);
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const href = link ? safeHref(link[2]) : null;
      if (link && href) {
        const external = /^https?:\/\//i.test(href);
        nodes.push(
          <a key={key} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {link[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    last = regex.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const BLOCK_START = /^(#{1,4}\s|```|\s*[-*]\s+|\s*\d+[.)]\s+|>\s?|---+\s*$|\|)/;

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function parseAlignments(separator: string): ("left" | "center" | "right" | undefined)[] {
  return splitTableRow(separator).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    if (left) return "left";
    return undefined;
  });
}

const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$/;

export interface MarkdownLiteProps {
  content: string;
  className?: string;
  /**
   * Article mode (blog posts): "#", "##", "###" get stable anchor ids and the
   * outer wrapper uses the blog prose styles. "#" renders as <h2> so the page
   * keeps a single <h1> (the post title).
   */
  article?: boolean;
}

/** Small, dependency-free Markdown renderer for blog posts, prompts and .md skills. */
export function MarkdownLite({ content, className, article = false }: MarkdownLiteProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  const seenIds = new Map<string, number>();
  let i = 0;
  let key = 0;

  function headingId(raw: string): string | undefined {
    if (!article) return undefined;
    return nextHeadingId(raw, seenIds);
  }

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i++;
      continue;
    }

    // Fenced code blocks
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      i++;
      const code: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <pre key={`b-${key++}`} data-lang={lang || undefined}>
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Horizontal rule
    if (/^---+\s*$/.test(line.trim())) {
      blocks.push(<hr key={`b-${key++}`} />);
      i++;
      continue;
    }

    // Headings
    const heading = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const raw = heading[2];
      const children = renderInline(raw, `h-${key}`);
      const id = level <= 3 ? headingId(raw) : undefined;
      const blockKey = `b-${key++}`;
      if (article) {
        if (level <= 2) blocks.push(<h2 key={blockKey} id={id}>{children}</h2>);
        else if (level === 3) blocks.push(<h3 key={blockKey} id={id}>{children}</h3>);
        else blocks.push(<h4 key={blockKey}>{children}</h4>);
      } else if (level === 1) blocks.push(<h1 key={blockKey}>{children}</h1>);
      else if (level === 2) blocks.push(<h2 key={blockKey}>{children}</h2>);
      else if (level === 3) blocks.push(<h3 key={blockKey}>{children}</h3>);
      else blocks.push(<h4 key={blockKey}>{children}</h4>);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(<blockquote key={`b-${key++}`}>{renderInline(quote.join(" "), `q-${key}`)}</blockquote>);
      continue;
    }

    // Standalone image → figure with caption
    const image = IMAGE_LINE.exec(line.trim());
    if (image) {
      const src = safeHref(image[2]);
      if (src) {
        blocks.push(
          <figure key={`b-${key++}`} className="md-figure">
            <img src={src} alt={image[1]} loading="lazy" />
            {image[1] ? <figcaption>{image[1]}</figcaption> : null}
          </figure>,
        );
      } else {
        blocks.push(<p key={`b-${key++}`}>{renderInline(line, `p-${key}`)}</p>);
      }
      i++;
      continue;
    }

    // GFM table (header row + separator row + body rows)
    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
      const headers = splitTableRow(line);
      const alignments = parseAlignments(lines[i + 1]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`b-${key++}`} className="md-table-wrap">
          <table>
            <thead>
              <tr>
                {headers.map((cell, idx) => (
                  <th key={idx} style={alignments[idx] ? { textAlign: alignments[idx] } : undefined}>
                    {renderInline(cell, `th-${key}-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {headers.map((_, cellIdx) => (
                    <td key={cellIdx} style={alignments[cellIdx] ? { textAlign: alignments[cellIdx] } : undefined}>
                      {renderInline(row[cellIdx] ?? "", `td-${key}-${rowIdx}-${cellIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={`b-${key++}`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ul-${key}-${idx}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={`b-${key++}`}>
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `ol-${key}-${idx}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph
    const paragraph: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !BLOCK_START.test(lines[i])) {
      paragraph.push(lines[i]);
      i++;
    }
    blocks.push(<p key={`b-${key++}`}>{renderInline(paragraph.join(" "), `p-${key}`)}</p>);
  }

  return <div className={cn("md-body", article && "blog-prose", className)}>{blocks}</div>;
}
