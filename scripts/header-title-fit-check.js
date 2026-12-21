#!/usr/bin/env node
// S-195: on the web, the compact bar title (features/V1Frame.tsx useTitleOnScroll) must stop before the bar's right-hand
// controls. Before the fix a long title ran under the favourite star at iPhone SE width: the JS header gave the title
// box a fixed maxWidth and the right group spilled left over it (components/ui/MotionStack.tsx WEB_BAR_FIT).
// For each route, at 375x667 in light and dark: read the in-page heading, scroll 400 px, then find the bar leaf whose
// text equals that heading and require its right edge (the box and the drawn text) to be <= the left edge of the
// leftmost right-hand bar control (Save favorite, Remove favorite or Crisis). It also requires the title to be on one
// line with an ellipsis, so a fit by wrapping does not pass.
// Usage: node scripts/header-title-fit-check.js expo/dist [--port 0] [--routes /a,/b] [--shots <dir>] (exits 1 on a failure)
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args[i + 1]; };
const dist = path.resolve(args[0] && !args[0].startsWith("--") ? args[0] : "expo/dist");
const routes = (opt("routes") || "/tool/lidocaine,/tool/drip,/appstore/calculators").split(",");
const shots = opt("shots");
if (shots) fs.mkdirSync(shots, { recursive: true });
let failed = 0;
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  for (const scheme of ["light", "dark"]) for (const route of routes) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce", colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    // The in-page title: the topmost visible heading longer than 3 characters.
    const title = await page.evaluate(() => {
      const h = [...document.querySelectorAll('[role="heading"]')].filter((e) => e.checkVisibility()).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      return h.map((e) => e.textContent).find((x) => x && x.length > 3) || "";
    });
    // Scroll every scroller down 400 px, then the wheel, so useTitleOnScroll puts the title in the bar.
    await page.evaluate(() => { for (const e of document.querySelectorAll("*")) { const s = getComputedStyle(e); if ((s.overflowY === "auto" || s.overflowY === "scroll") && e.scrollHeight > e.clientHeight) { e.scrollTop = 400; e.dispatchEvent(new Event("scroll")); } } });
    await page.mouse.move(187, 400); await page.mouse.wheel(0, 400); await page.waitForTimeout(800);
    const r = await page.evaluate((title) => {
      const inBar = (e) => { const b = e.getBoundingClientRect(); return e.checkVisibility() && b.top >= 0 && b.top < 100 && b.width > 0; };
      const t = [...document.querySelectorAll("*")].find((e) => e.children.length === 0 && e.textContent === title && inBar(e));
      const controls = [...document.querySelectorAll('[aria-label="Save favorite"],[aria-label="Remove favorite"],[role="button"],button')]
        .filter((e) => inBar(e) && /^(Save favorite|Remove favorite|Crisis)$/.test(e.getAttribute("aria-label") || e.textContent || ""));
      if (!t || controls.length === 0) return { found: false, title, bar: !!t, controls: controls.length };
      const tb = t.getBoundingClientRect();
      const right = controls.filter((c) => c.getBoundingClientRect().left > tb.left);
      if (right.length === 0) return { found: false, title, bar: true, controls: 0 };
      const leftmost = Math.min(...right.map((c) => c.getBoundingClientRect().left));
      const range = document.createRange(); range.selectNodeContents(t);
      const textRight = Math.max(...[...range.getClientRects()].map((x) => x.right));
      const cs = getComputedStyle(t);
      return {
        found: true, title,
        titleRight: Math.round(tb.right), textRight: Math.round(textRight), controlLeft: Math.round(leftmost),
        overlap: Math.max(0, Math.round(Math.max(tb.right, Math.min(textRight, tb.right)) - leftmost)),
        oneLine: cs.whiteSpace === "nowrap" && cs.textOverflow === "ellipsis",
        truncated: t.scrollWidth > t.clientWidth,
      };
    }, title);
    const ok = r.found && r.overlap === 0 && r.oneLine;
    if (!ok) failed++;
    if (shots) await page.screenshot({ path: path.join(shots, `${route.replace(/^\//, "").replace(/\//g, "-")}__se__${scheme}__scrolled.png`) });
    console.log(`${ok ? "OK  " : "FAIL"} ${scheme} ${route}: ${r.found
      ? `"${r.title}" right ${r.titleRight} (text ${r.textRight}), first right-hand control left ${r.controlLeft}, overlap ${r.overlap} px, one line with ellipsis ${r.oneLine}, truncated ${r.truncated}`
      : `bar title "${r.title}" found ${r.bar}, right-hand controls ${r.controls}`}`);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAIL` : "all OK");
  process.exit(failed ? 1 : 0);
});
