import { describe, expect, it } from "vitest";
import {
  decodeHtmlEntities,
  formatTranscript,
  parseChapters,
  parseTranscriptXml,
  parseYouTubeUrl,
  selectCaptionTrack,
} from "@/lib/youtube";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeUrl", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`, ID],
    [`https://youtube.com/watch?v=${ID}&t=42s`, ID],
    [`http://www.youtube.com/watch?v=${ID}`, ID],
    [`https://m.youtube.com/watch?v=${ID}&feature=share`, ID],
    [`https://music.youtube.com/watch?v=${ID}`, ID],
    [`https://youtu.be/${ID}`, ID],
    [`https://youtu.be/${ID}?si=abc123&t=10`, ID],
    [`https://www.youtube.com/shorts/${ID}`, ID],
    [`https://www.youtube.com/embed/${ID}?rel=0`, ID],
    [`https://www.youtube-nocookie.com/embed/${ID}`, ID],
    [`https://www.youtube.com/live/${ID}?si=xyz`, ID],
    [`https://www.youtube.com/v/${ID}`, ID],
    [`youtube.com/watch?v=${ID}`, ID],
    [`youtu.be/${ID}`, ID],
    [`  https://www.youtube.com/watch?v=${ID}  `, ID],
  ])("accepts %s", (input, expected) => {
    expect(parseYouTubeUrl(input)).toEqual({ videoId: expected });
  });

  it.each([
    "",
    "   ",
    "not a url",
    `https://www.youtube.com/watch?v=short`,
    `https://www.youtube.com/watch?v=${ID}extra`,
    "https://www.youtube.com/watch",
    "https://www.youtube.com/watch?v=",
    `https://www.youtube.com/channel/${ID}`,
    "https://www.youtube.com/playlist?list=PL123",
    `https://youtu.be`,
  ])("rejects malformed or non-video input: %s", (input) => {
    expect(parseYouTubeUrl(input)).toBeNull();
  });

  it.each([
    `https://youtube.com.evil.com/watch?v=${ID}`,
    `https://evil.com/watch?v=${ID}`,
    `https://evil.com/youtube.com/watch?v=${ID}`,
    `https://notyoutube.com/watch?v=${ID}`,
    `https://youtube.com@evil.com/watch?v=${ID}`,
    `https://user:pass@youtube.com/watch?v=${ID}`,
    `https://youtube.com:8443/watch?v=${ID}`,
    `//youtube.com/watch?v=${ID}`,
    `javascript:alert(1)//youtube.com/watch?v=${ID}`,
    `ftp://youtube.com/watch?v=${ID}`,
    `data:text/html,https://youtube.com/watch?v=${ID}`,
    `https://www.youtube.com.evil.com/watch?v=${ID}`,
    `https://youtube.co/watch?v=${ID}`,
  ])("blocks spoofed / dangerous URL: %s", (input) => {
    expect(parseYouTubeUrl(input)).toBeNull();
  });

  it("ignores unrelated query parameters on genuine watch URLs", () => {
    expect(parseYouTubeUrl(`https://www.youtube.com/watch?v=${ID}&redirect=https://evil.com`)).toEqual({
      videoId: ID,
    });
  });

  it("rejects URLs over 500 characters", () => {
    expect(parseYouTubeUrl(`https://youtu.be/${ID}?x=${"a".repeat(600)}`)).toBeNull();
  });

  it("is not confused by non-string input", () => {
    // @ts-expect-error testing runtime robustness
    expect(parseYouTubeUrl(null)).toBeNull();
    // @ts-expect-error testing runtime robustness
    expect(parseYouTubeUrl(undefined)).toBeNull();
  });
});

describe("parseChapters", () => {
  const description = [
    "In this course you will learn everything.",
    "",
    "(0:00) Introduction",
    "00:04:48 - Setting up your tools",
    "⌨️ (12:30) Variables and types",
    "20:00 | Control flow",
    "25:10 — Functions",
    "00:00:00 duplicate opener",
    "31:00 ",
  ].join("\n");

  it("extracts timestamped chapters and returns them in ascending order", () => {
    const chapters = parseChapters(description, 3600);
    expect(chapters.map((c) => c.startSeconds)).toEqual([0, 288, 750, 1200, 1510]);
    expect(chapters[0].title).toBe("Introduction");
    expect(chapters[1].title).toBe("Setting up your tools");
    expect(chapters[2].title).toBe("Variables and types");
    expect(chapters[3].title).toBe("Control flow");
    expect(chapters[4].title).toBe("Functions");
  });

  it("ignores chapters at or beyond the video duration", () => {
    const chapters = parseChapters(description, 1000);
    expect(chapters.map((c) => c.startSeconds)).toEqual([0, 288, 750]);
  });

  it("requires at least three chapters", () => {
    expect(parseChapters("(0:00) Intro\n(1:00) Next", 3600)).toEqual([]);
  });

  it("rejects lists that do not start near the beginning", () => {
    const late = "(1:00) One\n(2:00) Two\n(3:00) Three";
    expect(parseChapters(late, 3600)).toEqual([]);
  });

  it("skips out-of-order timestamps and duplicate timestamps", () => {
    const messy = ["(0:00) Intro", "(5:00) Body", "(2:00) Too late", "(5:00) Body again", "(9:00) Closing"].join(
      "\n",
    );
    const chapters = parseChapters(messy, 3600);
    expect(chapters.map((c) => c.title)).toEqual(["Intro", "Body", "Closing"]);
    expect(chapters.map((c) => c.startSeconds)).toEqual([0, 300, 540]);
  });

  it("returns an empty list for empty descriptions or non-chapter lines", () => {
    expect(parseChapters("", 600)).toEqual([]);
    expect(parseChapters("Just a normal description\nwith no timestamps at all.", 600)).toEqual([]);
  });

  it("caps the number of chapters", () => {
    const many = Array.from({ length: 60 }, (_, i) => `(${i * 10}s) nope`).join("\n");
    // Lines above aren't valid m:ss stamps; build valid ones instead.
    const valid = Array.from({ length: 60 }, (_, i) => {
      const m = Math.floor((i * 20) / 60);
      const s = (i * 20) % 60;
      return `(${m}:${String(s).padStart(2, "0")}) Chapter ${i + 1}`;
    }).join("\n");
    expect(parseChapters(many, 3600)).toEqual([]);
    expect(parseChapters(valid, 3600)).toHaveLength(40);
  });
});

describe("decodeHtmlEntities", () => {
  it("decodes named, decimal and hex entities", () => {
    expect(decodeHtmlEntities("Tom &amp; Jerry &lt;3 &quot;hi&quot; &apos;there&apos;")).toBe(
      "Tom & Jerry <3 \"hi\" 'there'",
    );
    expect(decodeHtmlEntities("It&#39;s &#x27;fine&#x27;")).toBe("It's 'fine'");
    expect(decodeHtmlEntities("a&nbsp;b")).toBe("a b");
  });

  it("drops invalid code points instead of throwing", () => {
    expect(decodeHtmlEntities("x&#x110000;y")).toBe("xy");
    expect(decodeHtmlEntities("x&#999999999;y")).toBe("xy");
  });
});

describe("parseTranscriptXml", () => {
  it("parses legacy <text start> documents and decodes entities", () => {
    const xml = `<?xml version="1.0" encoding="utf-8" ?>
      <transcript>
        <text start="1.5" dur="2.1">Hello &amp;amp; welcome</text>
        <text start="4" dur="1">Line&#39;s here</text>
        <text start="8">No duration attr</text>
      </transcript>`;
    expect(parseTranscriptXml(xml)).toEqual([
      { startSeconds: 1.5, text: "Hello &amp; welcome" },
      { startSeconds: 4, text: "Line's here" },
      { startSeconds: 8, text: "No duration attr" },
    ]);
  });

  it("parses newer <p t> documents with nested tags", () => {
    const xml = `<timedtext format="3"><body>
      <p t="1000" d="2000"><s>Hello</s><s> world</s></p>
      <p t="5000" d="1000">Again &quot;now&quot; <s>please</s></p>
      <p d="1000">missing timestamp</p>
      <p t="9000" d="1000">   </p>
    </body></timedtext>`;
    expect(parseTranscriptXml(xml)).toEqual([
      { startSeconds: 1000, text: "Hello world" },
      { startSeconds: 5000, text: 'Again "now" please' },
    ]);
  });

  it("returns an empty array for junk input", () => {
    expect(parseTranscriptXml("")).toEqual([]);
    expect(parseTranscriptXml("<html><body>nope</body></html>")).toEqual([]);
  });
});

describe("formatTranscript", () => {
  const snippets = [
    { startSeconds: 0, text: "Hello" },
    { startSeconds: 10, text: "world" },
    { startSeconds: 30, text: "next" },
    { startSeconds: 65, text: "third" },
  ];

  it("groups snippets into timestamped buckets", () => {
    expect(formatTranscript(snippets)).toBe("[0:00] Hello world\n[0:30] next\n[1:05] third");
  });

  it("respects maxChars", () => {
    expect(formatTranscript(snippets, 20)).toBe("[0:00] Hello world");
    expect(formatTranscript(snippets, 5)).toBe("");
  });

  it("handles an empty transcript", () => {
    expect(formatTranscript([])).toBe("");
  });
});

describe("selectCaptionTrack", () => {
  const manualEn = { languageCode: "en", baseUrl: "https://www.youtube.com/api/timedtext?v=abc&lang=en" };
  const asrEn = { languageCode: "en-US", kind: "asr", baseUrl: "https://www.youtube.com/api/timedtext?v=abc&lang=en-US" };
  const autoEn = { languageCode: "en-GB", baseUrl: "https://www.youtube.com/api/timedtext?v=abc&lang=en-GB" };

  it("prefers a manual English track over auto-generated ones", () => {
    expect(selectCaptionTrack([asrEn, manualEn])).toBe(manualEn);
  });

  it("falls back to auto-generated English tracks", () => {
    expect(selectCaptionTrack([asrEn])).toBe(asrEn);
    expect(selectCaptionTrack([{ languageCode: "fr", baseUrl: "https://x" }, autoEn])).toBe(autoEn);
  });

  it("returns null when there is no English track or no usable URL", () => {
    expect(selectCaptionTrack([])).toBeNull();
    expect(selectCaptionTrack([{ languageCode: "hi", baseUrl: "https://x" }])).toBeNull();
    expect(selectCaptionTrack([{ languageCode: "en" }])).toBeNull();
    expect(
      selectCaptionTrack([
        { languageCode: "en", baseUrl: "https://www.youtube.com/api/timedtext?v=abc&exp=xpe" },
      ]),
    ).toBeNull();
  });
});
