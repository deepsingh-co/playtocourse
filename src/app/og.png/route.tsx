import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "PlayToCourse — turn any YouTube video into a course you finish";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function loadFont(file: string): Buffer {
  return readFileSync(join(process.cwd(), "node_modules", "@fontsource", "instrument-serif", "files", file));
}

// Read once per server process. Instrument Serif ships .woff builds, which Satori supports.
let fonts: { regular: Buffer; italic: Buffer } | null = null;
function getFonts() {
  if (!fonts) {
    fonts = {
      regular: loadFont("instrument-serif-latin-400-normal.woff"),
      italic: loadFont("instrument-serif-latin-400-italic.woff"),
    };
  }
  return fonts;
}

const INK = "#0F1611";
const INK_SOFT = "#3C473E";
const INK_MUTE = "#687268";
const BRAND = "#4B5E1F";
const LIME = "#DDE8B4";
const PAPER = "#FCFCFA";
const PAPER_2 = "#F4F2EA";
const LINE = "#E6E4DA";
const CHARTREUSE = "#B8C85E";

const LESSONS = [
  { n: "01", title: "Why courses stay unfinished", time: "4 min", active: true },
  { n: "02", title: "Watch with a question in mind", time: "6 min", active: false },
  { n: "03", title: "Recall beats rewatching", time: "5 min", active: false },
];

export function GET() {
  const { regular, italic } = getFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: PAPER,
          color: INK,
          fontFamily: "Instrument Serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Ambient shapes */}
        <div
          style={{
            position: "absolute",
            top: -170,
            right: -130,
            width: 470,
            height: 470,
            borderRadius: 999,
            background: LIME,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 30,
            left: -120,
            width: 300,
            height: 300,
            borderRadius: 999,
            background: "#F8E9DE",
            display: "flex",
          }}
        />

        <div style={{ flex: 1, display: "flex", flexDirection: "row", padding: "52px 72px 18px 72px", position: "relative" }}>
          {/* Left: message */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              paddingRight: 36,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  background: BRAND,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="30" height="30" viewBox="0 0 64 64" fill="none">
                  <path
                    d="M26.5 19.2c0-2.1 2.3-3.4 4.1-2.3l17.6 11.5c1.7 1.1 1.7 3.6 0 4.7L30.6 44.6c-1.8 1.1-4.1-.2-4.1-2.3V19.2Z"
                    fill={LIME}
                  />
                  <path d="M16.5 49.5c7.2 4.4 18.2 4.8 27.4.9" stroke="#FBFCF4" strokeWidth="4" strokeLinecap="round" />
                  <path d="M16.5 46.7a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z" fill="#FBFCF4" />
                </svg>
              </div>
              <div style={{ display: "flex", fontSize: 36, letterSpacing: -0.4, color: INK }}>PlayToCourse</div>
              <div
                style={{
                  display: "flex",
                  marginLeft: 6,
                  padding: "5px 14px",
                  borderRadius: 999,
                  border: `1.5px solid ${LINE}`,
                  background: "#FFFFFF",
                  fontSize: 19,
                  letterSpacing: 1.4,
                  color: INK_MUTE,
                }}
              >
                FREE BETA
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
              <div style={{ display: "flex", fontSize: 72, lineHeight: 0.98, letterSpacing: -1.4, color: INK }}>
                Turn any YouTube video
              </div>
              <div style={{ display: "flex", fontSize: 72, lineHeight: 0.98, letterSpacing: -1.4, color: INK }}>
                into a course
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 82,
                  lineHeight: 1.02,
                  letterSpacing: -1.6,
                  fontStyle: "italic",
                  color: BRAND,
                  marginTop: 2,
                }}
              >
                you actually finish.
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 20,
                  fontSize: 25,
                  lineHeight: 1.32,
                  color: INK_SOFT,
                  maxWidth: 560,
                }}
              >
                Lessons, study notes, quizzes and a daily plan — built from the videos you already meant to watch.
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 22, color: INK_MUTE }}>
              <div style={{ display: "flex", width: 9, height: 9, borderRadius: 999, background: BRAND }} />
              <div style={{ display: "flex", marginRight: 14 }}>No credit card required</div>
              <div style={{ display: "flex", width: 9, height: 9, borderRadius: 999, background: BRAND }} />
              <div style={{ display: "flex" }}>Private imports</div>
            </div>
          </div>

          {/* Right: plan card mock */}
          <div
            style={{
              width: 388,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <div
              style={{
                width: 340,
                display: "flex",
                flexDirection: "column",
                background: "#FFFFFF",
                border: `1.5px solid ${LINE}`,
                borderRadius: 28,
                padding: 22,
                boxShadow: "0 28px 56px -22px rgba(15, 22, 17, 0.35)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", fontSize: 18, letterSpacing: 2, color: INK_MUTE }}>TODAY&apos;S PLAN</div>
                <div
                  style={{
                    display: "flex",
                    padding: "4px 12px",
                    borderRadius: 999,
                    background: LIME,
                    color: "#2B3A11",
                    fontSize: 18,
                  }}
                >
                  3 lessons
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 16 }}>
                {LESSONS.map((lesson) => (
                  <div
                    key={lesson.n}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "11px 12px",
                      borderRadius: 16,
                      background: lesson.active ? "#EEF3DC" : PAPER,
                      border: `1.5px solid ${lesson.active ? "#A9C27A" : LINE}`,
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 999,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: lesson.active ? BRAND : PAPER_2,
                        color: lesson.active ? "#FBFCF4" : INK_MUTE,
                        fontSize: 17,
                      }}
                    >
                      {lesson.n}
                    </div>
                    <div style={{ flex: 1, display: "flex", fontSize: 23, lineHeight: 1.1, color: INK }}>
                      {lesson.title}
                    </div>
                    <div style={{ display: "flex", fontSize: 17, color: INK_MUTE }}>{lesson.time}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18 }}>
                <div style={{ display: "flex", fontSize: 18, color: INK_MUTE }}>Course progress</div>
                <div style={{ display: "flex", fontSize: 18, color: INK }}>38%</div>
              </div>
              <div
                style={{
                  display: "flex",
                  height: 9,
                  borderRadius: 999,
                  background: PAPER_2,
                  marginTop: 8,
                  overflow: "hidden",
                }}
              >
                <div style={{ display: "flex", width: "38%", height: 9, borderRadius: 999, background: BRAND }} />
              </div>
            </div>

            {/* Floating quiz pill */}
            <div
              style={{
                position: "absolute",
                top: 18,
                right: 0,
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 999,
                background: INK,
                color: "#F1F3E9",
                fontSize: 20,
                boxShadow: "0 14px 28px -12px rgba(15, 22, 17, 0.45)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8.5l3.2 3.2L13 4.8" stroke={LIME} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div style={{ display: "flex" }}>Lesson complete</div>
            </div>

            {/* Floating replay pill */}
            <div
              style={{
                position: "absolute",
                bottom: 14,
                left: -6,
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 18px 10px 12px",
                borderRadius: 999,
                background: "#FFFFFF",
                border: `1.5px solid ${LINE}`,
                fontSize: 20,
                color: INK,
                boxShadow: "0 14px 28px -14px rgba(15, 22, 17, 0.3)",
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  background: LIME,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="11" height="13" viewBox="0 0 11 13" fill="none">
                  <path d="M1 1l9 5.5L1 12V1z" fill="#2B3A11" />
                </svg>
              </div>
              <div style={{ display: "flex" }}>Replay the moment · 4:12</div>
            </div>
          </div>
        </div>

        {/* Bottom band */}
        <div
          style={{
            height: 80,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 72px",
            background: CHARTREUSE,
            color: "#1B240C",
            fontSize: 25,
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex" }}>Lessons</div>
            <div style={{ display: "flex", opacity: 0.45 }}>·</div>
            <div style={{ display: "flex" }}>Study notes</div>
            <div style={{ display: "flex", opacity: 0.45 }}>·</div>
            <div style={{ display: "flex" }}>Recall quizzes</div>
            <div style={{ display: "flex", opacity: 0.45 }}>·</div>
            <div style={{ display: "flex" }}>Placement check</div>
            <div style={{ display: "flex", opacity: 0.45 }}>·</div>
            <div style={{ display: "flex" }}>Trophies &amp; stars</div>
          </div>
          <div style={{ display: "flex", fontStyle: "italic", fontSize: 28 }}>playtocourse.com</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Instrument Serif", data: regular, style: "normal", weight: 400 },
        { name: "Instrument Serif", data: italic, style: "italic", weight: 400 },
      ],
    },
  );
}
