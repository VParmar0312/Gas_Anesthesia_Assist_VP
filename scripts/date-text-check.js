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
// 5. S-172: the Log tab's own screens (logPass). The pass-1 seed plus synthetic rows the demo scene lacks: one case in
//    Trash, one older-log case (gas:cases:v1), one case whose year in program differs from the residency dates, and
//    two rotations (one covering today, one in the next year). /log is read on Cases, with Logged, Older log, Trash
//    and the year-mismatch cases opened, then on Progress (the residency line), then with the quick-log sheet open
//    (/log?repeat=<caseId>; Change details stays shut). /log/rotations is read with its rotations drawn. Its three
//    typed date fields (Academic year starts, Starts, Ends) still name the YYYY-MM-DD format and hold a typed day:
//    a named exception (lead decision on S-172), skipped by their labels, and the pass fails unless there are exactly
//    three. Typed date input across the app is ledger row S-202. ConnectSchedule's feed preview (S-203) is not read
//    here: the web export has no Keychain, so that card never draws; tests/schedule-feed.test.ts covers it. On Progress
//    the How cases count fold is opened too (the ACGME rules' effective date). graduationPass then reads /log with the
//    D-36 graduation card on screen: two synthetic residencies, one ending in 30 days and one ended 10 days ago, with
//    no backup made; the pass misses when the card is not shown.
// Usage: node scripts/date-text-check.js expo/dist [--port 0]   (exits 1 when any numeric date is found)
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const { sceneSeed } = require("./synthetic-lists");
const storage = require("./case-storage");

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
  const cases = storage.seed(s);
  const log = cases.read("log");
  const last = log[log.length - 1];
  const d = new Date();
  d.setDate(d.getDate() - 9);
  const p = (n) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const draft = { ...last, caseId: `${last.caseId}X`, date: day, attending: "", reconcile: ["Finish: attending"] };
  if (hero) {
    log.unshift(draft);
    cases.write("pages", []);
  } else log.push(draft);
  cases.write("log", log);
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
  const workspace = storage.seed(s).read("pages");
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

/** S-172: the Log tab, its folds, the quick-log sheet and the rotation schedule, with the rows each one draws. */
async function logPass(browser, base) {
  const s = seed();
  const cases = storage.seed(s);
  const log = cases.read("log");
  const last = log[log.length - 1];
  const p = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const shift = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return ymd(d);
  };
  const next = new Date().getFullYear() + 1;
  // One case whose year in program is wrong for its day (LogNotices), and one deleted case still in Trash (CaseList).
  log.push({ ...last, caseId: `${last.caseId}M`, date: shift(-2), yearInProgram: 3 });
  cases.write("log", log);
  cases.write("trash", [{ case: { ...last, caseId: `${last.caseId}T`, date: shift(-3) }, deletedAt: new Date().toISOString() }]);
  s["gas:cases:v1"] = JSON.stringify({
    version: 1,
    data: [
      { id: "syn-older-1", month: `${next - 2}-09`, ageMonths: 540, asa: 2, emergency: false, procedure: "Synthetic hernia repair", techniques: ["general"], credits: [], note: "" },
    ],
  });
  // S-663: the card of a case said to Siri names the day it was said.
  s["gas:siri-inbox:v1"] = JSON.stringify({
    version: 1,
    data: [{ id: "syn-siri-1", capturedAt: `${shift(-4)}T15:00:00.000Z`, capturedOn: shift(-4), clean: "45 year old lap chole general ASA 2", removed: "", fields: { anesthesia: ["General"], asa: 2 }, evidence: {}, missing: [] }],
  });
  s["gas:rotations:v1"] = JSON.stringify({
    version: 1,
    data: [
      { id: "syn-rot-1", name: "Synthetic block A", service: "General OR", start: shift(-7), end: shift(20) },
      { id: "syn-rot-2", name: "Synthetic block B", service: "Obstetric", start: `${next}-02-01`, end: `${next}-02-28` },
    ],
  });
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
  await ctx.addInitScript((v) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
    sessionStorage.setItem("seeded", "1");
  }, s);
  const page = await ctx.newPage();
  const miss = (m) => {
    console.log(m);
    hits.push(m);
  };
  const open = async (name, where, role = "button") => {
    const c = page.getByRole(role, { name }).filter({ visible: true }).first();
    if (!(await c.count())) return miss(`${where}: nothing to open (the check did not run there)`);
    await c.click();
    await page.waitForTimeout(400);
    await scan(page, where);
  };
  await page.goto(`${base}/log`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await scan(page, "/log");
  await open(/^Logged \(\d+\)/, "/log, Logged open");
  await open(/^Older log \(\d+\)/, "/log, Older log open");
  await open(/Trash \(\d+\)$/, "/log, Trash open");
  await open(/^See the cases$/, "/log, year-mismatch cases open");
  await open(/^Progress/, "/log, Progress", "tab");
  if (!(await page.getByText(/^Residency /).filter({ visible: true }).count()))
    miss("/log, Progress: no residency line (the check did not run there)");
  // How cases count (HowCasesCount, the ACGME rules' source line with its effective date) is folded: open it.
  await open(/How cases count$/, "/log, Progress, How cases count open"); // the fold names itself "+ How cases count"
  if (!(await page.getByText(/Anesthesiology, effective /).filter({ visible: true }).count()))
    miss("/log, Progress: How cases count did not open (the check did not run there)");
  await page.goto(`${base}/log?repeat=${encodeURIComponent(last.caseId)}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  // The repeated case gets a new case ID; the sheet's first line ends with its year in program.
  if (!(await page.getByText(/ · year \d$/).filter({ visible: true }).count()))
    miss("/log, quick-log sheet: the sheet did not open (the check did not run there)");
  await scan(page, "/log, quick-log sheet open");
  await page.goto(`${base}/log/rotations`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  if (!(await page.getByText(/^Today: Synthetic block A/).filter({ visible: true }).count()))
    miss("/log/rotations: the current rotation is not on screen (the check did not run there)");
  // The three typed date fields, skipped by label (named exception, S-172; typed input is S-202); any other count fails.
  const typed = /^(Academic year starts|Starts|Ends) \(YYYY-MM-DD\)$/;
  const skipped = await page.evaluate((src) => {
    const re = new RegExp(src);
    let n = 0;
    for (const e of document.querySelectorAll("input")) {
      if (re.test(e.getAttribute("aria-label") || "")) {
        e.setAttribute("data-date-check-skip", "1");
        n++;
      }
    }
    return n;
  }, typed.source);
  if (skipped !== 3) miss(`/log/rotations: ${skipped} typed date fields, expected 3 (the skip no longer fits)`);
  const texts = await page.evaluate(
    (src) =>
      [
        document.body.innerText
          .split("\n")
          .filter((l) => !new RegExp(src).test(l.trim()))
          .join("\n"),
        ...[...document.querySelectorAll("input:not([data-date-check-skip]),textarea")].map((e) => e.value),
      ].join("\n"),
    typed.source,
  );
  const found = [...texts.matchAll(NUMERIC)].map((m) =>
    texts.slice(Math.max(0, m.index - 30), m.index + m[0].length + 10).replace(/\n/g, " | "),
  );
  console.log(`/log/rotations (3 typed date fields skipped): ${found.length}`);
  for (const f of found) console.log(`   ${f}`);
  hits.push(...found.map((f) => `/log/rotations: ${f}`));
  await ctx.close();
}

/**
 * S-172 fix: the D-36 graduation card (LogNotices) shows only from 90 days before the residency ends with no backup in
 * that window, so the demo's 3-year residency from 2025-07-01 never draws it. Two synthetic residencies: one ending
 * 30 days from now ("ends in 30 days (<day>)") and one that ended 10 days ago ("ended on <day>"), no lastExportAt.
 */
async function graduationPass(browser, base) {
  for (const [days, label] of [[30, "ends in 30 days"], [-10, "ended 10 days ago"]]) {
    const s = seed();
    const prefs = JSON.parse(s["gas:preferences:v1"]);
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setFullYear(d.getFullYear() - 3);
    const p = (n) => String(n).padStart(2, "0");
    prefs.data = { ...prefs.data, residencyStart: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, residencyYears: "3" };
    delete prefs.data.lastExportAt;
    s["gas:preferences:v1"] = JSON.stringify(prefs);
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
    await ctx.addInitScript((v) => {
      if (sessionStorage.getItem("seeded")) return;
      for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
      sessionStorage.setItem("seeded", "1");
    }, s);
    const page = await ctx.newPage();
    await page.goto(`${base}/log`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    const where = `/log, graduation card (residency ${label})`;
    if (!(await page.getByText(/^Keep a copy before you graduate$/).filter({ visible: true }).count())) {
      console.log(`${where}: the card is not on screen (the check did not run there)`);
      hits.push(`${where}: the card is not on screen (the check did not run there)`);
    }
    await scan(page, where);
    await ctx.close();
  }
}

server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    await scenePass(browser, base);
    await heroPass(browser, base);
    await sourcesPass(browser, base);
    await midnightPass(browser, base);
    await logPass(browser, base);
    await graduationPass(browser, base);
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
