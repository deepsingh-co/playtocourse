export type GuideSection = {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: string;
};

export type Guide = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  dek: string;
  category: string;
  readingMinutes: number;
  publishedAt: string;
  updatedAt: string;
  keywords: string[];
  keyTakeaways: string[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  cta: { title: string; body: string; href: string; label: string };
  related: string[];
};

export const GUIDES: Guide[] = [
  {
    slug: "turn-youtube-video-into-course",
    title: "How to Turn a YouTube Video Into a Course You Actually Finish",
    seoTitle: "How to Turn a YouTube Video Into a Course You Actually Finish",
    description:
      "A practical, no-fluff method for turning a long YouTube tutorial into focused lessons, notes, recall checks and a study plan you will see through to the end.",
    dek: "Long tutorials are brilliant teaching and terrible study plans. Here is how to reshape one into a course that fits your week — and actually gets finished.",
    category: "Study method",
    readingMinutes: 8,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    keywords: [
      "turn YouTube video into course",
      "YouTube learning",
      "study YouTube effectively",
      "self-paced course",
      "online learning plan",
    ],
    keyTakeaways: [
      "A finished course starts with one video tied to a skill you can use soon — not a 40-tab watch-later list.",
      "Split the video into 6–12 focused lessons of roughly 5–15 minutes, each with one clear outcome.",
      "Add two recall questions and a three-bullet note per lesson before you start watching.",
      "Put lessons on a realistic daily plan (30–60 minutes is plenty) and design for the week when you miss a day.",
      "Mark the last lesson complete without guilt — then revisit or teach the idea to lock it in.",
    ],
    sections: [
      {
        id: "the-tab-graveyard",
        heading: "Why long videos stay unfinished",
        paragraphs: [
          "A great YouTube tutorial and a finishable course are different things. The video is the teaching; the course is the structure around it. When you save a two-hour tutorial to Watch Later, you are saving a lump of content with no start line, no checkpoints and no finish line. Opening it again feels like a commitment, so you don’t.",
          "A course fixes that by breaking the same teaching into a sequence you can complete in short sittings. You always know what to watch next, what you are trying to remember, and how close you are to the end. The goal is not to consume more video — it is to leave with a skill you can use.",
        ],
      },
      {
        id: "choose-one-video",
        heading: "1. Choose one video tied to a real outcome",
        paragraphs: [
          "Before you think about lessons or notes, finish this sentence: “By the end of this course, I want to be able to …” If you cannot finish it, the video is probably entertainment or background research, which is fine — it just isn’t a course yet.",
          "Pick a single long-form video rather than a 30-video playlist. Playlists multiply decisions and make it easy to drift. Look for a tutorial with a clear topic, spoken narration and enough structure that you can tell where one idea ends and the next begins. Creator chapters are ideal; a well-described timeline works too.",
        ],
        bullets: [
          "The topic connects to a project, job, exam or Habit you care about in the next two weeks.",
          "The video teaches a skill rather than listing news or opinions.",
          "It has chapters, or obvious shifts between topics that you can mark yourself.",
          "You can name the outcome you want in one sentence.",
        ],
      },
      {
        id: "split-into-lessons",
        heading: "2. Split the video into lessons, not timestamps",
        paragraphs: [
          "Timestamps point to moments. Lessons are small units of learning with a beginning, an idea and a quick check. Use the creator’s chapters as your first map, then split anything that runs past roughly 15 minutes or covers two ideas. If the video has no chapters, divide it at natural pauses — or into even slices of 8–12 minutes — and rename each slice.",
          "Give every lesson an action title instead of a generic one. “Setting up a virtual environment” is easier to return to than “Part 3”. Aim for 6–12 lessons for a typical long video. That range is a guideline, not a rule: a short explainer might only need three.",
        ],
        callout:
          "If a “lesson” takes you more than 15 minutes to watch, it will probably be the one you keep postponing. Split it.",
      },
      {
        id: "add-recall-questions",
        heading: "3. Give every lesson a reason to pay attention",
        paragraphs: [
          "Passive watching creates a warm feeling of understanding. Recall is different: you have to pull the idea out of memory without looking. That effort is what makes knowledge easier to find later. Before you watch a lesson, write two short questions it should answer. After watching, close your notes and answer them out loud or in writing.",
          "PlayToCourse does this automatically for curated courses, with two server-graded questions per lesson, an explanation and a replay link to the exact moment. For a video you import yourself, you can write the questions in a notebook or in the lesson’s My notes panel. If you miss one, replay the moment, then try again — a wrong answer is useful information, not a score to protect.",
        ],
        bullets: [
          "Use “why” and “how” questions, not only definitions.",
          "Keep each lesson to two or three questions — enough to check, not enough to exhaust.",
          "Answer from memory first; only then look back at the video or notes.",
        ],
      },
      {
        id: "write-notes-that-work",
        heading: "4. Write notes you will actually reread",
        paragraphs: [
          "Transcripts and screenshots feel thorough, but they mostly move text from one place to another. A useful note is short and rewritten in your own words. For each lesson, capture three bullets: the main idea, one example or detail, and one thing you want to try. Add a single-sentence takeaway at the bottom.",
          "Tie notes to the moment in the video where the idea appeared. When you review a week later and a bullet feels cryptic, you want to jump straight to that explanation instead of scrubbing through the entire tutorial. PlayToCourse saves each personal note with its exact timestamp, so reviewing is a click rather than a search.",
        ],
      },
      {
        id: "put-it-on-a-calendar",
        heading: "5. Put the lessons on a realistic plan",
        paragraphs: [
          "A course is only finishable if it fits your actual week. Add up the lesson lengths, then choose a daily pace you can keep on an ordinary day — not a heroic one. At 30 minutes a day, a two-hour video becomes four or five short sessions. At 60 minutes a day, it becomes two or three.",
          "Choose a recurring slot if you can: the same commute, lunch break or post-dinner window. Then plan for the missed day before it happens. Miss a session and the next one is simply the next lesson; there is no debt to repay and no streak to rebuild. A plan that recalculates without guilt survives a busy Wednesday, while a rigid plan gets abandoned.",
        ],
      },
      {
        id: "finish-the-course",
        heading: "6. Finish, keep the proof, and revisit",
        paragraphs: [
          "Marking the final lesson complete matters more than it sounds. It turns a pile of watched videos into a finished course and gives your brain a clean endpoint. In PlayToCourse you also earn a trophy, a set of stars and a completion note for your trophy shelf — a small ritual that makes finishing feel different from almost finishing.",
          "A week after the last lesson, spend ten minutes reviewing your notes and retrying the questions you got wrong. If you can explain the main idea to someone else without looking, you are done. If not, replay the exact moments tied to your notes and try again. Then pick the next skill and repeat.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need AI to turn a YouTube video into a course?",
        a: "No. PlayToCourse works without an AI provider: paste a public YouTube link and it builds a private guide-mode course using the creator’s chapters, or sensible time slices when there are no chapters. You add your own notes as you watch. When the site operator connects an AI provider, imports also get drafted study notes and quiz questions.",
      },
      {
        q: "Is it okay to build a course around someone else’s YouTube video?",
        a: "For personal study, yes. The video stays hosted on YouTube and PlayToCourse embeds it from YouTube, credits the creator and links back to the original. Don’t download, re-upload or resell someone else’s video, and don’t present their teaching as yours.",
      },
      {
        q: "How long should each lesson be?",
        a: "Most people do best with lessons of about 5 to 15 minutes, which is long enough to teach one idea and short enough to start on a busy day. A typical one- to two-hour video splits naturally into 6 to 12 lessons.",
      },
      {
        q: "What if the video has no chapters?",
        a: "Split it yourself at natural topic changes, or let PlayToCourse divide it into even slices. You can rename lessons on your own note sheet or simply treat each slice as a study session with its own two recall questions.",
      },
      {
        q: "Can I do this from the course library instead of importing?",
        a: "Yes. The PlayToCourse library already contains curated courses built from public YouTube videos, with lessons, study notes, quizzes and placement checks prepared for you. Importing is there for the specific tutorial that matters to you.",
      },
    ],
    cta: {
      title: "Have a tutorial in mind?",
      body: "Paste a public YouTube link and PlayToCourse will shape it into a private course with lessons, a plan and a place to take notes. No AI key required.",
      href: "/new",
      label: "Build a course from a link",
    },
    related: ["active-recall-for-video-learning", "self-paced-learning-plan"],
  },
  {
    slug: "active-recall-for-video-learning",
    title: "Active Recall for Video Learning: Why Quizzes Beat Rewatching",
    seoTitle: "Active Recall for Video Learning: Why Quizzes Beat Rewatching",
    description:
      "Rewatching a tutorial feels productive but changes little. Learn how retrieval practice, short quizzes and spaced review make video lessons stick.",
    dek: "Rewatching feels like progress because the video becomes familiar. Learning needs the opposite: pulling ideas out of your head before you look.",
    category: "Memory & recall",
    readingMinutes: 7,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    keywords: [
      "active recall",
      "retrieval practice",
      "how to study videos",
      "testing effect",
      "spaced repetition",
    ],
    keyTakeaways: [
      "Familiarity from rewatching is not the same as being able to remember or use an idea.",
      "Trying to retrieve an answer — even unsuccessfully — strengthens memory more than reviewing it again.",
      "Two well-written questions after each lesson turn a video course into active practice.",
      "Replay the specific moment you missed only after you have attempted an answer.",
      "Space short reviews over days and mix old topics back in rather than cramming one lesson at a time.",
    ],
    sections: [
      {
        id: "the-rewatch-illusion",
        heading: "The rewatch illusion",
        paragraphs: [
          "You finish a dense lesson, feel unsure, and drag the scrubber back to watch it again. The second pass feels smoother. Words and diagrams are easier to follow, and that ease feels like understanding. But recognising an explanation when someone else says it is much easier than producing it yourself.",
          "That gap is why students who only reread or rewatch often feel prepared and then freeze when asked to apply the idea. The video is doing the work; your memory is only watching. Active recall flips the job: you try to produce the idea first, then check what you missed.",
        ],
      },
      {
        id: "the-testing-effect",
        heading: "What retrieval practice actually does",
        paragraphs: [
          "In cognitive science, the testing effect describes a robust finding: information you retrieve from memory is remembered better later than information you simply review again. The effort of pulling an answer out — and reconstructing it when it is not immediately there — makes that memory easier to reach next time.",
          "This does not mean tests should be stressful or high-stakes. A quick, low-pressure check works: cover your notes, ask yourself a question, answer in a sentence, then compare with the source. Getting it wrong is part of the process, as long as you find out why and try again.",
        ],
        callout:
          "Recall is a skill-building exercise, not a verdict on how smart you are. A wrong answer tells you exactly where to look.",
      },
      {
        id: "turn-videos-into-questions",
        heading: "Turn each lesson into a few good questions",
        paragraphs: [
          "A lesson is easy to test once you know what it is trying to teach. Turn its heading into a question, then add one more that asks why, how or when to use the idea. For example, a lesson called “Variables and types” becomes “What is a variable, and why does a type matter when storing a value?”",
          "Two questions per lesson are usually enough for a first pass. PlayToCourse provides two server-graded questions on every curated lesson, along with an explanation and a link that replays the exact moment the answer comes from. That replay link matters: it turns a wrong answer into a targeted 30-second rewatch instead of a full rewatch of the whole lesson.",
        ],
        bullets: [
          "Ask “why” and “how”, not just “what is”.",
          "Write the question before watching so your attention has a target.",
          "Answer out loud or in a sentence — recognising an option is a weaker check than producing an answer.",
          "Keep a running list of the questions you missed; those are your review set.",
        ],
      },
      {
        id: "space-and-mix",
        heading: "Space your reviews and mix topics",
        paragraphs: [
          "One retrieval session is a good start, not a finished memory. Reviewing the same material again after a gap — later the same day, a couple of days later, then about a week later — makes the memory more durable than repeating it all at once. This is the spacing effect, and it pairs naturally with short lessons.",
          "Mixing questions from earlier lessons into later reviews helps too. If every practice set covers only the lesson right in front of you, you never practise choosing the right idea from everything you have learned. Before a weekly review, answer two questions from each earlier lesson, then check your notes only afterwards.",
        ],
      },
      {
        id: "rewatch-with-purpose",
        heading: "When rewatching is the right move",
        paragraphs: [
          "Rewatching is not banned; it just works better with a job to do. Attempt the question first. If you are stuck, replay only the segment where the answer lives. Watch it with a specific question in mind, then look away and explain the answer in your own words.",
          "If you can explain it to an imaginary beginner without jargon, you probably understand it. If you can only repeat the creator’s phrasing, watch the moment once more and rewrite the idea in a sentence of your own. That sentence then becomes a note you can review in seconds.",
        ],
      },
      {
        id: "weekly-routine",
        heading: "A simple routine to use this week",
        paragraphs: [
          "You do not need a new app or a complicated system. A short rhythm around the lessons you already have is enough: preview the questions, watch with focus, answer from memory, replay only what you missed, and come back to the misses a few days later.",
        ],
        bullets: [
          "Before watching: read the two questions for the lesson.",
          "After watching: close everything and answer them in your own words.",
          "Check: read the explanation for anything you missed and replay that exact moment.",
          "Capture: write one takeaway and at most three bullets in your notes.",
          "Review: a few days later, retry the questions you missed and skim the takeaways.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is rewatching a video ever useful?",
        a: "Yes — after you have tried to recall the answer. Use a question or a note timestamp to target the exact moment you need, watch it with a purpose, then look away and restate the idea. Open-ended rewatching before any attempt mostly builds familiarity, not recall.",
      },
      {
        q: "How many quiz questions should each lesson have?",
        a: "Two or three good questions are enough for most short lessons. The quality matters more than the count: ask questions that require explanation or application rather than recognition of a phrase.",
      },
      {
        q: "What should I do when I get a question wrong?",
        a: "Read the explanation, replay the moment linked to the question, then try again after a short gap. A wrong answer is not a penalty — it shows you exactly which part of the lesson needs another pass.",
      },
      {
        q: "Does writing notes count as active recall?",
        a: "Pausing the video to take notes is better than watching passively, but copying sentences from the screen is still recognition. Try closing the video, writing what you remember first, and then filling the gaps from the source.",
      },
      {
        q: "Do I need spaced repetition software?",
        a: "No. A simple list of missed questions and a five-minute review later in the week covers most of the benefit. PlayToCourse keeps lesson quizzes and notes beside the lesson so retrying is only a click away.",
      },
    ],
    cta: {
      title: "Practise recall on a real lesson",
      body: "Every curated PlayToCourse lesson includes a short quiz, an explanation and a replay link to the exact second — so a wrong answer turns into a quick, targeted review.",
      href: "/courses",
      label: "Browse courses with quizzes",
    },
    related: ["turn-youtube-video-into-course", "self-paced-learning-plan"],
  },
  {
    slug: "self-paced-learning-plan",
    title: "How to Build a Self-Paced Learning Plan You’ll Actually Stick To",
    seoTitle: "How to Build a Self-Paced Learning Plan You’ll Actually Stick To",
    description:
      "A realistic system for planning self-paced study around a busy life: pick one outcome, size sessions honestly, use placement checks, and review weekly without streak guilt.",
    dek: "Most study plans fail because they are built for an ideal week. A good plan assumes you will miss a day — and keeps going anyway.",
    category: "Planning & habits",
    readingMinutes: 7,
    publishedAt: "2026-12-25",
    updatedAt: "2026-12-25",
    keywords: [
      "self-paced learning plan",
      "online course completion",
      "study schedule",
      "how to finish an online course",
      "daily study plan",
    ],
    keyTakeaways: [
      "Anchor your plan to one concrete outcome you can demonstrate, not to a vague wish to “learn more”.",
      "Choose a daily duration you can keep on an average day; 30 focused minutes beats a 3-hour plan you abandon.",
      "Finish courses one at a time (or at most two) instead of adding every interesting topic to your plan.",
      "Use a placement check to skip lessons you already know, then spend your time on what is actually new.",
      "When you miss a day, resume at the next lesson — no streak to repair, no doubled-up penance session.",
    ],
    sections: [
      {
        id: "why-plans-fail",
        heading: "Why most self-paced plans fall apart",
        paragraphs: [
          "Self-paced learning sounds easier than a class, and in many ways it is: you choose the topic, the time and the pace. The catch is that nobody else is holding the calendar. Plans break when they are built for an ideal week with no meetings, no tired evenings and no surprises.",
          "The fix is not more discipline. It is a plan with slack built in: fewer active courses, sessions sized to your real attention span, and a rule for what happens after a missed day. A plan that bends is one you keep using.",
        ],
      },
      {
        id: "one-outcome",
        heading: "Start with one outcome and one course",
        paragraphs: [
          "Write down what you want to be able to do when the course is finished, and how you will know. “Build a small script that reads a CSV and summarises it” is a useful outcome. “Get better at Python” is a direction, not a finish line.",
          "Then pick one course that serves that outcome and keep it as your only active course, or at most two. Starting a second course feels like progress but splits your attention and delays the satisfaction of finishing something. You can always queue the next course after this one.",
        ],
        callout:
          "Finishing one course builds more skill and momentum than making progress in five. Protect the finish line.",
      },
      {
        id: "size-your-sessions",
        heading: "Size your sessions to an ordinary day",
        paragraphs: [
          "Look at the total lesson time and divide it into a daily pace you could keep on a mediocre Tuesday, not just a motivated Sunday. A simple guide: 30 minutes a day works well for one or two short lessons plus a quiz; 60 minutes fits a fuller lesson and notes; 90 or 120 minutes suits deeper practice or longer lessons.",
          "You can change your pace later, and the plan should adapt to what you actually completed rather than scolding you about what you planned. When you set a daily time in PlayToCourse, the Today page builds a short list of lessons that fits it and recalculates whenever your pace or progress changes.",
        ],
        bullets: [
          "Pick a recurring time slot that already exists in your routine.",
          "Leave a buffer between sessions; back-to-back study blocks rarely survive a busy day.",
          "Make the minimum session tiny — open the lesson and watch the first five minutes.",
          "Aim to finish a lesson rather than to reach an arbitrary minute count.",
        ],
      },
      {
        id: "skip-what-you-know",
        heading: "Use a placement check before lesson one",
        paragraphs: [
          "Many learners start at lesson one out of habit, even when the first third of a course covers things they already know. That is a fast route to boredom. If a course has a placement check, take it once: correct answers mark those lessons as known and leave them out of your daily plan, while keeping them available if you want to revisit them.",
          "Skipping is not cheating, but it should be earned. If you get a placement question right, you have shown you know that segment. If you get it wrong, the lesson stays in your plan — which is exactly where you want it.",
        ],
      },
      {
        id: "missed-days",
        heading: "Plan for the day you miss",
        paragraphs: [
          "Decide now what happens when you miss a session: nothing dramatic. The next study block covers the next lesson, using the same daily time you chose. Do not double up to “catch up” — that turns one missed day into two lost evenings and is how plans die.",
          "A useful rule is “never miss twice, but never punish yourself either”. If you can only manage ten minutes, watch one short lesson or reread your notes from yesterday. Showing up briefly keeps the habit connected to your week without demanding a full session.",
        ],
      },
      {
        id: "review-and-celebrate",
        heading: "Review weekly, finish loudly, then choose again",
        paragraphs: [
          "Once a week, spend five minutes looking back. How many lessons did you finish? What confused you? Is your daily pace still realistic? Adjust the pace if needed and retry the quiz questions you missed. That is the whole review — no spreadsheets required.",
          "When the last lesson is done, take a moment to register it. In PlayToCourse you can revisit a finished course any time to review notes and quizzes, and your trophy shelf keeps the course, stars and date as a record of what you completed. Then, and only then, choose the next course. Finishing is a habit you can practise.",
        ],
      },
    ],
    faqs: [
      {
        q: "How many minutes a day should I study?",
        a: "Pick the amount you can repeat on a normal day — often 30 minutes is a better starting point than 90. You can raise your pace later once the habit feels stable, and PlayToCourse recalculates your daily plan from whatever pace you choose.",
      },
      {
        q: "Can I study more than one course at a time?",
        a: "You can, but one active course is easier to finish. If you study two, give them different days or different slots so neither one stalls halfway through.",
      },
      {
        q: "Do I get a trophy if I skip lessons with the placement check?",
        a: "Yes, as long as you complete at least one lesson yourself and every remaining lesson is either complete or already known. If you place out of the whole course without completing any lesson, the course is simply marked as known — there is no completion trophy to earn.",
      },
      {
        q: "Does PlayToCourse punish me for missing days?",
        a: "No. There are no streaks to lose and no red badges. Your plan is always built from what is still remaining, so when you come back after a break it simply shows the next useful lesson.",
      },
      {
        q: "What should I do after finishing a course?",
        a: "Review the questions you missed, write a short summary in your own words, and try the skill in a tiny real project. Then pick the next course that builds on it.",
      },
    ],
    cta: {
      title: "Put a course on your calendar",
      body: "Tell PlayToCourse how many minutes a day you have. Today will show the next lessons that fit, and every finished course earns a trophy for your shelf.",
      href: "/courses",
      label: "Find your next course",
    },
    related: ["turn-youtube-video-into-course", "active-recall-for-video-learning"],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}

export function getRelatedGuides(guide: Guide): Guide[] {
  return guide.related
    .map((slug) => GUIDES.find((item) => item.slug === slug))
    .filter((item): item is Guide => Boolean(item));
}
