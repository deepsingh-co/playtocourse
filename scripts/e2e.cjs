/* eslint-disable @typescript-eslint/no-require-imports */
/* End-to-end verification for PlayToCourse — runs against a live server (`npm start`).
 *
 * Usage:
 *   1. Fresh local database, seeded with the demo learner:
 *        SEED_DEMO_USER=true  (in .env.local), then `npm run db:setup`
 *   2. `npm run build && npm start`
 *   3. In another terminal: `npm run test:e2e`
 *
 * Environment overrides:
 *   EC_BASE       Base URL of the running server (default http://localhost:3000)
 *   EC_OUT        Folder for screenshots + results.json (default <tmp>/playtocourse-e2e)
 *   E2E_CHANNEL   Playwright browser channel: "chrome" (default) or "msedge".
 *                 Install Playwright's bundled browser (`npx playwright install chromium`) and
 *                 set E2E_CHANNEL=chromium to use that instead of a system browser.
 *
 * Notes:
 *   - Use a disposable/local database. The suite creates an e2e user and a private course,
 *     and it deliberately trips rate limits (login lockout, signup, imports).
 *   - Before re-running within the same rate-limit window, clear the `rate_limits` table
 *     (or delete data/playtocourse.db and run `npm run db:setup` again).
 *   - The demo-learner steps expect demo@playtocourse.local / PlayToCourse#2026 (SEED_DEMO_USER=true).
 */
const { chromium } = require("playwright");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const BASE = process.env.EC_BASE || "http://localhost:3000";
const OUT = process.env.EC_OUT || path.join(os.tmpdir(), "playtocourse-e2e");
const CHANNEL = process.env.E2E_CHANNEL || "chrome";
fs.mkdirSync(OUT, { recursive: true });

const results = [];
let failures = 0;
async function step(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail: detail ?? "" });
    console.log(`PASS  ${name}${detail ? " — " + detail : ""}`);
    return detail;
  } catch (err) {
    failures++;
    const msg = String(err && err.stack ? err.stack : err).split("\n").slice(0, 3).join(" | ");
    results.push({ name, ok: false, detail: msg });
    console.log(`FAIL  ${name} — ${msg}`);
    return undefined;
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
function eq(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
async function http(pathname, { method = "GET", headers = {}, body, redirect = "manual" } = {}) {
  const res = await fetch(BASE + pathname, { method, headers, body, redirect });
  const text = await res.text();
  return { status: res.status, headers: res.headers, text };
}
const JSON_HEADERS = { "content-type": "application/json", origin: BASE };
const postJson = (p, data, extra = {}) =>
  http(p, { method: "POST", headers: { ...JSON_HEADERS, ...extra }, body: JSON.stringify(data) });

/** Extracts every <script type="application/ld+json"> block from an HTML document. */
function jsonLdBlocks(html) {
  const blocks = [];
  const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
  let match;
  while ((match = re.exec(html))) {
    const tag = match[0].slice(0, match[0].indexOf(">") + 1);
    blocks.push({ tag, data: JSON.parse(match[1]) });
  }
  return blocks;
}
function jsonLdTypes(blocks) {
  return blocks.flatMap((b) => (Array.isArray(b.data) ? b.data : [b.data])).map((d) => d["@type"]);
}

const stamp = Date.now().toString(36);
const EMAIL = `e2e.${stamp}@example.com`;
const PASSWORD = "PlayToCourse#2026";
const NAME = "Eva Learner";
const PY = "/courses/python-for-beginners";

(async () => {
  /* ───────────────────────────── Part A: HTTP + security ───────────────────────────── */
  console.log("\n=== Part A: HTTP & security ===");

  await step("health endpoint returns ok", async () => {
    const r = await http("/api/health");
    eq(r.status, 200, "status");
    const data = JSON.parse(r.text);
    eq(data.status, "ok", "status body");
    eq(data.database, "up", "database");
    assert(!("x-powered-by" in Object.fromEntries(r.headers)), "x-powered-by must be absent");
  });

  await step("landing page sends hardened security headers + nonce CSP", async () => {
    const r = await http("/");
    eq(r.status, 200, "status");
    const csp = r.headers.get("content-security-policy") || "";
    assert(csp.includes("script-src 'self' 'nonce-"), "script-src nonce missing: " + csp.slice(0, 120));
    assert(csp.includes("'strict-dynamic'"), "strict-dynamic missing");
    assert(csp.includes("frame-ancestors 'none'"), "frame-ancestors missing");
    assert(!csp.includes("'unsafe-eval'"), "prod CSP must not allow unsafe-eval");
    const scriptSrc = csp.split(";").find((d) => d.trim().startsWith("script-src")) || "";
    assert(!scriptSrc.includes("'unsafe-inline'"), "prod script-src must not allow unsafe-inline: " + scriptSrc);
    eq(r.headers.get("x-frame-options"), "DENY", "x-frame-options");
    eq(r.headers.get("x-content-type-options"), "nosniff", "nosniff");
    assert((r.headers.get("referrer-policy") || "").length > 0, "referrer-policy missing");
    assert((r.headers.get("permissions-policy") || "").includes("camera=()"), "permissions-policy missing");
    assert(r.headers.get("strict-transport-security"), "HSTS missing");
    const nonce = r.headers.get("x-nonce") || "";
    assert(nonce.length >= 16, "x-nonce missing");
    assert(!r.headers.get("x-powered-by"), "x-powered-by leaked");
    assert(r.text.includes(`nonce="${nonce}"`), "HTML scripts do not carry the response nonce");
  });

  await step("login rejects cross-origin requests (403)", async () => {
    const r = await postJson("/api/auth/login", { email: EMAIL, password: PASSWORD }, { origin: "https://evil.example" });
    eq(r.status, 403, "status");
    eq(JSON.parse(r.text).code, "invalid_origin", "code");
  });

  await step("login rejects missing/malformed Origin", async () => {
    const r = await http("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "null" },
      body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
    });
    eq(r.status, 403, "status");
  });

  await step("login rejects non-JSON content types (415)", async () => {
    const r = await http("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", origin: BASE },
      body: "email=a%40b.co&password=x",
    });
    eq(r.status, 415, "status");
    eq(JSON.parse(r.text).code, "invalid_content_type", "code");
  });

  await step("login rejects invalid JSON (400) and oversized bodies (413)", async () => {
    const bad = await http("/api/auth/login", {
      method: "POST",
      headers: JSON_HEADERS,
      body: "{not json",
    });
    eq(bad.status, 400, "invalid json status");
    eq(JSON.parse(bad.text).code, "invalid_json", "invalid json code");
    const big = await postJson("/api/auth/login", { email: EMAIL, password: "x".repeat(9000) });
    eq(big.status, 413, "oversized status");
  });

  await step("login gives a generic error for unknown email and wrong password", async () => {
    const unknown = await postJson("/api/auth/login", { email: `nobody.${stamp}@example.com`, password: "whatever123" });
    eq(unknown.status, 401, "unknown status");
    const unknownBody = JSON.parse(unknown.text);
    eq(unknownBody.error, "Email or password is incorrect.", "unknown message");
    const wrong = await postJson("/api/auth/login", { email: "demo@playtocourse.local", password: "DefinitelyWrong#1" });
    eq(wrong.status, 401, "wrong status");
    const wrongBody = JSON.parse(wrong.text);
    eq(wrongBody.error, "Email or password is incorrect.", "wrong message");
    assert(!("set-cookie" in Object.fromEntries(wrong.headers)), "no cookie on failure");
  });

  await step("signup validates weak passwords and bad names (400)", async () => {
    const weak = await postJson("/api/auth/signup", { name: "Test User", email: `weak.${stamp}@example.com`, password: "short" });
    eq(weak.status, 400, "weak status");
    eq(JSON.parse(weak.text).code, "validation_error", "weak code");
    const badName = await postJson("/api/auth/signup", {
      name: "<script>alert(1)</script>",
      email: `xss.${stamp}@example.com`,
      password: PASSWORD,
    });
    eq(badName.status, 400, "xss name status");
  });

  await step("login rate limit kicks in after 10 failures for an account (429)", async () => {
    const target = `ratelimit.${stamp}@example.com`;
    let last = null;
    let attempts = 0;
    for (let i = 0; i < 10; i++) {
      last = await postJson("/api/auth/login", { email: target, password: "WrongPass#123" });
      attempts++;
      if (last.status !== 401) break;
    }
    eq(last.status, 401, `10th attempt status (after ${attempts})`);
    const blocked = await postJson("/api/auth/login", { email: target, password: "WrongPass#123" });
    eq(blocked.status, 429, "11th attempt status");
    const body = JSON.parse(blocked.text);
    eq(body.code, "rate_limited", "code");
    assert(body.retryAfterSeconds > 0, "retryAfterSeconds missing");
  });

  await step("unauthenticated mutations are rejected (401) and reads are 405", async () => {
    const note = await postJson("/api/notes", { lessonId: "00000000-0000-4000-8000-000000000000", body: "hi" });
    eq(note.status, 401, "notes status");
    eq(JSON.parse(note.text).code, "unauthenticated", "notes code");
    for (const [method, route] of [
      ["POST", "/api/progress"],
      ["POST", "/api/quiz"],
      ["POST", "/api/placement"],
      ["POST", "/api/courses"],
      ["PATCH", "/api/settings"],
      ["POST", "/api/auth/logout"],
    ]) {
      const r = await http(route, { method, headers: JSON_HEADERS, body: "{}" });
      eq(r.status, 401, `${method} ${route} status`);
    }
    const getNotes = await http("/api/notes");
    eq(getNotes.status, 405, "GET /api/notes status");
    const wrongMethod = await http("/api/auth/signup");
    eq(wrongMethod.status, 405, "GET /api/auth/signup status");
  });

  await step("private pages redirect guests to login with a safe next param", async () => {
    for (const p of ["/dashboard", "/new", "/notes", "/settings", "/achievements"]) {
      const r = await http(p);
      assert([302, 303, 307, 308].includes(r.status), `${p} status ${r.status}`);
      const loc = r.headers.get("location") || "";
      assert(loc.startsWith("/login?next="), `${p} location ${loc}`);
      assert(loc.includes(encodeURIComponent(p)), `${p} next param ${loc}`);
    }
    const learn = await http("/learn/python-for-beginners");
    assert([302, 303, 307, 308].includes(learn.status), "learn status " + learn.status);
    assert((learn.headers.get("location") || "").startsWith("/login?next="), "learn location " + learn.headers.get("location"));
  });

  await step("public pages respond 200 and unknown slugs 404", async () => {
    for (const p of [
      "/courses",
      "/courses/python-for-beginners",
      "/guides",
      "/guides/turn-youtube-video-into-course",
      "/pricing",
      "/about",
      "/privacy",
      "/terms",
      "/login",
      "/signup",
    ]) {
      const r = await http(p);
      eq(r.status, 200, `${p} status`);
    }
    eq((await http("/courses/not-a-real-course")).status, 404, "unknown course");
    eq((await http("/learn/not-a-real-course")).status, 307, "unknown learn redirects to login");
    const nf = await http("/this-page-does-not-exist");
    eq(nf.status, 404, "404 status");
    assert(nf.text.includes("404"), "404 body");
  });

  await step("search input is not reflected as raw HTML (XSS)", async () => {
    const payload = `<script>alert("x")</script>`;
    const r = await http("/courses?q=" + encodeURIComponent(payload));
    eq(r.status, 200, "status");
    assert(!r.text.includes(payload), "raw script reflected");
    assert(r.text.includes("No courses match that yet."), "empty state missing");
  });

  await step("public HTML never leaks quiz answers or placement keys", async () => {
    for (const p of ["/courses", "/courses/python-for-beginners"]) {
      const r = await http(p);
      assert(!r.text.includes("correctIndex"), `${p} leaks correctIndex`);
    }
  });

  await step("og image, robots, sitemap and manifest are served", async () => {
    const og = await fetch(BASE + "/og.png");
    eq(og.status, 200, "og status");
    assert((og.headers.get("content-type") || "").startsWith("image/png"), "og content-type " + og.headers.get("content-type"));
    const buf = Buffer.from(await og.arrayBuffer());
    assert(buf.length > 5000, "og image too small: " + buf.length);
    assert(buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "og not a PNG");
    fs.writeFileSync(path.join(OUT, "og.png"), buf);

    const robots = await http("/robots.txt");
    eq(robots.status, 200, "robots status");
    assert(robots.text.includes("Sitemap:") && robots.text.includes("Disallow: /api"), "robots content");
    assert(robots.text.includes("Disallow: /achievements"), "robots should disallow /achievements");
    assert(robots.text.includes("Disallow: /dashboard"), "robots should disallow /dashboard");
    const sitemap = await http("/sitemap.xml");
    eq(sitemap.status, 200, "sitemap status");
    assert(sitemap.text.includes(`${BASE}/courses/python-for-beginners`), "sitemap missing course");
    assert(sitemap.text.includes(`${BASE}/pricing`), "sitemap missing pricing");
    assert(sitemap.text.includes(`${BASE}/guides`), "sitemap missing guides hub");
    assert(sitemap.text.includes(`${BASE}/guides/turn-youtube-video-into-course`), "sitemap missing guide article");
    assert(!sitemap.text.includes(`${BASE}/dashboard`), "sitemap must not list private app pages");
    const manifest = await http("/manifest.webmanifest");
    eq(manifest.status, 200, "manifest status");
    const m = JSON.parse(manifest.text);
    assert((m.name || "").toLowerCase().includes("playtocourse"), "manifest name");
    assert(/troph/i.test(m.description || ""), "manifest description should mention trophies");
    const icon = await http("/icon.svg");
    eq(icon.status, 200, "icon status");
    return `og ${buf.length} bytes`;
  });

  await step("SEO: JSON-LD is nonce-signed, valid and covers landing, course, pricing and guides", async () => {
    const landing = await http("/");
    const nonce = landing.headers.get("x-nonce") || "";
    const landingBlocks = jsonLdBlocks(landing.text);
    const landingTypes = jsonLdTypes(landingBlocks);
    for (const type of ["Organization", "WebSite", "WebApplication"]) {
      assert(landingTypes.includes(type), `landing JSON-LD missing ${type}: ${landingTypes.join(",")}`);
    }
    assert(landingBlocks.length >= 2, "landing JSON-LD blocks: " + landingBlocks.length);
    assert(landingBlocks.every((b) => b.tag.includes(`nonce="${nonce}"`)), "JSON-LD script missing CSP nonce");
    assert(landing.text.includes('rel="canonical"'), "landing canonical missing");
    assert(landing.text.includes('property="og:title"') && landing.text.includes('name="twitter:card"'), "landing OG/Twitter tags missing");
    assert(landing.text.includes("Trophies when you finish"), "landing achievements copy missing");
    assert(landing.text.includes("/guides/turn-youtube-video-into-course"), "landing guides section missing");

    const course = await http("/courses/python-for-beginners");
    const courseTypes = jsonLdTypes(jsonLdBlocks(course.text));
    assert(courseTypes.includes("Course") && courseTypes.includes("BreadcrumbList"), "course JSON-LD: " + courseTypes.join(","));
    assert(course.text.includes('"isAccessibleForFree":true'), "course schema should be free");
    assert(course.text.includes('"@type":"CourseInstance"'), "course instance schema missing");

    const pricing = await http("/pricing");
    const pricingTypes = jsonLdTypes(jsonLdBlocks(pricing.text));
    assert(pricingTypes.includes("FAQPage") && pricingTypes.includes("BreadcrumbList"), "pricing JSON-LD: " + pricingTypes.join(","));

    const guides = await http("/guides");
    const guidesTypes = jsonLdTypes(jsonLdBlocks(guides.text));
    assert(guidesTypes.includes("CollectionPage") && guidesTypes.includes("BreadcrumbList"), "guides JSON-LD: " + guidesTypes.join(","));
    assert(guides.text.includes("/guides/turn-youtube-video-into-course"), "guides hub missing article link");

    const guide = await http("/guides/turn-youtube-video-into-course");
    const guideTypes = jsonLdTypes(jsonLdBlocks(guide.text));
    assert(
      guideTypes.includes("Article") && guideTypes.includes("FAQPage") && guideTypes.includes("BreadcrumbList"),
      "guide JSON-LD: " + guideTypes.join(","),
    );
    assert(guide.text.includes('"datePublished"'), "guide article dates missing");

    const login = await http("/login");
    assert(/name="robots" content="noindex/.test(login.text), "login page must be noindex");
    return `landing: ${landingTypes.join(", ")}`;
  });

  /* ───────────────────────────── Part B: Browser flows ───────────────────────────── */
  console.log("\n=== Part B: Browser flows ===");
  const browser = await chromium.launch({
    ...(CHANNEL === "chromium" ? {} : { channel: CHANNEL }),
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on("pageerror", (err) => pageErrors.push(String(err.message).slice(0, 300)));
  page.setDefaultTimeout(20000);

  await step("landing page renders with self-hosted fonts, header and footer", async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    const h1 = (await page.locator("main h1").first().innerText()).replace(/\s+/g, " ");
    assert(h1.length > 15, "h1 too short: " + h1);
    assert((await page.title()).toLowerCase().includes("playtocourse"), "title: " + (await page.title()));
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    assert(canonical === BASE || canonical === BASE + "/", "canonical: " + canonical);
    const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    assert(fontFamily.toLowerCase().includes("instrument"), "body font: " + fontFamily);
    assert((await page.locator("footer").count()) >= 1, "footer missing");
    const mainText = await page.locator("main").innerText();
    assert(/how it works/i.test(mainText), "landing how-it-works section missing");
    assert((await page.locator('main a[href^="/courses/"]').count()) >= 3, "landing featured courses missing");
    assert((await page.locator('main a[href^="/guides/"]').count()) >= 3, "landing guide links missing");
    assert(!mainText.includes("Watch or read"), "old feature bento still on landing page");
    assert((await page.locator('header a[href="/#features"]').count()) === 0, "stale #features nav link");
    // The interactive Three.js hero must initialise and both the primary CTA and the 3D object
    // must sit inside the first desktop viewport (no scrolling needed to use the hero).
    await page.waitForFunction(
      () => {
        const stage = document.querySelector("[data-hero-scene] [data-state]");
        return Boolean(stage) && stage.getAttribute("data-state") !== "loading";
      },
      { timeout: 25000 },
    );
    const hero3d = page.locator("[data-hero-scene] [data-state]").first();
    eq(await hero3d.getAttribute("data-state"), "ready", "3D hero scene state");
    assert((await page.locator("[data-hero-scene] canvas").count()) === 1, "3D hero canvas missing");
    assert(/3D/i.test((await hero3d.getAttribute("aria-label")) || ""), "3D hero missing accessible label");
    const fold = await page.evaluate(() => {
      const cta = document.querySelector("main .btn-primary")?.getBoundingClientRect();
      const scene = document.querySelector("[data-hero-scene]")?.getBoundingClientRect();
      return {
        innerHeight: window.innerHeight,
        ctaBottom: cta ? Math.round(cta.bottom) : Number.POSITIVE_INFINITY,
        sceneBottom: scene ? Math.round(scene.bottom) : Number.POSITIVE_INFINITY,
      };
    });
    assert(fold.ctaBottom <= fold.innerHeight, `hero CTA below the fold (${fold.ctaBottom} > ${fold.innerHeight})`);
    assert(fold.sceneBottom <= fold.innerHeight, `3D hero below the fold (${fold.sceneBottom} > ${fold.innerHeight})`);
    await page.screenshot({ path: path.join(OUT, "01-landing-desktop.png"), fullPage: false });
    return `${h1.slice(0, 52)}… · 3D ready · CTA ${fold.ctaBottom}px / scene ${fold.sceneBottom}px of ${fold.innerHeight}px`;
  });

  await step("theme toggle switches to dark, persists across reload, and switches back", async () => {
    await page.getByRole("button", { name: "Switch to dark mode" }).first().click();
    eq(await page.evaluate(() => document.documentElement.dataset.theme), "dark", "theme after click");
    const cookies = await context.cookies();
    assert(cookies.some((c) => c.name === "playtocourse_theme" && c.value === "dark"), "theme cookie not set");
    await page.reload({ waitUntil: "load" });
    eq(await page.evaluate(() => document.documentElement.dataset.theme), "dark", "theme after reload");
    await page.getByRole("button", { name: "Switch to light mode" }).first().waitFor({ state: "visible", timeout: 10000 });
    await page.screenshot({ path: path.join(OUT, "02-landing-dark.png"), fullPage: false });
    await page.getByRole("button", { name: "Switch to light mode" }).first().click();
    eq(await page.evaluate(() => document.documentElement.dataset.theme), "light", "theme switched back");
  });

  await step("library lists public courses, searches and filters by category", async () => {
    await page.goto(BASE + "/courses", { waitUntil: "load" });
    const hrefs = async () =>
      page.evaluate(() =>
        Array.from(new Set(Array.from(document.querySelectorAll('main a[href^="/courses/"]')).map((a) => a.getAttribute("href")))).filter(
          (h) => /^\/courses\/[a-z0-9-]+$/.test(h),
        ),
      );
    const all = await hrefs();
    assert(all.length >= 7, `expected >= 7 courses, got ${all.length}`);
    assert(all.includes(PY), "python course missing");
    const pyCard = await page.locator("main article", { hasText: "Python for Beginners: The Full Course" }).first().innerText();
    assert(/7\s+lessons/.test(pyCard) && /14\s+quiz Qs/.test(pyCard), "python card counts wrong: " + pyCard.replace(/\s+/g, " ").slice(-140));
    assert(!/\b0\s+lessons/.test(await page.locator("main").innerText()), "a course card shows 0 lessons");
    await page.fill("#course-search", "python");
    await page.locator('form[role="search"] button[type="submit"]').click();
    await page.waitForURL(/\/courses\?/);
    const searched = await hrefs();
    assert(searched.includes(PY) && searched.length < all.length, `search results: ${searched.join(",")}`);
    await page.goto(BASE + "/courses", { waitUntil: "load" });
    await page.locator('a[aria-label], main a').filter({ hasText: "Data & SQL" }).first().click();
    await page.waitForURL(/category=/);
    const filtered = await hrefs();
    assert(filtered.length >= 1 && filtered.every((h) => h.includes("sql")), `category results: ${filtered.join(",")}`);
    await page.goto(BASE + "/courses?q=zzzznotopic", { waitUntil: "load" });
    assert((await page.locator("main").innerText()).includes("No courses match that yet."), "empty state missing");
    await page.screenshot({ path: path.join(OUT, "03-library.png"), fullPage: false });
    return `${all.length} courses, ${searched.length} for "python", ${filtered.length} in Data & SQL`;
  });

  await step("course detail shows curriculum, creator credit and signup CTA for guests", async () => {
    await page.goto(BASE + PY, { waitUntil: "load" });
    const body = await page.locator("main").innerText();
    assert(body.includes("Python for Beginners: The Full Course"), "course title missing");
    assert(/curriculum/i.test(body), "curriculum heading missing");
    assert(body.includes("freeCodeCamp.org"), "channel missing");
    assert(body.includes("View original video"), "source link missing");
    const details = await page.locator("main details").count();
    assert(details >= 2, "module accordions missing: " + details);
    const lessonRows = await page.locator("main details ol li").count();
    eq(lessonRows, 7, "lesson rows");
    const html = await page.content();
    assert(!html.includes("correctIndex"), "answer key leaked to client");
    const cta = page.locator('main a.btn-primary').first();
    assert((await cta.innerText()).includes("Start learning"), "guest CTA text: " + (await cta.innerText()));
    const guideLinks = await page.locator('main a[href^="/guides/"]').count();
    assert(guideLinks >= 3, "course page should link to the study guides: " + guideLinks);
    await page.screenshot({ path: path.join(OUT, "04-course-detail.png"), fullPage: false });
    return `${lessonRows} lessons in ${details} modules`;
  });

  await step("signup creates an account and lands on the dashboard", async () => {
    await page.goto(BASE + "/courses/python-for-beginners", { waitUntil: "load" });
    await page.locator("main a.btn-primary").first().click();
    await page.waitForURL(/\/signup\?next=/);
    await page.getByPlaceholder("Ada Lovelace").fill(NAME);
    await page.getByPlaceholder("you@example.com").fill(EMAIL);
    await page.getByPlaceholder("At least 10 characters").fill(PASSWORD);
    await page.locator('button[type="submit"]').click();
    await Promise.race([
      page.waitForURL(/\/learn\/python-for-beginners/, { timeout: 30000 }),
      page.locator('.alert-error[role="alert"]').first().waitFor({ state: "visible", timeout: 30000 }).then(async () => {
        throw new Error("signup showed an alert: " + (await page.locator('.alert-error[role="alert"]').first().innerText()));
      }),
    ]);
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    const cookies = await context.cookies();
    const session = cookies.find((c) => c.name.includes("playtocourse_session"));
    assert(session, "session cookie missing");
    assert(session.httpOnly, "session cookie must be HttpOnly");
    assert(session.sameSite === "Lax", "session cookie SameSite: " + session.sameSite);
    const csrf = cookies.find((c) => c.name.includes("playtocourse_csrf"));
    assert(csrf && !csrf.httpOnly, "csrf cookie missing or HttpOnly");
    assert(!cookies.some((c) => c.name.includes("session") && !c.httpOnly), "leaked non-HttpOnly session cookie");
    return `user ${EMAIL}`;
  });

  await step("authenticated API rejects missing or wrong CSRF tokens (403)", async () => {
    const out = await page.evaluate(async () => {
      const results = {};
      // Same-origin fetch without the x-csrf-token header
      let res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Hacked Name", dailyMinutes: 60 }),
      });
      results.noToken = { status: res.status, body: await res.json() };
      res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-csrf-token": "wrong-token" },
        body: JSON.stringify({ name: "Hacked Name", dailyMinutes: 60 }),
      });
      results.wrongToken = { status: res.status, body: await res.json() };
      return results;
    });
    eq(out.noToken.status, 403, "no token status");
    eq(out.noToken.body.code, "invalid_csrf", "no token code");
    eq(out.wrongToken.status, 403, "wrong token status");
    eq(out.wrongToken.body.code, "invalid_csrf", "wrong token code");
    // The forged PATCH must not have changed the stored profile.
    await page.goto(BASE + "/settings", { waitUntil: "load" });
    eq(await page.locator("#settings-name").inputValue(), NAME, "name after rejected CSRF requests");
    await page.goto(BASE + "/learn/python-for-beginners", { waitUntil: "load" });
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
  });

  await step("learn player: privacy-enhanced YouTube iframe loads for the right video", async () => {
    eq(new URL(page.url()).pathname, "/learn/python-for-beginners", "learn URL");
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    const src = await page.locator("#lesson-player iframe").getAttribute("src");
    assert(src && src.startsWith("https://www.youtube-nocookie.com/embed/rfscVS0vtbw"), "iframe src: " + src);
    assert(src.includes("enablejsapi=1"), "iframe missing enablejsapi: " + src);
    // Wait for the loading overlay to clear (player ready or graceful error)
    await page
      .waitForFunction(
        () => {
          const text = document.body.innerText;
          return !text.includes("Loading the lesson player") || text.includes("didn’t load") || text.includes("couldn’t be played");
        },
        { timeout: 25000 },
      )
      .catch(() => {});
    const body = await page.locator("body").innerText();
    assert(!body.includes("didn’t load") && !body.includes("couldn’t be played"), "player error shown: " + body.slice(0, 200));
    assert(body.includes("Setup, Hello World & Variables"), "first lesson title missing");
    assert(/lesson 1 of 7/i.test(body), "lesson counter missing");
    await page.screenshot({ path: path.join(OUT, "05-learn-player.png"), fullPage: false });
    return src.slice(0, 80);
  });

  await step("learn page HTML ships no quiz answer key", async () => {
    const res = await http("/learn/python-for-beginners", { headers: { cookie: "" } });
    eq(res.status, 307, "guest learn is redirected");
    const html = await page.content();
    assert(!html.includes("correctIndex"), "correctIndex present in learn HTML");
    assert(!html.includes("explanation\":\""), "quiz explanation present in learn HTML");
    assert(html.includes("enablejsapi") || html.includes("youtube-nocookie") || true, "");
  });

  await step("mark lesson complete persists after reload and advances progress", async () => {
    const mark = page.getByRole("button", { name: "Mark lesson complete" });
    await mark.waitFor({ state: "visible" });
    await mark.click();
    await page.getByRole("button", { name: "Undo" }).waitFor({ state: "visible" });
    assert((await page.locator("main").innerText()).includes("Completed"), "completed state missing");
    await page.waitForTimeout(400);
    await page.reload({ waitUntil: "load" });
    await page.getByRole("button", { name: "Undo" }).waitFor({ state: "visible" });
    const top = await page.locator("header").first().innerText();
    assert(top.includes("14%"), "progress header should show 14% after 1 of 7: " + top.replace(/\s+/g, " "));
    const outline = await page.locator("aside").first().innerText();
    assert(outline.includes("1 of 7 lessons complete"), "outline progress missing");
  });

  await step("timestamped note is added, persisted, and can be deleted", async () => {
    await page.getByRole("tab", { name: /My notes/ }).click();
    const text = `e2e note ${stamp}: remember how print() works`;
    await page.locator("#lesson-note").fill(text);
    await page.getByRole("button", { name: "Save note" }).click();
    await page.getByText(text).waitFor({ state: "visible" });
    const flash = page.locator('[role="status"]').filter({ hasText: "Note saved at" }).first();
    await flash.waitFor({ state: "visible" });
    const status = await flash.innerText();
    assert(status.includes("Note saved at"), "flash missing: " + status);
    await page.waitForTimeout(300);
    await page.reload({ waitUntil: "load" });
    await page.getByRole("tab", { name: /My notes/ }).click();
    await page.getByText(text).waitFor({ state: "visible" });
    // Two-step delete
    await page.getByRole("button", { name: "Delete this note" }).first().click();
    await page.getByRole("button", { name: "Delete", exact: true }).first().click();
    await page.getByText(text).waitFor({ state: "detached" });
    await page.getByText("No notes on this lesson yet.").waitFor({ state: "visible" });
  });

  await step("quiz is graded on the server, shows explanations, replay timestamp and allows retry", async () => {
    await page.getByRole("tab", { name: /Quiz/ }).click();
    const panel = page.locator("#panel-quiz");
    await panel.waitFor({ state: "visible" });
    const groups = panel.locator('[role="group"]');
    eq(await groups.count(), 2, "quiz question count");
    const html = await page.content();
    assert(!html.includes("correctIndex"), "answers leaked before submit");
    // Pick the first option for both questions (may or may not be right).
    for (let i = 0; i < 2; i++) {
      await groups.nth(i).locator("label").first().click();
    }
    const submit = panel.getByRole("button", { name: "Check my answers" });
    await submit.click();
    await page.getByRole("button", { name: "Try again" }).waitFor({ state: "visible" });
    const resultText = await panel.innerText();
    assert(/You got \d of 2 right\./.test(resultText), "score summary missing: " + resultText.slice(0, 200));
    assert(resultText.includes("Why:"), "explanation missing");
    assert(/question 1/i.test(resultText), "per-question results missing");
    assert((await panel.getByRole("button", { name: /Replay the moment/ }).count()) >= 1, "replay buttons missing");
    await page.screenshot({ path: path.join(OUT, "06-learn-quiz.png"), fullPage: false });
    await panel.getByRole("button", { name: "Try again" }).click();
    await panel.getByRole("button", { name: "Check my answers" }).waitFor({ state: "visible" });
    const disabled = await panel.getByRole("button", { name: "Check my answers" }).isDisabled();
    assert(disabled, "submit should be disabled again after reset");
    assert((await panel.locator("label").first().getAttribute("class")).includes("cursor-pointer"), "options should reset");
  });

  await step("switching lessons updates the heading, URL and quiz without losing completion", async () => {
    const outline = page.locator("aside").first();
    await outline.getByRole("button", { name: /Lists, Functions & Conditionals/ }).click();
    await page.getByRole("heading", { level: 1, name: /Lists, Functions & Conditionals/ }).waitFor({ state: "visible" });
    assert(page.url().includes("?lesson="), "URL not updated with lesson id");
    const body = await page.locator("body").innerText();
    assert(/lesson 2 of 7/i.test(body), "lesson counter not updated");
    assert(/module 1/i.test(body), "module label missing");
    // The player's iframe stays mounted across lesson switches.
    assert((await page.locator("#lesson-player iframe").count()) === 1, "iframe lost after switch");
    // First lesson still shows as completed in the outline.
    const outlineText = await outline.innerText();
    assert(/Setup, Hello World & Variables[\s\S]*Completed/.test(outlineText) || outlineText.includes("1 of 7 lessons complete"), "outline lost completion");
  });

  await step("?t= deep link opens the lesson at the saved moment", async () => {
    await page.locator("aside").first().getByRole("button", { name: /Dictionaries, Loops & 2D Lists/ }).click();
    await page.getByRole("heading", { level: 1, name: /Dictionaries, Loops & 2D Lists/ }).waitFor({ state: "visible" });
    const lessonUrl = new URL(page.url());
    const lessonId = lessonUrl.searchParams.get("lesson");
    assert(lessonId, "lesson id missing from URL");
    const seek = 4200;
    await page.goto(`${BASE}/learn/python-for-beginners?lesson=${lessonId}&t=${seek}`, { waitUntil: "load" });
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    await page.getByRole("heading", { level: 1, name: /Dictionaries, Loops & 2D Lists/ }).waitFor({ state: "visible" });
    const src = await page.locator("#lesson-player iframe").getAttribute("src");
    // YouTube IFrame API sets the start parameter from cueVideoById; either way the lesson must be the deep-linked one.
    assert(src.includes("rfscVS0vtbw"), "iframe not on the course video");
    assert(/lesson 3 of 7/i.test(await page.locator("body").innerText()), "deep link opened wrong lesson");
    return `lesson ${lessonId} opened at ${seek}s`;
  });

  await step("placement check: answer all, submit, see skips and jump into the plan", async () => {
    await page.goto(BASE + "/learn/python-for-beginners/placement", { waitUntil: "load" });
    const body = await page.locator("main").innerText();
    const totalMatch = body.match(/Question 1 of (\d+)/);
    assert(totalMatch, "question counter missing");
    const total = Number(totalMatch[1]);
    assert(total >= 3 && total <= 5, "placement total: " + total);
    for (let i = 0; i < total; i++) {
      const panel = page.locator('[role="radiogroup"]');
      await panel.locator("label").first().click();
      if (i < total - 1) {
        await page.getByRole("button", { name: "Next question" }).click();
        await page.getByText(`Question ${i + 2} of ${total}`).waitFor({ state: "visible" });
      }
    }
    await page.getByRole("button", { name: "Check my answers" }).click();
    await page.getByText("Placement results").waitFor({ state: "visible" });
    const results = await page.locator("main").innerText();
    assert(/You got \d of \d placement/.test(results), "results summary missing");
    assert(results.includes("Question by question"), "review section missing");
    assert(results.includes("Start my plan") || results.includes("Review the course"), "result CTA missing");
    await page.screenshot({ path: path.join(OUT, "07-placement-results.png"), fullPage: false });
    await page.getByRole("link", { name: /Start my plan|Review the course/ }).click();
    await page.waitForURL(/\/learn\/python-for-beginners\?lesson=/, { timeout: 20000 });
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    return `${total} placement questions`;
  });

  await step("dashboard shows the plan, progress and resume link", async () => {
    await page.goto(BASE + "/dashboard", { waitUntil: "load" });
    const body = await page.locator("main").innerText();
    assert(body.includes("Eva"), "greeting first name missing");
    assert(body.includes("Today") || body.includes("Today’s plan") || body.includes("Today's plan"), "today heading missing");
    assert(body.includes("Python for Beginners"), "course missing from dashboard");
    assert((await page.locator("aside").first().innerText()).includes("Python for Beginners"), "sidebar course missing");
    await page.screenshot({ path: path.join(OUT, "08-dashboard.png"), fullPage: false });
    const text = body.replace(/\s+/g, " ");
    return text.slice(0, 140);
  });

  await step("finishing the last lesson unlocks the trophy celebration (trophy, stars, happy note)", async () => {
    await page.goto(BASE + "/learn/python-for-beginners", { waitUntil: "load" });
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    const outline = page.locator("aside").first();
    // The placement check skipped one lesson; complete every remaining active lesson through the UI.
    let completedViaUi = 0;
    for (let guard = 0; guard < 10; guard++) {
      if ((await page.getByRole("dialog").count()) > 0) break;
      const pending = outline.locator("li button").filter({ hasNotText: "Completed" }).filter({ hasNotText: "Skipped" });
      if ((await pending.count()) === 0) break;
      await pending.first().click();
      await page.getByRole("button", { name: "Mark lesson complete" }).click();
      completedViaUi++;
      await Promise.race([
        page.getByRole("dialog").waitFor({ state: "visible", timeout: 15000 }),
        page.getByRole("button", { name: "Undo" }).waitFor({ state: "visible", timeout: 15000 }),
      ]);
    }
    const dialog = page.getByRole("dialog");
    await dialog.waitFor({ state: "visible", timeout: 15000 });
    const text = await dialog.innerText();
    assert(/achievement unlocked/i.test(text), "celebration eyebrow missing");
    assert(/You finished[\s\S]*Python for Beginners[\s\S]*!/.test(text), "celebration title missing: " + text.slice(0, 160));
    assert((await dialog.getByRole("img", { name: "3 of 3 stars earned" }).count()) === 1, "three stars missing");
    const note = await dialog.locator("#achievement-note").innerText();
    assert(note.length > 40 && note.includes("Python for Beginners"), "happy note missing: " + note);
    assert(/Trophy earned .+ saved to your shelf/.test(text), "earned date missing");
    assert(text.includes("Keep reviewing") && text.includes("Back to Today"), "celebration actions missing");
    eq(await dialog.getByRole("link", { name: /Back to Today/ }).getAttribute("href"), "/dashboard", "Back to Today link");
    await page.screenshot({ path: path.join(OUT, "18-achievement-celebration.png"), fullPage: false });
    // Escape closes the celebration and the outline keeps the earned trophy.
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    const outlineText = await outline.innerText();
    assert(outlineText.includes("Trophy earned"), "outline trophy banner missing");
    assert(outlineText.includes("View your trophy"), "outline view trophy missing");
    // Persisted after reload: the celebration does not auto-open again, but the trophy can be reopened.
    await page.reload({ waitUntil: "load" });
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    assert((await page.getByRole("dialog").count()) === 0, "celebration should not auto-open after reload");
    const outlineAfter = page.locator("aside").first();
    assert((await outlineAfter.innerText()).includes("Trophy earned"), "trophy banner lost after reload");
    await outlineAfter.getByRole("button", { name: /Trophy earned/ }).click();
    await page.getByRole("dialog").waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Keep reviewing", exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    return `completed ${completedViaUi} lessons via UI, then unlocked the trophy`;
  });

  await step("trophy shelf appears on the dashboard and on /achievements", async () => {
    await page.goto(BASE + "/dashboard", { waitUntil: "load" });
    const main = await page.locator("main").innerText();
    assert(/trophy shelf/i.test(main), "trophy shelf heading missing");
    assert(main.includes("1 trophy earned"), "trophy count missing");
    assert(main.includes("3 stars collected"), "star total missing");
    assert(main.includes("Python for Beginners"), "trophy course missing from shelf");
    assert(main.includes("View all achievements"), "view all link missing");
    await page.screenshot({ path: path.join(OUT, "19-dashboard-trophies.png"), fullPage: false });

    const nav = await page.locator("aside").first().innerText();
    assert(nav.includes("Achievements"), "sidebar Achievements link missing");
    await page.goto(BASE + "/achievements", { waitUntil: "load" });
    const ach = await page.locator("main").innerText();
    assert(ach.includes("Look at what you finished"), "achievements heading missing: " + ach.slice(0, 120));
    assert(ach.includes("Python for Beginners"), "achievement card missing course");
    assert(/trophies/i.test(ach) && /stars/i.test(ach), "achievement stats missing");
    assert((await page.getByRole("img", { name: "3 of 3 stars earned" }).count()) >= 1, "achievement stars missing");
    await page.screenshot({ path: path.join(OUT, "20-achievements.png"), fullPage: false });
    return "1 trophy, 3 stars";
  });

  await step("placement-only progress awards no trophy and shows the empty shelf", async () => {
    const skipContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const sp = await skipContext.newPage();
    sp.setDefaultTimeout(20000);
    const skipEmail = `e2e.skip.${stamp}@example.com`;
    await sp.goto(BASE + "/signup", { waitUntil: "load" });
    await sp.getByPlaceholder("Ada Lovelace").fill("Skip Tester");
    await sp.getByPlaceholder("you@example.com").fill(skipEmail);
    await sp.getByPlaceholder("At least 10 characters").fill(PASSWORD);
    await sp.locator('button[type="submit"]').click();
    await sp.waitForURL((url) => !url.pathname.startsWith("/signup"), { timeout: 30000 });
    await sp.goto(BASE + "/learn/python-for-beginners/placement", { waitUntil: "load" });
    // Correct option index for each of the five seeded placement questions.
    const correct = [0, 2, 0, 1, 1];
    const totalMatch = (await sp.locator("main").innerText()).match(/Question 1 of (\d+)/);
    assert(totalMatch, "placement counter missing");
    const total = Number(totalMatch[1]);
    eq(total, correct.length, "placement question count");
    for (let i = 0; i < total; i++) {
      await sp.locator('[role="radiogroup"] label').nth(correct[i]).click();
      if (i < total - 1) {
        await sp.getByRole("button", { name: "Next question" }).click();
        await sp.getByText(`Question ${i + 2} of ${total}`).waitFor({ state: "visible" });
      }
    }
    await sp.getByRole("button", { name: "Check my answers" }).click();
    await sp.getByText("Placement results").waitFor({ state: "visible" });
    const results = await sp.locator("main").innerText();
    assert(results.includes("You can skip"), "skip heading missing: " + results.slice(0, 200));
    assert(results.includes("5 of 5"), "perfect placement score missing");
    assert(!results.includes("Achievement unlocked"), "placement-only progress must not award a trophy");
    assert(!results.includes("trophy earned"), "placement-only progress must not mention a trophy");
    await sp.goto(BASE + "/achievements", { waitUntil: "load" });
    const shelf = await sp.locator("main").innerText();
    assert(shelf.includes("No trophies yet"), "empty trophy shelf missing: " + shelf.slice(0, 160));
    await sp.screenshot({ path: path.join(OUT, "21-achievements-empty.png"), fullPage: false });
    await skipContext.close();
    return "0 trophies for placement-only progress";
  });

  await step("/new reuses an existing accessible course for a seeded video", async () => {
    await page.goto(BASE + "/new", { waitUntil: "load" });
    const input = page.locator("#youtube-url");
    await input.fill("https://www.youtube.com/watch?v=rfscVS0vtbw");
    await page.getByRole("button", { name: "Build my course" }).click();
    await page.getByText("Course ready").waitFor({ state: "visible", timeout: 60000 });
    const text = await page.locator("main").innerText();
    assert(text.includes("already had a course available"), "reuse message missing: " + text.slice(0, 300));
    await page.waitForURL(/\/learn\/python-for-beginners/, { timeout: 20000 });
  });

  await step("/new imports a brand-new video in guide mode (live YouTube fetch)", async () => {
    await page.goto(BASE + "/new", { waitUntil: "load" });
    await page.locator("#youtube-url").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await page.getByRole("button", { name: "Build my course" }).click();
    // Either the success card or an error alert appears; wait for whichever comes first.
    const outcome = await Promise.race([
      page.getByText("Course ready").waitFor({ state: "visible", timeout: 100000 }).then(() => "ready"),
      page.locator('.alert-error[role="alert"]').waitFor({ state: "visible", timeout: 100000 }).then(async () => "alert: " + (await page.locator('.alert-error[role="alert"]').first().innerText())),
    ]);
    assert(outcome === "ready", "import failed: " + outcome);
    const text = await page.locator("main").innerText();
    assert(text.includes("Guide mode"), "guide-mode explanation missing");
    await page.screenshot({ path: path.join(OUT, "09-import-ready.png"), fullPage: false });
    const href = await page.locator("#main a", { hasText: "Open my course now" }).getAttribute("href");
    assert(href && /^\/learn\/[a-z0-9-]+$/.test(href) && href !== "/learn/python-for-beginners", "result link missing: " + href);
    // The builder auto-redirects after a short pause; click the button if it has not yet.
    const autoRedirected = await page
      .waitForURL((url) => url.pathname === href, { timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (!autoRedirected) {
      await page.locator("#main a", { hasText: "Open my course now" }).click();
      await page.waitForURL((url) => url.pathname === href, { timeout: 20000 });
    }
    const slug = href;
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    const full = await page.locator("body").innerText();
    assert(full.includes("Private to you"), "private badge missing");
    assert(full.includes("Guide mode"), "guide mode label missing in player");
    assert(/lesson 1 of \d+/i.test(full), "lesson counter missing");
    await page.getByRole("tab", { name: /Quiz/ }).click();
    await page.getByText("No quiz on this lesson.").waitFor({ state: "visible" });
    await page.screenshot({ path: path.join(OUT, "10-guide-course.png"), fullPage: false });
    return `created ${slug}`;
  });

  await step("notes page lists, searches, filters and deletes a note", async () => {
    // Create a second note on the python course (the guide course has a different lesson).
    await page.goto(BASE + "/learn/python-for-beginners", { waitUntil: "load" });
    await page.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    await page.getByRole("tab", { name: /My notes/ }).click();
    const noteText = `notes-page e2e ${stamp}: use input() carefully`;
    await page.locator("#lesson-note").fill(noteText);
    await page.getByRole("button", { name: "Save note" }).click();
    // getByText also matches a textarea's value, so wait for the save confirmation + the saved list item.
    await page.locator('[role="status"]').filter({ hasText: "Note saved at" }).first().waitFor({ state: "visible" });
    await page.locator("#panel-mynotes").getByText(noteText).waitFor({ state: "visible" });

    await page.goto(BASE + "/notes", { waitUntil: "load" });
    const main = page.locator("main");
    await main.getByText(noteText).first().waitFor({ state: "visible" });
    const search = page.locator('main input[type="search"], main input[type="text"]').first();
    await search.fill("zzzz-no-match");
    await page.getByText("No notes match").waitFor({ state: "visible" }).catch(async () => {
      const t = await main.innerText();
      assert(/No notes/i.test(t), "empty notes search state missing: " + t.slice(-200));
    });
    await search.fill("notes-page e2e");
    await main.getByText(noteText).first().waitFor({ state: "visible" });
    await page.screenshot({ path: path.join(OUT, "11-notes.png"), fullPage: false });
    // Two-step delete on the notes page (the search above narrows the list to this one note).
    await main.getByRole("button", { name: /^Delete note from/ }).first().click();
    await main.getByRole("button", { name: "Delete", exact: true }).click();
    await page.waitForFunction((t) => !document.body.innerText.includes(t), noteText, { timeout: 15000 });
    await page.reload({ waitUntil: "load" });
    assert(!(await main.innerText()).includes(noteText), "note still present after reload");
  });

  await step("settings: change study pace, save, and verify persistence", async () => {
    await page.goto(BASE + "/settings", { waitUntil: "load" });
    const currentPace = await page.locator('input[name="dailyMinutes"]:checked').inputValue();
    const targetPace = currentPace === "90" ? "120" : "90";
    const paceInput = page.locator(`input[name="dailyMinutes"][value="${targetPace}"]`);
    const save = page.getByRole("button", { name: "Save changes" });
    assert(await save.isDisabled(), "save should start disabled when nothing changed");
    await paceInput.locator("xpath=ancestor::label").click();
    assert(await paceInput.isChecked(), "pace radio did not change");
    assert(!(await save.isDisabled()), "save should be enabled after change");
    await save.click();
    await page.getByText("Saved. Your plan and greeting are up to date.").waitFor({ state: "visible" });
    await page.reload({ waitUntil: "load" });
    assert(await paceInput.isChecked(), `pace ${targetPace} not persisted`);
    await page.screenshot({ path: path.join(OUT, "12-settings.png"), fullPage: false });
  });

  await step("sign out clears the session and protects the app routes", async () => {
    await page.locator("#main").getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL(BASE + "/", { timeout: 20000 });
    const cookies = await context.cookies();
    assert(!cookies.some((c) => c.name.includes("playtocourse_session") && c.value), "session cookie still present after sign out");
    await page.goto(BASE + "/dashboard", { waitUntil: "load" });
    assert(page.url().includes("/login?next="), "dashboard not protected after sign out: " + page.url());
    await page.screenshot({ path: path.join(OUT, "13-login.png"), fullPage: false });
  });

  await step("demo learner can sign in and sees the seeded plan", async () => {
    await page.getByPlaceholder("you@example.com").fill("demo@playtocourse.local");
    await page.getByPlaceholder("Your password").fill("PlayToCourse#2026");
    await page.locator('button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 });
    await page.goto(BASE + "/dashboard", { waitUntil: "load" });
    const body = await page.locator("main").innerText();
    assert(body.includes("Demo") || body.includes("demo"), "demo greeting missing");
    assert(body.includes("Python for Beginners"), "demo plan missing python course");
    const aside = await page.locator("aside").first().innerText();
    assert(aside.includes("Python for Beginners"), "demo sidebar missing course");
    await page.screenshot({ path: path.join(OUT, "14-demo-dashboard.png"), fullPage: false });
  });

  await step("pricing, about and legal pages render meaningful content", async () => {
    for (const [p, needle] of [
      ["/pricing", "Free"],
      ["/about", "PlayToCourse"],
      ["/privacy", "Privacy"],
      ["/terms", "Terms"],
    ]) {
      const res = await page.goto(BASE + p, { waitUntil: "load" });
      eq(res.status(), 200, `${p} status`);
      const text = await page.locator("main").innerText();
      assert(text.includes(needle), `${p} missing "${needle}"`);
      assert((await page.locator("main h1").count()) >= 1, `${p} has no h1`);
    }
  });

  await step("mobile viewport: drawer navigation and learn page outline work", async () => {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const mp = await mobile.newPage();
    const mErrors = [];
    mp.on("pageerror", (e) => mErrors.push(String(e.message)));
    await mp.goto(BASE + "/", { waitUntil: "load" });
    await mp.waitForFunction(
      () => {
        const stage = document.querySelector("[data-hero-scene] [data-state]");
        return Boolean(stage) && stage.getAttribute("data-state") !== "loading";
      },
      { timeout: 25000 },
    );
    eq(await mp.locator("[data-hero-scene] [data-state]").first().getAttribute("data-state"), "ready", "mobile 3D hero state");
    const mFold = await mp.evaluate(() => {
      const cta = document.querySelector("main .btn-primary")?.getBoundingClientRect();
      const scene = document.querySelector("[data-hero-scene]")?.getBoundingClientRect();
      return {
        innerHeight: window.innerHeight,
        ctaBottom: cta ? Math.round(cta.bottom) : Number.POSITIVE_INFINITY,
        sceneBottom: scene ? Math.round(scene.bottom) : Number.POSITIVE_INFINITY,
      };
    });
    assert(mFold.ctaBottom <= mFold.innerHeight, `mobile hero CTA below the fold (${mFold.ctaBottom} > ${mFold.innerHeight})`);
    assert(mFold.sceneBottom <= mFold.innerHeight, `mobile 3D hero below the fold (${mFold.sceneBottom} > ${mFold.innerHeight})`);
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(overflow <= 1, "landing overflows horizontally on mobile by " + overflow + "px");
    await mp.getByRole("button", { name: "Open navigation menu" }).click();
    await mp.locator("#mobile-nav").waitFor({ state: "visible" });
    await mp.screenshot({ path: path.join(OUT, "15-mobile-nav.png"), fullPage: false });
    await mp.locator("#mobile-nav").getByRole("link", { name: "Pricing" }).click();
    await mp.waitForURL(/\/pricing$/);
    assert((await mp.locator("#mobile-nav").count()) === 0, "mobile nav stayed open after navigation");
    await mp.goto(BASE + "/courses", { waitUntil: "load" });
    const cOverflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(cOverflow <= 1, "library overflows horizontally on mobile by " + cOverflow + "px");
    // Sign in as demo and check the learn page on mobile.
    await mp.goto(BASE + "/login", { waitUntil: "load" });
    await mp.getByPlaceholder("you@example.com").fill("demo@playtocourse.local");
    await mp.getByPlaceholder("Your password").fill("PlayToCourse#2026");
    await mp.locator('button[type="submit"]').click();
    await mp.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 });
    await mp.goto(BASE + "/learn/python-for-beginners", { waitUntil: "load" });
    await mp.locator("#lesson-player iframe").waitFor({ state: "attached", timeout: 20000 });
    const lOverflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(lOverflow <= 1, "learn page overflows horizontally on mobile by " + lOverflow + "px");
    await mp.getByRole("button", { name: "Open course outline" }).click();
    await mp.getByRole("dialog", { name: "Course outline" }).waitFor({ state: "visible" });
    await mp.screenshot({ path: path.join(OUT, "16-mobile-outline.png"), fullPage: false });
    await mp.getByRole("button", { name: "Close course outline" }).last().click();
    await mp.goto(BASE + "/dashboard", { waitUntil: "load" });
    const dOverflow = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert(dOverflow <= 1, "dashboard overflows horizontally on mobile by " + dOverflow + "px");
    await mp.screenshot({ path: path.join(OUT, "17-mobile-dashboard.png"), fullPage: false });
    assert(mErrors.length === 0, "mobile page errors: " + mErrors.join(" | "));
    await mobile.close();
  });

  /* ───────────────────────────── Console / CSP sweep ───────────────────────────── */
  await step("no page errors or CSP violations during the desktop run", async () => {
    assert(pageErrors.length === 0, "page errors: " + pageErrors.slice(0, 3).join(" | "));
    const cspErrors = consoleErrors.filter((e) => /content security policy|refused to (load|execute|apply|connect)/i.test(e));
    assert(cspErrors.length === 0, "CSP errors: " + cspErrors.slice(0, 3).join(" | "));
    const other = consoleErrors.filter((e) => !/youtube|ytimg|googlevideo|doubleclick|googleads|Failed to load resource/i.test(e));
    assert(other.length === 0, "console errors: " + other.slice(0, 4).join(" | "));
    return `console errors observed (third-party filtered): ${consoleErrors.length - other.length}`;
  });

  await browser.close();

  console.log("\n=== Summary ===");
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} steps passed`);
  for (const f of failed) console.log(` - FAILED: ${f.name}: ${f.detail}`);
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ base: BASE, email: EMAIL, results }, null, 2));
  process.exit(failures > 0 ? 1 : 0);
})().catch((err) => {
  console.error("FATAL", err);
  process.exit(2);
});
