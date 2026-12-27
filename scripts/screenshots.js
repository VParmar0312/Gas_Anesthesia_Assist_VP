/**
 * B-21: screenshots of the web export at three iPhone sizes, light and dark, with synthetic data only.
 *
 * Run from the repo root after `cd expo && npx expo export --platform web`:
 *   node scripts/screenshots.js expo/dist --out <dir> [--routes /today,/log] [--sizes se,15,promax]
 *        [--schemes light,dark] [--scale 2] [--json report.json] [--scene demo|v1|empty] [--text default,largest]
 *        [--at "Grid"]
 *
 * Sizes (CSS points = iOS points): iPhone SE (3rd gen) 375x667, iPhone 15 393x852, iPhone 15 Pro Max 430x932.
 * Each shot is the first screen a resident sees (viewport, not full page: Gas screens scroll inside a ScrollView).
 * Alongside the PNGs it writes index.html (a contact sheet) and prints, per shot, the findings B-22 reviews:
 * page errors, horizontal overflow (content wider than the screen), elements cut off at the right edge, words
 * wider than their box (they wrap mid-word; on the whole page, S-868: all are counted, and the first eight are listed,
 * the first screen's before the rest) and text drawn over text (C2.4, S-112: scripts/text-overlap.js).
 * --at "Grid" (C2.4) scrolls the first element with exactly that text to the top of its page before the shot; the file's
 * name says so.
 * --scene (U1.2, S-072) seeds a whole synthetic scene (expo/content/devScenes.ts) instead of the twelve-case log.
 * --text (craft program C0a): "default", "largest" or both. "largest" is the largest accessibility text (AX5, 3.571),
 * emulated as scripts/screen-measures.js does for --ax5: the app is told the size, so it takes its own large-text
 * layouts, and each text is then grown as iOS grows it (capped texts to their cap). Those shots end in __largest.png.
 * It is an emulation: line breaks on a phone can differ, and the lead's native check is the proof.
 * Uses the Playwright and Chromium the cloud image provides. Output belongs in a scratch directory, not the repo.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { AX5, serveExport, scaleText } = require("./screen-measures");
const { textOverlaps } = require("./text-overlap");
const { BREAKS, screenFirst } = require("./text-match");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8099); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const out = opt("out", null);
if (!dist || !out || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/screenshots.js expo/dist --out <dir> [--routes /a,/b] [--sizes se,15,promax] [--schemes light,dark] [--scale 2] [--json out.json] [--port <n>] [--scene demo|v1|empty] [--text default,largest] [--at \"<a text on the page>\"]");
  process.exit(2);
}

const SIZES = {
  se: { label: "iPhone SE 3", width: 375, height: 667 },
  15: { label: "iPhone 15", width: 393, height: 852 },
  promax: { label: "iPhone 15 Pro Max", width: 430, height: 932 },
};
const DEFAULT_ROUTES = [
  "/today",
  "/plan",
  "/or",
  "/or/tools",
  "/or/crisis/malignant-hyperthermia",
  "/log",
  "/log/new-case",
  "/library",
  "/library/setup-lap-chole",
  "/library/drug-1",
  "/tool/apfel",
  "/case/new",
  "/paste-plan",
  "/today/pediatric-setup",
  "/account",
  "/catalogue", // Y-10
  "/appstore/calculators",
  "/appstore/pediatric",
  "/appstore/airway",
  "/appstore/references",
  "/appstore/crisis",
  "/appstore/crisis/malignant-hyperthermia",
];
const routes = opt("routes", DEFAULT_ROUTES.join(",")).split(",");
const sizes = opt("sizes", "se,15,promax").split(",").map((k) => {
  if (!SIZES[k]) throw Error(`unknown size ${k}; use se, 15 or promax`);
  return { key: k, ...SIZES[k] };
});
const schemes = opt("schemes", "light,dark").split(",");
const scale = Number(opt("scale", "2"));
const jsonOut = opt("json", null);
const sceneName = opt("scene", null);
if (sceneName && !["demo", "v1", "empty"].includes(sceneName)) throw Error(`unknown scene ${sceneName}; use demo, v1 or empty`);
const at = opt("at", null);
const texts = opt("text", "default").split(",");
for (const text of texts) if (!["default", "largest"].includes(text)) throw Error(`unknown text size ${text}; use default or largest`);

/** Twelve synthetic cases in the stored shape (content/cases.ts isCases); no patient data. */
function syntheticCases() {
  const procs = ["Lap chole", "TKA", "Cesarean", "Hernia repair", "Craniotomy", "Tonsillectomy"];
  const tech = ["general", "spinal", "epidural", "sedation"];
  return {
    version: 1,
    data: Array.from({ length: 12 }, (_, i) => ({
      id: `shot-${String(i).padStart(3, "0")}`,
      month: `2026-${String((i % 11) + 1).padStart(2, "0")}`,
      ageMonths: 12 * (20 + i * 4),
      asa: 1 + (i % 4),
      emergency: i % 5 === 0,
      procedure: `${procs[i % procs.length]} (synthetic)`,
      techniques: [tech[i % tech.length]],
      credits: [],
      note: "",
    })),
  };
}

const types = {
  ".js": "application/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
  ".json": "application/json",
};
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f.endsWith("/") ? f + "index.html" : f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const slug = (route) => route.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-") || "root";

/** Layout faults visible in a still: the page scrolls sideways, or a visible element runs past the right edge. */
const layoutFindings = (page) =>
  page.evaluate((breaks) => {
    const w = document.documentElement.clientWidth;
    const overflowX = document.documentElement.scrollWidth > w + 1;
    const cut = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) continue;
      if (r.right > w + 1 && r.left < w) {
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.opacity === "0") continue;
        // Horizontal scrollers (chip rows) are meant to run past the edge.
        let scroller = false;
        for (let a = el.parentElement; a && !scroller; a = a.parentElement) {
          const ox = getComputedStyle(a).overflowX;
          scroller = (ox === "auto" || ox === "scroll") && a.scrollWidth > a.clientWidth;
        }
        if (scroller) continue;
        // Report the innermost element only, by its text, so one fault is one line.
        if (![...el.children].some((c) => c.getBoundingClientRect().right > w + 1)) {
          const text = (el.innerText || el.getAttribute("aria-label") || el.tagName).replace(/\s+/g, " ").slice(0, 60);
          cut.push({ text, right: Math.round(r.right) });
        }
      }
    }
    // A word wider than its box wraps mid-word ("Pharmacolog / y"): measure each leaf text's longest word. S-868: also
    // below the first screen, and two words held by a no-break space ("24 Dec") are one (text-match.js BREAKS).
    const broken = [];
    const ctx = document.createElement("canvas").getContext("2d");
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length || !el.textContent.trim()) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.bottom < 0) continue;
      const st = getComputedStyle(el);
      ctx.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const word = el.textContent.split(new RegExp(breaks)).reduce((a, w) => (w.length > a.length ? w : a), "");
      const box = el.clientWidth || r.width;
      if (ctx.measureText(word).width > box + 1) broken.push({ word, box: Math.round(box), below: r.top > window.innerHeight });
    }
    return { overflowX, cut: cut.slice(0, 8), broken };
  }, BREAKS.source);

const settle = (page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))));

server.listen(PORT, async () => {
  fs.mkdirSync(out, { recursive: true });
  // --text largest: a second server hands the app the largest text size (any free port).
  const large = texts.includes("largest") ? serveExport(dist, AX5) : null;
  if (large) await new Promise((r) => large.listen(0, r));
  const browser = await chromium.launch();
  // Storage keys and values set once per browser context, before the app starts.
  const seed = sceneName
    ? require("./synthetic-lists").sceneSeed(sceneName)
    : { "gas:cases:v1": JSON.stringify(syntheticCases()) };
  const shots = [];
  try {
    for (const text of texts) for (const scheme of schemes) {
      for (const size of sizes) {
        const port = (text === "largest" ? large : server).address().port;
        const ctx = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          deviceScaleFactor: scale,
          colorScheme: scheme,
          reducedMotion: "reduce",
        });
        await ctx.addInitScript((s) => {
          if (!sessionStorage.getItem("shots-seeded")) {
            for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
            sessionStorage.setItem("shots-seeded", "1");
          }
        }, seed);
        const page = await ctx.newPage();
        for (const route of routes) {
          const errors = [];
          const onError = (e) => errors.push(e.message);
          page.on("pageerror", onError);
          await page.goto(`http://localhost:${port}${route}`, { waitUntil: "networkidle" });
          await waitForScreen(page, route);
          if (text === "largest") await scaleText(page, AX5);
          if (at) await page.getByText(at, { exact: true }).filter({ visible: true }).first().evaluate((el) => {
            el.scrollIntoView({ block: "start" });
            // The page moves up and down only, as on the phone, and stops with the text clear of the bar.
            for (let a = el.parentElement; a; a = a.parentElement) {
              a.scrollLeft = 0;
              if (/auto|scroll/.test(getComputedStyle(a).overflowY)) a.scrollTop -= 96;
            }
          });
          await settle(page);
          const file = `${slug(route)}${at ? `__at-${slug(at)}` : ""}__${size.key}__${scheme}${text === "largest" ? "__largest" : ""}.png`;
          await page.screenshot({ path: path.join(out, file) });
          const all = await layoutFindings(page);
          const found = { ...all, broken: screenFirst(all.broken), brokenTotal: all.broken.length, overlap: await textOverlaps(page) };
          page.off("pageerror", onError);
          const shot = { route, size: size.key, scheme, text, file, pageErrors: errors.length, ...found };
          shots.push(shot);
          const flag = errors.length || found.overflowX || found.cut.length || found.broken.length || found.overlap.length ? "  <- check" : "";
          const words = found.broken.map((b) => b.word).join(", ") + (found.brokenTotal > found.broken.length ? ", …" : "");
          console.log(`${route.padEnd(42)} ${size.key.padEnd(6)} ${scheme.padEnd(5)}${texts.length > 1 || text === "largest" ? ` ${text.padEnd(7)}` : ""} errors ${errors.length} overflowX ${found.overflowX} cut ${found.cut.length} broken ${found.brokenTotal} overlap ${found.overlap.length}${flag}${words ? ` (${words})` : ""}${found.overlap.map((o) => ` ["${o.a}" over "${o.b}", ${o.w} x ${o.h} px]`).join("")}`);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
    if (large) large.close();
  }
  const rows = routes
    .map((route) => {
      const cells = shots
        .filter((s) => s.route === route)
        .map((s) => `<figure><img src="${s.file}" loading="lazy" width="${SIZES[s.size].width / 2}"><figcaption>${s.size} ${s.scheme}${s.text === "largest" ? " largest text" : ""}${s.pageErrors || s.overflowX || s.cut.length || s.broken.length || s.overlap.length ? " ⚠" : ""}</figcaption></figure>`)
        .join("");
      return `<h2>${route}</h2><div class="row">${cells}</div>`;
    })
    .join("\n");
  fs.writeFileSync(
    path.join(out, "index.html"),
    `<!DOCTYPE html><meta charset="utf-8"><title>Gas screenshots</title><style>body{font:14px system-ui;margin:16px}.row{display:flex;gap:12px;overflow-x:auto}figure{margin:0}img{border:1px solid #ccc}</style><h1>Gas screenshots (synthetic data)</h1>${rows}`,
  );
  const totals = {
    shots: shots.length,
    pageErrors: shots.reduce((n, s) => n + s.pageErrors, 0),
    overflowX: shots.filter((s) => s.overflowX).length,
    withCut: shots.filter((s) => s.cut.length).length,
    withBrokenWord: shots.filter((s) => s.broken.length).length,
    withTextOverText: shots.filter((s) => s.overlap.length).length,
  };
  console.log("TOTAL", JSON.stringify(totals));
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ totals, shots }, null, 2));
});
