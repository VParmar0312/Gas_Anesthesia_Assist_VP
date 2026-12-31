#!/usr/bin/env node
/**
 * Z-02: screenshots and clutter metrics of the main screens, from the web export.
 *
 *   node scripts/review-pack.js expo/dist --out scratch/review-pack/screens [--json metrics.json]
 * The pictures are never committed.
 *
 * What it does, all offline and with synthetic data only (D-07):
 * 1. Seeds a phone the way a resident would: skips the first-run questions, starts one workspace case from the single
 *    detail "Lap chole" (/case/new) and gives it a synthetic attending, saves one Quick Log case (Labor epidural, synthetic site and attending), and adds
 *    twelve synthetic v1 cases. The resulting localStorage is copied into every later browser context.
 * 2. Shoots every route at iPhone SE (375x667) and iPhone 15 Pro Max (430x932), light and dark, viewport only (the
 *    first screen a resident sees). Legacy v1 paths that only redirect are recorded, not shot.
 * 3. Shoots Today, Plan, the case page, Log and Library at the largest Dynamic Type (AX5), emulated as
 *    scripts/screen-measures.js explains. It approximates the phone; it is not the phone.
 * 4. Per screen (SE, light, default text) measures: words visible above the fold, tappable controls above the fold and
 *    on the whole screen, distinct text styles (size + weight + family) and distinct text colors in visible text.
 * 5. Writes CONTACT-SHEET.png (SE light, every route, plus AX5) and CONTACT-SHEET-ALL.png (every shot) one level
 *    above --out, each tile labelled.
 * 6. s5-a (U5.2): the reach table. For every route at 390x844 and 440x956 (light, default text), the y of the primary
 *    action's centre and whether it is in the bottom third of the screen above the tab bar.
 *
 * --reach runs only 6; --ax5 only the largest-text measure of scripts/surface-budget.js --ax5 (U5.1). Both print a
 * table, write it to --json, and need no --out.
 *
 * PNGs are written at deviceScaleFactor 1 to keep the repository small; the script prints a total.
 */
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { MY_LIST_ID, myListSeed } = require("./synthetic-lists");
const m = require("./screen-measures");
const { chromium } = require("../expo/node_modules/playwright");

const args = process.argv.slice(2);
const dist = args[0];
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
// --metrics-only (scripts/surface-budget.js): one pass at SE light plus the AX5 pass, no contact sheets.
const metricsOnly = args.includes("--metrics-only");
// --ax5 and --reach: one measure each, no screenshots.
const ax5Only = args.includes("--ax5");
const reachOnly = args.includes("--reach");
const out = opt("out", metricsOnly || ax5Only || reachOnly ? fs.mkdtempSync(path.join(require("os").tmpdir(), "gas-pack-")) : null);
const jsonOut = opt("json", null);
if (!dist || !out || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/review-pack.js expo/dist --out <dir> [--json metrics.json] [--metrics-only | --ax5 | --reach]");
  process.exit(2);
}

const SIZES = { se: { w: 375, h: 667 }, promax: { w: 430, h: 932 } };
const LEGACY = ["/about", "/new-case", "/preflight", "/pediatric-setup", "/airway-assessment"];
// {id} and {log} are replaced by the seeded workspace case and Quick Log case; {mine} by the synthetic list the
// resident owns (S-046a, scripts/synthetic-lists.js).
const ROUTES = [
  "/today", "/today/about", "/today/airway-assessment", "/today/pediatric-setup", "/today/preflight",
  "/plan", "/capture", "/case/new", "/case/{id}", "/case-plan?id={id}", "/paste-plan", "/pre-chart", "/board",
  "/or", "/or/tools", "/or/block-checklist", "/or/crisis/malignant-hyperthermia",
  "/log", "/log/new-case", "/log/rotations", "/file/{log}", "/weekly-review",
  "/library", "/library/setup-lap-chole", "/library/drug-1", "/library/block-interscalene", "/tool/apfel",
  "/my-checklists", "/my-checklists/{mine}", "/account", "/catalogue",
  "/appstore/calculators", "/appstore/pediatric", "/appstore/airway", "/appstore/references", "/appstore/crisis",
  "/appstore/crisis/malignant-hyperthermia",
];
const BIG_TEXT = ["/today", "/plan", "/case/{id}", "/log", "/library"];

const server = m.serveExport(dist);
const bigServer = m.serveExport(dist, m.AX5); // the same export, told that the phone is at AX5

function syntheticV1Cases() {
  const procs = ["Lap chole", "TKA", "Cesarean", "Hernia repair", "Craniotomy", "Tonsillectomy"];
  const tech = ["general", "spinal", "epidural", "sedation"];
  return { version: 1, data: Array.from({ length: 12 }, (_, i) => ({ id: `pack-${i}`, month: `2026-${String((i % 11) + 1).padStart(2, "0")}`, ageMonths: 12 * (20 + i * 4), asa: 1 + (i % 4), emergency: i % 5 === 0, procedure: `${procs[i % procs.length]} (synthetic)`, techniques: [tech[i % tech.length]], credits: [], note: "" })) };
}

const slug = (r) => r.replace(/^\//, "").replace(/\?.*$/, "").replace(/\{id\}|case-[\w-]+/g, "id").replace(/\{log\}|G-[\w-]+/g, "id").replace(/[^a-z0-9]+/gi, "-") || "root";
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 250)))));

/** Clutter metrics for what is on screen now. Stack screens left behind stay in the DOM hidden; they are skipped. */
const measure = (page) =>
  page.evaluate(() => {
    const H = window.innerHeight, W = window.innerWidth;
    const shown = (el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
      // Hidden stack screens sit off-screen or under the top screen; the hit test keeps the one on top.
      const x = Math.min(Math.max(r.left + r.width / 2, 0), W - 1), y = Math.min(Math.max(r.top + Math.min(r.height / 2, 10), 0), H - 1);
      const top = document.elementFromPoint(x, y);
      return !top || el.contains(top) || top.contains(el) || r.top >= H;
    };
    const inFold = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
    const leaves = [...document.querySelectorAll("body *")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    let words = 0;
    const styles = new Set(), colors = new Set();
    for (const el of leaves) {
      if (!inFold(el) || !shown(el)) continue;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ");
      words += own.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
      const s = getComputedStyle(el);
      styles.add(`${s.fontSize}/${s.fontWeight}/${s.fontFamily.split(",")[0]}`);
      colors.add(s.color);
    }
    const ctl = [...document.querySelectorAll('button,a[href],input,textarea,select,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio]')]
      .filter((el) => !el.parentElement.closest('button,a[href],[role=button],[role=link],[role=tab]'));
    const vis = ctl.filter((el) => { const r = el.getBoundingClientRect(); return r.width && r.height && (!el.checkVisibility || el.checkVisibility({ visibilityProperty: true })); });
    // Whole screen = controls of the top screen: same scroll container ancestry as a fold control, or anywhere if none.
    const fold = vis.filter((el) => inFold(el) && shown(el));
    const screen = vis.filter((el) => el.getBoundingClientRect().left >= -1 && el.getBoundingClientRect().left < W);
    // S-002: a primary button is a filled button in the action colour (the light palette's accent, #006D66).
    const primary = (el) => el.matches('button,[role=button]') && getComputedStyle(el).backgroundColor === "rgb(0, 109, 102)";
    return { wordsAboveFold: words, controlsAboveFold: fold.length, controlsOnScreen: screen.length, primaryAboveFold: fold.filter(primary).length, primaryOnScreen: screen.filter(primary).length, textStyles: styles.size, textColors: colors.size };
  });

/** Opens every route at every size, at most four pages at once, and returns one row per page in the order asked. */
async function readScreens(browser, base, sizes, routes, seed, fill, scale) {
  const jobs = Object.entries(sizes).flatMap(([size, v]) => routes.map((route) => ({ route, size, v })));
  const rows = [];
  const next = jobs.entries();
  const worker = async () => {
    for (const [i, { route, size, v }] of next) {
      const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, colorScheme: "light", reducedMotion: "reduce" });
      await ctx.addInitScript((s) => { for (const [k, x] of Object.entries(s)) localStorage.setItem(k, x); }, seed);
      const page = await ctx.newPage();
      try {
        await page.goto(base + fill(route), { waitUntil: "networkidle" });
        await waitForScreen(page, route);
        if (scale === 1 && m.TYPED.routes.includes(route)) await page.getByLabel(m.TYPED.label).fill(m.TYPED.text);
        await settle(page);
        if (scale !== 1) { await m.scaleText(page, scale); await settle(page); }
        rows[i] = { route, size, screen: await m.readScreen(page) };
      } catch (e) {
        rows[i] = { route, size, screen: null, error: e.message.split("\n")[0] };
      }
      await ctx.close();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return rows;
}

/** The detailed log form at the largest text on an iPhone SE, its Save refused for each of its first two reasons. */
async function readRefusedSaves(browser, base, seed) {
  const { w, h } = m.AX5_SIZES.se;
  const rows = [];
  for (const confirmed of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "light", reducedMotion: "reduce" });
    await ctx.addInitScript((s) => { for (const [k, x] of Object.entries(s)) localStorage.setItem(k, x); }, seed);
    const page = await ctx.newPage();
    try {
      await page.goto(base + m.REFUSED_ROUTE, { waitUntil: "networkidle" });
      await waitForScreen(page, m.REFUSED_ROUTE);
      await settle(page);
      await m.scaleText(page, m.AX5, true);
      await settle(page);
      rows.push(m.refusedSaveRow({ size: "se", read: await m.readRefusedSave(page, confirmed) }));
    } catch (e) {
      rows.push(m.refusedSaveRow({ size: "se", error: e.message.split("\n")[0] }));
    }
    await ctx.close();
  }
  return rows;
}

async function dismissFirstRun(page) {
  {
    // Z-02e: on a clean phone the welcome sample comes first and the use question waits behind it; put it away.
    const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
    if (await notNow.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
      await notNow.click();
      await notNow.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
    }
  }
  for (const [title, role] of [["How will you use Gas?", null], ["About your training", "button"]]) {
    const q = page.getByText(title).filter({ visible: true }).first();
    if (await q.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
      const skip = role ? page.getByRole(role, { name: "Skip", exact: true }) : page.getByText("Skip", { exact: true });
      await skip.filter({ visible: true }).first().click();
      await q.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
    }
  }
}

const listen = (s) => new Promise((done) => s.listen(0, () => done(`http://localhost:${s.address().port}`)));
(async () => {
  const base = await listen(server), bigBase = await listen(bigServer);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const shots = [], metrics = {}, problems = [], redirects = {};
  let seed, caseId, logId, ax5, reach;
  try {
    // 0. First launch on a clean phone, before anything is seeded.
    {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + "/today", { waitUntil: "networkidle" });
      await waitForScreen(page, "/today");
      await page.getByText("How will you use Gas?").first().waitFor({ timeout: 6000 }).catch(() => {});
      await settle(page);
      await page.screenshot({ path: path.join(out, "first-launch__se__light.png") });
      shots.push({ file: "first-launch__se__light.png", label: "first launch (clean phone) se light" });
      // 1. Seed by using the app.
      await dismissFirstRun(page);
      await page.goto(base + "/case/new", { waitUntil: "networkidle" });
      await page.getByLabel("Note or board").fill("Lap chole");
      await page.getByRole("button", { name: "Start the case", exact: true }).click();
      await page.waitForURL(/case\/case-/, { timeout: 12000 });
      caseId = page.url().split("/case/")[1];
      await page.goto(base + "/log", { waitUntil: "networkidle" });
      await page.getByText("Labor epidural", { exact: true }).filter({ visible: true }).last().click();
      for (const [label, value] of [["Site", "Main OR"], ["Attending", "Attending A"]]) {
        await page.getByLabel(label + " (as on your ACGME list)", { exact: true }).pressSequentially(value);
      }
      await require("./answer-starter")(page);
      await page.getByText("Save case", { exact: true }).filter({ visible: true }).last().click();
      await page.getByText(/^Saved G-/).first().waitFor({ timeout: 8000 });
      seed = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("gas:")).map((k) => [k, localStorage.getItem(k)])));
      seed["gas:cases:v1"] = JSON.stringify(syntheticV1Cases());
      Object.assign(seed, myListSeed());
      const stored = require("./case-storage").seed(seed);
      logId = stored.read("log")[0].caseId;
      // S-571: the case has an attending, so what a page draws only for a case with one is measured too.
      stored.write("pages", stored.read("pages").map((c) => (c.id === caseId ? { ...c, draft: { ...c.draft, attending: "Attending A" } } : c)));
      await ctx.close();
    }
    console.log(`seeded case ${caseId}, log ${logId}, keys ${Object.keys(seed).length}`);
    const fill = (r) => r.replace("{id}", caseId).replace("{log}", logId).replace("{mine}", MY_LIST_ID);

    if (ax5Only) ax5 = m.ax5Rows(await readScreens(browser, bigBase, m.AX5_SIZES, m.AX5_SCREENS, m.longWordSeed(seed), fill, m.AX5));
    if (ax5Only) ax5.push(...m.numberRows(await readScreens(browser, bigBase, m.NUMBER_SIZES, m.NUMBER_SCREENS, m.inDepthSeed(seed), fill, m.AX5)));
    if (ax5Only) ax5.push(...(await readRefusedSaves(browser, bigBase, seed)));
    else if (!metricsOnly) reach = m.reachRows(await readScreens(browser, base, m.REACH_SIZES, ROUTES, seed, fill, 1));
    if (ax5Only || reachOnly) return;

    for (const legacy of metricsOnly ? [] : LEGACY) {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
      const page = await ctx.newPage();
      await page.goto(base + legacy, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      redirects[legacy] = new URL(page.url()).pathname;
      await ctx.close();
    }

    const runs = [];
    for (const scheme of metricsOnly ? ["light"] : ["light", "dark"]) for (const size of metricsOnly ? ["se"] : ["se", "promax"]) runs.push({ scheme, size, routes: ROUTES, big: false });
    runs.push({ scheme: "light", size: "se", routes: BIG_TEXT, big: true });
    if (!metricsOnly) runs.push({ scheme: "light", size: "promax", routes: BIG_TEXT, big: true });

    for (const run of runs) {
      const ctx = await browser.newContext({ viewport: { width: SIZES[run.size].w, height: SIZES[run.size].h }, deviceScaleFactor: 1, colorScheme: run.scheme, reducedMotion: "reduce" });
      await ctx.addInitScript((s) => {
        if (!sessionStorage.getItem("pack-seeded")) {
          for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
          sessionStorage.setItem("pack-seeded", "1");
        }
      }, seed);
      const page = await ctx.newPage();
      for (const route of run.routes) {
        const errors = [];
        const onErr = (e) => errors.push(e.message.slice(0, 160));
        page.on("pageerror", onErr);
        const file = `${slug(route)}__${run.size}__${run.scheme}${run.big ? "__ax5" : ""}.png`;
        try {
          await page.goto((run.big ? bigBase : base) + fill(route), { waitUntil: "networkidle" });
          await waitForScreen(page, route);
          await settle(page);
          if (run.big) { await m.scaleText(page, m.AX5); await settle(page); }
          await page.screenshot({ path: path.join(out, file) });
          shots.push({ file, label: `${route.replace("{id}", ":id").replace("{log}", ":id")} ${run.size} ${run.scheme}${run.big ? " AX5" : ""}` });
          if (run.size === "se" && run.scheme === "light") {
            metrics[route + (run.big ? " (AX5)" : "")] = { ...(await measure(page)), pageErrors: errors.length, finalPath: new URL(page.url()).pathname };
          }
        } catch (e) {
          problems.push(`${route} ${run.size} ${run.scheme}${run.big ? " AX5" : ""}: ${e.message.split("\n")[0]}`);
        }
        if (errors.length) problems.push(`${route} ${run.size} ${run.scheme}: page errors ${errors.join(" | ")}`);
        page.off("pageerror", onErr);
      }
      await ctx.close();
      console.log(`done ${run.scheme} ${run.size}${run.big ? " AX5" : ""}`);
    }

    // Contact sheets, images inlined (a page set from a string cannot load file:// URLs).
    // CONTACT-SHEET.png: the whole app at a glance, SE light for every route plus the AX5 shots, 8 per row.
    // CONTACT-SHEET-ALL.png: every shot, 10 per row.
    const sheetOf = async (list, cols, width, name, title) => {
      const cells = list.map((s) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(out, s.file)).toString("base64")}"><figcaption>${s.label}</figcaption></figure>`).join("");
      const sheet = await browser.newPage({ viewport: { width: cols * (width + 8) + 24, height: 800 } });
      await sheet.setContent(`<!DOCTYPE html><style>body{margin:12px;font:11px system-ui;background:#fff}h1{font-size:14px;margin:0 0 8px}main{display:grid;grid-template-columns:repeat(${cols},${width}px);gap:8px}figure{margin:0}img{width:${width}px;border:1px solid #999;display:block}figcaption{margin-top:2px;line-height:1.15;word-break:break-word}</style><h1>${title}</h1><main>${cells}</main>`, { waitUntil: "load" });
      await sheet.screenshot({ path: path.join(out, "..", name), fullPage: true });
      await sheet.close();
    };
    const day = new Date().toISOString().slice(0, 10);
    if (!metricsOnly) await sheetOf(shots.filter((s) => / se light/.test(s.label) || s.label.startsWith("first launch")), 8, 150, "CONTACT-SHEET.png", `Gas 2.0, every route at iPhone SE, light, plus largest text (AX5, emulated) for five screens. Web export, synthetic data, ${day}. Dark and Pro Max: CONTACT-SHEET-ALL.png and screens/.`);
    if (!metricsOnly) await sheetOf(shots, 10, 110, "CONTACT-SHEET-ALL.png", `Gas 2.0, all ${shots.length} shots: iPhone SE and 15 Pro Max, light and dark, AX5 for five screens. Synthetic data, ${day}.`);
  } finally {
    await browser.close();
    server.close();
    bigServer.close();
    // Here, so that --ax5 and --reach, which return early, still report.
    if (ax5) console.log(m.ax5Table(ax5));
    if (reach) console.log(m.reachTable(reach));
    if (reachOnly && !reach?.every((r) => r.ok)) process.exitCode = 1;
    if (jsonOut && (ax5Only || reachOnly)) fs.writeFileSync(jsonOut, JSON.stringify(ax5 ? { ax5 } : { reach }, null, 2));
  }
  const bytes = fs.readdirSync(out).reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
  console.log(`shots ${shots.length}, ${Math.round(bytes / 1024)} KB; problems ${problems.length}`);
  problems.forEach((p) => console.log("  problem: " + p));
  console.log("redirects", JSON.stringify(redirects));
  for (const [r, m] of Object.entries(metrics)) console.log(`${r.padEnd(40)} words ${m.wordsAboveFold} controls ${m.controlsAboveFold}/${m.controlsOnScreen} primary ${m.primaryAboveFold}/${m.primaryOnScreen} styles ${m.textStyles} colors ${m.textColors} errors ${m.pageErrors}`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ caseId, logId, redirects, problems, metrics, reach, shots }, null, 2));
})();
