#!/usr/bin/env node
// U3.8 (S-084, rule 8): no screen the resident reads writes a day as YYYY-MM-DD or a month as YYYY-MM. Three passes
// over the web export, synthetic data only:
// 1. The demo scene (sceneSeed("demo")) plus one synthetic case-log draft dated 9 days ago that still owes its
//    attending ("Finish: attending"), so the to-finish rows show. Each route is loaded at 393 x 852 and left 1.2 s;
//    the check reads document.body.innerText and the value of every input and textarea. On Today it also opens the
//    folded rows ("1 more case · 1 to finish"), but a folded row is compact and draws no day, and the demo's planned
//    case keeps the draft out of the hero, so this pass alone never reads Today's to-finish day.
// 2. Today's to-finish day: the same seed with no planned case (an empty workspace) and the draft first in the case
//    log, so the draft is Today's hero and its card names its day ("when"). On the old code that line was the raw
//    YYYY-MM-DD.
// 3. The pinned day across midnight, as scripts/overnight-audit.js drives it: the board and the plan review keep a day
//    picked before midnight, which the Today / Tomorrow choice then shows as a day of its own. The page clock is set to
//    23:30 on 31 Dec 2026, the day is picked ("Today"), the clock moves to 00:30 on 1 Jan 2027, and the same text is
//    read before and after the board is read or the plan is added.
// 4. U4.5 fix (S-089): Sources open (CitationPanel), where each source's checked date was written raw: the crisis
//    protocol page (/or/crisis/mh, its Sources row) and a drug page (/library/drug-1, its Sources fold, whose label
//    source also carries an effective date in its version line). Sources is tapped, then the text is read.
// None of these routes has a copy-value row (the filing screen's copy list, where a value is shown as ACGME takes it).
// Not covered: the Log tab's own files, which still write some days raw and are ledger row S-172 (a later unit):
// features/log/OlderHistory.tsx:170, app/(tabs)/log/index.tsx:217, app/(tabs)/log/rotations.tsx:85 and :173,
// features/CaseList.tsx:227, features/LogNotices.tsx:81 and :96, features/log/QuickLogSheet.tsx:112. /log is not
// in the route list below until S-172 lands.
// Usage: node scripts/date-text-check.js expo/dist [--port 0]   (exits 1 when any numeric date is found)
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const { sceneSeed } = require("./synthetic-lists");

const dist = path.resolve(process.argv[2] || "expo/dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".ttf": "font/ttf", ".png": "image/png" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const NUMERIC = /\b\d{4}-\d{2}(?:-\d{2})?\b|YYYY-MM(?:-DD)?/g;
const hits = [];

async function scan(page, where) {
  const texts = await page.evaluate(() =>
    [document.body.innerText, ...[...document.querySelectorAll("input,textarea")].map((e) => e.value)].join("\n"),
  );
  const found = [...texts.matchAll(NUMERIC)].map((m) =>
    texts.slice(Math.max(0, m.index - 30), m.index + m[0].length + 10).replace(/\n/g, " | "),
  );
  console.log(`${where}: ${found.length}`);
  for (const f of found) console.log(`   ${f}`);
  hits.push(...found.map((f) => `${where}: ${f}`));
}

/**
 * The demo scene plus one synthetic to-finish case-log draft, dated 9 days before today. With `hero`, the workspace is
 * empty (no planned case, no case record to finish) and the draft is first in the log, so it is Today's hero.
 */
function seed(hero = false) {
  const s = sceneSeed("demo");
  const log = JSON.parse(s["gas:acgme-cases:v1"]);
  const last = log.data[log.data.length - 1];
  const d = new Date();
  d.setDate(d.getDate() - 9);
  const p = (n) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const draft = { ...last, caseId: `${last.caseId}X`, date: day, attending: "", reconcile: ["Finish: attending"] };
  if (hero) {
    log.data.unshift(draft);
    const ws = JSON.parse(s["gas:cases-workspace:v1"]);
    s["gas:cases-workspace:v1"] = JSON.stringify({ ...ws, data: [] });
  } else log.data.push(draft);
  s["gas:acgme-cases:v1"] = JSON.stringify(log);
  return s;
}

async function heroPass(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
  await ctx.addInitScript((v) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
    sessionStorage.setItem("seeded", "1");
  }, seed(true));
  const page = await ctx.newPage();
  await page.goto(`${base}/today`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  // The hero must be the to-finish draft, or this pass read nothing: its card names what it owes.
  if (!(await page.getByText(/attending/i).filter({ visible: true }).count()))
    hits.push("/today, to-finish hero: the draft is not on screen (the check did not run there)");
  await scan(page, "/today, to-finish draft as the hero");
  await ctx.close();
}

async function scenePass(browser, base) {
  const s = seed();
  const workspace = JSON.parse(s["gas:cases-workspace:v1"]).data;
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
  await ctx.addInitScript((v) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
    sessionStorage.setItem("seeded", "1");
  }, s);
  const page = await ctx.newPage();
  const routes = ["/today", "/plan", "/or", "/library", `/case/${workspace[0].id}`, "/weekly-review", "/log/new-case", "/board", "/paste-plan"];
  for (const r of routes) {
    await page.goto(base + r, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await scan(page, r);
    // Today folds the rest of the cases behind one row ("1 more case · 1 to finish"); open it and read again.
    if (r === "/today") {
      const more = page.getByRole("button", { name: /to finish$/ }).filter({ visible: true }).first();
      if (await more.count()) {
        await more.click();
        await page.waitForTimeout(300);
        await scan(page, "/today, folded rows open");
      } else hits.push("/today: no folded to-finish row to open (the check did not run there)");
    }
  }
  await ctx.close();
}

async function sourcesPass(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  for (const r of ["/or/crisis/mh", "/library/drug-1"]) {
    await page.goto(base + r, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    const sources = page.getByRole("button", { name: /Sources$/ }).filter({ visible: true }).last();
    if (!(await sources.count())) {
      hits.push(`${r}: no Sources control to open (the check did not run there)`);
      continue;
    }
    await sources.click();
    await page.waitForTimeout(500);
    if (!(await page.getByText(/^Open authoritative source/).filter({ visible: true }).count()))
      hits.push(`${r}: Sources did not open (the check did not run there)`);
    await scan(page, `${r}, Sources open`);
  }
  await ctx.close();
}

async function midnightPass(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce", serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const at = (day, hour) => page.clock.setFixedTime(new Date(`${day}T${hour}:30:00`));
  const before = () => at("2026-12-31", "23");
  const after = () => at("2027-01-01", "00");
  const text = (v) => page.getByText(v, { exact: true }).filter({ visible: true }).last();
  const tap = (v) => text(v).click();
  const button = (name) => page.getByRole("button", { name, exact: true }).filter({ visible: true }).first();

  await before();
  await page.goto(`${base}/board`, { waitUntil: "networkidle" });
  await tap("Manage board");
  await button("The board is for: Today").click();
  const board = page.getByLabel("OR board", { exact: true });
  await board.fill("Lap chole");
  await after();
  await board.fill("Lap chole TKA"); // a render after midnight, as a resident's next keystroke
  await page.waitForTimeout(300);
  await scan(page, "/board, day kept over midnight");
  await tap("Read the board");
  await page.waitForTimeout(300);
  await scan(page, "/board, board read after midnight");

  await before();
  await page.goto(`${base}/paste-plan`, { waitUntil: "networkidle" });
  await tap("More options");
  await tap("Detailed plan review");
  await page.getByLabel("Plan (as you would text it)").fill("58 yo F, for lap chole, ASA 2, GETA");
  await tap("Check for identifiers");
  await tap("Use this text");
  await text("Case day").waitFor();
  await button("Case day: Today").click();
  await after();
  for (const label of ["Site", "Attending"])
    await page.getByLabel(`${label} (as the ACGME form spells it)`, { exact: true }).fill(`${label} A`);
  await page.waitForTimeout(300);
  await scan(page, "/paste-plan, day kept over midnight");
  await tap("Add to tonight's board");
  await page.getByText(/^Added for /).first().waitFor();
  await scan(page, "/paste-plan, added after midnight");
  await ctx.close();
}

server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    await scenePass(browser, base);
    await heroPass(browser, base);
    await sourcesPass(browser, base);
    await midnightPass(browser, base);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`TOTAL ${hits.length} numeric date${hits.length === 1 ? "" : "s"} on screen`);
  if (hits.length) process.exitCode = 1;
});
