#!/usr/bin/env node
/**
 * S-352: the button at the top of a crisis page that goes to its first step with a drug dose, on the web export.
 *
 *   node scripts/s7-dose-jump-check.js expo/dist [--port 0]
 *
 * mh, last and anaphylaxis at 375x667, 402x874 and 440x956, with no event, a saved contact line, an event running and an
 * event left 7 h ago: the button shows when the dose step's detail would not be wholly on the first screen without it (at the two
 * smaller sizes always), it never comes or goes between two painted frames, and a tick of step 1 does not add, remove or
 * move it. A double tap puts the step's heading and detail in view, ticks nothing and writes nothing to the crisis store.
 * It is wholly on the first screen and at least 48 px high. The four other pages have no button. At the largest text (AX5,
 * 375x667) the button is not cut and a tap puts the step's header row under the bar: from AX1 the crisis shield stands on
 * a line of its own above the title (S-424), so the row's top, not the title's, is what the tap lands (S-864), and the
 * title starts right under the shield; there the button can start low on the first screen and a title can be taller than
 * the screen, both printed. Synthetic storage only; Reduce Motion on. Not the phone: no status bar, no
 * home indicator, no VoiceOver, and the web never animates this scroll.
 * Exit 0: every check passed. Exit 1: one failed. Exit 2: bad arguments.
 */
const fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const waitForScreen = require("./wait-for-screen");
const { serveExport, scaleText } = require("./screen-measures");
const dist = process.argv[2];
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/s7-dose-jump-check.js expo/dist [--port <n>]");
  process.exit(2);
}
const NAMES = { mh: "Step 3: dantrolene", last: "Step 3: 20% lipid emulsion", anaphylaxis: "Step 2: epinephrine" };
const OTHERS = ["failed-airway", "hemorrhage", "hypoxia", "arrest"];
const SIZES = [[375, 667], [402, 874], [440, 956]];
const STATES = ["no event", "contact", "running", "earlier"];
const AX5 = 3.571, GAP = 16;
let failed = 0;
const check = (ok, line) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${line}`); };

/** Before the app starts: the saved state, a count of crisis writes, and every change of the button between frames. */
function start([state, id]) {
  const keep = (key, data) => localStorage.setItem(key, JSON.stringify({ version: 1, data }));
  if (state === "running" || state === "earlier")
    keep("gas:crisis:v1", [{ protocol: id, startedAt: Date.now() - (state === "earlier" ? 7 * 36e5 : 6e4), checked: ["1"] }]);
  if (state === "contact") keep("gas:preferences:v1", { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", concentrations: "", emergencyContact: "Synthetic desk 555-0100" });
  window.writes = 0;
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (/crisis/.test(k)) window.writes++; return set.call(this, k, v); };
  window.frames = [];
  const look = () => {
    const shown = [...document.querySelectorAll("[role=button]")].some((e) => /^Step \d: /.test(e.textContent) && e.checkVisibility());
    if (/CRISIS REFERENCE/.test(document.body?.innerText ?? "") && window.frames.at(-1) !== shown) window.frames.push(shown);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
/**
 * Where step `n` is: its header row (the shield and the title), its heading, its detail's end, the scroll view it is in;
 * and the ticks and writes so far. `shield` is the bottom of the shield where it stands above the title, else null.
 */
function read(n) {
  const heading = (n) => [...document.querySelectorAll("[role=heading],h1,h2,h3")].find((e) => e.checkVisibility() && e.textContent.startsWith(`${n}. `));
  const h = heading(n), row = h.parentElement.parentElement, step = row.parentElement;
  let view = step;
  while (!/auto|scroll/.test(getComputedStyle(view).overflowY)) view = view.parentElement;
  const v = view.getBoundingClientRect(), r = h.getBoundingClientRect();
  const s = row.firstElementChild.getBoundingClientRect();
  return {
    row: row.getBoundingClientRect().top, shield: s.height > 0 && s.bottom <= r.top ? s.bottom : null, line: parseFloat(getComputedStyle(h).lineHeight),
    top: r.top, titleEnd: r.bottom, detailEnd: step.children[2].getBoundingClientRect().bottom, from: v.top, to: v.bottom,
    one: heading(1).getBoundingClientRect().top,
    ticks: document.querySelectorAll("[role=checkbox][aria-checked=true]").length, writes: window.writes,
  };
}

async function main() {
  const browser = await chromium.launch();
  const serve = (scale) => new Promise((r) => { const s = serveExport(dist, scale); s.listen(scale ? 0 : PORT, () => r(s)); });
  const plain = await serve(), large = await serve(AX5);
  const open = async (id, [width, height], state, ax5) => {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
    await ctx.route((u) => u.hostname !== "localhost", (r) => r.abort());
    await ctx.addInitScript(start, [state, id]);
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${(ax5 ? large : plain).address().port}/or/crisis/${id}`, { waitUntil: "networkidle" });
    await waitForScreen(page, id);
    if (ax5) await scaleText(page, AX5);
    await page.waitForTimeout(400);
    const button = page.getByRole("button", { name: /^Step \d: / }).filter({ visible: true });
    const twice = async () => {
      await button.scrollIntoViewIfNeeded();
      const b = await button.boundingBox();
      for (const wait of [150, 400]) { await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(wait); }
    };
    return { ctx, page, button, twice };
  };

  for (const size of SIZES) {
    for (const [id, name] of Object.entries(NAMES)) for (const state of STATES) {
      const where = `${size.join("x")} ${id}, ${state}`, n = Number(name[5]);
      const { ctx, page, button, twice } = await open(id, size, state);
      const shown = (await button.count()) === 1, was = await page.evaluate(read, n), box = shown ? await button.boundingBox() : null;
      const over = Math.round(was.detailEnd - (shown ? box.height + GAP : 0) - was.to);
      const event = state === "running" || state === "earlier";
      check(shown ? over > 0 || event : over <= 0 && !event, `${where}: button ${shown}, the detail ends ${over} px past the fold without it`);
      if (size[0] < 440) check(shown, `${where}: the button must show`);
      const frames = await page.evaluate(() => window.frames);
      check(frames.length === 1, `${where}: painted ${JSON.stringify(frames)}`);
      if (shown) {
        check(box.height >= 48 && box.y + box.height <= was.to && (await button.textContent()) === name, `${where}: "${await button.textContent()}" ${box.width}x${box.height}`);
        await twice();
        const now = await page.evaluate(read, n);
        check(now.top >= now.from && now.detailEnd <= now.to, `${where}: after a double tap the heading is at ${Math.round(now.top)} and the detail ends at ${Math.round(now.detailEnd)}, in ${now.from} to ${now.to}`);
        check(now.writes === was.writes && now.ticks === was.ticks, `${where}: ${now.writes - was.writes} writes, ticks ${was.ticks} to ${now.ticks}`);
      }
      await ctx.close();
      if (state !== "no event") continue;
      const again = await open(id, size, state);
      const before = await again.page.evaluate(read, n);
      await again.page.getByRole("checkbox").filter({ visible: true }).first().evaluate((e) => e.click());
      await again.page.waitForTimeout(400);
      const after = await again.page.evaluate(read, n);
      check(after.ticks === 1 && after.one === before.one && ((await again.button.count()) === 1) === shown, `${where}: a tick starts the event; step 1 stays at ${Math.round(after.one)}, button ${shown}`);
      await again.ctx.close();
    }
    for (const id of OTHERS) {
      const { ctx, page, button } = await open(id, size, "no event");
      check((await button.count()) === 0 && (await page.getByText("CRISIS REFERENCE").count()) > 0, `${size.join("x")} ${id}: no button`);
      await ctx.close();
    }
  }
  for (const [id, name] of Object.entries(NAMES)) {
    const { ctx, page, button, twice } = await open(id, SIZES[0], "no event", true);
    const cut = await button.evaluate((e) => [e, ...e.querySelectorAll("*")].some((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1));
    const box = await button.boundingBox();
    check(!cut && box.x >= 0 && box.x + box.width <= SIZES[0][0], `AX5 ${id}: button ${Math.round(box.width)}x${Math.round(box.height)} at ${Math.round(box.y)}, cut ${cut}`);
    await twice();
    const now = await page.evaluate(read, Number(name[5]));
    // The step is where the tap puts it: its header row's top is under the bar, at most 40 px down (the card's own
    // padding and the tap's margin). The title follows the shield at once, and its first line is on the screen.
    const at = `the header row is at ${Math.round(now.row)}, the shield ends at ${now.shield === null ? "no line of its own" : Math.round(now.shield)}, the title is at ${Math.round(now.top)} to ${Math.round(now.titleEnd)}, in ${now.from} to ${now.to}`;
    check(now.row >= now.from && now.row <= now.from + 40, `AX5 ${id}: ${at}`);
    check(now.shield !== null && now.top - now.shield <= 12 && now.top + now.line <= now.to, `AX5 ${id}: the title starts ${now.shield === null ? "beside the shield" : `${Math.round(now.top - now.shield)} px under the shield`} and its first line ends at ${Math.round(now.top + now.line)}`);
    await ctx.close();
  }
  await browser.close();
  plain.close();
  large.close();
  console.log(failed ? `FAILED: ${failed}` : "All passed");
  process.exitCode = failed ? 1 : 0;
}
main().catch((e) => { console.error(e); process.exit(1); });
