#!/usr/bin/env node
/**
 * s4-g3 close check (S-229, S-230), on the web export. Synthetic storage only.
 *   node scripts/s4-g3-check.js expo/dist [--shots <dir>]   (exits 1 on a failure)
 *
 * 1. /or/crisis/mh: a step ticked and unticked in one go, before the first save finishes, leaves no saved event.
 * 2. With "End this event" or "Reset / start a different event" asked, unticking the stray tick drops the event and the
 *    question: neither shows on the next event.
 *    With both asked, "Confirm new event" closes both.
 * 3. /appstore/crisis/high-spinal with every step ticked: the words at least 4.5:1 and the tick at least 3:1, as drawn
 *    (every ancestor's opacity counted), in light, dark and OR-dim, each at standard and increased contrast.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt > 0 ? path.resolve(process.argv[shotsAt + 1]) : null;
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
const TICK = "Action acknowledged (clinical reassessment still required)";
const prefs = (extra) =>
  JSON.stringify({
    version: 1,
    data: { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "", ...extra },
  });

/** Runs in the page: the drawn contrast of each ticked step's words and tick. */
const measure = () => {
  const rgba = (c) => {
    const m = c.match(/[\d.]+/g).map(Number);
    return [m[0], m[1], m[2], m[3] ?? 1];
  };
  const lum = (c) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const over = (top, a, under) => top.slice(0, 3).map((v, i) => v * a + under[i] * (1 - a));
  // Paints the chain from the root to `el`: the ground behind it and, with `ink`, that ink on it. An element's opacity
  // fades everything drawn in it toward what was behind it.
  const drawn = (el, ink) => {
    const chain = [];
    for (let e = el; e; e = e.parentElement) chain.unshift(e);
    const paint = (i, under) => {
      if (i === chain.length) return { ground: under, ink: over(ink, ink[3], under) };
      const s = getComputedStyle(chain[i]);
      const bg = rgba(s.backgroundColor);
      const inner = paint(i + 1, over(bg, bg[3], under));
      const o = Number(s.opacity);
      return { ground: over(inner.ground, o, under), ink: over(inner.ink, o, under) };
    };
    const d = paint(0, [255, 255, 255]);
    return ratio(d.ink, d.ground);
  };
  const cards = [...document.querySelectorAll('[role="checkbox"][aria-checked="true"]')].filter((e) => e.getBoundingClientRect().height > 0);
  const words = [], ticks = [], struck = [];
  for (const card of cards) {
    for (const el of card.querySelectorAll("div,span"))
      if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
        const s = getComputedStyle(el);
        words.push(drawn(el, rgba(s.color)));
        struck.push(s.textDecorationLine);
      }
    const svg = card.querySelector("svg");
    if (svg) ticks.push(drawn(svg.parentElement, rgba(getComputedStyle(svg).stroke)));
  }
  return {
    cards: cards.length,
    struck: struck.filter((x) => x === "line-through").length,
    ticks: ticks.length,
    words: [Math.min(...words), Math.max(...words)],
    tick: [Math.min(...ticks), Math.max(...ticks)],
  };
};

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const fresh = async (opts = {}, preferences) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce", ...opts });
    if (preferences) await ctx.addInitScript((p) => localStorage.setItem("gas:preferences:v1", p), preferences);
    return { ctx, page: await ctx.newPage() };
  };
  const go = async (page, route) => {
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
  };
  const saved = (page) =>
    page.evaluate(() => {
      const raw = localStorage.getItem("gas:crisis:v1");
      return raw ? JSON.parse(raw).data : [];
    });
  const tick = async (page) => {
    await page.getByRole("checkbox", { name: TICK }).filter({ visible: true }).first().click();
    await page.waitForTimeout(600);
  };
  const press = async (page, name) => {
    await page.getByRole("button", { name, exact: true }).filter({ visible: true }).first().click();
    await page.waitForTimeout(300);
  };
  try {
    {
      const { ctx, page } = await fresh();
      await go(page, "/or/crisis/mh");
      // Two taps in one task: the second comes before the first save can finish.
      await page.getByRole("checkbox", { name: TICK }).filter({ visible: true }).first().evaluate((e) => {
        e.click();
        e.click();
      });
      await page.waitForTimeout(800);
      const s = await saved(page);
      check(s.length === 0, `S-229 tick and untick before the first save finishes: saved events ${JSON.stringify(s.map((x) => x.checked))}`);
      await ctx.close();
    }
    for (const [ask, confirm] of [["End this event", "Confirm end event"], ["Reset / start a different event", "Confirm new event"]]) {
      const { ctx, page } = await fresh();
      await go(page, "/or/crisis/mh");
      const asked = () => page.getByRole("button", { name: confirm, exact: true }).filter({ visible: true }).count();
      await tick(page);
      await press(page, ask);
      const before = await asked();
      await tick(page);
      const dropped = (await saved(page)).length === 0;
      await tick(page);
      const after = await asked();
      check(before === 1 && dropped && after === 0, `S-229 "${ask}" asked (${before}), stray tick dropped (${dropped}): "${confirm}" on the next event ${after}`);
      await ctx.close();
    }
    {
      const { ctx, page } = await fresh();
      await go(page, "/or/crisis/mh");
      const asked = (name) => page.getByRole("button", { name, exact: true }).filter({ visible: true }).count();
      await tick(page);
      await press(page, "End this event");
      await press(page, "Reset / start a different event");
      const before = [await asked("Confirm end event"), await asked("Confirm new event")];
      await press(page, "Confirm new event");
      await page.waitForTimeout(500);
      const s = await saved(page);
      const after = [await asked("Confirm end event"), await asked("Confirm new event")];
      check(
        String(before) === "1,1" && s.length === 1 && s[0].checked.length === 0 && String(after) === "0,0",
        `S-229 both asked (${before}), "Confirm new event" pressed: saved events ${JSON.stringify(s.map((x) => x.checked))}, questions on the new event ${after}`,
      );
      await ctx.close();
    }
    for (const [name, colorScheme, orDim, contrast] of [
      ["light", "light", "off", "standard"],
      ["dark", "dark", "off", "standard"],
      ["or-dim", "light", "on", "standard"],
      ["light-increased", "light", "off", "increased"],
      ["dark-increased", "dark", "off", "increased"],
      ["or-dim-increased", "light", "on", "increased"],
    ]) {
      const { ctx, page } = await fresh({ colorScheme, deviceScaleFactor: 2 }, prefs({ orDim, contrast }));
      if (orDim === "on") {
        await go(page, "/or");
        await page.getByText(/^\+? ?All crisis protocols \(\d+\)$/).filter({ visible: true }).first().click();
        await page.waitForTimeout(600);
        await page.getByRole("button", { name: /^(CRISIS\s*)?High \/ Total Spinal/ }).filter({ visible: true }).first().click();
        await page.waitForURL((u) => new URL(u).pathname === "/appstore/crisis/high-spinal");
        await page.waitForTimeout(900);
      } else await go(page, "/appstore/crisis/high-spinal");
      const steps = page.getByRole("checkbox").filter({ visible: true });
      const count = await steps.count();
      for (let i = 0; i < count; i++) await steps.nth(i).click();
      await page.waitForTimeout(300);
      const m = await page.evaluate(measure);
      const r = ([lo, hi]) => `${lo.toFixed(2)} to ${hi.toFixed(2)}:1`;
      check(
        count > 0 && m.cards === count && m.ticks === count && m.struck >= count && m.words[0] >= 4.5 && m.tick[0] >= 3,
        `S-230 ${name}: ${m.cards} of ${count} steps ticked, ${m.struck} struck through; words ${r(m.words)}, tick ${r(m.tick)}`,
      );
      if (shots) {
        fs.mkdirSync(shots, { recursive: true });
        // The last step unticked, so a ticked and an open step are in one picture.
        await steps.nth(count - 1).click();
        await steps.nth(count - 1).scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(shots, `high-spinal-ticked__${name}.png`) });
      }
      await ctx.close();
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
