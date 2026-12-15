#!/usr/bin/env node
/**
 * Z-02: screenshots and clutter metrics for the Fable review pack (ops/review-pack/), from the web export.
 *
 *   node scripts/review-pack.js expo/dist --out ops/review-pack/screens [--json metrics.json]
 *
 * What it does, all offline and with synthetic data only (D-07):
 * 1. Seeds a phone the way a resident would: skips the first-run questions, starts one workspace case from the single
 *    detail "Lap chole" (/case/new), saves one Quick Log case (Labor epidural, synthetic site and attending), and adds
 *    twelve synthetic v1 cases. The resulting localStorage is copied into every later browser context.
 * 2. Shoots every route at iPhone SE (375x667) and iPhone 15 Pro Max (430x932), light and dark, viewport only (the
 *    first screen a resident sees). Legacy v1 paths that only redirect are recorded, not shot.
 * 3. Shoots Today, Plan, the case page, Log and Library at the largest Dynamic Type, emulated: iOS scales text by
 *    the accessibility size AX5, body 53 pt against the default 17 pt (Apple Human Interface Guidelines, Typography,
 *    Dynamic Type sizes), a factor of 3.12. Gas sets no maxFontSizeMultiplier, so the phone applies the full factor.
 *    The web export cannot read the iOS setting, so the script multiplies each element's font size and line height by
 *    3.12 after the screen renders and lets the layout reflow. It approximates the phone; it is not the phone.
 * 4. Per screen (SE, light, default text) measures: words visible above the fold, tappable controls above the fold and
 *    on the whole screen, distinct text styles (size + weight + family) and distinct text colors in visible text.
 * 5. Writes CONTACT-SHEET.png (SE light, every route, plus AX5) and CONTACT-SHEET-ALL.png (every shot) one level
 *    above --out, each tile labelled.
 *
 * PNGs are written at deviceScaleFactor 1 to keep the repository small; the script prints a total.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { MY_LIST_ID, myListSeed } = require("./synthetic-lists");
const { chromium } = require("../expo/node_modules/playwright");

const args = process.argv.slice(2);
const dist = args[0];
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
// --metrics-only (scripts/surface-budget.js): one pass at SE light plus the AX5 pass, no contact sheets.
const metricsOnly = args.includes("--metrics-only");
const out = opt("out", metricsOnly ? fs.mkdtempSync(path.join(require("os").tmpdir(), "gas-pack-")) : null);
const jsonOut = opt("json", null);
if (!dist || !out || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/review-pack.js expo/dist --out <dir> [--json metrics.json] [--metrics-only]");
  process.exit(2);
}

const SIZES = { se: { w: 375, h: 667 }, promax: { w: 430, h: 932 } };
const AX5 = 53 / 17; // 3.12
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

const types = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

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

async function bigText(page) {
  await page.evaluate((k) => {
    const els = [...document.querySelectorAll("body *")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || el.tagName === "INPUT" || el.tagName === "TEXTAREA");
    const sizes = els.map((el) => { const s = getComputedStyle(el); return [parseFloat(s.fontSize), s.lineHeight === "normal" ? null : parseFloat(s.lineHeight)]; });
    els.forEach((el, i) => {
      el.style.setProperty("font-size", `${sizes[i][0] * k}px`, "important");
      if (sizes[i][1]) el.style.setProperty("line-height", `${sizes[i][1] * k}px`, "important");
    });
  }, AX5);
  await settle(page);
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

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const shots = [], metrics = {}, problems = [], redirects = {};
  let seed, caseId, logId;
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
      await page.getByText("Save case", { exact: true }).filter({ visible: true }).last().click();
      await page.getByText(/^Saved G-/).first().waitFor({ timeout: 8000 });
      seed = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("gas:")).map((k) => [k, localStorage.getItem(k)])));
      seed["gas:cases:v1"] = JSON.stringify(syntheticV1Cases());
      Object.assign(seed, myListSeed());
      logId = JSON.parse(seed["gas:acgme-cases:v1"]).data[0].caseId;
      await ctx.close();
    }
    console.log(`seeded case ${caseId}, log ${logId}, keys ${Object.keys(seed).length}`);
    const fill = (r) => r.replace("{id}", caseId).replace("{log}", logId).replace("{mine}", MY_LIST_ID);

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
          await page.goto(base + fill(route), { waitUntil: "networkidle" });
          await waitForScreen(page, route);
          await settle(page);
          if (run.big) await bigText(page);
          await page.screenshot({ path: path.join(out, file) });
          shots.push({ file, label: `${route.replace("{id}", ":id").replace("{log}", ":id")} ${run.size} ${run.scheme}${run.big ? " AX5" : ""}` });
          if (run.size === "se" && run.scheme === "light") {
            const m = await measure(page);
            metrics[route + (run.big ? " (AX5)" : "")] = { ...m, pageErrors: errors.length, finalPath: new URL(page.url()).pathname };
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
  }
  const bytes = fs.readdirSync(out).reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
  console.log(`shots ${shots.length}, ${Math.round(bytes / 1024)} KB; problems ${problems.length}`);
  problems.forEach((p) => console.log("  problem: " + p));
  console.log("redirects", JSON.stringify(redirects));
  for (const [r, m] of Object.entries(metrics)) console.log(`${r.padEnd(40)} words ${m.wordsAboveFold} controls ${m.controlsAboveFold}/${m.controlsOnScreen} primary ${m.primaryAboveFold}/${m.primaryOnScreen} styles ${m.textStyles} colors ${m.textColors} errors ${m.pageErrors}`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ caseId, logId, redirects, problems, metrics, shots }, null, 2));
});
