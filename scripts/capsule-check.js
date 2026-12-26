#!/usr/bin/env node
/**
 * C2.2 (T-C2.2, craft program §3.2 "Pills"): a capsule is one line, and the docked button is always one line.
 *
 *   node scripts/capsule-check.js expo/dist [--port 0] [--routes /today,/case/case-demo-lap-chole] [--width 375]
 *        [--height 667] [--scale 3.571] [--scheme light|dark] [--scene demo]
 *
 * Opens each route of the web export on an iPhone SE (375x667) at the largest text (AX5, 3.571; screen-measures.js: the
 * app is told the size and each text is then grown to its cap) with the demo scene, and reads every control of the page,
 * above and below the fold:
 *   - a capsule is a button, tab, radio, switch or checkbox that draws a fill or a line and whose corner is at least half
 *     its height. Its label (every text inside it) must be on one line. Lines are counted from the boxes of the drawn
 *     text (Range.getClientRects): two boxes that share no height are two lines.
 *   - a docked button is one in the pinned footer (outside the page's scroll view, above the tab bar). Same count.
 *   - a search field's placeholder must fit the room its field gives it (the words of an empty field are never cut).
 * Prints, per route, the capsules and docked buttons it saw, so "0 of 0" cannot pass: exit 1 on a capsule or a docked
 * button on two lines, or a cut placeholder; exit 2 when no capsule was seen at all. About a minute for all routes.
 * An emulation: a phone's own font can break a line elsewhere, and the native check is the proof.
 */
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { AX5, serveExport, scaleText } = require("./screen-measures");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8098); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const ROUTES = [
  "/today", "/plan", "/case/case-demo-lap-chole", "/or", "/or/tools", "/or/crisis", "/or/crisis/mh", "/log", "/log/new-case",
  "/capture", "/case/new", "/library", "/library/drug-1", "/library/setup-lap-chole", "/library/block-interscalene",
  "/tool/apfel", "/tool/stop-bang", "/today/about", "/today/airway-assessment", "/today/pediatric-setup", "/today/preflight",
  "/weekly-review", "/attending", "/my-checklists", "/catalogue", "/appstore/calculators", "/appstore/crisis/high-spinal",
];
const routes = opt("routes", "") ? opt("routes", "").split(",") : ROUTES;
const width = Number(opt("width", "375"));
const height = Number(opt("height", "667"));
const scale = Number(opt("scale", String(AX5)));
const scheme = opt("scheme", "light");
const sceneName = opt("scene", "demo");
if (!dist || !fs.existsSync(path.join(dist, "index.html")) || !(width > 0) || !(height > 0) || !(scale > 0) || !["light", "dark"].includes(scheme)) {
  console.error("usage: node scripts/capsule-check.js expo/dist [--port <n>] [--routes /a,/b] [--width 375] [--height 667] [--scale 3.571] [--scheme light|dark] [--scene demo]");
  process.exit(2);
}

const read = (page) =>
  page.evaluate(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const CONTROL = "button,[role=button],[role=tab],[role=radio],[role=switch],[role=checkbox]";
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const clear = (c) => c === "transparent" || /, 0\)$/.test(c);
    /** The page's scroll view in front (screens left behind in the stack fail the hit test), as readScreen finds it. */
    const scroll = [...document.querySelectorAll("body *")]
      .filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && visible(el))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ el, r }) => {
        if (r.height <= 60) return false;
        const hit = document.elementFromPoint(r.left + r.width / 2, (Math.max(r.top, 0) + Math.min(r.bottom, H)) / 2);
        return !!hit && el.contains(hit);
      })
      .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    if (!scroll) return null;
    const linesOf = (el) => {
      const boxes = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent.trim() || !n.parentElement.checkVisibility()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        boxes.push(...[...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0));
      }
      boxes.sort((a, b) => a.top - b.top);
      let lines = 0, foot = -Infinity;
      for (const b of boxes) {
        // A box whose middle is under the last line's foot starts a new line.
        if (b.top + b.height / 2 > foot) lines++;
        foot = Math.max(foot, b.bottom);
      }
      return lines;
    };
    const name = (el) => (el.innerText || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const tabBar = [...document.querySelectorAll('[role="tablist"]')].find((el) => visible(el) && el.querySelector("a[role=tab]"));
    const tabTop = tabBar ? tabBar.getBoundingClientRect().top : H;
    const capsules = [], docked = [];
    for (const el of document.querySelectorAll(CONTROL)) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      const inPage = scroll.el.contains(el);
      const footer = !inPage && r.top >= scroll.r.bottom - 1 && r.bottom <= tabTop + 1 && !tabBar?.contains(el);
      const bar = !inPage && !footer && r.bottom <= scroll.r.top + 1 && r.top >= -1 && r.left >= -1 && r.right <= W + 1;
      if (!inPage && !footer && !bar) continue;
      const s = getComputedStyle(el);
      const lines = linesOf(el);
      const filled = /^rgb\((0, 109, 102|60, 196, 174)\)$/.test(s.backgroundColor);
      const drawn = !clear(s.backgroundColor) || (parseFloat(s.borderTopWidth) > 0 && !clear(s.borderTopColor));
      const corner = Math.min(parseFloat(s.borderTopLeftRadius) || 0, 9999);
      const at = { name: name(el), lines, height: Math.round(r.height), px: Math.round(parseFloat(getComputedStyle(el.querySelector('[dir="auto"]') ?? el).fontSize)) };
      if (drawn && corner >= r.height / 2 - 0.5 && lines) capsules.push(at);
      if (footer && lines) docked.push({ ...at, filled });
    }
    const cut = [];
    for (const input of document.querySelectorAll('input[enterkeyhint="search"],input[type="search"]')) {
      if (!visible(input) || input.value || !input.placeholder) continue;
      const s = getComputedStyle(input);
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const words = Math.ceil(ctx.measureText(input.placeholder).width);
      const room = Math.floor(input.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight));
      cut.push({ placeholder: input.placeholder, words, room, px: Math.round(parseFloat(s.fontSize)), cut: words > room });
    }
    return { capsules, docked, placeholders: cut };
  });

const server = serveExport(dist, scale);
server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const total = { capsules: 0, wrapped: 0, docked: 0, dockedWrapped: 0, placeholders: 0, cut: 0 };
  let missing = 0;
  try {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion: "reduce" });
    if (sceneName) {
      const seed = require("./synthetic-lists").sceneSeed(sceneName);
      await ctx.addInitScript((s) => {
        if (sessionStorage.getItem("capsule-seeded")) return;
        for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
        sessionStorage.setItem("capsule-seeded", "1");
      }, seed);
    }
    const page = await ctx.newPage();
    console.log(`${width}x${height}, text ${scale}, ${scheme}${sceneName ? `, scene ${sceneName}` : ""}`);
    for (const route of routes) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await waitForScreen(page, route);
      // `watch`: text drawn later (a message, a corner that changes as the label wraps) grows as it is added.
      await scaleText(page, scale, true);
      await page.waitForTimeout(400);
      const got = await read(page);
      if (!got) {
        missing++;
        console.log(`${route.padEnd(34)} no page in front`);
        continue;
      }
      const wrapped = got.capsules.filter((c) => c.lines > 1);
      const tall = got.docked.filter((c) => c.lines > 1);
      const cut = got.placeholders.filter((p) => p.cut);
      total.capsules += got.capsules.length;
      total.wrapped += wrapped.length;
      total.docked += got.docked.length;
      total.dockedWrapped += tall.length;
      total.placeholders += got.placeholders.length;
      total.cut += cut.length;
      console.log(`${route.padEnd(34)} capsules ${String(got.capsules.length).padStart(3)}, on two lines ${wrapped.length}; docked ${got.docked.length}, on two lines ${tall.length}${got.placeholders.length ? `; placeholder ${got.placeholders.map((p) => `${p.words} of ${p.room} px at ${p.px} px`).join(", ")}` : ""}`);
      for (const c of wrapped) console.log(`  CAPSULE on ${c.lines} lines: "${c.name}" (${c.height} px tall, text ${c.px} px)`);
      for (const c of tall) console.log(`  DOCKED on ${c.lines} lines: "${c.name}" (${c.height} px tall, text ${c.px} px${c.filled ? ", the primary" : ""})`);
      for (const p of cut) console.log(`  CUT placeholder: "${p.placeholder}"`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`TOTAL ${JSON.stringify(total)}`);
  if (!total.capsules || missing) process.exit(2);
  process.exit(total.wrapped || total.dockedWrapped || total.cut ? 1 : 0);
});
