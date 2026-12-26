#!/usr/bin/env node
/**
 * C2.3 (T-C2.3): the amber notices each clinical page draws, in page order, with their words and their place among the
 * page's texts. Run on the export from before a change and on the one after it: the two files must be equal. Amber is a
 * caution (D-60), so a notice that leaves this list, or moves down the page, is a caution that was weakened.
 *
 *   node scripts/notice-count.js expo/dist --out after.json [--against before.json] [--routes /a,/b] [--port <n>]
 *
 * An amber notice is a visible box with the light palette's amber fill and the notice's corner (12 pt). Default routes: every
 * tool, every drug and rx page, the other clinical pages, the crisis list with its seven pages, the OR tab's open crisis
 * fold, and tools opened with a case's weight or answers. Exit 1 when --against differs. Synthetic data only.
 */
const fs = require("fs");
const path = require("path");
const PORT = require("./port-arg")(0);
const { chromium } = require("playwright");
const waitForScreen = require("./wait-for-screen");
const { serveExport } = require("./screen-measures");

const opt = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const dist = process.argv[2];
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/notice-count.js expo/dist --out <file> [--against <file>] [--routes /a,/b] [--port <n>]");
  process.exit(2);
}

/** The light palette's amber fill, #FFF3DC (constants/theme.ts). */
const AMBER = "rgb(255, 243, 220)";
/** A step taken before the count: the text of the control to tap. */
const TAPS = { "/or#crisis-fold": "All crisis protocols" };

function clinicalRoutes() {
  require("tsx/cjs");
  const { toolDefinitions } = require("../expo/content/tools.ts");
  const { catalog } = require("../expo/content/catalog.ts");
  const drugs = catalog.map((e) => e.id).filter((id) => /^(drug|rx)-/.test(id));
  const weighed = toolDefinitions.find((t) => t.fields.some((f) => f.id === "weight"));
  return [
    ...toolDefinitions.map((t) => `/tool/${t.id}`),
    `/tool/${weighed.id}?weight=70`,
    "/tool/apfel?female=Yes",
    ...drugs.map((id) => `/library/${id}`),
    "/library/anticoag", "/library/abg", "/library/labs", "/library/setup-lap-chole", "/library/block-interscalene",
    "/today/airway-assessment", "/today/pediatric-setup", "/today/preflight", "/or/block-checklist",
    "/or/crisis", ...["mh", "last", "anaphylaxis", "failed-airway", "hypoxia", "hemorrhage", "arrest"].map((id) => `/or/crisis/${id}`),
    "/or#crisis-fold", "/appstore/crisis", "/appstore/crisis/high-spinal", "/appstore/references", "/appstore/calculators",
  ];
}

const readNotices = (amber) => {
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
  };
  const texts = [...document.querySelectorAll('[dir="auto"]')].filter((el) => seen(el) && el.innerText.trim());
  return [...document.querySelectorAll("body *")]
    .filter((el) => seen(el) && getComputedStyle(el).backgroundColor === amber && getComputedStyle(el).borderTopLeftRadius === "12px")
    .map((el) => ({ text: el.innerText.trim().replace(/\s+/g, " "), index: texts.findIndex((x) => el.contains(x)) }));
};

const server = serveExport(dist).listen(PORT, async () => {
  const browser = await chromium.launch();
  const out = {};
  let code = 0;
  try {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, colorScheme: "light", reducedMotion: "reduce" });
    const queue = opt("routes") ? opt("routes").split(",") : clinicalRoutes();
    for (const r of queue) out[r] = null; // the order of the list, whichever page ends first
    const worker = async () => {
      const page = await ctx.newPage();
      for (let route; (route = queue.shift()); ) {
        await page.goto(`http://localhost:${server.address().port}${route.split("#")[0]}`, { waitUntil: "networkidle" });
        await waitForScreen(page, route);
        if (TAPS[route]) await page.getByRole("button", { name: TAPS[route] }).first().click();
        await page.waitForTimeout(300);
        out[route] = await page.evaluate(readNotices, AMBER);
      }
      await page.close();
    };
    await Promise.all([1, 2, 3, 4].map(worker));
    const total = Object.values(out).reduce((n, v) => n + v.length, 0);
    if (opt("out")) fs.writeFileSync(opt("out"), JSON.stringify(out, null, 1));
    console.log(`${Object.keys(out).length} routes, ${total} amber notices`);
    const groups = {};
    for (const [r, v] of Object.entries(out)) (groups[r.replace(/^(\/tool\/)[^?]+$/, "$1*").replace(/^(\/library\/(drug|rx)-).*/, "$1*")] ??= []).push(v.length);
    for (const [g, n] of Object.entries(groups)) console.log(`${g.padEnd(34)} ${n.length > 1 ? `${n.length} pages, ${[...new Set(n)].join(" or ")} each, ` : ""}${n.reduce((a, b) => a + b, 0)}`);
    if (opt("against")) {
      const before = JSON.parse(fs.readFileSync(opt("against"), "utf8"));
      const changed = [...new Set([...Object.keys(before), ...Object.keys(out)])].filter((r) => JSON.stringify(before[r]) !== JSON.stringify(out[r]));
      for (const r of changed) console.log(`CHANGED ${r}\n  before ${JSON.stringify(before[r])}\n  after  ${JSON.stringify(out[r])}`);
      console.log(changed.length ? `${changed.length} routes differ` : "the same notices, words and order on every route");
      if (changed.length) code = 1;
    }
  } catch (e) {
    console.error(e);
    code = 1;
  } finally {
    await browser.close();
    server.close();
    process.exit(code);
  }
});
