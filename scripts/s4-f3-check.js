#!/usr/bin/env node
/**
 * s4-f3 close check (S-214, S-215, S-216), on the web export. Synthetic storage only.
 *   node scripts/s4-f3-check.js expo/dist [--shots <dir>]   (exits 1 on a failure)
 *
 * 1. S-214: on /or/crisis/mh, tick step 1 and untick it: nothing is saved (gas:crisis:v1 empty) and /or shows no
 *    "Active events". Controls: tick 1, tick 2, untick 2, untick 1 keeps the event; Start, tick, untick keeps it; an
 *    untick 11 s after the tick (past the stray window) keeps the event and its start time.
 * 2. S-215: on /or with no case, with the fold open, one control leads to the full crisis list besides the Crisis chip
 *    (named /crisis protocols|\(13\)|\(7\)|crisis cards/i); the fold lists the 13 protocols; the text "(7)" is absent.
 * 3. S-216: with OR-dim on (light scheme), /appstore/crisis/high-spinal opened from /or draws the OR-dim ground
 *    (orDim.bg #050607); opened from a direct link it draws the app's own light ground (#EEF1F6).
 *    S-215 fix: the fold's control is a quiet disclosure row (no +/− sign, no border, no fill, a chevron), and its open
 *    rows carry no CRISIS kind line.
 * --shots <dir>: SE and Pro Max, light and dark, of /or (no case; fold open at its title and scrolled to its last row)
 *    and /or/crisis/mh after a tick and untick.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt > 0 ? path.resolve(process.argv[shotsAt + 1]) : null;
let failed = 0;
const check = (ok, what) => {
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const TICK = "Action acknowledged (clinical reassessment still required)";
// The 13 protocols' visible titles (as scripts/flow-audit.js CRISIS_13 names them).
const THIRTEEN = [
  "Malignant hyperthermia", "Local anesthetic systemic toxicity", "Perioperative anaphylaxis", "Difficult / failed airway",
  "Major hemorrhage", "Unexpected hypoxia", "High / Total Spinal", "Cardiac arrest", "Intraoperative Pulmonary Embolism",
  "Fire in the Operating Room", "Severe Bronchospasm", "Difficult Extubation", "Venous Air Embolism (VAE)",
];
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const prefs = (extra) => ({
  version: 1,
  data: { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "", ...extra },
});

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const fresh = async (opts = {}, seed = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce", ...opts });
    await ctx.addInitScript((s) => {
      if (sessionStorage.getItem("s4f3-seeded")) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      sessionStorage.setItem("s4f3-seeded", "1");
    }, seed);
    return { ctx, page: await ctx.newPage() };
  };
  const go = async (page, route) => {
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
  };
  const saved = (page) =>
    page.evaluate(() => {
      const raw = localStorage.getItem("gas:crisis:v1");
      return raw ? JSON.parse(raw).data : [];
    });
  const ticks = (page) => page.getByRole("checkbox", { name: TICK }).filter({ visible: true });
  const tap = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    await loc.click();
    await page_wait(loc);
  };
  const page_wait = (loc) => loc.page().waitForTimeout(700);
  const activeEvents = async (page) => {
    await go(page, "/or");
    return page.getByText("Active events", { exact: true }).filter({ visible: true }).count();
  };

  try {
    // 1. S-214.
    {
      const { ctx, page } = await fresh();
      await go(page, "/or/crisis/mh");
      await tap(ticks(page).nth(0));
      const afterTick = (await saved(page)).length;
      await tap(ticks(page).nth(0));
      const afterUntick = await saved(page);
      const panels = await activeEvents(page);
      check(afterTick === 1 && afterUntick.length === 0 && panels === 0, `S-214 stray tick: saved after tick ${afterTick}, after untick ${afterUntick.length}; "Active events" on /or ${panels}`);
      await ctx.close();
    }
    {
      const { ctx, page } = await fresh();
      await go(page, "/or/crisis/mh");
      await tap(ticks(page).nth(0));
      const startedAt = (await saved(page))[0]?.startedAt;
      await tap(ticks(page).nth(1));
      await tap(ticks(page).nth(1));
      await tap(ticks(page).nth(0));
      const s = await saved(page);
      const panels = await activeEvents(page);
      check(s.length === 1 && s[0].startedAt === startedAt && s[0].checked.length === 0 && panels === 1, `S-214 control, a second step: event kept (${s.length}, start time kept ${s[0]?.startedAt === startedAt}); "Active events" on /or ${panels}`);
      await ctx.close();
    }
    {
      // S-214 fix: a late untick (past the stray window, STRAY_TICK_WINDOW_MS in expo/utils/crisisSteps.ts, 10 s) keeps
      // the event that the tick started, and its start time. The page's clock is faked and moved on 11 s.
      const { ctx, page } = await fresh();
      await page.clock.install();
      await go(page, "/or/crisis/mh");
      await tap(ticks(page).nth(0));
      const startedAt = (await saved(page))[0]?.startedAt;
      await page.clock.fastForward(11_000);
      await tap(ticks(page).nth(0));
      const s = await saved(page);
      const panels = await activeEvents(page);
      check(startedAt !== undefined && s.length === 1 && s[0].startedAt === startedAt && panels === 1, `S-214 fix, an untick 11 s after the tick: event kept (${s.length}, start time kept ${s[0]?.startedAt === startedAt}); "Active events" on /or ${panels}`);
      await ctx.close();
    }
    {
      const { ctx, page } = await fresh();
      await go(page, "/or/crisis/mh");
      await tap(page.getByRole("button", { name: "Start new event", exact: true }).filter({ visible: true }).first());
      await tap(page.getByRole("button", { name: "Confirm start event", exact: true }).filter({ visible: true }).first());
      const startedAt = (await saved(page))[0]?.startedAt;
      await tap(ticks(page).nth(0));
      await tap(ticks(page).nth(0));
      const s = await saved(page);
      check(startedAt !== undefined && s.length === 1 && s[0].startedAt === startedAt, `S-214 control, started with Start: event kept after tick and untick (${s.length}, start time kept ${s[0]?.startedAt === startedAt})`);
      await ctx.close();
    }

    // 2. S-215.
    {
      const { ctx, page } = await fresh();
      await go(page, "/or");
      // Counted with the fold open, so a row inside it counts too.
      const fold = page.getByText(/^\+? ?All crisis protocols \(\d+\)$/).filter({ visible: true }).first();
      const foldTitle = (await fold.textContent().catch(() => "")) || "";
      // S-215 fix (native feel, D-74): the fold's control is a quiet disclosure row: its name is the title with no +/−
      // sign, it draws no border and no fill, and a chevron follows the title.
      const control = page.getByRole("button", { name: /All crisis protocols \(\d+\)/ }).filter({ visible: true }).first();
      const look = await control.evaluate((e) => {
        const c = getComputedStyle(e);
        return { name: (e.textContent || "").trim(), border: c.borderTopWidth, fill: c.backgroundColor, svg: e.querySelectorAll("svg").length };
      });
      const quiet = !/^[+−]/.test(look.name) && look.border === "0px" && /rgba\(0, 0, 0, 0\)|transparent/.test(look.fill) && look.svg >= 1;
      check(quiet, `S-215 fix: the fold is a disclosure row ("${look.name}", border ${look.border}, fill ${look.fill}, chevron ${look.svg})`);
      await fold.click().catch(() => {});
      await page.waitForTimeout(700);
      const entry = page.getByRole("button", { name: /crisis protocols|\(13\)|\(7\)|crisis cards/i }).filter({ visible: true });
      const names = await entry.evaluateAll((els) => els.map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 60)));
      const others = names.filter((n) => !/^Crisis scenarios/.test(n));
      check(others.length === 1, `S-215 entry points to the full list on /or, fold open (besides the Crisis chip): ${others.length} [${others.join(" | ")}]`);
      let rows = 0;
      for (const title of THIRTEEN)
        rows += (await page.getByRole("button", { name: new RegExp(`^(CRISIS\\s*)?${escape(title)}`) }).filter({ visible: true }).count()) > 0 ? 1 : 0;
      const body = await page.evaluate(() => document.body.innerText);
      const seven = body.includes("(7)");
      // S-215 fix (density, rule 2): open, the rows are one grouped list with no CRISIS kind line on each row.
      const kindLines = await page.getByText("CRISIS", { exact: true }).filter({ visible: true }).count();
      check(kindLines === 0, `S-215 fix: no CRISIS kind line on the fold's rows (${kindLines})`);
      check(rows === 13 && !seven && /\(13\)/.test(foldTitle), `S-215 the fold "${foldTitle.trim()}" lists ${rows} of 13 protocols; "(7)" on the page ${seven}`);
      // The six v1.0.0-only rows open their v1.0.0 screen.
      const spinal = page.getByRole("button", { name: /^(CRISIS\s*)?High \/ Total Spinal/ }).filter({ visible: true }).first();
      await spinal.click().catch(() => {});
      await page.waitForURL((u) => new URL(u).pathname === "/appstore/crisis/high-spinal", { timeout: 8000 }).catch(() => {});
      check(new URL(page.url()).pathname === "/appstore/crisis/high-spinal", `S-215 the fold's High / Total Spinal row opens ${new URL(page.url()).pathname}`);
      await ctx.close();
    }

    // 3. S-216.
    const ground = (page) =>
      page.evaluate(() => {
        // The screen's ground: the first opaque background, under the middle of the screen, on an element as wide as the
        // screen and at least half its height (so not a card or a panel on it).
        let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        while (el) {
          const c = getComputedStyle(el).backgroundColor;
          const r = el.getBoundingClientRect();
          if (c && c !== "transparent" && !/rgba\(.*, 0\)$/.test(c) && r.width >= innerWidth - 1 && r.height >= innerHeight / 2) return c;
          el = el.parentElement;
        }
        return "none";
      });
    const DIM = "rgb(5, 6, 7)", LIGHT = "rgb(238, 241, 246)";
    for (const [from, via, want] of [
      ["/or", "fold", DIM],
      ["a direct link", "direct", LIGHT],
    ]) {
      const { ctx, page } = await fresh({ colorScheme: "light" }, { "gas:preferences:v1": JSON.stringify(prefs({ orDim: "on" })) });
      await go(page, via === "fold" ? from : "/appstore/crisis/high-spinal");
      if (via === "fold") {
        await page.getByText(/^\+? ?All crisis protocols \(\d+\)$/).filter({ visible: true }).first().click();
        await page.waitForTimeout(600);
        await page.getByRole("button", { name: /^(CRISIS\s*)?High \/ Total Spinal/ }).filter({ visible: true }).first().click({ timeout: 8000 });
      }
      await page.waitForURL((u) => new URL(u).pathname === "/appstore/crisis/high-spinal", { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(900);
      const got = await ground(page);
      check(got === want, `S-216 OR-dim on, /appstore/crisis/high-spinal opened from ${from}: ground ${got}, expected ${want} (${want === DIM ? "orDim.bg" : "the app's light bg"})`);
      if (shots) {
        fs.mkdirSync(shots, { recursive: true });
        await page.screenshot({ path: path.join(shots, `appstore-high-spinal-${via === "fold" ? "from-or" : "direct-link"}__ordim-on__light.png`) });
      }
      await ctx.close();
    }

  } catch (e) {
    failed++;
    console.log(`FAIL ${String(e.message).split("\n")[0]}`);
  }
  try {
    // Screenshots (their own step, so a failed check above still leaves the pictures).
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      for (const scheme of ["light", "dark"])
        for (const [key, viewport] of [["se", { width: 375, height: 667 }], ["promax", { width: 430, height: 932 }]]) {
          const { ctx, page } = await fresh({ colorScheme: scheme, viewport, deviceScaleFactor: 2 });
          await go(page, "/or");
          await page.screenshot({ path: path.join(shots, `or-nocase__${key}__${scheme}.png`) });
          const fold = page.getByText(/^\+? ?All crisis protocols \(\d+\)$/).filter({ visible: true }).first();
          await fold.scrollIntoViewIfNeeded();
          await fold.click();
          await page.waitForTimeout(700);
          // The open fold's title starts with "−", so it is found again without the "+".
          await page.getByText(/All crisis protocols \(\d+\)$/).filter({ visible: true }).first().evaluate((e) => e.scrollIntoView({ block: "start" }));
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(shots, `or-nocase-fold-open__${key}__${scheme}.png`) });
          // Scrolled to the end, so the six v1.0.0-only rows (the last of the 13) are in the picture.
          await page.evaluate((titles) => {
            const rows = [...document.querySelectorAll('[role="button"]')].filter((e) =>
              titles.some((t) => (e.textContent || "").trim().startsWith(t)) && e.getBoundingClientRect().height > 0);
            rows[rows.length - 1]?.scrollIntoView({ block: "end" });
          }, THIRTEEN);
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(shots, `or-nocase-fold-open-end__${key}__${scheme}.png`) });
          await go(page, "/or/crisis/mh");
          await tap(ticks(page).nth(0));
          await tap(ticks(page).nth(0));
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({ path: path.join(shots, `or-crisis-mh-tick-untick__${key}__${scheme}.png`) });
          await go(page, "/or");
          await page.screenshot({ path: path.join(shots, `or-after-tick-untick__${key}__${scheme}.png`) });
          await ctx.close();
        }
    }
  } catch (e) {
    failed++;
    console.log(`FAIL ${String(e.message).split("\n")[0]}`);
  }
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : "all OK");
  process.exit(failed ? 1 : 0);
});
