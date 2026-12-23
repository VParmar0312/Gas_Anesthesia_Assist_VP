#!/usr/bin/env node
/**
 * S-350: the doses in the crisis steps, as drawn on the web export. Synthetic storage only.
 *
 *   node scripts/s6-crisis-dose-check.js expo/dist [--port 0]
 *
 * All 7 + 13 protocols, light and dark, and in OR dim the 7 and high-spinal (opened from the OR list, as OR dim needs):
 * each step reads as its source text; every dose the highlighter marks has its number at weight 600 with tabular
 * figures and its unit at 400; number and unit are at least 4.5:1. On a v1 page the number and the unit take the step's
 * own colour, ticked too, and a tick moves no step. On the smallest iPhone screen (320 wide) at the two largest standard
 * text sizes no number or unit of a marked dose is cut inside itself ("mcg/kg/mi" / "n"); another word cut there, too long
 * for its line ("dexmedetomidine"), is printed, not failed.
 * Exit 0: every check passed. Exit 1: one failed. Exit 2: bad arguments.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const { execFileSync } = require("child_process");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const expo = path.join(__dirname, "..", "expo");
const { chromium } = require(path.join(expo, "node_modules", "playwright"));
const waitForScreen = require("./wait-for-screen");
const { serveExport, scaleText, readScreen } = require("./screen-measures");
const dist = process.argv[2];
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/s6-crisis-dose-check.js expo/dist [--port <n>]");
  process.exit(2);
}
// Each step's text and the doses in it, from the app's own content and highlighter.
const pages = JSON.parse(
  execFileSync(path.join(expo, "node_modules", ".bin", "tsx"), ["-e", `
    import { crises } from "./content/crises";
    import { crisisProtocols } from "./content/appstore/crisisProtocols.v1";
    import { highlightParts } from "./utils/highlight";
    const step = (text) => ({ text, doses: highlightParts(text).filter((p) => p.strong).map((p) => p.text) });
    console.log(JSON.stringify([
      ...crises.map((c) => ({ route: "/or/crisis/" + c.id, steps: c.actions.map((a) => step(a.detail)) })),
      ...crisisProtocols.map((p) => ({ route: "/appstore/crisis/" + p.id, v1: true, steps: p.steps.filter((s) => s.detail).map((s) => step(s.detail)) })),
    ]));`], { cwd: expo, encoding: "utf8" }),
);

/** In the page: each step's drawn text, its top, and its marked numbers with the unit beside each. */
function read(texts) {
  const plain = (s) => s.replace(/[\u200B\u2060]/g, "").replace(/\u00A0/g, " ");
  const rgb = (c) => c.match(/[\d.]+/g).map(Number);
  const lum = (c) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ground = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if ((c[3] ?? 1) > 0.9) return c;
    }
    return [255, 255, 255];
  };
  const contrast = (el) => {
    const [hi, lo] = [lum(rgb(getComputedStyle(el).color)), lum(ground(el))].sort((a, b) => b - a);
    return (hi + 0.05) / (lo + 0.05);
  };
  const all = [...document.querySelectorAll("div,span")].filter((e) => e.getBoundingClientRect().height > 0);
  return texts.map((text) => {
    const el = all.filter((e) => plain(e.textContent) === text).pop();
    if (!el) return null;
    const own = getComputedStyle(el).color;
    const numbers = [...el.querySelectorAll("*")].filter((e) => !e.children.length && getComputedStyle(e).fontWeight === "600");
    return {
      top: Math.round(el.getBoundingClientRect().top + 0.01),
      doses: numbers.map((n) => {
        // The unit is the number's next span (2.0) or the rest of the span around both (v1); an amount may have none.
        const next = n.nextSibling;
        const unit = next && (next.nodeType === 3 ? next.parentElement : next);
        return {
          text: plain(n.parentElement.textContent),
          tabular: getComputedStyle(n).fontVariantNumeric.includes("tabular-nums"),
          unitWeight: unit ? getComputedStyle(unit).fontWeight : "400",
          ownColour: getComputedStyle(n).color === own && (!unit || getComputedStyle(unit).color === own),
          contrast: Math.min(contrast(n), unit ? contrast(unit) : 99),
        };
      }),
    };
  });
}

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};
/** What is wrong with the drawn steps, and the lowest contrast of a dose. */
function judge(p, got) {
  const bad = [];
  let low = 99, count = 0;
  p.steps.forEach((s, i) => {
    const g = got[i];
    if (!g) return bad.push(`step text not found: "${s.text.slice(0, 40)}"`);
    // A "/hr" the highlighter leaves outside its token is drawn with the unit.
    if (g.doses.length !== s.doses.length || g.doses.some((d, j) => !d.text.startsWith(s.doses[j])))
      return bad.push(`marked ${JSON.stringify(g.doses.map((d) => d.text))}, expected ${JSON.stringify(s.doses)}`);
    for (const d of g.doses) {
      count++;
      low = Math.min(low, d.contrast);
      if (!d.tabular || d.unitWeight !== "400" || d.contrast < 4.5 || (p.v1 && !d.ownColour)) bad.push(JSON.stringify(d));
    }
  });
  return { bad, said: `${p.steps.length} steps, ${count} doses${count ? `, lowest contrast ${low.toFixed(2)}` : ""}${bad.length ? `: ${bad.join("; ")}` : ""}` };
}

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".ttf": "font/ttf" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, "index.html");
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});
server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const prefs = (orDim) =>
    JSON.stringify({ version: 1, data: { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "", orDim } });
  try {
    for (const look of ["light", "dark", "or-dim"]) {
      const dim = look === "or-dim";
      for (const p of pages.filter((x) => !dim || !x.v1 || x.route.endsWith("/high-spinal"))) {
        const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce", colorScheme: look === "dark" ? "dark" : "light" });
        await ctx.addInitScript((v) => localStorage.setItem("gas:preferences:v1", v), prefs(dim ? "on" : "off"));
        const page = await ctx.newPage();
        page.setDefaultTimeout(8000);
        if (dim && p.v1) {
          await page.goto(`${base}/or`, { waitUntil: "networkidle" });
          await page.getByText(/^\+? ?All crisis protocols \(\d+\)$/).filter({ visible: true }).first().click();
          await page.getByRole("button", { name: /^(CRISIS\s*)?High \/ Total Spinal/ }).filter({ visible: true }).first().click();
          await page.waitForURL((u) => new URL(u).pathname === p.route);
        } else {
          await page.goto(base + p.route, { waitUntil: "networkidle" });
          await waitForScreen(page, p.route);
        }
        await page.waitForTimeout(600);
        const texts = p.steps.map((s) => s.text);
        const open = await page.evaluate(read, texts);
        const first = judge(p, open);
        check(!first.bad.length, `${look} ${p.route}: ${first.said}`);
        if (p.v1) {
          const boxes = page.getByRole("checkbox").filter({ visible: true });
          const n = await boxes.count();
          for (let i = 0; i < n; i++) await boxes.nth(i).click();
          await page.mouse.move(0, 0);
          await page.waitForTimeout(300);
          const done = await page.evaluate(read, texts);
          const last = judge(p, done);
          // Measured from the first step, so the page's own scrolling does not count.
          const gaps = (g) => g.map((s) => s && s.top - g[0].top).join();
          const still = gaps(open) === gaps(done);
          check(!last.bad.length && still, `${look} ${p.route} ticked: ${last.said}${still ? "" : "; a step moved"}`);
        }
        await ctx.close();
      }
    }
    for (const scale of [1.235, 1.353]) {
      const big = serveExport(dist, scale);
      await new Promise((ok) => big.listen(0, ok));
      for (const p of pages) {
        const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce" });
        const page = await ctx.newPage();
        await page.goto(`http://localhost:${big.address().port}${p.route}`, { waitUntil: "networkidle" });
        await waitForScreen(page, p.route);
        await scaleText(page, scale);
        await page.waitForTimeout(300);
        const shown = await page.evaluate(read, p.steps.map((s) => s.text));
        const got = await readScreen(page);
        const pieces = new Set(p.steps.flatMap((s) => s.doses.flatMap((d) => d.match(/[^\s\-–—/]+[\-–—/]?/g))));
        const inDose = (b) => pieces.has(b.word.replace(/[\u200B\u2060]/g, ""));
        const said = (b) => `"${b.word}" in "${b.in}"`;
        const others = got ? got.broken.filter((b) => !inDose(b)).map(said) : [];
        const cut = got ? [...got.broken.filter(inDose).map(said), ...got.cutNumbers.map((c) => `"${c.text}" in "${c.in}"`)] : ["not measured"];
        if (shown.includes(null)) cut.push("a step was not found");
        check(!cut.length, `320 wide, text x${scale} ${p.route}: ${cut.length ? `cut: ${cut.join("; ")}` : "no dose cut"}${others.length ? ` (other words cut: ${others.join("; ")})` : ""}`);
        await ctx.close();
      }
      big.close();
    }
  } catch (e) {
    check(false, String(e.message).split("\n")[0]);
  }
  await browser.close();
  server.close();
  console.log(failed ? `${failed} failed` : "all OK");
  process.exit(failed ? 1 : 0);
});
