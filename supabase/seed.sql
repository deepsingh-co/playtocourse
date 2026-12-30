-- ============================================================================
-- Play To Code — seed data
-- 8 channels · 16 demo videos · 40 resources
-- Run AFTER supabase/schema.sql. Idempotent: conflicts are skipped.
-- NOTE: Instagram demo links are placeholders — replace them from the admin panel.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Channels (4 Instagram + 4 YouTube)
-- ----------------------------------------------------------------------------
insert into public.channels (slug, platform, name, handle, profile_url, avatar_url, bio, badge, accent_color, step1_label, step2_label, display_order, created_at) values
  ('heyycoder4', 'insta', 'HeyyCoder4', '@heyycoder4', 'https://instagram.com/heyycoder4', '/avatars/heyycoder4.svg', 'Hinglish AI & coding Reels, FREE2027 series, 2.5D UI explainers & dev workflows.', 'NEW!', '#B8F836', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 1, '2026-12-01T09:00:00.000Z'::timestamptz),
  ('deeanu', 'insta', 'DeeAanu', '@DeeAanu', 'https://instagram.com/deeanu', '/avatars/deeanu-insta.svg', 'Build-in-public full-stack web dev, AI UI showcases & RePlace launch logs.', 'ACTIVE', '#FF5C77', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 2, '2026-12-01T09:05:00.000Z'::timestamptz),
  ('codewithdee', 'insta', 'Codewithdee', '@codewithde_e', 'https://instagram.com/codewithde_e', '/avatars/codewithdee.svg', 'Asli Sach everyday myth-busters, fact-checks & business/consumer explainers.', 'POPULAR', '#4BE3FF', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 3, '2026-12-01T09:10:00.000Z'::timestamptz),
  ('unable-tech', 'insta', 'Unable_tech', '@unable_tech', 'https://instagram.com/unable_tech', '/avatars/unable-tech.svg', 'Fast 20–25s developer tools, AI feature demos & 9-scene Neo-Brutalist tech Reels.', '100% WORKING', '#FFE14D', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 4, '2026-12-01T09:15:00.000Z'::timestamptz),
  ('deeanu-youtube', 'youtube', 'DeeAanu', '@DeeAanu', 'https://youtube.com/@DeeAanu', '/avatars/deeanu-yt.svg', 'Long-form MERN/AI build-in-public breakdowns & full-stack project tutorials.', 'ACTIVE', '#4BE3FF', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 5, '2026-12-01T09:20:00.000Z'::timestamptz),
  ('kanurol', 'youtube', 'Kanurol', '@Kanurol', 'https://youtube.com/@Kanurol', '/avatars/kanurol.svg', 'Interactive whiteboard AI tutorials, visual flowcharts & creator automation workflows.', 'POPULAR', '#B8F836', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 6, '2026-12-01T09:25:00.000Z'::timestamptz),
  ('whatiftoonic', 'youtube', 'WhatIf Toonic', '@WhatIfToonic', 'https://youtube.com/@WhatIfToonic', '/avatars/whatiftoonic.svg', 'Serialized 3D Hindi/Hinglish cartoon storytelling ("Har Shabd ₹100", "Mom''s Secret Training").', 'NEW!', '#C8A8FF', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 7, '2026-12-01T09:30:00.000Z'::timestamptz),
  ('yugutu', 'youtube', 'Yugutu', '@Yugutu', 'https://youtube.com/@Yugutu', '/avatars/yugutu.svg', 'Indian safety dilemma thrillers, gamified 3D claymation Shorts & suspense stories.', '100% WORKING', '#FF5C77', 'STEP 1: SCRIPT', 'STEP 2: SKILL', 8, '2026-12-01T09:35:00.000Z'::timestamptz)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- Videos
-- ----------------------------------------------------------------------------
insert into public.videos (channel_id, slug, title, video_url, embed_type, thumbnail_url, blog_script, is_published, created_at)
select c.id, x.slug, x.title, x.video_url, x.embed_type, null, x.blog_script, true, x.created_at
from (values
  ('heyycoder4', 'free2027-3-ai-coding-tools', 'FREE2027: 3 AI Coding Tools', 'https://www.instagram.com/reel/Cx7Free2027/', 'instagram', $ptc$# Hook
Dosto, agar tum abhi bhi zero se code likh rahe ho… STOP! Aaj dekhenge 3 AI coding tools jo 2027 me tumhara 90% boilerplate kaam kar denge.

# Tool 1: Cursor AI
Press Cmd/Ctrl + K and describe the feature you want. Ask for a plan first, then accept changes file by file. Never accept a giant diff blindly.

# Tool 2: v0.dev
Describe a UI section and get production-grade React + Tailwind components in seconds. Prompt it with your exact colors, spacing and states.

# Tool 3: Bolt.new
Spin up a full-stack prototype in the browser, test the flow, then export or re-create the pieces you actually need.

# Workflow
```text
Idea -> Cursor plan -> v0 UI -> Bolt prototype -> review -> ship
```

# Recap
Tools speed up the boring parts. Your job is the spec, the review and the debugging.

# Outro
Follow @heyycoder4 for daily dev hacks — script, prompt, cheat sheet, diagram and skill sab neeche ready hain!$ptc$, '2026-12-22T10:00:00.000Z'::timestamptz),
  ('heyycoder4', 'hostel-skit-10-min-full-stack-app', 'Hostel Skit: 10 Min Full-Stack App', 'https://www.instagram.com/reel/Cx7Hostel10/', 'instagram', $ptc$# Hook
Hostel ka mess menu, ek QR code aur 10 minute — yahi hai aaj ka full-stack build!

# Scene 1 — The problem
Students ko nahi pata aaj kya bane ga. Let us build a tiny "Mess Menu" app with Next.js + Supabase.

# Scene 2 — Database
Create a `menus` table with day, breakfast, lunch, dinner. Enable read-only RLS for the public.

# Scene 3 — UI
One page, three chunky cards, today's date highlighted. Mobile first, zero login.

# Scene 4 — Deploy
Push to GitHub, import to Vercel, add environment variables. Done — share the QR in the mess group.

# Outro
Full script aur starter SQL copy karo neeche diye buttons se.$ptc$, '2026-12-18T10:00:00.000Z'::timestamptz),
  ('deeanu', 'replace-day-1-build-in-public', 'RePlace Day 1: Build in Public', 'https://www.instagram.com/reel/Cx7RePlace1/', 'instagram', $ptc$# RePlace — Day 1
Aaj se main RePlace ko public me build karunga. Idea simple hai: ek clean workspace jahan learners videos ko actionable courses me badal sakein.

# What ships today
- Landing page with one clear promise
- Auth with email + password
- Database schema for courses, lessons and progress

# What I learned
Shipping the boring skeleton first makes every later decision easier. Don't design 12 screens before the first user can log in.

# Next
Day 2: the dashboard shell and course cards.$ptc$, '2026-12-21T10:00:00.000Z'::timestamptz),
  ('deeanu', 'ai-ui-showcase-prompt-pack', 'AI UI Showcase: Prompt Pack', 'https://www.instagram.com/reel/Cx7AiUiPack/', 'instagram', $ptc$# Hook
AI se UI banwana easy hai — par generic output se bachna ek skill hai.

# 3 rules for better AI UI
1. Give exact design tokens: colors, radius, border width, shadow.
2. Describe states, not just the happy path: empty, loading, error.
3. Ask for mobile-first markup with real copy, never lorem ipsum.

# Mini demo
We ask for a pricing section with chunky borders and hard shadows. First result: too polite. Add tokens + constraints: "2.5px solid #111 border, 4px 4px 0 #111 shadow, accent #FFE14D". Instant personality.

# Outro
Prompt pack aur UI moodboard neeche ready hai — copy karo, apna brand color daalo, ship karo.$ptc$, '2026-12-15T10:00:00.000Z'::timestamptz),
  ('codewithdee', 'asli-sach-everyday-myths', 'Asli Sach: 5 Everyday Myths', 'https://www.instagram.com/reel/Cx7AsliSach1/', 'instagram', $ptc$# Asli Sach — Episode 1
Roz sunte hain: "phone ko 100% tak charge mat karo", "5 second rule", "cold water se gala kharab". Kitna sach hai?

# Myth 1: 5-second rule
Bacteria transfer almost instantly hota hai. Floor snacks ka rule 0 second hai.

# Myth 2: Phone overnight charging
Modern phones me charge protection hoti hai. 100% tak charge karna device ko kill nahi karta.

# Myth 3: Cold water
Body pehle hi water ko core temperature tak garam kar leti hai. Comfort ke hisaab se piyo.

# Closing
Har claim ke saath source check karo. Fact-check prompt neeche diya hai — apne agle video par use karo.$ptc$, '2026-12-20T10:00:00.000Z'::timestamptz),
  ('codewithdee', 'how-creators-actually-earn', 'Business Explainer: How Creators Actually Earn', 'https://www.instagram.com/reel/Cx7CreatorBiz/', 'instagram', $ptc$# Where the money actually comes from
Views monetise at very different rates, and most Indian creators earn far more from offers than from platform payouts.

# The honest ladder
1. Free resource that solves one small problem
2. Low-ticket template / workshop
3. Premium build-along cohort

# The math to check
Revenue = traffic × conversion × price. Before chasing more followers, improve conversion or price.

# CTA
Creator business prompt neeche hai — apna first offer draft karo.$ptc$, '2026-12-12T10:00:00.000Z'::timestamptz),
  ('unable-tech', 'whatsapp-ai-trick-2027', 'WhatsApp AI Trick (2027)', 'https://www.instagram.com/reel/Cx7WaAiTrick/', 'instagram', $ptc$# Hook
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
Prompt neeche copy kar sakte ho.$ptc$, '2026-12-23T10:00:00.000Z'::timestamptz),
  ('unable-tech', 'three-dev-tools-in-20-seconds', '3 Dev Tools in 20 Seconds', 'https://www.instagram.com/reel/Cx7DevTools20/', 'instagram', $ptc$# 20 seconds, 3 tools
1. Biome — format and lint JS/TS projects in one fast command.
2. Drizzle Studio — inspect your SQL database without writing queries.
3. Excalidraw — whiteboard architecture before you write code.

# Why these three
Fast feedback loop + visible data + clear sketches = fewer silly bugs.

# Links
All three are free to try. Direct links + a short cheat sheet attached below.$ptc$, '2026-12-16T10:00:00.000Z'::timestamptz),
  ('deeanu-youtube', 'full-stack-ai-app-mern-build', 'Full-Stack AI App with MERN (+ AI Features)', 'https://www.youtube.com/watch?v=Oe421EPjeBE', 'youtube', $ptc$# Full-Stack AI App — Build Along
Aaj hum ek full-stack AI app ka backend + API layer bana rahe hain, step by step.

## 0:00 What we are building
One app: user submits a small task, AI returns a structured plan, data persists in MongoDB.

## 1:40 Project setup
```bash
mkdir ai-build && cd ai-build
npm init -y
npm install express cors dotenv
```

## 5:20 Express API
Create routes for `POST /api/plan` and `GET /api/items`. Validate input. Never put secret keys in the frontend.

## 14:00 Database layer
Model the output as a structured document: title, steps, createdAt.

## 22:30 Frontend handshake
Test the endpoint with fetch and handle loading + error states properly.

## 31:00 Recap
- Keep the backend boring
- Validate everything
- Ship the vertical slice first

## Resources
Complete roadmap, prompt and chapter skill neeche attached hain.$ptc$, '2026-12-19T10:00:00.000Z'::timestamptz),
  ('deeanu-youtube', 'replace-day-2-react-frontend', 'RePlace Day 2: React Frontend & UI States', 'https://www.youtube.com/watch?v=bMknfKXIFA8', 'youtube', $ptc$# RePlace Day 2 — Frontend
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
Sketch your dashboard on paper, label every state, then code.$ptc$, '2026-12-11T10:00:00.000Z'::timestamptz),
  ('kanurol', 'neural-networks-visually-whiteboard', 'Neural Networks Visually Explained (Whiteboard)', 'https://www.youtube.com/watch?v=aircAruvnKk', 'youtube', $ptc$# Whiteboard: How Neural Networks See
Forget formulas for 10 minutes. We build the picture first: input pixels, weighted edges, hidden layers, output scores.

## The big idea
Each layer learns a slightly more useful representation than the previous one.

## A tiny example
28x28 image -> 784 inputs -> hidden layers -> 10 class scores. Training nudges weights to reduce error.

## Where people get stuck
They try to understand every weight at once. Instead watch only one neuron: what pattern makes it light up?

## Recap
```text
Pixels -> edges -> parts -> digits -> prediction
```

Full visual notes + whiteboard skill attached below.$ptc$, '2026-12-21T10:00:00.000Z'::timestamptz),
  ('kanurol', 'creator-automation-flowchart', 'Creator Automation Flowchart (Whiteboard Build)', 'https://www.youtube.com/watch?v=IHZwWFHWa-w', 'youtube', $ptc$# Creator Automation, Drawn on a Whiteboard
Idea in -> script -> record -> edit -> publish -> repurpose. We draw the flow and mark exactly where automation helps and where humans must stay.

## Draw it first
Boxes: Capture, Draft, Record, Package, Publish, Measure.

## Automate carefully
- Capture and reminders: automate freely
- Drafting: AI assists, human edits
- Publishing: human approves

## Attach the skill
Download the whiteboard skill below and draw your own workflow this week.$ptc$, '2026-12-14T10:00:00.000Z'::timestamptz),
  ('whatiftoonic', 'har-shabd-100-episode-1', 'Har Shabd ₹100 — Episode 1', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'youtube', $ptc$# Har Shabd ₹100 — Episode 1
Ek 3D kahani: ek chhota shehar, ek ajeeb rule — har bole hue shabd ka daam ₹100. Kya hamara hero chup rehkar jeet payega?

## Story beats
- Scene 1: The rule is announced at the town gate.
- Scene 2: The shopkeeper overcharges a customer with extra words.
- Scene 3: Our hero writes instead of speaking — and turns the rule against itself.

## Lesson for creators
Every story is a constraint plus an obstacle. The tighter the constraint, the more fun the solution.

## Next episode
Mom's Secret Training — the training montage begins.$ptc$, '2026-12-20T10:00:00.000Z'::timestamptz),
  ('whatiftoonic', 'moms-secret-training-episode-2', 'Mom''s Secret Training — Episode 2', 'https://www.youtube.com/watch?v=WhWc3b3KhnY', 'youtube', $ptc$# Mom's Secret Training — Episode 2
Episode 1 ke baad hero sochta hai wo ready hai. Lekin Mom ke paas ek secret training plan hai.

## Story beats
- Scene 1: 5 AM wake-up, chai aur a set of strange tasks.
- Scene 2: Hero fails at each task in funny ways.
- Scene 3: Twist — training wasn't about winning the contest, it was about thinking clearly under pressure.

## Storytelling skill
Each scene needs one want, one obstacle, one change. Write it in a single sentence before animating.

Full 3D storyboard checklist attached below.$ptc$, '2026-12-10T10:00:00.000Z'::timestamptz),
  ('yugutu', 'indian-safety-dilemma-episode-1', 'Safety Dilemma: The Late-Night Auto Ride', 'https://www.youtube.com/watch?v=eRsGyueVLvQ', 'youtube', $ptc$# Safety Dilemma — The Late-Night Auto Ride
Raat ke 11:30 baje, tumhe ghar jana hai. Sawari share karni hai ya nahi? Ye kahani ek aam dilemma ko claymation thriller me badalti hai.

## The dilemma
Option A: share the ride with a stranger and save money.
Option B: wait longer for a trusted ride.

## What the story teaches
- Share your live location before starting
- Verify vehicle number and driver name
- Trust the uncomfortable feeling enough to step out

## Discussion
Comment me batao — tumne kya kiya hota? Next episode me ek aur dilemma.$ptc$, '2026-12-22T10:00:00.000Z'::timestamptz),
  ('yugutu', 'safety-quiz-game-in-python', 'Build a Safety Quiz Game in Python', 'https://www.youtube.com/watch?v=rfscVS0vtbw', 'youtube', $ptc$# Python Safety Quiz Game
Claymation characters ko quiz me daalne se pehle hum Python me quiz engine banate hain — simple, playable aur extendable.

## Core loop
```python
score = 0
for question in questions:
    answer = input(question["prompt"] + " ")
    if answer.strip().lower() == question["answer"]:
        score += 1
print("Score:", score)
```

## Make it better
- Store questions in a list of dictionaries
- Shuffle questions with the random module
- Add explanations after each answer
- Turn each explanation into a 15-second claymation scene

## Ship it
Run locally, push to GitHub, and share your quiz!$ptc$, '2026-12-13T10:00:00.000Z'::timestamptz)
) as x(channel_slug, slug, title, video_url, embed_type, blog_script, created_at)
join public.channels c on c.slug = x.channel_slug
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- Resources (only attached types are seeded per video)
-- ----------------------------------------------------------------------------
insert into public.resources (video_id, type, label, url, content, file_name, click_count, display_order, created_at)
select v.id, x.type, x.label, x.url, x.content, x.file_name, x.click_count, x.display_order, '2026-12-20T09:00:00Z'::timestamptz
from (values
  ('free2027-3-ai-coding-tools', 'link', 'Starter Repo & Tools', 'https://github.com/topics/ai-coding-tools', null::text, null::text, 184::int, 0::int),
  ('free2027-3-ai-coding-tools', 'pdf', 'AI Tools Cheat Sheet', '/mock-files/ai-tools-cheatsheet.pdf', null::text, 'ai-tools-cheatsheet.pdf', 126::int, 1::int),
  ('free2027-3-ai-coding-tools', 'prompt', 'AI Coding Workflow Prompt', null::text, $ptc$Act as a senior full-stack engineer and AI workflow coach.

Goal: ship a small working feature in under 30 minutes.
Inputs: stack (default Next.js + TypeScript), feature description, constraints.

Output:
1. A 3-step implementation plan.
2. The exact files to create or edit.
3. Production-ready code with error handling.
4. A quick test checklist.

Rules: ask at most 2 clarifying questions, prefer boring reliable tools, and never invent APIs.$ptc$, null::text, 211::int, 2::int),
  ('free2027-3-ai-coding-tools', 'image', 'Tool Workflow Diagram', '/mock-files/workflow-diagram.svg', null::text, 'workflow-diagram.svg', 64::int, 3::int),
  ('free2027-3-ai-coding-tools', 'skill', 'Cursor AI Workflow Skill', '/mock-files/cursor-workflow.skill.md', $ptc$# Cursor AI Workflow Skill

## When to use
Use this skill whenever you start a feature from a blank file.

## Steps
1. Write a one-paragraph spec with acceptance criteria.
2. Ask the AI to plan files before editing.
3. Generate the smallest vertical slice that runs.
4. Add tests + edge cases.
5. Review diffs and commit in small chunks.

## Prompt template
```
You are pair-programming with me. Ask for missing context, propose a 3-step plan,
then implement one step at a time. Keep the diff minimal and explain trade-offs.
```
$ptc$, 'cursor-workflow.skill.md', 97::int, 4::int),
  ('hostel-skit-10-min-full-stack-app', 'link', 'Supabase Starter SQL', 'https://supabase.com/docs/guides/database/postgres/row-level-security', null::text, null::text, 58::int, 0::int),
  ('hostel-skit-10-min-full-stack-app', 'prompt', 'Build-it-in-10-Minutes Prompt', null::text, $ptc$You are a full-stack mentor. Help me build a one-page mess menu app with Next.js + Supabase in 10 minutes. Give me the SQL, RLS policy and a single responsive page. Keep it copy-paste ready.$ptc$, null::text, 73::int, 1::int),
  ('hostel-skit-10-min-full-stack-app', 'skill', '10-Minute Build Skill', null::text, $ptc$# 10-Minute Build Skill

1. One user, one problem, one screen.
2. Create the table before designing the UI.
3. Write the read query, then the page.
4. Test at 360px.
5. Deploy and share.$ptc$, 'ten-minute-build.skill.md', 31::int, 2::int),
  ('replace-day-1-build-in-public', 'link', 'RePlace Build Log (Notion)', 'https://www.notion.so/templates', null::text, null::text, 47::int, 0::int),
  ('replace-day-1-build-in-public', 'skill', 'Build-in-Public Daily Log Skill', null::text, $ptc$# Build-in-Public Log Skill

Each day write: shipped, learned, next. Keep it under 120 words and include one screenshot.$ptc$, 'build-in-public.skill.md', 22::int, 1::int),
  ('ai-ui-showcase-prompt-pack', 'prompt', 'UI Spec Generator Prompt', null::text, $ptc$You are a product designer who writes implementation-ready UI specs.

Given a feature idea, return:
- Layout skeleton (mobile first)
- Exact color tokens and type scale
- Component states (empty, loading, error, success)
- Micro-interactions
- Accessibility notes

Tone: concise, opinionated, zero fluff.$ptc$, null::text, 88::int, 0::int),
  ('ai-ui-showcase-prompt-pack', 'image', 'RePlace UI Moodboard', '/mock-files/ui-moodboard.svg', null::text, 'ui-moodboard.svg', 19::int, 1::int),
  ('asli-sach-everyday-myths', 'prompt', 'Fact-Check Editor Prompt', null::text, $ptc$You are a careful research editor. For each claim I paste:
1. Rate confidence: verified / partly true / misleading / false.
2. Give the missing context in 2 lines.
3. Suggest a fairer headline that keeps the hook without exaggerating.
4. List one source I should double-check.

Never fabricate statistics or studies.$ptc$, null::text, 66::int, 0::int),
  ('asli-sach-everyday-myths', 'pdf', 'Source Check Checklist', '/mock-files/creator-launch-checklist.pdf', null::text, 'source-check-checklist.pdf', 28::int, 1::int),
  ('how-creators-actually-earn', 'prompt', 'Creator Offer Ladder Prompt', null::text, $ptc$You are a creator business strategist.

Audience: beginner developers in India who want to monetise their skills ethically.

Create a simple 3-tier offer ladder with:
- free resource
- low-ticket template or workshop
- premium build-along cohort
For each tier: promise, delivery, price band (INR), and one ethical marketing angle.$ptc$, null::text, 54::int, 0::int),
  ('how-creators-actually-earn', 'link', 'Pricing Calculator Sheet', 'https://docs.google.com/spreadsheets', null::text, null::text, 33::int, 1::int),
  ('whatsapp-ai-trick-2027', 'prompt', 'WhatsApp Summary Prompt', null::text, $ptc$Act as a pragmatic automation engineer.

Design a safe WhatsApp workflow for personal productivity:
- Summarising important messages
- Drafting replies for my approval
- Never auto-sending without confirmation

Return a step-by-step setup, privacy notes, and what could go wrong.$ptc$, null::text, 142::int, 0::int),
  ('whatsapp-ai-trick-2027', 'skill', 'Message Triage Skill', null::text, $ptc$# Message Triage Skill

Output format: Decisions | Action items (owner + deadline) | Questions to ask. Never auto-reply.$ptc$, 'message-triage.skill.md', 41::int, 1::int),
  ('whatsapp-ai-trick-2027', 'link', 'Privacy Checklist', 'https://www.privacytools.io/', null::text, null::text, 25::int, 2::int),
  ('three-dev-tools-in-20-seconds', 'link', 'Biome — Docs', 'https://biomejs.dev/', null::text, null::text, 35::int, 0::int),
  ('three-dev-tools-in-20-seconds', 'link', 'Excalidraw', 'https://excalidraw.com/', null::text, null::text, 29::int, 1::int),
  ('three-dev-tools-in-20-seconds', 'pdf', 'Dev Tools Cheat Sheet', '/mock-files/ai-tools-cheatsheet.pdf', null::text, 'dev-tools-cheatsheet.pdf', 21::int, 2::int),
  ('full-stack-ai-app-mern-build', 'link', 'Starter Repo & Express Docs', 'https://expressjs.com/en/starter/installing.html', null::text, null::text, 112::int, 0::int),
  ('full-stack-ai-app-mern-build', 'prompt', 'Full-Stack Feature Prompt', null::text, $ptc$Act as a senior full-stack engineer and AI workflow coach.

Goal: ship a small working feature in under 30 minutes.
Inputs: stack (default Next.js + TypeScript), feature description, constraints.

Output:
1. A 3-step implementation plan.
2. The exact files to create or edit.
3. Production-ready code with error handling.
4. A quick test checklist.

Rules: ask at most 2 clarifying questions, prefer boring reliable tools, and never invent APIs.$ptc$, null::text, 95::int, 1::int),
  ('full-stack-ai-app-mern-build', 'pdf', 'Full-Stack Roadmap', '/mock-files/creator-launch-checklist.pdf', null::text, 'full-stack-roadmap.pdf', 77::int, 2::int),
  ('full-stack-ai-app-mern-build', 'skill', 'MERN Vertical Slice Skill', null::text, $ptc$# MERN Vertical Slice Skill

Build route -> schema -> API -> UI -> test for one feature before touching the next.$ptc$, 'mern-vertical-slice.skill.md', 49::int, 3::int),
  ('replace-day-2-react-frontend', 'link', 'React Docs — Learn', 'https://react.dev/learn', null::text, null::text, 71::int, 0::int),
  ('replace-day-2-react-frontend', 'skill', 'YouTube Chapters & Hooks Skill', '/mock-files/youtube-chapters.skill.md', $ptc$# YouTube Chapters & Hooks Skill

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
$ptc$, 'youtube-chapters.skill.md', 38::int, 1::int),
  ('neural-networks-visually-whiteboard', 'skill', 'Whiteboard Explainer Skill', '/mock-files/whiteboard-framework.skill.md', $ptc$# Whiteboard Explainer Skill

## Frame structure
- Frame 1: one bold question
- Frame 2: the mental model (boxes + arrows)
- Frame 3: worked example
- Frame 4: common mistake
- Frame 5: 3-line recap

## Visual rules
Use max 3 colors, big labels, and reveal one arrow at a time.
$ptc$, 'whiteboard-explainer.skill.md', 64::int, 0::int),
  ('neural-networks-visually-whiteboard', 'link', 'Interactive Visual Notes', 'https://www.3blue1brown.com/topics/neural-networks', null::text, null::text, 87::int, 1::int),
  ('creator-automation-flowchart', 'image', 'Creator Automation Flowchart', '/mock-files/workflow-diagram.svg', null::text, 'creator-automation-flowchart.svg', 44::int, 0::int),
  ('creator-automation-flowchart', 'skill', 'Automation Audit Skill', null::text, $ptc$# Automation Audit Skill

For each workflow step tag: Automate / Assist / Human-only. If a mistake is expensive, keep a human approval gate.$ptc$, 'automation-audit.skill.md', 26::int, 1::int),
  ('har-shabd-100-episode-1', 'prompt', '3D Story Constraint Prompt', null::text, $ptc$You are a 3D animated short film writer. Give me a 3-scene story built around one absurd rule. Each scene: want, obstacle, change. End with a funny twist. Language: Hinglish.$ptc$, null::text, 52::int, 0::int),
  ('har-shabd-100-episode-1', 'skill', 'Storyboard Beat Skill', null::text, $ptc$# Storyboard Beat Skill

Scene card: [Want] [Obstacle] [Change] [Visual gag] [Duration seconds]. Keep each short under 45 seconds.$ptc$, 'storyboard-beat.skill.md', 27::int, 1::int),
  ('moms-secret-training-episode-2', 'pdf', '3D Storyboard Checklist', '/mock-files/creator-launch-checklist.pdf', null::text, '3d-storyboard-checklist.pdf', 18::int, 0::int),
  ('moms-secret-training-episode-2', 'prompt', 'Mom''s Secret Training Story Prompt', null::text, $ptc$Write a funny 3-scene Hinglish story titled "Mom's Secret Training". Scene 3 must have a warm twist. Keep dialogue under 20 words per scene.$ptc$, null::text, 34::int, 1::int),
  ('indian-safety-dilemma-episode-1', 'prompt', 'Dilemma Thriller Prompt', null::text, $ptc$Write a 45-second claymation-style safety dilemma story set in India. Present two choices, escalate tension, end with one practical safety tip. No gore, no fear-mongering.$ptc$, null::text, 39::int, 0::int),
  ('indian-safety-dilemma-episode-1', 'link', 'Safety Checklist (Government Portal)', 'https://www.india.gov.in/', null::text, null::text, 24::int, 1::int),
  ('safety-quiz-game-in-python', 'skill', 'Python Quiz Game Skill', null::text, $ptc$# Python Quiz Game Skill

1. questions = list of dicts (prompt, answer, explanation)
2. Loop, normalise user input, track score
3. Shuffle with random.shuffle
4. Print explanation after each answer$ptc$, 'python-quiz-game.skill.md', 17::int, 0::int),
  ('safety-quiz-game-in-python', 'link', 'Python for Beginners (freeCodeCamp)', 'https://www.youtube.com/watch?v=rfscVS0vtbw', null::text, null::text, 31::int, 1::int)
) as x(video_slug, type, label, url, content, file_name, click_count, display_order)
join public.videos v on v.slug = x.video_slug
where not exists (select 1 from public.resources r where r.video_id = v.id);

-- Set your admin allow-list entry after creating the Auth user (see schema.sql §7):
-- insert into public.admin_users (email) values ('YOUR_ADMIN_EMAIL_HERE') on conflict (email) do nothing;
