import type { Channel, Resource, ResourceType, Video } from "@/lib/types";

/**
 * Fallback seed data used when Supabase env vars are not configured.
 * The same 8 channels are inserted by supabase/seed.sql for production.
 */

const STEP_1 = "STEP 1: SCRIPT";
const STEP_2 = "STEP 2: SKILL";

export const SEED_CHANNELS: Channel[] = [
  {
    id: "ch-heyycoder4",
    slug: "heyycoder4",
    platform: "insta",
    name: "HeyyCoder4",
    handle: "@heyycoder4",
    profile_url: "https://instagram.com/heyycoder4",
    avatar_url: "/avatars/heyycoder4.svg",
    bio: "Hinglish AI & coding Reels, FREE2027 series, 2.5D UI explainers & dev workflows.",
    badge: "NEW!",
    accent_color: "#B8F836",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 1,
    created_at: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "ch-deeanu-insta",
    slug: "deeanu",
    platform: "insta",
    name: "DeeAanu",
    handle: "@DeeAanu",
    profile_url: "https://instagram.com/deeanu",
    avatar_url: "/avatars/deeanu-insta.svg",
    bio: "Build-in-public full-stack web dev, AI UI showcases & RePlace launch logs.",
    badge: "ACTIVE",
    accent_color: "#FF5C77",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 2,
    created_at: "2026-12-01T09:05:00.000Z",
  },
  {
    id: "ch-codewithdee",
    slug: "codewithdee",
    platform: "insta",
    name: "Codewithdee",
    handle: "@codewithde_e",
    profile_url: "https://instagram.com/codewithde_e",
    avatar_url: "/avatars/codewithdee.svg",
    bio: "Asli Sach everyday myth-busters, fact-checks & business/consumer explainers.",
    badge: "POPULAR",
    accent_color: "#4BE3FF",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 3,
    created_at: "2026-12-01T09:10:00.000Z",
  },
  {
    id: "ch-unable-tech",
    slug: "unable-tech",
    platform: "insta",
    name: "Unable_tech",
    handle: "@unable_tech",
    profile_url: "https://instagram.com/unable_tech",
    avatar_url: "/avatars/unable-tech.svg",
    bio: "Fast 20–25s developer tools, AI feature demos & 9-scene Neo-Brutalist tech Reels.",
    badge: "100% WORKING",
    accent_color: "#FFE14D",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 4,
    created_at: "2026-12-01T09:15:00.000Z",
  },
  {
    id: "ch-deeanu-yt",
    slug: "deeanu-youtube",
    platform: "youtube",
    name: "DeeAanu",
    handle: "@DeeAanu",
    profile_url: "https://youtube.com/@DeeAanu",
    avatar_url: "/avatars/deeanu-yt.svg",
    bio: "Long-form MERN/AI build-in-public breakdowns & full-stack project tutorials.",
    badge: "ACTIVE",
    accent_color: "#4BE3FF",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 5,
    created_at: "2026-12-01T09:20:00.000Z",
  },
  {
    id: "ch-kanurol",
    slug: "kanurol",
    platform: "youtube",
    name: "Kanurol",
    handle: "@Kanurol",
    profile_url: "https://youtube.com/@Kanurol",
    avatar_url: "/avatars/kanurol.svg",
    bio: "Interactive whiteboard AI tutorials, visual flowcharts & creator automation workflows.",
    badge: "POPULAR",
    accent_color: "#B8F836",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 6,
    created_at: "2026-12-01T09:25:00.000Z",
  },
  {
    id: "ch-whatiftoonic",
    slug: "whatiftoonic",
    platform: "youtube",
    name: "WhatIf Toonic",
    handle: "@WhatIfToonic",
    profile_url: "https://youtube.com/@WhatIfToonic",
    avatar_url: "/avatars/whatiftoonic.svg",
    bio: "Serialized 3D Hindi/Hinglish cartoon storytelling (\"Har Shabd ₹100\", \"Mom's Secret Training\").",
    badge: "NEW!",
    accent_color: "#C8A8FF",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 7,
    created_at: "2026-12-01T09:30:00.000Z",
  },
  {
    id: "ch-yugutu",
    slug: "yugutu",
    platform: "youtube",
    name: "Yugutu",
    handle: "@Yugutu",
    profile_url: "https://youtube.com/@Yugutu",
    avatar_url: "/avatars/yugutu.svg",
    bio: "Indian safety dilemma thrillers, gamified 3D claymation Shorts & suspense stories.",
    badge: "100% WORKING",
    accent_color: "#FF5C77",
    step1_label: STEP_1,
    step2_label: STEP_2,
    display_order: 8,
    created_at: "2026-12-01T09:35:00.000Z",
  },
];

type ResExtra = Partial<Pick<Resource, "url" | "content" | "file_name" | "click_count">>;

function res(
  videoId: string,
  order: number,
  type: ResourceType,
  label: string,
  extra: ResExtra = {},
): Resource {
  return {
    id: `res-${videoId}-${order}`,
    video_id: videoId,
    type,
    label,
    url: extra.url ?? null,
    content: extra.content ?? null,
    file_name: extra.file_name ?? null,
    click_count: extra.click_count ?? 0,
    display_order: order,
    created_at: "2026-12-20T09:00:00.000Z",
  };
}

const SKILL_CURSOR = `# Cursor AI Workflow Skill

## When to use
Use this skill whenever you start a feature from a blank file.

## Steps
1. Write a one-paragraph spec with acceptance criteria.
2. Ask the AI to plan files before editing.
3. Generate the smallest vertical slice that runs.
4. Add tests + edge cases.
5. Review diffs and commit in small chunks.

## Prompt template
\`\`\`
You are pair-programming with me. Ask for missing context, propose a 3-step plan,
then implement one step at a time. Keep the diff minimal and explain trade-offs.
\`\`\`
`;

const SKILL_YT = `# YouTube Chapters & Hooks Skill

## Hook (first 15 seconds)
- Open with the outcome, not the intro.
- Show the finished build for 2 seconds.

## Chapter rhythm
1. Problem + demo
2. Setup
3. Build step one
4. Build step two
5. Test and ship
6. Recap + next step

## CTA
Offer the script, prompt and skill in one place — no "link in bio" maze.
`;

const SKILL_WHITEBOARD = `# Whiteboard Explainer Skill

## Frame structure
- Frame 1: one bold question
- Frame 2: the mental model (boxes + arrows)
- Frame 3: worked example
- Frame 4: common mistake
- Frame 5: 3-line recap

## Visual rules
Use max 3 colors, big labels, and reveal one arrow at a time.
`;

const PROMPT_AI_TOOLS = `Act as a senior full-stack engineer and AI workflow coach.

Goal: ship a small working feature in under 30 minutes.
Inputs: stack (default Next.js + TypeScript), feature description, constraints.

Output:
1. A 3-step implementation plan.
2. The exact files to create or edit.
3. Production-ready code with error handling.
4. A quick test checklist.

Rules: ask at most 2 clarifying questions, prefer boring reliable tools, and never invent APIs.`;

const PROMPT_UI_SPEC = `You are a product designer who writes implementation-ready UI specs.

Given a feature idea, return:
- Layout skeleton (mobile first)
- Exact color tokens and type scale
- Component states (empty, loading, error, success)
- Micro-interactions
- Accessibility notes

Tone: concise, opinionated, zero fluff.`;

const PROMPT_FACT_CHECK = `You are a careful research editor. For each claim I paste:
1. Rate confidence: verified / partly true / misleading / false.
2. Give the missing context in 2 lines.
3. Suggest a fairer headline that keeps the hook without exaggerating.
4. List one source I should double-check.

Never fabricate statistics or studies.`;

const PROMPT_WHATSAPP = `Act as a pragmatic automation engineer.

Design a safe WhatsApp workflow for personal productivity:
- Summarising important messages
- Drafting replies for my approval
- Never auto-sending without confirmation

Return a step-by-step setup, privacy notes, and what could go wrong.`;

const PROMPT_CREATOR = `You are a creator business strategist.

Audience: beginner developers in India who want to monetise their skills ethically.

Create a simple 3-tier offer ladder with:
- free resource
- low-ticket template or workshop
- premium build-along cohort
For each tier: promise, delivery, price band (INR), and one ethical marketing angle.`;

export const SEED_VIDEOS: Video[] = [
  {
    id: "vid-heyy-1",
    channel_id: "ch-heyycoder4",
    slug: "free2027-3-ai-coding-tools",
    title: "FREE2027: 3 AI Coding Tools",
    video_url: "https://www.instagram.com/reel/Cx7Free2027/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# Hook
Dosto, agar tum abhi bhi zero se code likh rahe ho… STOP! Aaj dekhenge 3 AI coding tools jo 2027 me tumhara 90% boilerplate kaam kar denge.

# Tool 1: Cursor AI
Press Cmd/Ctrl + K and describe the feature you want. Ask for a plan first, then accept changes file by file. Never accept a giant diff blindly.

# Tool 2: v0.dev
Describe a UI section and get production-grade React + Tailwind components in seconds. Prompt it with your exact colors, spacing and states.

# Tool 3: Bolt.new
Spin up a full-stack prototype in the browser, test the flow, then export or re-create the pieces you actually need.

# Workflow
\`\`\`text
Idea -> Cursor plan -> v0 UI -> Bolt prototype -> review -> ship
\`\`\`

# Recap
Tools speed up the boring parts. Your job is the spec, the review and the debugging.

# Outro
Follow @heyycoder4 for daily dev hacks — script, prompt, cheat sheet, diagram and skill sab neeche ready hain!`,
    is_published: true,
    created_at: "2026-12-22T10:00:00.000Z",
  },
  {
    id: "vid-heyy-2",
    channel_id: "ch-heyycoder4",
    slug: "hostel-skit-10-min-full-stack-app",
    title: "Hostel Skit: 10 Min Full-Stack App",
    video_url: "https://www.instagram.com/reel/Cx7Hostel10/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# Hook
Hostel ka mess menu, ek QR code aur 10 minute — yahi hai aaj ka full-stack build!

# Scene 1 — The problem
Students ko nahi pata aaj kya bane ga. Let us build a tiny "Mess Menu" app with Next.js + Supabase.

# Scene 2 — Database
Create a \`menus\` table with day, breakfast, lunch, dinner. Enable read-only RLS for the public.

# Scene 3 — UI
One page, three chunky cards, today's date highlighted. Mobile first, zero login.

# Scene 4 — Deploy
Push to GitHub, import to Vercel, add environment variables. Done — share the QR in the mess group.

# Outro
Full script aur starter SQL copy karo neeche diye buttons se.`,
    is_published: true,
    created_at: "2026-12-18T10:00:00.000Z",
  },
  {
    id: "vid-dee-insta-1",
    channel_id: "ch-deeanu-insta",
    slug: "replace-day-1-build-in-public",
    title: "RePlace Day 1: Build in Public",
    video_url: "https://www.instagram.com/reel/Cx7RePlace1/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# RePlace — Day 1
Aaj se main RePlace ko public me build karunga. Idea simple hai: ek clean workspace jahan learners videos ko actionable courses me badal sakein.

# What ships today
- Landing page with one clear promise
- Auth with email + password
- Database schema for courses, lessons and progress

# What I learned
Shipping the boring skeleton first makes every later decision easier. Don't design 12 screens before the first user can log in.

# Next
Day 2: the dashboard shell and course cards.`,
    is_published: true,
    created_at: "2026-12-21T10:00:00.000Z",
  },
  {
    id: "vid-dee-insta-2",
    channel_id: "ch-deeanu-insta",
    slug: "ai-ui-showcase-prompt-pack",
    title: "AI UI Showcase: Prompt Pack",
    video_url: "https://www.instagram.com/reel/Cx7AiUiPack/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# Hook
AI se UI banwana easy hai — par generic output se bachna ek skill hai.

# 3 rules for better AI UI
1. Give exact design tokens: colors, radius, border width, shadow.
2. Describe states, not just the happy path: empty, loading, error.
3. Ask for mobile-first markup with real copy, never lorem ipsum.

# Mini demo
We ask for a pricing section with chunky borders and hard shadows. First result: too polite. Add tokens + constraints: "2.5px solid #111 border, 4px 4px 0 #111 shadow, accent #FFE14D". Instant personality.

# Outro
Prompt pack aur UI moodboard neeche ready hai — copy karo, apna brand color daalo, ship karo.`,
    is_published: true,
    created_at: "2026-12-15T10:00:00.000Z",
  },
  {
    id: "vid-cwd-1",
    channel_id: "ch-codewithdee",
    slug: "asli-sach-everyday-myths",
    title: "Asli Sach: 5 Everyday Myths",
    video_url: "https://www.instagram.com/reel/Cx7AsliSach1/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# Asli Sach — Episode 1
Roz sunte hain: "phone ko 100% tak charge mat karo", "5 second rule", "cold water se gala kharab". Kitna sach hai?

# Myth 1: 5-second rule
Bacteria transfer almost instantly hota hai. Floor snacks ka rule 0 second hai.

# Myth 2: Phone overnight charging
Modern phones me charge protection hoti hai. 100% tak charge karna device ko kill nahi karta.

# Myth 3: Cold water
Body pehle hi water ko core temperature tak garam kar leti hai. Comfort ke hisaab se piyo.

# Closing
Har claim ke saath source check karo. Fact-check prompt neeche diya hai — apne agle video par use karo.`,
    is_published: true,
    created_at: "2026-12-20T10:00:00.000Z",
  },
  {
    id: "vid-cwd-2",
    channel_id: "ch-codewithdee",
    slug: "how-creators-actually-earn",
    title: "Business Explainer: How Creators Actually Earn",
    video_url: "https://www.instagram.com/reel/Cx7CreatorBiz/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# Where the money actually comes from
Views monetise at very different rates, and most Indian creators earn far more from offers than from platform payouts.

# The honest ladder
1. Free resource that solves one small problem
2. Low-ticket template / workshop
3. Premium build-along cohort

# The math to check
Revenue = traffic × conversion × price. Before chasing more followers, improve conversion or price.

# CTA
Creator business prompt neeche hai — apna first offer draft karo.`,
    is_published: true,
    created_at: "2026-12-12T10:00:00.000Z",
  },
  {
    id: "vid-unable-1",
    channel_id: "ch-unable-tech",
    slug: "whatsapp-ai-trick-2027",
    title: "WhatsApp AI Trick (2027)",
    video_url: "https://www.instagram.com/reel/Cx7WaAiTrick/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# Hook
WhatsApp ke 200 unread messages? Aaj ka 20-second workflow inhe 2-minute summary me badal dega.

# Step 1 — Export
Use WhatsApp's chat export (without media) for the group you want summarised.

# Step 2 — Summarise
Paste the text into your AI assistant with clear instructions: decisions, action items, names, deadlines. Never auto-reply without reading.

# Step 3 — Draft replies only
Ask for draft responses you can edit. You stay in control.

# Safety first
Don't upload personal chats to random tools. Review privacy settings and keep a human approval step.

# Outro
Prompt neeche copy kar sakte ho.`,
    is_published: true,
    created_at: "2026-12-23T10:00:00.000Z",
  },
  {
    id: "vid-unable-2",
    channel_id: "ch-unable-tech",
    slug: "three-dev-tools-in-20-seconds",
    title: "3 Dev Tools in 20 Seconds",
    video_url: "https://www.instagram.com/reel/Cx7DevTools20/",
    embed_type: "instagram",
    thumbnail_url: null,
    blog_script: `# 20 seconds, 3 tools
1. Biome — format and lint JS/TS projects in one fast command.
2. Drizzle Studio — inspect your SQL database without writing queries.
3. Excalidraw — whiteboard architecture before you write code.

# Why these three
Fast feedback loop + visible data + clear sketches = fewer silly bugs.

# Links
All three are free to try. Direct links + a short cheat sheet attached below.`,
    is_published: true,
    created_at: "2026-12-16T10:00:00.000Z",
  },
  {
    id: "vid-dee-yt-1",
    channel_id: "ch-deeanu-yt",
    slug: "full-stack-ai-app-mern-build",
    title: "Full-Stack AI App with MERN (+ AI Features)",
    video_url: "https://www.youtube.com/watch?v=Oe421EPjeBE",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Full-Stack AI App — Build Along
Aaj hum ek full-stack AI app ka backend + API layer bana rahe hain, step by step.

## 0:00 What we are building
One app: user submits a small task, AI returns a structured plan, data persists in MongoDB.

## 1:40 Project setup
\`\`\`bash
mkdir ai-build && cd ai-build
npm init -y
npm install express cors dotenv
\`\`\`

## 5:20 Express API
Create routes for \`POST /api/plan\` and \`GET /api/items\`. Validate input. Never put secret keys in the frontend.

## 14:00 Database layer
Model the output as a structured document: title, steps, createdAt.

## 22:30 Frontend handshake
Test the endpoint with fetch and handle loading + error states properly.

## 31:00 Recap
- Keep the backend boring
- Validate everything
- Ship the vertical slice first

## Resources
Complete roadmap, prompt and chapter skill neeche attached hain.`,
    is_published: true,
    created_at: "2026-12-19T10:00:00.000Z",
  },
  {
    id: "vid-dee-yt-2",
    channel_id: "ch-deeanu-yt",
    slug: "replace-day-2-react-frontend",
    title: "RePlace Day 2: React Frontend & UI States",
    video_url: "https://www.youtube.com/watch?v=bMknfKXIFA8",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# RePlace Day 2 — Frontend
Day 1 me skeleton ready tha. Aaj React frontend + loading/error/empty states cover karenge.

## What gets built
- Dashboard shell
- Course cards with progress
- Empty state that actually helps a new user

## The important bits
1. Derive UI from data — avoid twelve booleans.
2. Every async screen needs four states: loading, error, empty, success.
3. Test on a 360px viewport first.

## Homework
Sketch your dashboard on paper, label every state, then code.`,
    is_published: true,
    created_at: "2026-12-11T10:00:00.000Z",
  },
  {
    id: "vid-kanurol-1",
    channel_id: "ch-kanurol",
    slug: "neural-networks-visually-whiteboard",
    title: "Neural Networks Visually Explained (Whiteboard)",
    video_url: "https://www.youtube.com/watch?v=aircAruvnKk",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Whiteboard: How Neural Networks See
Forget formulas for 10 minutes. We build the picture first: input pixels, weighted edges, hidden layers, output scores.

## The big idea
Each layer learns a slightly more useful representation than the previous one.

## A tiny example
28x28 image -> 784 inputs -> hidden layers -> 10 class scores. Training nudges weights to reduce error.

## Where people get stuck
They try to understand every weight at once. Instead watch only one neuron: what pattern makes it light up?

## Recap
\`\`\`text
Pixels -> edges -> parts -> digits -> prediction
\`\`\`

Full visual notes + whiteboard skill attached below.`,
    is_published: true,
    created_at: "2026-12-21T10:00:00.000Z",
  },
  {
    id: "vid-kanurol-2",
    channel_id: "ch-kanurol",
    slug: "creator-automation-flowchart",
    title: "Creator Automation Flowchart (Whiteboard Build)",
    video_url: "https://www.youtube.com/watch?v=IHZwWFHWa-w",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Creator Automation, Drawn on a Whiteboard
Idea in -> script -> record -> edit -> publish -> repurpose. We draw the flow and mark exactly where automation helps and where humans must stay.

## Draw it first
Boxes: Capture, Draft, Record, Package, Publish, Measure.

## Automate carefully
- Capture and reminders: automate freely
- Drafting: AI assists, human edits
- Publishing: human approves

## Attach the skill
Download the whiteboard skill below and draw your own workflow this week.`,
    is_published: true,
    created_at: "2026-12-14T10:00:00.000Z",
  },
  {
    id: "vid-whatif-1",
    channel_id: "ch-whatiftoonic",
    slug: "har-shabd-100-episode-1",
    title: "Har Shabd ₹100 — Episode 1",
    video_url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Har Shabd ₹100 — Episode 1
Ek 3D kahani: ek chhota shehar, ek ajeeb rule — har bole hue shabd ka daam ₹100. Kya hamara hero chup rehkar jeet payega?

## Story beats
- Scene 1: The rule is announced at the town gate.
- Scene 2: The shopkeeper overcharges a customer with extra words.
- Scene 3: Our hero writes instead of speaking — and turns the rule against itself.

## Lesson for creators
Every story is a constraint plus an obstacle. The tighter the constraint, the more fun the solution.

## Next episode
Mom's Secret Training — the training montage begins.`,
    is_published: true,
    created_at: "2026-12-20T10:00:00.000Z",
  },
  {
    id: "vid-whatif-2",
    channel_id: "ch-whatiftoonic",
    slug: "moms-secret-training-episode-2",
    title: "Mom's Secret Training — Episode 2",
    video_url: "https://www.youtube.com/watch?v=WhWc3b3KhnY",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Mom's Secret Training — Episode 2
Episode 1 ke baad hero sochta hai wo ready hai. Lekin Mom ke paas ek secret training plan hai.

## Story beats
- Scene 1: 5 AM wake-up, chai aur a set of strange tasks.
- Scene 2: Hero fails at each task in funny ways.
- Scene 3: Twist — training wasn't about winning the contest, it was about thinking clearly under pressure.

## Storytelling skill
Each scene needs one want, one obstacle, one change. Write it in a single sentence before animating.

Full 3D storyboard checklist attached below.`,
    is_published: true,
    created_at: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "vid-yugutu-1",
    channel_id: "ch-yugutu",
    slug: "indian-safety-dilemma-episode-1",
    title: "Safety Dilemma: The Late-Night Auto Ride",
    video_url: "https://www.youtube.com/watch?v=eRsGyueVLvQ",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Safety Dilemma — The Late-Night Auto Ride
Raat ke 11:30 baje, tumhe ghar jana hai. Sawari share karni hai ya nahi? Ye kahani ek aam dilemma ko claymation thriller me badalti hai.

## The dilemma
Option A: share the ride with a stranger and save money.
Option B: wait longer for a trusted ride.

## What the story teaches
- Share your live location before starting
- Verify vehicle number and driver name
- Trust the uncomfortable feeling enough to step out

## Discussion
Comment me batao — tumne kya kiya hota? Next episode me ek aur dilemma.`,
    is_published: true,
    created_at: "2026-12-22T10:00:00.000Z",
  },
  {
    id: "vid-yugutu-2",
    channel_id: "ch-yugutu",
    slug: "safety-quiz-game-in-python",
    title: "Build a Safety Quiz Game in Python",
    video_url: "https://www.youtube.com/watch?v=rfscVS0vtbw",
    embed_type: "youtube",
    thumbnail_url: null,
    blog_script: `# Python Safety Quiz Game
Claymation characters ko quiz me daalne se pehle hum Python me quiz engine banate hain — simple, playable aur extendable.

## Core loop
\`\`\`python
score = 0
for question in questions:
    answer = input(question["prompt"] + " ")
    if answer.strip().lower() == question["answer"]:
        score += 1
print("Score:", score)
\`\`\`

## Make it better
- Store questions in a list of dictionaries
- Shuffle questions with the random module
- Add explanations after each answer
- Turn each explanation into a 15-second claymation scene

## Ship it
Run locally, push to GitHub, and share your quiz!`,
    is_published: true,
    created_at: "2026-12-13T10:00:00.000Z",
  },
];

export const SEED_RESOURCES: Resource[] = [
  // HeyyCoder4 — FREE2027 all 5 resource types
  res("vid-heyy-1", 0, "link", "Starter Repo & Tools", {
    url: "https://github.com/topics/ai-coding-tools",
    click_count: 184,
  }),
  res("vid-heyy-1", 1, "pdf", "AI Tools Cheat Sheet", {
    url: "/mock-files/ai-tools-cheatsheet.pdf",
    file_name: "ai-tools-cheatsheet.pdf",
    click_count: 126,
  }),
  res("vid-heyy-1", 2, "prompt", "AI Coding Workflow Prompt", {
    content: PROMPT_AI_TOOLS,
    click_count: 211,
  }),
  res("vid-heyy-1", 3, "image", "Tool Workflow Diagram", {
    url: "/mock-files/workflow-diagram.svg",
    file_name: "workflow-diagram.svg",
    click_count: 64,
  }),
  res("vid-heyy-1", 4, "skill", "Cursor AI Workflow Skill", {
    url: "/mock-files/cursor-workflow.skill.md",
    content: SKILL_CURSOR,
    file_name: "cursor-workflow.skill.md",
    click_count: 97,
  }),
  // HeyyCoder4 — Hostel Skit
  res("vid-heyy-2", 0, "link", "Supabase Starter SQL", {
    url: "https://supabase.com/docs/guides/database/postgres/row-level-security",
    click_count: 58,
  }),
  res("vid-heyy-2", 1, "prompt", "Build-it-in-10-Minutes Prompt", {
    content: `You are a full-stack mentor. Help me build a one-page mess menu app with Next.js + Supabase in 10 minutes. Give me the SQL, RLS policy and a single responsive page. Keep it copy-paste ready.`,
    click_count: 73,
  }),
  res("vid-heyy-2", 2, "skill", "10-Minute Build Skill", {
    content: `# 10-Minute Build Skill\n\n1. One user, one problem, one screen.\n2. Create the table before designing the UI.\n3. Write the read query, then the page.\n4. Test at 360px.\n5. Deploy and share.`,
    file_name: "ten-minute-build.skill.md",
    click_count: 31,
  }),
  // DeeAanu Insta
  res("vid-dee-insta-1", 0, "link", "RePlace Build Log (Notion)", {
    url: "https://www.notion.so/templates",
    click_count: 47,
  }),
  res("vid-dee-insta-1", 1, "skill", "Build-in-Public Daily Log Skill", {
    content: `# Build-in-Public Log Skill\n\nEach day write: shipped, learned, next. Keep it under 120 words and include one screenshot.`,
    file_name: "build-in-public.skill.md",
    click_count: 22,
  }),
  res("vid-dee-insta-2", 0, "prompt", "UI Spec Generator Prompt", {
    content: PROMPT_UI_SPEC,
    click_count: 88,
  }),
  res("vid-dee-insta-2", 1, "image", "RePlace UI Moodboard", {
    url: "/mock-files/ui-moodboard.svg",
    file_name: "ui-moodboard.svg",
    click_count: 19,
  }),
  // Codewithdee
  res("vid-cwd-1", 0, "prompt", "Fact-Check Editor Prompt", {
    content: PROMPT_FACT_CHECK,
    click_count: 66,
  }),
  res("vid-cwd-1", 1, "pdf", "Source Check Checklist", {
    url: "/mock-files/creator-launch-checklist.pdf",
    file_name: "source-check-checklist.pdf",
    click_count: 28,
  }),
  res("vid-cwd-2", 0, "prompt", "Creator Offer Ladder Prompt", {
    content: PROMPT_CREATOR,
    click_count: 54,
  }),
  res("vid-cwd-2", 1, "link", "Pricing Calculator Sheet", {
    url: "https://docs.google.com/spreadsheets",
    click_count: 33,
  }),
  // Unable_tech
  res("vid-unable-1", 0, "prompt", "WhatsApp Summary Prompt", {
    content: PROMPT_WHATSAPP,
    click_count: 142,
  }),
  res("vid-unable-1", 1, "skill", "Message Triage Skill", {
    content: `# Message Triage Skill\n\nOutput format: Decisions | Action items (owner + deadline) | Questions to ask. Never auto-reply.`,
    file_name: "message-triage.skill.md",
    click_count: 41,
  }),
  res("vid-unable-1", 2, "link", "Privacy Checklist", {
    url: "https://www.privacytools.io/",
    click_count: 25,
  }),
  res("vid-unable-2", 0, "link", "Biome — Docs", { url: "https://biomejs.dev/", click_count: 35 }),
  res("vid-unable-2", 1, "link", "Excalidraw", { url: "https://excalidraw.com/", click_count: 29 }),
  res("vid-unable-2", 2, "pdf", "Dev Tools Cheat Sheet", {
    url: "/mock-files/ai-tools-cheatsheet.pdf",
    file_name: "dev-tools-cheatsheet.pdf",
    click_count: 21,
  }),
  // DeeAanu YouTube
  res("vid-dee-yt-1", 0, "link", "Starter Repo & Express Docs", {
    url: "https://expressjs.com/en/starter/installing.html",
    click_count: 112,
  }),
  res("vid-dee-yt-1", 1, "prompt", "Full-Stack Feature Prompt", {
    content: PROMPT_AI_TOOLS,
    click_count: 95,
  }),
  res("vid-dee-yt-1", 2, "pdf", "Full-Stack Roadmap", {
    url: "/mock-files/creator-launch-checklist.pdf",
    file_name: "full-stack-roadmap.pdf",
    click_count: 77,
  }),
  res("vid-dee-yt-1", 3, "skill", "MERN Vertical Slice Skill", {
    content: `# MERN Vertical Slice Skill\n\nBuild route -> schema -> API -> UI -> test for one feature before touching the next.`,
    file_name: "mern-vertical-slice.skill.md",
    click_count: 49,
  }),
  res("vid-dee-yt-2", 0, "link", "React Docs — Learn", {
    url: "https://react.dev/learn",
    click_count: 71,
  }),
  res("vid-dee-yt-2", 1, "skill", "YouTube Chapters & Hooks Skill", {
    url: "/mock-files/youtube-chapters.skill.md",
    content: SKILL_YT,
    file_name: "youtube-chapters.skill.md",
    click_count: 38,
  }),
  // Kanurol
  res("vid-kanurol-1", 0, "skill", "Whiteboard Explainer Skill", {
    url: "/mock-files/whiteboard-framework.skill.md",
    content: SKILL_WHITEBOARD,
    file_name: "whiteboard-explainer.skill.md",
    click_count: 64,
  }),
  res("vid-kanurol-1", 1, "link", "Interactive Visual Notes", {
    url: "https://www.3blue1brown.com/topics/neural-networks",
    click_count: 87,
  }),
  res("vid-kanurol-2", 0, "image", "Creator Automation Flowchart", {
    url: "/mock-files/workflow-diagram.svg",
    file_name: "creator-automation-flowchart.svg",
    click_count: 44,
  }),
  res("vid-kanurol-2", 1, "skill", "Automation Audit Skill", {
    content: `# Automation Audit Skill\n\nFor each workflow step tag: Automate / Assist / Human-only. If a mistake is expensive, keep a human approval gate.`,
    file_name: "automation-audit.skill.md",
    click_count: 26,
  }),
  // WhatIf Toonic
  res("vid-whatif-1", 0, "prompt", "3D Story Constraint Prompt", {
    content: `You are a 3D animated short film writer. Give me a 3-scene story built around one absurd rule. Each scene: want, obstacle, change. End with a funny twist. Language: Hinglish.`,
    click_count: 52,
  }),
  res("vid-whatif-1", 1, "skill", "Storyboard Beat Skill", {
    content: `# Storyboard Beat Skill\n\nScene card: [Want] [Obstacle] [Change] [Visual gag] [Duration seconds]. Keep each short under 45 seconds.`,
    file_name: "storyboard-beat.skill.md",
    click_count: 27,
  }),
  res("vid-whatif-2", 0, "pdf", "3D Storyboard Checklist", {
    url: "/mock-files/creator-launch-checklist.pdf",
    file_name: "3d-storyboard-checklist.pdf",
    click_count: 18,
  }),
  res("vid-whatif-2", 1, "prompt", "Mom's Secret Training Story Prompt", {
    content: `Write a funny 3-scene Hinglish story titled "Mom's Secret Training". Scene 3 must have a warm twist. Keep dialogue under 20 words per scene.`,
    click_count: 34,
  }),
  // Yugutu
  res("vid-yugutu-1", 0, "prompt", "Dilemma Thriller Prompt", {
    content: `Write a 45-second claymation-style safety dilemma story set in India. Present two choices, escalate tension, end with one practical safety tip. No gore, no fear-mongering.`,
    click_count: 39,
  }),
  res("vid-yugutu-1", 1, "link", "Safety Checklist (Government Portal)", {
    url: "https://www.india.gov.in/",
    click_count: 24,
  }),
  res("vid-yugutu-2", 0, "skill", "Python Quiz Game Skill", {
    content: `# Python Quiz Game Skill\n\n1. questions = list of dicts (prompt, answer, explanation)\n2. Loop, normalise user input, track score\n3. Shuffle with random.shuffle\n4. Print explanation after each answer`,
    file_name: "python-quiz-game.skill.md",
    click_count: 17,
  }),
  res("vid-yugutu-2", 1, "link", "Python for Beginners (freeCodeCamp)", {
    url: "https://www.youtube.com/watch?v=rfscVS0vtbw",
    click_count: 31,
  }),
];
