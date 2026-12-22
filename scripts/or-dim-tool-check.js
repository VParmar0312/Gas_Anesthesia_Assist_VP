#!/usr/bin/env node
/**
 * S-216 (tools opened from OR), on the web export. Synthetic storage only.
 *   node scripts/or-dim-tool-check.js expo/dist [--shots <dir>]   (exits 1 on a failure)
 *
 * /tool/apfel, phone light, OR-dim on, at iPhone SE and Pro Max width. Opened from /or/tools: the ground, the bar, Back,
 * the scrolled title and the one Crisis button draw in OR-dim, every text is at least 4.5:1, Back returns to /or/tools.
 * Opened from Library or from a direct link: the app's own light palette. With
 * OR-dim off, from OR: the app's palette. --shots also takes the phone-dark pictures.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const at = process.argv.indexOf("--shots");
const shots = at > 0 ? path.resolve(process.argv[at + 1]) : null;
if (shots) fs.mkdirSync(shots, { recursive: true });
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
// constants/theme.ts orDim and palettes.light: bg, chrome, accent, tones.rose (fill, ink), text.
const DIM = { ground: "rgb(5, 6, 7)", bar: "rgb(14, 16, 18)", back: "rgb(93, 184, 168)", crisisFill: "rgb(22, 25, 28)", crisisInk: "rgb(229, 138, 151)", title: "rgb(205, 191, 168)" };
const SIZES = { se: { width: 375, height: 667 }, promax: { width: 430, height: 932 } };

/** The drawn colours of the screen in front: each found from what is under a point or by its accessible name. */
const colours = (page) =>
  page.evaluate(() => {
    const inBar = (e) => { const b = e.getBoundingClientRect(); return e.checkVisibility() && b.width > 0 && b.top >= 0 && b.top < 64; };
    const fillAt = (x, y, tall) => {
      for (let e = document.elementFromPoint(x, y); e; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor, b = e.getBoundingClientRect();
        if (!/, 0\)$|transparent/.test(c) && b.width >= innerWidth - 1 && b.height >= tall) return c;
      }
      return "none";
    };
    const named = (n) => [...document.querySelectorAll('[role="button"],button')].filter((e) => inBar(e) && (e.getAttribute("aria-label") || e.textContent) === n);
    const leaf = (e) => [...e.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.textContent.trim()).pop();
    const crisis = named("Crisis"), back = named("Back");
    return {
      ground: fillAt(4, innerHeight / 2, innerHeight / 2),
      bar: fillAt(innerWidth / 2, 20, 40),
      back: back[0] ? getComputedStyle(leaf(back[0])).color : "none",
      crisisFill: crisis[0] ? getComputedStyle(crisis[0]).backgroundColor : "none",
      crisisInk: crisis[0] ? getComputedStyle(leaf(crisis[0])).color : "none",
      crisisCount: crisis.length,
    };
  });
/**
 * The lowest text contrast on the page, in a viewport tall enough to hold all of it. The backdrop is the first opaque
 * fill under the text's middle: the web bar's ground is a sibling of its text, so contrast-measure.js, which walks the
 * parents, reads the root view's ground for Back instead of the bar's.
 */
const contrast = async (page) => {
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width, height: 3000 });
  await page.waitForTimeout(500);
  const out = await page.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number);
    const lum = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const rows = [];
    for (const e of document.querySelectorAll("body *")) {
      if (!e.checkVisibility() || ![...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) continue;
      const b = e.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      const under = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2)
        .map((x) => rgb(getComputedStyle(x).backgroundColor)).find((c) => c[3] === undefined || c[3] > 0.9);
      const text = e.textContent.trim().slice(0, 30);
      if (!under) { rows.push({ ratio: 0, text: `${text} (no fill found)` }); continue; }
      const [hi, lo] = [lum(rgb(getComputedStyle(e).color)), lum(under)].sort((x, y) => y - x);
      rows.push({ ratio: (hi + 0.05) / (lo + 0.05), text: `${text} ${getComputedStyle(e).color} on ${under}` });
    }
    rows.sort((x, y) => x.ratio - y.ratio);
    return { n: rows.length, fail: rows.filter((x) => x.ratio < 4.5).length, min: rows[0].ratio.toFixed(2), worst: rows[0].text };
  });
  await page.setViewportSize(size);
  await page.waitForTimeout(500);
  return out;
};
const barTitle = async (page) => {
  await page.mouse.move(180, 400);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(700);
  return page.evaluate(() => {
    const e = [...document.querySelectorAll("*")].find((x) => x.children.length === 0 && x.checkVisibility() && x.getBoundingClientRect().top < 50 && x.getBoundingClientRect().bottom > 0 && /Apfel/.test(x.textContent) && getComputedStyle(x).textOverflow === "ellipsis");
    return e ? getComputedStyle(e).color : "none";
  });
};

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const visible = (page, role, name) => page.getByRole(role, { name }).filter({ visible: true }).first();
  const open = async (page, from) => {
    const go = async (r) => { await page.goto(base + r, { waitUntil: "networkidle" }); await page.waitForTimeout(900); };
    if (from === "a direct link") return go("/tool/apfel");
    await go(from === "Library" ? "/library" : "/or/tools");
    if (from === "Library") await visible(page, "textbox", /search/i).fill("apfel");
    else await visible(page, "textbox", "Search tools").fill("apfel");
    await page.waitForTimeout(900);
    await visible(page, "button", /^(TOOL\s*)?Apfel PONV risk/i).click();
    await page.waitForURL((u) => new URL(u).pathname === "/tool/apfel", { timeout: 8000 });
    await page.waitForTimeout(900);
  };
  const context = (size, scheme, orDim) =>
    browser.newContext({ viewport: SIZES[size], reducedMotion: "reduce", colorScheme: scheme, deviceScaleFactor: 2 }).then(async (ctx) => {
      await ctx.addInitScript((p) => localStorage.getItem("gas:preferences:v1") || localStorage.setItem("gas:preferences:v1", p),
        JSON.stringify({ version: 1, data: { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "", orDim } }));
      return ctx;
    });
  try {
    for (const size of ["se", "promax"]) {
      let light = null;
      for (const [from, orDim] of [["a direct link", "on"], ["Library", "on"], ["OR", "off"], ["OR", "on"]]) {
        const ctx = await context(size, "light", orDim), page = await ctx.newPage();
        await open(page, from);
        const got = await colours(page);
        if (shots) await page.screenshot({ path: path.join(shots, `tool-apfel-from-${from.replace(/ /g, "-")}__ordim-${orDim}__${size}__light.png`) });
        const c = await contrast(page);
        got.title = await barTitle(page);
        const label = `${size}, OR-dim ${orDim}, /tool/apfel from ${from}`;
        console.log(`     ${label}: ${JSON.stringify(got)} contrast min ${c.min} (${c.n} texts, ${c.fail} under 4.5; ${c.worst})`);
        check(got.crisisCount === 1, `${label}: one Crisis button (${got.crisisCount})`);
        const { crisisCount: _n, ...look } = got;
        if (from === "OR" && orDim === "on") {
          for (const k of Object.keys(DIM)) check(look[k] === DIM[k], `${label}: ${k} ${look[k]}, expected ${DIM[k]}`);
          check(c.fail === 0, `${label}: every text at least 4.5:1 (min ${c.min})`);
          await page.mouse.wheel(0, -400);
          await visible(page, "button", "Back").click();
          await page.waitForTimeout(900);
          check(new URL(page.url()).pathname === "/or/tools", `${label}: Back returns to ${new URL(page.url()).pathname}`);
        } else {
          light ??= look;
          check(look.ground === "rgb(243, 245, 250)" && JSON.stringify(look) === JSON.stringify(light), `${label}: the app's own palette`);
        }
        await ctx.close();
        if (!shots) continue;
        const dark = await context(size, "dark", orDim), dp = await dark.newPage();
        await open(dp, from);
        await dp.screenshot({ path: path.join(shots, `tool-apfel-from-${from.replace(/ /g, "-")}__ordim-${orDim}__${size}__dark.png`) });
        await dark.close();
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
