#!/usr/bin/env node
// C3.1 (T-C3.1, craft program §3.4): every named motion on /catalogue, "Named motions", in a web export of either engine.
//   Motion on: each is seen at least once strictly between its start and its end, and comes to its end state.
//   Reduce Motion: no frame is ever between them, and the end state is there.
//   Crisis: the list opened by the Crisis chip, a protocol opened from it, and a list row, a check, a button and a fold each
//     held down change at once; so do the v1.0.0 list and a protocol with a step ticked (the v1 card's own press aside, D-12):
//     every piece of the page is read at every frame, and none is ever seen between its two looks. (Neither engine uses the browser's
//     own animations, so asking the browser for those sees nothing.) One moving press in the catalogue shows the reading can tell.
//   Case page and OR (C3.3): a tick, a finished section, a section closed and opened, a line deleted and put back. At no frame does
//     one text lie over another (scripts/text-overlap.js, read at every frame); a tick beside a deleted line does not play. A finished
//     section's check pops on its own place, beside the title and, at large text, under it. A case built from Capture assembles, and a
//     section that leaves and comes back in that visit does not. On OR at 430 wide the room control stands on the Crisis chip's line.
// Every frame is read inside the page (opacity, transform, size, place and colours). The gate runs it inside its "flow" step.
// Usage: node scripts/motion-check.js expo/dist [--port 0]     (exits 1 when a check fails)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));

const { overlapsInPage, OVER } = require("./text-overlap");
const { sceneSeed } = require("./synthetic-lists");
const waitForScreen = require("./wait-for-screen");
const answerStarter = require("./answer-starter");
const { serveExport, scaleText } = require("./screen-measures");
const args = process.argv.slice(2);
const at = args.indexOf("--port");
const port = at < 0 ? 0 : Number(args[at + 1]);
const dist = path.resolve(args.find((a, i) => !a.startsWith("--") && (at < 0 || i !== at + 1)) || "expo/dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = f.startsWith(dist) && fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok || got === undefined ? "" : ` (${got})`}`);
};

/** What moves in each, and what one press of "Play the motions" does to it. `leaves`: the second press takes it away. */
const PLAYED = {
  appear: "opacity", "appear-glass": "shift", highlight: "opacity", tick: "scale", complete: "scale", assemble: "opacity",
  advance: "opacity", swap: "opacity", slide: "shift", fill: "shift", roll: "shift", receipt: "opacity", seal: "scale",
};
/** Only the reanimated engine moves these two; the legacy one cuts them. */
const ENGINE_ONLY = { ink: "colour", fold: "place" };
const LEAVES = ["appear", "appear-glass", "receipt"];

/** Runs in the page: records each frame's look of every motion for `ms`, starting with a click or without one. */
const record = ({ ms, press }) =>
  new Promise((done) => {
    const frames = {};
    const look = () => {
      for (const el of document.querySelectorAll('[data-testid^="motion-"]')) {
        const s = getComputedStyle(el);
        const m = s.transform === "none" ? new DOMMatrix() : new DOMMatrix(s.transform);
        const name = el.dataset.testid.slice(7);
        (frames[name] ??= []).push({
          opacity: Number(s.opacity),
          scale: m.a,
          shift: m.e + m.f,
          colour: s.color,
          width: el.offsetWidth,
          place: Math.round((el.getBoundingClientRect().top + scrollY) * 10) / 10,
        });
      }
    };
    look();
    if (press) [...document.querySelectorAll('[role="button"]')].find((b) => b.textContent.trim() === press).click();
    const start = performance.now();
    const step = () => {
      look();
      if (performance.now() - start < ms) requestAnimationFrame(step);
      else done(frames);
    };
    requestAnimationFrame(step);
  });
/**
 * Runs in the page: how every element looks at each frame for `ms`: how clear, moved, large, where and in which colours.
 * Gives those of which one of these had more than two values (a jump has two), and those that changed at all.
 */
const watch = (ms) =>
  new Promise((done) => {
    const seen = new Map();
    let frames = 0;
    const tenth = (n) => Math.round(n * 10) / 10;
    const look = () => {
      frames++;
      for (const el of document.querySelectorAll("#root *")) {
        const s = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        // A page the stack has put away has no box: it is not on its way anywhere.
        const drawn = b.width > 0 || b.height > 0;
        const now = {
          opacity: s.opacity,
          transform: s.transform,
          ...(drawn ? { size: `${tenth(b.width)} x ${tenth(b.height)}`, place: `${tenth(b.left + scrollX)}, ${tenth(b.top + scrollY)}` } : null),
          colours: `${s.color} ${s.backgroundColor} ${s.borderTopColor}`,
        };
        if (!seen.has(el)) seen.set(el, {});
        const had = seen.get(el);
        for (const k in now) (had[k] ??= new Set()).add(now[k]);
      }
    };
    look();
    const start = performance.now();
    const step = () => {
      look();
      if (performance.now() - start < ms) return requestAnimationFrame(step);
      const name = (el) => `${el.getAttribute("role") ?? el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent).slice(0, 30)}"`;
      const looks = [...seen].map(([el, had]) => {
        const [what, set] = Object.entries(had).sort((x, y) => y[1].size - x[1].size)[0];
        // The v1.0.0 crisis card, the view round it that shrinks under a finger, and what is in it.
        const v1Card = !!(el.closest('[data-testid^="crisis-card-"]') || el.firstElementChild?.matches('[data-testid^="crisis-card-"]'));
        return { name: name(el), what, looks: set.size, v1Card };
      });
      done({ frames, moving: looks.filter((l) => l.looks > 2), changed: looks.filter((l) => l.looks === 2) });
    };
    requestAnimationFrame(step);
  });
/** Watches every element while `act` is done to the page, and for the rest of `ms`. */
async function watchWhile(page, ms, act) {
  const got = page.evaluate(watch, ms);
  await page.waitForTimeout(80);
  await act();
  return got;
}
/** Holds a finger's worth of mouse on a control while every element is watched, and lets go inside the same watch. */
async function heldWatch(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const b = await locator.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  return watchWhile(page, 1100, async () => {
    await page.mouse.down();
    await page.waitForTimeout(450);
    await page.mouse.up();
  });
}
/**
 * C3.3. Runs in the page, for `ms`: at each frame every two texts that lie over each other, the checks inside the checkboxes (how
 * clear and how large each is, the press of the whole line aside), and the head of the section named. `only`: of texts that match.
 */
const watchWords = ({ find, OVER, ms, section, only }) =>
  new Promise((done) => {
    const overlaps = eval(`(${find})`);
    const over = {}, checks = new Map(), heads = [];
    let frames = 0;
    const start = performance.now();
    const step = () => {
      frames++;
      for (const o of overlaps(OVER)) if (!only || (new RegExp(only).test(o.a) && new RegExp(only).test(o.b))) over[`"${o.a}" / "${o.b}" ${o.w} x ${o.h}`] ??= Math.round(performance.now() - start);
      for (const box of document.querySelectorAll('[role="checkbox"]')) {
        const name = box.getAttribute("aria-label") || box.textContent.trim();
        let opacity = 1, scale = 1;
        const svg = box.querySelector("svg");
        for (let e = svg; e && e !== box; e = e.parentElement) {
          const s = getComputedStyle(e);
          opacity *= Number(s.opacity);
          if (e !== svg && s.transform !== "none") scale *= new DOMMatrix(s.transform).a;
        }
        if (!checks.has(name)) checks.set(name, new Set());
        checks.get(name).add(svg ? `${opacity.toFixed(2)} ${scale.toFixed(2)}` : "none");
      }
      const head = section && [...document.querySelectorAll('[role="button"][aria-expanded]')].find((b) => (b.getAttribute("aria-label") ?? "").startsWith(`${section}, `));
      if (head) {
        const after = [...document.querySelectorAll('[role="button"][aria-expanded]')].filter((b) => / done$/.test(b.getAttribute("aria-label") ?? ""));
        const next = after[after.indexOf(head) + 1];
        heads.push({ at: performance.now() - start, open: head.getAttribute("aria-expanded") === "true", marks: head.querySelectorAll("svg").length, next: next ? Math.round(next.getBoundingClientRect().top + scrollY - head.getBoundingClientRect().top - scrollY) : null });
      }
      if (performance.now() - start < ms) requestAnimationFrame(step);
      else done({ frames, over: Object.entries(over).map(([k, at]) => `${k} at ${at} ms`), checks: [...checks].map(([name, set]) => ({ name, looks: [...set] })), heads });
    };
    requestAnimationFrame(step);
  });
async function wordsWhile(page, { ms, section, only }, act) {
  const got = page.evaluate(watchWords, { find: overlapsInPage.toString(), OVER, ms, section, only });
  await page.waitForTimeout(60);
  await act();
  return got;
}

/** C3.3: Tick, Fold and Complete where they are used, on a synthetic case. */
async function caseLines(browser, reduced, route) {
  const how = `${route.replace(/\/case\/.*/, "/case")}: ${reduced ? "Reduce Motion" : "motion on"}`;
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem("seeded", "1");
  }, sceneSeed("demo"));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${server.address().port}${route}`, { waitUntil: "networkidle" });
  await waitForScreen(page, route);
  await page.waitForTimeout(700);
  const read = [];
  const apart = (what, got) => read.push(got.frames) && check(`${how}: ${what}: no text over another at any frame`, got.over.length === 0 && got.frames > 8, `${got.over.slice(0, 3).join("; ") || "none"}; ${got.frames} frames`);
  // The page scrolls under a finger alone: every place below is measured from the section's own head.
  const boxes = page.getByRole("checkbox");
  const nameOf = (box) => box.evaluate((e) => e.getAttribute("aria-label") || e.textContent.trim());
  const open = page.locator('[role="button"][aria-expanded="true"][aria-label$=" done"]').first();
  const section = (await open.getAttribute("aria-label")).split(", ")[0];
  const head = page.locator(`[role="button"][aria-label^="${section}, "]`);
  // OR takes a ticked line away at once, so there the first line left is always the next to tick.
  const leaves = route === "/or";
  // On the case page the second line, so that the line deleted below stands above it: only then does a ticked line change place.
  const line = boxes.nth(leaves ? 0 : 1);
  await line.scrollIntoViewIfNeeded();
  const first = await nameOf(line);
  const ticked = await wordsWhile(page, { ms: 700, section }, () => line.click());
  apart("a line ticked", ticked);
  const looks = ticked.checks.find((c) => c.name === first)?.looks ?? [];
  if (!leaves) {
    check(`${how}: the tick is ${reduced ? "there at once" : "seen on its way"}`, reduced ? looks.length > 0 && looks.length <= 2 : looks.length > 3, looks.join(", "));
    check(`${how}: and ends whole`, (looks.at(-1) ?? "").split(" ").length === 2 && looks.at(-1).split(" ").every((n) => Math.abs(n - 1) < 0.02), looks.at(-1));
    check(`${how}: no other line's check plays`, ticked.checks.every((c) => c.name === first || c.looks.length === 1), JSON.stringify(ticked.checks.filter((c) => c.looks.length > 1).map((c) => c.name)));
  }
  // The section closed and opened again: what is under it is in one of two places, with nothing between.
  for (const [what, was] of [["closed", true], ["opened", false]]) {
    const got = await wordsWhile(page, { ms: 600, section }, () => head.click());
    apart(`a section ${what}`, got);
    const places = [...new Set(got.heads.map((h) => h.next))];
    check(`${how}: a section ${what}: the next one is in its new place at once`, got.heads[0]?.open === was && got.heads.at(-1).open === !was && places.length === 2, places.join(", "));
  }
  if (!leaves) {
    // The line above the ticked one goes, and comes back: no check plays.
    await page.getByRole("button", { name: /^Edit list/ }).first().click();
    const del = page.getByRole("button", { name: /^Delete “/ }).first();
    await del.scrollIntoViewIfNeeded();
    const went = await wordsWhile(page, { ms: 700 }, () => del.click());
    apart("a line deleted", went);
    const undo = page.getByRole("button", { name: "Undo delete" });
    const back = await wordsWhile(page, { ms: 700 }, () => undo.click());
    apart("and put back", back);
    for (const [what, got] of [["deleted", went], ["put back", back]])
      check(`${how}: a line ${what}: no check plays`, got.checks.length > 1 && got.checks.every((c) => c.looks.length === 1), JSON.stringify(got.checks.filter((c) => c.looks.length > 1)));
    await page.getByRole("button", { name: /^Done editing: / }).first().click();
    await page.waitForTimeout(300);
  }
  // Every line of the section but one, then the last, seen by itself.
  const left = async () => {
    const [n, of] = (await head.getAttribute("aria-label")).match(/\d+/g).map(Number);
    return of === undefined ? 0 : of - n;
  };
  for (let guard = 0; (await left()) > 1 && guard < 30; guard++) {
    await page.locator('[role="checkbox"][aria-checked="false"]').first().click();
    await page.waitForTimeout(450);
  }
  const last = page.locator('[role="checkbox"][aria-checked="false"]').first();
  await last.scrollIntoViewIfNeeded();
  const end = await wordsWhile(page, { ms: 1500, section }, () => last.click());
  apart("a section finished", end);
  if (leaves) check(`${how}: a finished section leaves at once`, (await head.count()) === 0 && end.heads.length > 0 && end.heads.at(-1).at < 500, `last seen at ${Math.round(end.heads.at(-1)?.at)} ms`);
  const whole = end.heads.filter((h) => h.marks === Math.max(...end.heads.map((x) => x.marks)));
  const folded = end.heads.find((h) => !h.open);
  if (!leaves && reduced) check(`${how}: a finished section folds at once, with no check in the count's place`, !!folded && whole.length === end.heads.length, `${whole.length} of ${end.heads.length} frames`);
  else if (!leaves) {
    const held = folded ? whole.at(-1).at - whole[0].at : 0;
    check(`${how}: a finished section shows its check while it is held, then folds`, whole.length < end.heads.length && held > 350 && held < 1000 && !end.heads.at(-1).open, `${Math.round(held)} ms, ${whole.length} of ${end.heads.length} frames`);
  }
  // The reading can tell: words laid over a line of the page for a few frames are seen.
  const planted = await wordsWhile(page, { ms: 400 }, () => page.evaluate(() => {
    const seen = (b) => b.width > 40 && b.top > innerHeight / 4 && b.bottom < innerHeight / 2;
    const line = [...document.querySelectorAll("#root div")].find((d) => !d.childElementCount && d.textContent.trim() && seen(d.getBoundingClientRect()) && d.checkVisibility());
    const b = line.getBoundingClientRect();
    const over = Object.assign(document.createElement("div"), { textContent: "Planted words" });
    Object.assign(over.style, { position: "fixed", left: `${b.left}px`, top: `${b.top}px`, zIndex: 9999 });
    document.body.append(over);
    setTimeout(() => over.remove(), 150);
  }));
  check(`${how}: a text put over another for 150 ms is seen`, planted.over.length > 0, `${planted.frames} frames`);
  check(`${how}: no page error`, errors.length === 0, errors[0]);
  console.log(`${how}: frames read in each part: ${read.join(", ")}`);
  await ctx.close();
}
const distinct = (frames, key) => [...new Set((frames ?? []).map((f) => (typeof f[key] === "number" ? Math.round(f[key] * 1000) / 1000 : f[key])))];

/** Its own server, at a text size, for what is read at another size than the rest. */
async function served(scale, use) {
  const own = serveExport(dist, scale);
  await new Promise((up) => own.listen(0, up));
  try {
    return await use(`http://localhost:${own.address().port}`);
  } finally {
    own.close();
  }
}
/** A page of the synthetic case, seeded once, with these preferences on top. */
async function seededPage(browser, base, route, { width, scale = 1, reduced = false, prefs = {} }) {
  const seed = { ...sceneSeed("demo") };
  const key = Object.keys(seed).find((k) => /preferences/.test(k));
  const kept = JSON.parse(seed[key]);
  seed[key] = JSON.stringify(kept.data ? { ...kept, data: { ...kept.data, ...prefs } } : { ...kept, ...prefs });
  const ctx = await browser.newContext({ viewport: { width, height: 874 }, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript((all) => {
    if (sessionStorage.getItem("seeded")) return;
    for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v);
    sessionStorage.setItem("seeded", "1");
  }, seed);
  const page = await ctx.newPage();
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  await waitForScreen(page, route);
  await page.waitForTimeout(600);
  if (scale !== 1) await scaleText(page, scale, true);
  return page;
}

/** C3.3 (Complete): where the check of a finished section stands at each frame of its pop: its middle stays, so it never slides in. */
async function checkPops(browser, scale) {
  await served(scale, async (base) => {
    const page = await seededPage(browser, base, "/case/case-demo-lap-chole", { width: 375, scale });
    const open = page.locator('[role="button"][aria-expanded="true"][aria-label$=" done"]').first();
    const section = (await open.getAttribute("aria-label")).split(", ")[0];
    const head = page.locator(`[role="button"][aria-label^="${section}, "]`);
    const unticked = page.locator('[role="checkbox"][aria-checked="false"]').first();
    for (let guard = 0; guard < 30; guard++) {
      const [n, of] = (await head.getAttribute("aria-label")).match(/\d+/g).map(Number);
      if (of - n <= 1) break;
      await unticked.click();
      await page.waitForTimeout(450);
    }
    await unticked.scrollIntoViewIfNeeded();
    const reading = page.evaluate(
      (section) =>
        new Promise((done) => {
          const at = [];
          const start = performance.now();
          const step = () => {
            const head = [...document.querySelectorAll('[role="button"][aria-expanded]')].find((b) => (b.getAttribute("aria-label") ?? "").startsWith(`${section}, `));
            // The check stands in the count's own room: an svg in a box laid over it, in the header.
            const svg = [...head.parentElement.querySelectorAll("svg")].find((s) => {
              for (let e = s.parentElement; e && e !== head.parentElement; e = e.parentElement) if (getComputedStyle(e).position === "absolute") return true;
              return false;
            });
            if (svg) {
              const [b, h] = [svg.getBoundingClientRect(), head.getBoundingClientRect()];
              at.push({ x: b.left + b.width / 2 - h.left, width: b.width });
            }
            if (performance.now() - start < 1000) requestAnimationFrame(step);
            else done(at);
          };
          requestAnimationFrame(step);
        }),
      section,
    );
    await page.waitForTimeout(60);
    await unticked.click();
    const at = await reading;
    const xs = at.map((a) => a.x), widths = at.map((a) => a.width);
    const moved = Math.max(...xs) - Math.min(...xs);
    check(`/case: text at ${scale}: a finished section's check pops on its own place`, at.length > 8 && Math.max(...widths) > Math.min(...widths) * 1.2 && moved < 2, `its middle moves ${moved.toFixed(1)} px, ${Math.min(...widths).toFixed(1)} to ${Math.max(...widths).toFixed(1)} px wide, ${at.length} frames`);
    await page.context().close();
  });
}

/** C3.3 (S-888, 14): the room control with both settings named, at 430 wide: on the Crisis chip's line, its chevron 32 pt in. */
async function roomRow(browser) {
  await served(1, async (base) => {
    for (const orDim of ["on", "off"]) {
      const page = await seededPage(browser, base, "/or", { width: 430, reduced: true, prefs: { glove: "on", orDim } });
      const chip = await page.getByRole("button", { name: /^Crisis/ }).first().boundingBox();
      const control = page.getByRole("button", { name: `Glove mode on, OR-dim ${orDim}` });
      const box = await control.boundingBox();
      const chevron = await control.locator("svg").last().boundingBox();
      const right = Math.round(430 - chevron.x - chevron.width);
      check(`/or at 430 wide, glove mode on and OR-dim ${orDim}: the control stands on the Crisis chip's line`, box.x >= chip.x + chip.width && Math.abs(box.y + box.height / 2 - chip.y - chip.height / 2) < 2 && right === 32, `chip ${chip.width.toFixed(0)} wide at y ${chip.y.toFixed(0)}, control at x ${box.x.toFixed(0)}, y ${box.y.toFixed(0)}, chevron ${right} in`);
      await page.context().close();
    }
  });
}

/** C3.3 (Assemble): a case really built from a note. Its sections come up once; one that leaves in the room and is undone is there. */
async function assembles(browser) {
  const ctx = await browser.newContext({ viewport: { width: 402, height: 3000 }, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  const url = `http://localhost:${server.address().port}/case/new`;
  await page.goto(url, { waitUntil: "networkidle" });
  await answerStarter(page).catch(() => {});
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByLabel("Note or board").fill("Lap chole");
  await page.waitForTimeout(400);
  /** How clear each section's head is at each frame it is on the page. */
  const heads = (ms, act) => {
    const got = page.evaluate((ms) => new Promise((done) => {
      const seen = {};
      const start = performance.now();
      const step = () => {
        for (const b of document.querySelectorAll('[role="button"][aria-expanded]')) {
          const name = b.getAttribute("aria-label") ?? "";
          if (!/ (done|to know)$/.test(name)) continue;
          let opacity = 1;
          for (let e = b; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
          (seen[name.split(", ")[0]] ??= []).push(opacity);
        }
        if (performance.now() - start < ms) requestAnimationFrame(step);
        else done(seen);
      };
      requestAnimationFrame(step);
    }), ms);
    return page.waitForTimeout(60).then(act).then(() => got);
  };
  const faded = (all) => Object.entries(all).filter(([, o]) => o.some((v) => v < 0.99)).map(([name, o]) => `${name} from ${Math.min(...o).toFixed(2)}`);
  const built = await heads(2500, () => page.getByRole("button", { name: "Start the case", exact: true }).click());
  check("a case built from a note: its sections assemble", faded(built).length > 1 && Object.values(built).every((o) => o.at(-1) > 0.99), faded(built).join(", ") || "none faded");
  await page.getByRole("tab", { name: "In room" }).first().click();
  await page.waitForTimeout(700);
  const names = () => page.$$eval('[role="button"][aria-expanded]', (b) => b.map((x) => x.getAttribute("aria-label") ?? "").filter((l) => / (done|to know)$/.test(l)).map((l) => l.split(", ")[0]));
  const before = await names();
  for (let guard = 0; (await names()).length === before.length && guard < 20; guard++) {
    await page.locator('[role="checkbox"][aria-checked="false"]').first().click();
    await page.waitForTimeout(800);
  }
  const left = await names();
  const gone = before.filter((n) => !left.includes(n));
  // The message with Undo comes about 1.5 s after the tick: wait for it, so that the reading sees the section after it is back.
  const undo = page.getByRole("button", { name: /^Undo/ }).last();
  await undo.waitFor();
  const back = await heads(900, () => undo.click());
  const frames = back[gone[0]]?.length ?? 0;
  check("a case built from a note: a section that left and came back is simply there", gone.length === 1 && frames > 8 && faded(back).length === 0, `${gone.join()}: ${faded(back).join(", ") || (frames ? "whole" : "not back")}, ${frames} frames`);
  await ctx.close();
}

async function open(browser, reducedMotion) {
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, reducedMotion });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(String(e)));
  await page.goto(`http://localhost:${server.address().port}/catalogue`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Named motions" }).click();
  await page.locator('[data-testid="motion-seal"]').waitFor();
  await page.waitForTimeout(800);
  return page;
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const reduced of [false, true]) {
      const page = await open(browser, reduced ? "reduce" : "no-preference");
      const how = reduced ? "Reduce Motion" : "motion on";
      const first = await page.evaluate(record, { ms: 1400, press: "Play the motions" });
      const engine = distinct(first.ink, "colour").length > 2 || distinct(first.fold, "place").length > 2 ? "reanimated" : "legacy or none";
      if (!reduced) console.log(`engine seen: ${engine}`);
      const wanted = process.env.GAS_MOTION_ENGINE || "legacy";
      if (!reduced) check(`the engine is ${wanted}`, (engine === "reanimated") === (wanted === "reanimated"), engine);
      for (const [name, key] of Object.entries({ ...PLAYED, ...(wanted === "reanimated" ? ENGINE_ONLY : {}) })) {
        const seen = distinct(first[name], key);
        // A thing that was there before has a start and an end; a thing that arrives has an end alone when it does not move.
        const between = seen.length - 2;
        const last = first[name]?.at(-1);
        if (reduced) check(`${name}: ${how}: at its end at once`, seen.length <= 2 && (!!last || name === "roll"), `${seen.length} looks: ${seen.slice(0, 5)}`);
        else check(`${name}: ${how}: seen on its way`, between > 0, `${seen.length} looks: ${seen.slice(0, 5)}`);
        // Where it ends, not only that it moved: the slide 120 pt along, the fill at 80% of its track, the glass row in place.
        const end = { slide: 120, fill: -0.2 * first.fill.at(-1).width, "appear-glass": 0 }[name];
        if (end !== undefined) check(`${name}: ${how}: ends in its place`, !!last && Math.abs(last.shift - end) < 0.6, `${last?.shift}, not ${end}`);
        if (last && ["opacity", "scale"].includes(key)) check(`${name}: ${how}: ends whole`, Math.abs(last[key] - 1) < 0.02, last[key]);
      }
      const second = await page.evaluate(record, { ms: 900, press: "Play the motions" });
      for (const name of LEAVES) {
        const seen = distinct(second[name], PLAYED[name]);
        check(`${name}: ${how}: leaves`, (reduced ? seen.length <= 1 : seen.length > 2) && (await page.locator(`[data-testid="motion-${name}"]`).count()) === 0, `${seen.length} looks`);
      }
      // The piece that rolls is drawn only while it rolls; the count itself reads whole.
      check(`roll: ${how}: reads the new count`, (await page.getByLabel("2", { exact: true }).count()) === 1);
      // Swipe: a finger that drags the row to the left past the threshold, as an iPhone sends it.
      const row = page.getByText(/^Swipe left: /);
      await row.scrollIntoViewIfNeeded();
      const rest0 = await row.boundingBox();
      const cdp = await page.context().newCDPSession(page);
      const y = rest0.y + rest0.height / 2;
      const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
      await touch("touchStart", 300);
      const places = [];
      for (let i = 1; i <= 12; i++) {
        await touch("touchMove", 300 - 12 * i);
        await page.waitForTimeout(16);
        places.push(Math.round((await row.boundingBox()).x - rest0.x));
      }
      await touch("touchEnd", 156);
      await page.waitForTimeout(700);
      const back = Math.round((await row.boundingBox()).x - rest0.x);
      check(`swipe: ${how}: follows the finger, acts once and is back in place`, places.at(-1) < -100 && new Set(places).size > 4 && back === 0 && (await page.getByText("Swipe left: 1").count()) === 1, `${places} then ${back}, ${await row.textContent()}`);
      // Press and Hold: a finger that stays down.
      const down = async (locator, ms) => {
        await locator.scrollIntoViewIfNeeded();
        const b = await locator.boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        const frames = page.evaluate(record, { ms });
        await page.waitForTimeout(60);
        await page.mouse.down();
        const got = await frames;
        await page.mouse.up();
        await page.waitForTimeout(500);
        return got;
      };
      const press = distinct((await down(page.locator('[data-testid="motion-press"]'), 500)).press, "opacity");
      check(`press: ${how}`, press.includes(0.75) && (reduced ? press.length === 2 : press.length > 2), press.slice(0, 6));
      const hold = distinct((await down(page.getByRole("button", { name: "Hold" }), 900)).hold, "shift");
      check(`hold: ${how}`, reduced ? hold.length === 1 : hold.length > 5, `${hold.length} looks`);
      check(`hold: ${how}: the hold acted once`, (await page.getByText("Hold, or tap: 1").count()) === 1);
      // Nothing loops: with nobody touching it, the page stands still.
      const rest = await page.evaluate(record, { ms: 1000 });
      check(`${how}: nothing moves at rest`, Object.values(rest).every((f) => ["opacity", "scale", "shift", "colour", "place"].every((k) => distinct(f, k).length === 1)));
      // Taps that come before the last motion is over: what is left is the last state, whole, with nothing of the others.
      for (let i = 0; i < 3; i++) {
        await page.getByRole("button", { name: "Play the motions" }).click();
        await page.waitForTimeout(60);
      }
      await page.waitForTimeout(1200);
      const whole = await page.evaluate(() => ["appear", "receipt", "tick", "advance", "swap"].map((n) => [...document.querySelectorAll(`[data-testid="motion-${n}"]`)].map((e) => getComputedStyle(e).opacity).join()));
      check(`${how}: three taps in a row end in the last state`, whole.every((o) => o === "1") && (await page.getByText(/^Advance: question/).count()) === 1 && (await page.getByText(/^Swap: the/).count()) === 1, JSON.stringify(whole));
      // C3.3: the rows that glide do not pass over one another.
      const play = page.getByRole("button", { name: "Play the motions" });
      if ((await page.getByText("Row one goes").count()) === 1 && (await page.locator('[data-testid="motion-appear"]').count())) await play.click();
      await play.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(900);
      const rows = await wordsWhile(page, { ms: 700, only: "^Row " }, () => play.click());
      check(`${how}: the rows that glide never lie over one another`, rows.over.length === 0 && rows.frames > 8, `${rows.over[0]}; ${rows.frames} frames`);
      check(`${how}: no page error`, page.errors.length === 0, page.errors[0]);
      // The reading can tell: the same hold on the catalogue's own Press is seen on its way.
      const moved = await heldWatch(page, page.locator('[data-testid="motion-press"]'));
      check(`${how}: the watch sees a press that moves`, reduced ? moved.moving.length === 0 && moved.changed.length > 0 : moved.moving.length > 0, `${moved.moving.length} moving, ${moved.changed.length} changed, ${moved.frames} frames`);
      const said = (got) => got.moving.map((m) => `${m.name}: ${m.looks} looks of ${m.what}`).slice(0, 3).join("; ");
      const still = (what, got, more = true) =>
        check(`${what}: ${how}: never between two looks`, got.moving.length === 0 && got.frames > 20 && more, `${said(got) || "nothing moving"}; ${got.changed.length} changed; ${got.frames} frames`);
      const base = `http://localhost:${server.address().port}`;
      const go = async (route, words) => {
        await page.goto(base + route, { waitUntil: "networkidle" });
        await page.getByText(words).first().waitFor({ timeout: 10_000 });
      };
      // As a resident gets there: the app is open and knows the Reduce Motion setting, so an entrance would play (after a
      // fresh load nothing does: the setting starts as reduced until the phone answers).
      const MH = { name: /^Malignant hyperthermia/ };
      await go("/or", "All tools");
      await page.waitForTimeout(500);
      const chip = page.getByRole("button", { name: /^Crisis/ }).first();
      still("the Crisis chip opens the list", await watchWhile(page, 1500, () => chip.click()), page.url() === `${base}/or/crisis`);
      const mh = page.getByRole("button", MH).last();
      still("a list row opens its protocol", await watchWhile(page, 1500, () => mh.click()), page.url() === `${base}/or/crisis/mh`);
      const crisis = [
        ["/or/crisis", "Malignant hyperthermia", { "a list row": (p) => p.getByRole("button", MH).first() }],
        ["/or/crisis/mh", "Malignant hyperthermia", {
          "a check": (p) => p.getByRole("checkbox").first(),
          "the step button": (p) => p.getByRole("button", { name: /dantrolene/i }).first(),
          "the first fold or source row": (p) => p.locator('[aria-expanded]').first(),
        }],
        ["/appstore/crisis", "Malignant Hyperthermia", { "a v1.0.0 card": (p) => p.locator('[data-testid^="crisis-card-"]').first() }],
        ["/appstore/crisis/or-fire", "Fire in the Operating Room", { "a v1.0.0 step": (p) => p.getByRole("checkbox").first() }],
      ];
      for (const [route, words, controls] of crisis) {
        await go(route, words);
        const rest = await page.evaluate(watch, 600);
        check(`${route}: ${how}: open, and nothing on it moves`, rest.moving.length === 0 && rest.changed.length === 0, said(rest) || `${rest.changed.length} changed`);
        for (const [what, find] of Object.entries(controls)) {
          const control = find(page);
          check(`${route}: ${how}: ${what} is there`, (await control.count()) === 1);
          const got = await heldWatch(page, control);
          // The one exception (D-12): v1.0.0's card shrinks under a finger, and only the card.
          got.moving = got.moving.filter((m) => !m.v1Card);
          still(`${route}: ${what}, held: seen pressed`, got, got.changed.length > 0);
          // A press may open another page; the next control is on this one.
          await go(route, words);
        }
      }
      await page.context().close();
      for (const route of ["/case/case-demo-lap-chole", "/or"]) await caseLines(browser, reduced, route);
    }
    for (const scale of [1, 1.353, 1.7]) await checkPops(browser, scale);
    await assembles(browser);
    await roomRow(browser);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `motion-check: ${failed} FAILED` : "motion-check: all pass");
  process.exit(failed ? 1 : 0);
}
server.listen(port, () => main().catch((e) => (console.error(e), process.exit(1))));
