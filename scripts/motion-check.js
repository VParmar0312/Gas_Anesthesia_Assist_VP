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
//     section's check pops on its own place, beside the title and, at large text, under it. A case built from Capture
//     stands whole at once, and so does a section that leaves and comes back in that visit. On OR at 430 wide the room control stands on the Crisis chip's line.
//   Slide, Swap and Advance (C3.4): the thumb of a segmented control travels at its new width and is gone when it is there; the Log
//     tab's new body is under a veil that goes; the case page's stages change with no dose moved or faded; in the log sheet the
//     answered question and the next are never seen together, and in Wrap up a case folds with the ones under it in place at once.
//     The thumb stays inside its track at every frame, also on the way back from Log and when a second segment is chosen on the way.
//     While a card of the log sheet leaves, no second tap does anything: not one that bounces, not one on the card, not one under it.
//     The sheet's title does not change over a card that is still seen, and a card that leaves a sheet scrolled down stays where it was seen.
// Every frame is read inside the page (opacity, transform, size, place and colours). The gate runs it inside its "flow" step.
// Usage: node scripts/motion-check.js expo/dist [--port 0] [--only motions,taps]     (exits 1 when a check fails)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));

const { overlapsInPage, OVER } = require("./text-overlap");
const { sceneSeed } = require("./synthetic-lists");
const storage = require("./case-storage");
const waitForScreen = require("./wait-for-screen");
const answerStarter = require("./answer-starter");
const { taps, twoTaps } = require("./two-taps");
const { serveExport, scaleText, AX5 } = require("./screen-measures");
const args = process.argv.slice(2);
const at = args.indexOf("--port");
const port = at < 0 ? 0 : Number(args[at + 1]);
const dist = path.resolve(args.find((a, i) => !a.startsWith("--") && !(args[i - 1] ?? "").startsWith("--")) || "expo/dist");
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

/**
 * S-888 (89). In every page: the clock of a reading. It runs for `ms` from the press, as the page received it, so that on a busy Mac a
 * press that comes late is still read to its end. `pressed` false: for a reading of a page nobody touches, from now. With no press in ten
 * seconds the reading is an error. `goes` is asked once a frame, after the frame was read; `at` is the time since the press.
 */
const pressClock = () => {
  window.readings = { begun: 0, reading: 0 };
  window.fromPress = (ms, pressed = true) => {
    const made = performance.now();
    let from = pressed ? null : made, first = true;
    window.readings.begun++;
    const heard = () => (from ??= performance.now());
    if (pressed) for (const type of ["pointerdown", "click"]) addEventListener(type, heard, { capture: true, once: true });
    return {
      at: () => (from === null ? 0 : performance.now() - from),
      goes: () => {
        if (first) window.readings.reading++;
        first = false;
        if (from === null && performance.now() - made > 10_000) throw new Error("a reading waited ten seconds for a press");
        return from === null || performance.now() - from < ms;
      },
    };
  };
};
/** Every page of this check. */
async function fresh(browser, how) {
  const ctx = await browser.newContext(how);
  await ctx.addInitScript(pressClock);
  return ctx;
}
/** Each reading asked for has seen the page as it is before the press. */
async function reads(page, ms = 60) {
  await page.waitForTimeout(ms);
  await page.waitForFunction(() => window.readings.begun > 0 && window.readings.begun === window.readings.reading);
}

/** What moves in each, and what one press of "Play the motions" does to it. `leaves`: the second press takes it away. */
const PLAYED = {
  appear: "opacity", "appear-glass": "shift", highlight: "opacity", tick: "scale", complete: "scale",
  advance: "opacity", swap: "opacity", slide: "shift", fill: "shift", level: "shift", roll: "shift", receipt: "opacity", seal: "scale",
};
/** Only the reanimated engine moves these two; the legacy one cuts them. */
const ENGINE_ONLY = { ink: "colour", fold: "place" };
const LEAVES = ["appear", "appear-glass", "receipt"];
/** Drawn only while they move: the piece that rolls, and the veil that goes off a new body (C3.4). */
const PASSING = ["roll", "swap"];

/** Runs in the page: records each frame's look of every motion for `ms`, starting with a click or without one. */
const record = ({ ms, press, touched = !!press }) =>
  new Promise((done, fail) => {
    const clock = window.fromPress(ms, touched);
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
    const step = () => {
      look();
      try {
        if (clock.goes()) requestAnimationFrame(step);
        else done(frames);
      } catch (e) {
        fail(e);
      }
    };
    requestAnimationFrame(step);
  });
/**
 * Runs in the page: how every element looks at each frame for `ms`: how clear, moved, large, where and in which colours.
 * Gives those of which one of these had more than two values (a jump has two), and those that changed at all.
 */
const watch = ({ ms, touched }) =>
  new Promise((done, fail) => {
    const clock = window.fromPress(ms, touched);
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
    const step = () => {
      look();
      try {
        if (clock.goes()) return requestAnimationFrame(step);
      } catch (e) {
        return fail(e);
      }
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
  const got = page.evaluate(watch, { ms, touched: true });
  await reads(page, 80);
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
const watchWords = ({ find, OVER, ms, section, only, touched }) =>
  new Promise((done, fail) => {
    const clock = window.fromPress(ms, touched);
    const overlaps = eval(`(${find})`);
    const over = {}, checks = new Map(), heads = [];
    let frames = 0;
    const step = () => {
      frames++;
      for (const o of overlaps(OVER)) if (!only || (new RegExp(only).test(o.a) && new RegExp(only).test(o.b))) over[`"${o.a}" / "${o.b}" ${o.w} x ${o.h}`] ??= Math.round(clock.at());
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
        heads.push({ at: clock.at(), open: head.getAttribute("aria-expanded") === "true", marks: head.querySelectorAll("svg").length, next: next ? Math.round(next.getBoundingClientRect().top + scrollY - head.getBoundingClientRect().top - scrollY) : null });
      }
      try {
        if (clock.goes()) return requestAnimationFrame(step);
      } catch (e) {
        return fail(e);
      }
      done({ frames, over: Object.entries(over).map(([k, at]) => `${k} at ${at} ms`), checks: [...checks].map(([name, set]) => ({ name, looks: [...set] })), heads });
    };
    requestAnimationFrame(step);
  });
async function wordsWhile(page, { ms, section, only, touched = true }, act) {
  const got = page.evaluate(watchWords, { find: overlapsInPage.toString(), OVER, ms, section, only, touched });
  await reads(page);
  await act();
  return got;
}

/** C3.3: Tick, Fold and Complete where they are used, on a synthetic case. */
async function caseLines(browser, reduced, route) {
  const how = `${route.replace(/\/case\/.*/, "/case")}: ${reduced ? "Reduce Motion" : "motion on"}`;
  const ctx = await fresh(browser, { viewport: { width: 402, height: 874 }, hasTouch: true, reducedMotion: reduced ? "reduce" : "no-preference" });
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
  if (leaves) check(`${how}: a finished section leaves at once`, (await head.count()) === 0 && end.heads.length > 0 && end.heads.at(-1).at < 440, `last seen at ${Math.round(end.heads.at(-1)?.at)} ms`);
  const whole = end.heads.filter((h) => h.marks === Math.max(...end.heads.map((x) => x.marks)));
  const folded = end.heads.find((h) => !h.open);
  if (!leaves && reduced) check(`${how}: a finished section folds at once, with no check in the count's place`, !!folded && whole.length === end.heads.length, `${whole.length} of ${end.heads.length} frames`);
  else if (!leaves) {
    const held = folded ? whole.at(-1).at - whole[0].at : 0;
    check(`${how}: a finished section shows its check while it is held, then folds`, whole.length < end.heads.length && held > 350 && held < 1000 && !end.heads.at(-1).open, `${Math.round(held)} ms, ${whole.length} of ${end.heads.length} frames`);
  }
  // The reading can tell: words laid over a line of the page for a few frames are seen.
  const planted = await wordsWhile(page, { ms: 400, touched: false }, () => page.evaluate(() => {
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
  const ctx = await fresh(browser, { viewport: { width, height: 874 }, reducedMotion: reduced ? "reduce" : "no-preference" });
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
        new Promise((done, fail) => {
          const at = [];
          const clock = window.fromPress(1000);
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
            try {
              if (clock.goes()) requestAnimationFrame(step);
              else done(at);
            } catch (e) {
              fail(e);
            }
          };
          requestAnimationFrame(step);
        }),
      section,
    );
    await reads(page);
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

/** S-888 (31): a case really built from a note stands whole at every frame it is seen; so does a section that leaves in the room and is undone. */
async function builtWhole(browser) {
  const ctx = await fresh(browser, { viewport: { width: 402, height: 3000 }, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  const url = `http://localhost:${server.address().port}/case/new`;
  await page.goto(url, { waitUntil: "networkidle" });
  await answerStarter(page).catch(() => {});
  await page.goto(url, { waitUntil: "networkidle" });
  await page.getByLabel("Note or board").fill("Lap chole");
  await page.waitForTimeout(400);
  /** How clear each section's head is at each frame it is on the page. */
  const heads = (ms, act) => {
    const got = page.evaluate((ms) => new Promise((done, fail) => {
      const seen = {};
      const clock = window.fromPress(ms);
      const step = () => {
        for (const b of document.querySelectorAll('[role="button"][aria-expanded]')) {
          const name = b.getAttribute("aria-label") ?? "";
          if (!/ (done|to know)$/.test(name)) continue;
          let opacity = 1;
          for (let e = b; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
          (seen[name.split(", ")[0]] ??= []).push(opacity);
        }
        try {
          if (clock.goes()) requestAnimationFrame(step);
          else done(seen);
        } catch (e) {
          fail(e);
        }
      };
      requestAnimationFrame(step);
    }), ms);
    return reads(page).then(act).then(() => got);
  };
  const faded = (all) => Object.entries(all).filter(([, o]) => o.some((v) => v < 0.99)).map(([name, o]) => `${name} from ${Math.min(...o).toFixed(2)}`);
  const built = await heads(2500, () => page.getByRole("button", { name: "Start the case", exact: true }).click());
  check("a case built from a note: every section is whole from its first frame", faded(built).length === 0 && Object.keys(built).length > 1, faded(built).join(", ") || `${Object.keys(built).length} sections`);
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

/**
 * C3.4. Runs in the page, for `ms`: the control named, at each frame: how wide it is and its padding, where its thumb is, if it has
 * one of its own, how much of that is drawn (`seen`: what holds it cuts it), and its tabs.
 */
const watchThumb = ({ ms, name }) =>
  new Promise((done, fail) => {
    const frames = [];
    const clock = window.fromPress(ms);
    const step = () => {
      const list = [...document.querySelectorAll('[role="tablist"]')].find((l) => l.getAttribute("aria-label") === name && l.checkVisibility());
      if (list) {
        const at = list.getBoundingClientRect();
        const box = (e) => { const b = e.getBoundingClientRect(); return { x: b.left - at.left, y: b.top - at.top, w: b.width, h: b.height, ground: getComputedStyle(e).backgroundColor }; };
        const own = [...list.children].filter((e) => e.getAttribute("role") !== "tab" && getComputedStyle(e).position === "absolute").map((holds) => {
          const b = box(holds.firstElementChild ?? holds), h = box(holds);
          const cut = getComputedStyle(holds).overflowX === "hidden";
          return { ...b, seen: cut ? [Math.max(b.x, h.x), Math.min(b.x + b.w, h.x + h.w)] : [b.x, b.x + b.w] };
        });
        frames.push({ wide: at.width, pad: parseFloat(getComputedStyle(list).paddingLeft), thumbs: own, tabs: [...list.querySelectorAll('[role="tab"]')].map((e) => ({ ...box(e), on: e.getAttribute("aria-selected") === "true" })) });
      }
      try {
        if (clock.goes()) requestAnimationFrame(step);
        else done(frames);
      } catch (e) {
        fail(e);
      }
    };
    requestAnimationFrame(step);
  });
const CLEAR = "rgba(0, 0, 0, 0)";
/** How far, in points, `ends` of the thumb come out of the inside of its track, at each frame that has one. */
const outside = (way, ends) => way.map((f) => Math.max(0, ...f.thumbs.map((t) => { const [a, b] = ends(t); return Math.max(f.pad - a, b - (f.wide - f.pad)); })));
/** Two segments chosen `gap` ms apart by the page itself: whatever the way, the thumb is drawn inside its track, and the last is filled. */
async function twoChoices(page, how, name, [one, two], gap) {
  const got = page.evaluate(watchThumb, { ms: 1500, name });
  await reads(page);
  await page.evaluate(({ name, one, two, gap }) => {
    const tab = (words) => [...document.querySelectorAll('[role="tablist"]')].find((l) => l.getAttribute("aria-label") === name && l.checkVisibility()).querySelectorAll('[role="tab"]').values().find((t) => t.textContent === words);
    setTimeout(() => tab(one).click(), 80);
    setTimeout(() => tab(two).click(), 80 + gap);
  }, { name, one, two, gap });
  const frames = await got;
  const way = frames.filter((f) => f.thumbs.length), out = outside(way, (t) => t.seen);
  const last = frames.at(-1);
  check(`${how}: ${name}: ${one}, then ${two} at once: the thumb is drawn inside its track at every frame, and ends on ${two}`, (/Reduce Motion/.test(how) ? way.length === 0 : way.length > 3) && Math.max(0, ...out) <= 1 && last.thumbs.length === 0 && last.tabs.filter((t) => t.ground !== CLEAR).length === 1 && last.tabs.find((t) => t.on).ground !== CLEAR, `${way.length} frames; ${Math.max(0, ...out).toFixed(1)} pt outside`);
}
/** One choice on a segmented control, read at every frame. `also`: another reading of the same change. `act`: what makes the choice, if not a tap on `tab`. */
async function slides(page, how, name, tab, also = async () => {}, act = () => page.getByRole("tablist", { name }).filter({ visible: true }).getByRole("tab", { name: tab, exact: true }).click()) {
  const got = page.evaluate(watchThumb, { ms: 1700, name });
  const more = also();
  await reads(page, 80);
  await act();
  const frames = await got;
  const filled = (f) => f.tabs.filter((t) => t.ground !== CLEAR);
  const first = frames[0], last = frames.at(-1), to = last.tabs.find((t) => t.on), was = first.tabs.find((t) => t.on);
  const way = frames.filter((f) => f.thumbs.length);
  const xs = way.map((f) => f.thumbs[0].x);
  const said = `${way.length} of ${frames.length} frames with a thumb, x ${xs.slice(0, 5).map((x) => x.toFixed(1))} to ${xs.at(-1)?.toFixed(1)}; filled ${[first, last].map((f) => f.tabs.map((t) => `${t.on ? "on " : ""}${t.ground}`).join(" / ")).join(" then ")}`;
  check(`${how}: ${name}: at rest it has no thumb of its own, before and after`, first.thumbs.length === 0 && last.thumbs.length === 0 && [first, last].every((f) => filled(f).length === 1 && filled(f)[0].on) && to.x !== was.x, said);
  if (/Reduce Motion/.test(how)) check(`${how}: ${name}: the choice is filled at once`, way.length === 0 && frames.every((f) => filled(f).length === 1), said);
  else {
    check(`${how}: ${name}: the thumb is seen on its way`, xs.filter((x) => Math.abs(x - was.x) > 1 && Math.abs(x - to.x) > 1).length > 2, said);
    // The chosen label turns bold, which widens its segment by a few points: read a frame or two after the tap.
    check(`${how}: ${name}: at the new width from its first frames, on the line of the tabs, and nothing else filled`, way.every((f, i) => f.thumbs.length === 1 && Math.abs(f.thumbs[0].w - to.w) < (i < 3 ? 8 : 1) && Math.abs(f.thumbs[0].y - to.y) < 1 && Math.abs(f.thumbs[0].h - to.h) < 1 && filled(f).length === 0), `${[...new Set(way.map((f) => f.thumbs[0].w.toFixed(1)))].join(", ")} wide, not ${to.w.toFixed(1)}`);
    // Out of the last segment those points stand outside, unseen, until it has gone as far: on a new page that may take a fourth frame
    // (30 Dec 2026: 5 of 54 fresh pages), so it is told by the way it has gone, 4 pt, and within 12 frames.
    const away = xs.findIndex((x) => Math.abs(x - xs[0]) >= 4), off = (i) => (i < Math.max(3, Math.min(away, 12)) ? 8 : 1);
    const [drawn, own] = [outside(way, (t) => t.seen), outside(way, (t) => [t.x, t.x + t.w])];
    check(`${how}: ${name}: to ${tab}, the thumb never comes out of its track`, Math.max(...drawn) <= 1 && own.every((o, i) => o <= off(i)), `${Math.max(...own).toFixed(1)} pt outside at frame ${own.indexOf(Math.max(...own))}, ${Math.max(...drawn).toFixed(1)} of it drawn`);
    check(`${how}: ${name}: it is there before it goes`, Math.abs(xs.at(-1) - to.x) < 1.5, `${xs.at(-1)?.toFixed(1)}, not ${to.x.toFixed(1)}`);
  }
  return more;
}

/**
 * C3.4. Runs in the page, for `ms`: how clear each text that matches is at each frame, all that holds it counted, and the most it
 * was moved by what holds it. `inside`: of what is in it.
 */
const watchClear = ({ ms, words, inside }) =>
  new Promise((done, fail) => {
    const wanted = new RegExp(words);
    const frames = [];
    const clock = window.fromPress(ms);
    const step = () => {
      const seen = {};
      const walk = document.createTreeWalker(document.querySelector(inside) ?? document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const text = n.textContent.trim();
        if (!wanted.test(text) || !n.parentElement.checkVisibility()) continue;
        let opacity = 1, moved = 0;
        for (let e = n.parentElement; e; e = e.parentElement) {
          const s = getComputedStyle(e);
          opacity *= Number(s.opacity);
          if (s.transform !== "none") { const m = new DOMMatrix(s.transform); moved = Math.max(moved, Math.abs(m.e), Math.abs(m.f), Math.abs(m.a - 1) * 100); }
        }
        (seen[text] ??= []).push([Math.round(opacity * 1000) / 1000, Math.round(moved * 10) / 10]);
      }
      frames.push(seen);
      try {
        if (clock.goes()) requestAnimationFrame(step);
        else done(frames);
      } catch (e) {
        fail(e);
      }
    };
    requestAnimationFrame(step);
  });
/**
 * One thing takes another's place (`from`, `to`: words of each): they are never seen at one time, no text lies over another at
 * any frame, and each is seen on its way, or, with Reduce Motion, neither is.
 */
async function takesPlace(page, how, what, { from, to, leaves = true, inside = '[role="dialog"]' }, act) {
  const [clear, words] = await Promise.all([
    page.evaluate(watchClear, { ms: 800, words: `^(${from}|${to})`, inside }),
    wordsWhile(page, { ms: 800 }, act),
  ]);
  const at = (f, w) => Math.max(0, ...Object.entries(f).filter(([k]) => new RegExp(`^(${w})`).test(k)).flatMap(([, v]) => v.map(([o]) => o)));
  const old = clear.map((f) => at(f, from)), next = clear.map((f) => at(f, to));
  const between = (all) => all.filter((o) => o > 0.02 && o < 0.98).length;
  // S-888 (44): between the two only the last frame of the one and the first of the other may be empty.
  // This is a limit, not the proof: the old delay showed 1 here where there is now none. tests/motion-kit.test.ts holds what is asked for.
  const empty = old.filter((o, i) => o < 0.02 && next[i] < 0.02).length;
  check(`${how}: ${what}: at most two frames with neither`, empty <= 2, `${empty} empty frames`);
  const looks = `${[...new Set(old)].slice(0, 6)} | ${[...new Set(next)].slice(0, 6)}`;
  check(`${how}: ${what}: no text over another at any frame`, words.over.length === 0 && words.frames > 8, `${words.over.slice(0, 3).join("; ")}; ${words.frames} frames`);
  check(`${how}: ${what}: the one goes, the other comes, and they are never seen together`, old[0] === 1 && next[0] === 0 && old.at(-1) === 0 && next.at(-1) === 1 && old.every((o, i) => o < 0.02 || next[i] < 0.02), looks);
  if (/Reduce Motion/.test(how)) check(`${how}: ${what}: at once`, between(old) + between(next) === 0, looks);
  else check(`${how}: ${what}: seen on its way${leaves ? " out and in" : " in, the old one gone at once"}`, between(next) > 2 && (leaves ? between(old) > 2 : between(old) === 0), looks);
}

/** The log sheet of the synthetic lap chole, opened from its page, asking for these. */
const ASKS = { asa: "ASA class?", ageBand: "Patient age band?" };
async function logSheet(page, go, fields) {
  await storage.evaluate(page, (s, asks) => {
    const all = s.read("pages");
    const lap = all.find((c) => c.draft.procedure === "Lap chole");
    Object.assign(lap, { asks, draft: { ...lap.draft, asa: 2, ageBand: "12 to <65 years" } });
    s.write("pages", all);
  }, fields.map((field) => ({ field, question: ASKS[field], options: [], board: true })));
  await go("/case/case-demo-lap-chole");
  await page.getByRole("button", { name: /^Case done/ }).filter({ visible: true }).click();
  await page.waitForTimeout(700);
  return page.getByRole("dialog");
}
const lapDraft = async (page) => (await storage.read(page, "pages")).find((c) => c.draft.procedure === "Lap chole");
/** The middle of a control. */
const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
/** The name of the control at a point. */
const under = (page, p) => page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y)?.closest('[role="radio"], [role="button"]'); return e ? (e.getAttribute("aria-label") ?? e.textContent) : null; }, p);
/** Does `go` until its two taps were the wanted time apart; a busy Mac spreads them. */
async function timed(name, go) {
  for (let i = 0; i < 6; i++) if (await go()) return;
  check(`${name}: two taps at the wanted time apart`, false, "six tries missed");
}
/**
 * A double tap on a row of the entry opens its question and answers nothing (S-409). Nor does a third (S-888, 42): the second is over
 * while the entry leaves, and the third finds the question there. Only a guard armed as the entry starts to leave refuses that one.
 */
async function bounces(page, how, go) {
  for (const at of [[0, 40], [0, 80], [0, 80, 200]])
    await timed(`log sheet: ${how}: Change ASA`, async () => {
      const sheet = await logSheet(page, go, []);
      const row = await middle(sheet.getByRole("button", { name: /^Change ASA/ }));
      const had = await taps(page, at.map(() => row), at);
      if (had === null) return false;
      const { asa } = (await lapDraft(page)).draft, there = await under(page, row);
      const asked = await sheet.getByRole("heading", { name: ASKS.asa }).count();
      check(`log sheet: ${how}: taps on Change ASA at ${at.join(", ")} ms leave ASA 2 as it is and its question open`, asa === 2 && asked === 1 && /^ASA class\? [^2]/.test(there ?? ""), `at ${had.join(", ")} ms: ASA ${asa}, question ${asked ? "open" : "not open"}, under the finger ${there}`);
      return true;
    });
}
/** With motion on: the bounce, and a tap on what cannot be seen yet: where the answered card still leaves, and past its end. */
async function tapsWhileLeaving(page, how, go) {
  await bounces(page, how, go);
  // S-888 (42): the cover of what leaves. A second finger's tap, on another row of the entry while it goes, opens nothing in the place of the question chosen.
  for (const gap of [40, 80])
    await timed(`log sheet: ${how}: another row of the leaving entry`, async () => {
      const sheet = await logSheet(page, go, []);
      const one = await middle(sheet.getByRole("button", { name: /^Change ASA/ })), two = await middle(sheet.getByRole("button", { name: /^Change Anesthesia/ }));
      const had = await twoTaps(page, one, two, gap);
      if (had === null) return false;
      const open = (await sheet.getByRole("heading").allTextContents()).filter((t) => t.endsWith("?"));
      const { asa } = (await lapDraft(page)).draft, far = Math.round(Math.hypot(one.x - two.x, one.y - two.y));
      check(`log sheet: ${how}: a tap ${gap} ms after Change ASA, on another row of the leaving entry, leaves ASA's question open and unanswered`, open.join() === ASKS.asa && asa === 2 && far > 44, `${had} ms apart, ${far} pt: ${open.join(", ") || "no question"} open, ASA ${asa}`);
      return true;
    });
  for (const gap of [40, 80])
    for (const place of ["on another answer of the leaving card", "past the end of the leaving card"])
      await timed(`log sheet: ${how}: ${place}`, async () => {
        const sheet = await logSheet(page, go, ["ageBand", "asa"]);
        const answers = sheet.getByRole("radio", { name: /^Patient age band\?/ });
        const one = await middle(answers.nth(1)), on = await middle(answers.nth(3));
        const end = await sheet.getByRole("button", { name: /^Skip for now/ }).boundingBox();
        const two = /past/.test(place) ? { x: on.x, y: end.y + end.height + 18 } : on;
        const had = await twoTaps(page, one, two, gap);
        if (had === null) return false;
        const { draft, asks } = await lapDraft(page), there = await under(page, two);
        const asked = await sheet.getByRole("heading", { name: ASKS.asa }).count();
        // `there`: the next question does have something to press at that point, or the tap would prove nothing.
        check(`log sheet: ${how}: a tap ${gap} ms after an answer, ${place}, does nothing to the next question`, draft.ageBand === "3 months to <3 years" && draft.asa === 2 && asked === 1 && (asks ?? []).some((a) => a.field === "asa") && /ASA class\?/.test(there ?? ""), `${had} ms apart: age band ${draft.ageBand}, ASA ${draft.asa}, its question ${asked ? "open" : "not open"}, under the finger ${there}`);
        return true;
      });
}

/**
 * T-C3.6c (S-888, 36 and 45). At each frame of a question's turn: the sheet's title, and how clear the leaving question is and where it
 * stands. The title is the old one while the old card is seen; at the largest text, scrolled down, that card stays where it was.
 */
async function logSheetTurns(browser) {
  for (const scale of [1, AX5])
    await served(scale, async (base) => {
      const page = await seededPage(browser, base, "/catalogue", { width: 375, scale });
      await page.setViewportSize({ width: 375, height: 667 });
      const go = async (route) => {
        await page.goto(base + route, { waitUntil: "networkidle" });
        await waitForScreen(page, route);
        if (scale !== 1) await scaleText(page, scale, true);
      };
      const sheet = await logSheet(page, go, ["ageBand", "asa"]);
      const where = `log sheet: text at ${scale}`;
      const turns = [[ASKS.ageBand, /12 to <65/, "2 quick questions"], [ASKS.asa, /3/, null]];
      if (/^ASA/.test((await sheet.getByRole("heading").allTextContents()).find((t) => /\?$/.test(t)))) turns.reverse().forEach((t, i) => (t[2] = i ? null : "2 quick questions"));
      for (const [asked, pick, then] of turns) {
        const answer = sheet.getByRole("radio", { name: new RegExp(`^${asked.replace("?", "\\?")} .*${pick.source}`) }).last();
        await answer.evaluate((e) => e.scrollIntoView({ block: "center" }));
        await page.waitForTimeout(150);
        const reading = page.evaluate((asked) => new Promise((done, fail) => {
          const at = [];
          const clock = window.fromPress(900);
          const step = () => {
            const box = document.querySelector('[role="dialog"]');
            const clear = (e) => { let o = 1; for (; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
            const words = [...box.querySelectorAll("*")].filter((e) => !e.childElementCount && e.checkVisibility());
            const old = words.find((e) => e.textContent.trim() === asked);
            const title = words.find((e) => /quick question|^Your log entry|^Log this case|^Ready/.test(e.textContent)) ?? box.querySelector('[role="heading"]');
            at.push({ title: title?.textContent, old: old ? clear(old) : 0, top: old?.getBoundingClientRect().top });
            try {
              if (clock.goes()) requestAnimationFrame(step);
              else done(at);
            } catch (e) {
              fail(e);
            }
          };
          requestAnimationFrame(step);
        }), asked);
        await reads(page);
        await answer.evaluate((e) => e.click());
        const at = await reading;
        const seen = at.filter((f) => f.old > 0.02), had = at[0].title;
        const last = at.at(-1).title;
        check(`${where}: ${asked} answered: the title is the old one for as long as its card is seen`, had === "2 quick questions" && seen.every((f) => f.title === had) && seen.length > 3 && at.at(-1).old === 0 && (then ? last === then : last !== had), `${[...new Set(at.map((f) => `${f.title}, ${f.old > 0.02 ? "seen" : "gone"}`))].join(" | ")}`);
        // Going, a card moves up by the 8 pt of an Advance (constants/theme.ts), and no more.
        const tops = seen.map((f) => f.top);
        check(`${where}: ${asked} answered: its card stays where it was seen as it goes`, Math.max(...tops) - Math.min(...tops) < 10 && seen.some((f) => f.old < 0.98) && (scale === 1 || tops[0] < 0), `from ${Math.min(...tops).toFixed(1)} to ${Math.max(...tops).toFixed(1)}, ${seen.length} frames`);
      }
      await page.context().close();
    });
}

/** C3.4: Slide, Swap and Advance where they are used, on synthetic cases. */
async function slideAndAdvance(browser, reduced) {
  const how = reduced ? "Reduce Motion" : "motion on";
  await served(1, async (base) => {
    const page = await seededPage(browser, base, "/catalogue", { width: 402, reduced });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.getByRole("tablist", { name: "Sample view" }).waitFor();
    const words = await page.getByRole("tablist", { name: "Sample view" }).getByRole("tab").allTextContents();
    await slides(page, `/catalogue: ${how}`, "Sample view", words[2]);
    await slides(page, `/catalogue: ${how}`, "Sample view", words[1]);

    const go = async (route) => {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await waitForScreen(page, route);
      await page.waitForTimeout(700);
    };
    // The Log tab: a veil from the control down, over the new body, that goes.
    await go("/log");
    for (const [tab, sees] of [["Progress", /minimum/i], ["Cases", /Logged/]]) {
      const veil = await slides(page, `/log: ${how}`, "Show", tab, () =>
        page.evaluate((ms) => new Promise((done, fail) => {
          const seen = [];
          const clock = window.fromPress(ms);
          const step = () => {
            const list = [...document.querySelectorAll('[role="tablist"]')].find((l) => l.checkVisibility()).getBoundingClientRect();
            const over = [...document.querySelectorAll('[aria-hidden="true"]')].filter((e) => !e.childElementCount && getComputedStyle(e).position === "absolute" && e.offsetHeight > 200 && e.checkVisibility());
            seen.push(over.map((e) => ({ opacity: Number(getComputedStyle(e).opacity), under: e.getBoundingClientRect().top - list.bottom, wide: e.offsetWidth, ground: getComputedStyle(e).backgroundColor })));
            try {
              if (clock.goes()) requestAnimationFrame(step);
              else done(seen);
            } catch (e) {
              fail(e);
            }
          };
          requestAnimationFrame(step);
        }), 1700));
      const on = veil.flat();
      const said = `${on.length} of ${veil.length} frames, ${distinct(on, "opacity").slice(0, 5)}, ${JSON.stringify(on[0])}`;
      if (reduced) check(`/log: ${how}: ${tab}: no veil`, on.length === 0, said);
      else {
        check(`/log: ${how}: ${tab}: the new body is under one veil, from the control down, as wide as the page`, veil.every((v) => v.length <= 1) && on.length > 3 && on.every((v) => v.under >= -0.5 && v.under < 30 && v.wide === 402 && !/, 0\)$/.test(v.ground)), said);
        check(`/log: ${how}: ${tab}: the veil goes off and is gone`, Math.max(...on.map((v) => v.opacity)) > 0.9 && distinct(on, "opacity").length > 3 && veil.at(-1).length === 0, said);
      }
      check(`/log: ${how}: ${tab} is there`, (await page.getByText(sees).filter({ visible: true }).count()) > 0);
    }

    // The case page: the thumb goes over and the body is cut, so no dose is ever moved or faded.
    await go("/case/case-demo-lap-chole");
    const DOSE = "[0-9]"; // any text with a number: a dose is drawn apart from its unit
    for (const tab of ["In room", "Prep"]) {
      const stage = await page.getByRole("tablist").filter({ visible: true }).first().getAttribute("aria-label");
      const doses = await slides(page, `/case: ${how}`, stage, tab, () => page.evaluate(watchClear, { ms: 1700, words: DOSE, inside: "#root" }));
      const all = doses.flatMap((f) => Object.entries(f));
      const wrong = all.filter(([, v]) => v.some(([o, m]) => o !== 1 || m !== 0));
      check(`/case: ${how}: ${tab}: no dose, weight or other number is faded or moved at any frame`, all.length > 5 * doses.length && wrong.length === 0, `${wrong.length} of ${all.length}: ${JSON.stringify(wrong[0])}`);
    }

    // The way back from Log, the last and narrowest segment, as its sheet closes; and a second choice when the thumb is most of the way to Log and
    // not yet there (260 ms): it takes In room's width where only Log's has room.
    const stage = await page.getByRole("tablist").filter({ visible: true }).first().getAttribute("aria-label");
    const close = () => page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
    await slides(page, `/case: ${how}`, stage, "In room");
    await slides(page, `/case: ${how}`, stage, "Log");
    await slides(page, `/case: ${how}`, stage, "In room", undefined, close);
    await twoChoices(page, `/case: ${how}`, stage, ["Log", "In room"], 260);
    // The log sheet: two questions, then the entry, then a row opened from it and left as it was.
    await storage.evaluate(page, (s) => {
      const all = s.read("pages");
      const lap = all.find((c) => c.draft.procedure === "Lap chole");
      const now = new Date();
      const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
      const asks = [["asa", "ASA class?"], ["ageBand", "Patient age band?"]].map(([field, question]) => ({ field, question, options: [] }));
      const more = ["Synthetic hernia repair", "Synthetic tonsillectomy", "Synthetic knee scope"].map((procedure, i) => ({ ...structuredClone(lap), id: `case-c34-${i}`, asks: asks.slice(0, 1), createdAt: `${lap.createdAt.slice(0, 20)}00${i}Z`, draft: { ...lap.draft, procedure, date: today, caseId: `G-2222${i + 2}` } }));
      lap.asks = asks;
      s.write("pages", [...all, ...more]);
    });
    await go("/case/case-demo-lap-chole");
    await page.getByRole("button", { name: /^Case done/ }).filter({ visible: true }).click();
    await page.waitForTimeout(700);
    const sheet = page.getByRole("dialog");
    const ASKED = ["ASA class\\?", "Patient age band\\?"];
    // What each sheet shows and no other: a question's own words, and the entry's first row.
    const order = (await sheet.getByRole("heading").allTextContents()).some((t) => /^ASA/.test(t)) ? ASKED : [...ASKED].reverse();
    const answers = { [ASKED[0]]: /^ASA class\? .*3/, [ASKED[1]]: /12 to <65/ };
    const answer = (q) => () => sheet.getByRole("radio", { name: answers[q] }).last().click();
    const ENTRY = "Synthetic nothing|Lap chole|Laparoscopic";
    await takesPlace(page, `log sheet: ${how}`, "a question answered", { from: order[0], to: order[1] }, answer(order[0]));
    await takesPlace(page, `log sheet: ${how}`, "the last one answered", { from: order[1], to: ENTRY }, answer(order[1]));
    await takesPlace(page, `log sheet: ${how}`, "a row of the entry opened", { from: ENTRY, to: ASKED[0] }, () => sheet.getByRole("button", { name: /^Change ASA/ }).click());
    await takesPlace(page, `log sheet: ${how}`, "and left as it is", { from: ASKED[0], to: ENTRY }, () => sheet.getByRole("button", { name: "Keep it as it is" }).last().click());
    // Nothing of what left is still in the sheet.
    check(`log sheet: ${how}: one thing is left in the sheet`, (await sheet.locator('[aria-hidden="true"] [role="heading"], [aria-hidden="true"] [role="radio"]').count()) === 0);

    // Wrap up: a case folds to its row; the ones under it are in their new places at once.
    await go("/log?wrap=1");
    await page.waitForTimeout(400);
    const opener = page.getByRole("button", { name: /^Wrap up/ }).filter({ visible: true });
    if (!(await page.getByRole("dialog").count())) await opener.first().click();
    await page.waitForTimeout(500);
    const chip = page.getByRole("dialog").getByRole("radio", { name: /hernia repair: .*3/i }).or(page.getByRole("dialog").getByRole("button", { name: /hernia repair: .*3/i })).first();
    await chip.scrollIntoViewIfNeeded();
    const under = page.evaluate(() => new Promise((done, fail) => {
      const at = [];
      const clock = window.fromPress(800);
      const step = () => {
        const title = [...document.querySelectorAll('[role="dialog"] *')].find((e) => !e.childElementCount && /^Synthetic tonsillectomy/.test(e.textContent));
        const top = document.querySelector('[role="dialog"]').getBoundingClientRect().top;
        if (title) at.push(Math.round(title.getBoundingClientRect().top - top));
        try {
          if (clock.goes()) requestAnimationFrame(step);
          else done(at);
        } catch (e) {
          fail(e);
        }
      };
      requestAnimationFrame(step);
    }));
    // The open block's title and the folded row's differ by the answer the row names.
    const [fold] = await Promise.all([under, takesPlace(page, `Wrap up: ${how}`, "a case answered folds to one row", { from: "Synthetic hernia repair$", to: "Synthetic hernia repair · ASA", leaves: false }, () => chip.click())]);
    check(`Wrap up: ${how}: the case under it is in its new place at once`, new Set(fold).size === 2 && fold.at(-1) < fold[0], [...new Set(fold)].join(", "));
    check(`slide and advance: ${how}: no page error`, errors.length === 0, errors[0]);
    await page.context().close();
  });
}

/** The taps that come while something leaves the log sheet (C3.4, C3.7). */
async function tapsInSheet(browser, reduced) {
  await served(1, async (base) => {
    const page = await seededPage(browser, base, "/catalogue", { width: 402, reduced });
    const go = async (route) => {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await waitForScreen(page, route);
      await page.waitForTimeout(700);
    };
    await (reduced ? bounces : tapsWhileLeaving)(page, reduced ? "Reduce Motion" : "motion on", go);
    await page.context().close();
  });
}

async function open(browser, reducedMotion) {
  const ctx = await fresh(browser, { viewport: { width: 402, height: 874 }, hasTouch: true, reducedMotion });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(String(e)));
  await page.goto(`http://localhost:${server.address().port}/catalogue`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Named motions" }).click();
  await page.locator('[data-testid="motion-seal"]').waitFor();
  await page.waitForTimeout(800);
  return page;
}

/** The catalogue's motions, and Crisis, where nothing may move. */
async function motionsAndCrisis(browser, reduced) {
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
    if (reduced) check(`${name}: ${how}: at its end at once`, seen.length <= 2 && (!!last || PASSING.includes(name)), `${seen.length} looks: ${seen.slice(0, 5)}`);
    else check(`${name}: ${how}: seen on its way`, between > 0, `${seen.length} looks: ${seen.slice(0, 5)}`);
    // Where it ends, not only that it moved: the slide 120 pt along, the fill and the level at 80% of their tracks, the glass row in place.
    const end = { slide: 120, fill: -0.2 * first.fill.at(-1).width, level: -0.2 * first.level.at(-1).width, "appear-glass": 0 }[name];
    if (end !== undefined) check(`${name}: ${how}: ends in its place`, !!last && Math.abs(last.shift - end) < 0.6, `${last?.shift}, not ${end}`);
    if (last && ["opacity", "scale"].includes(key) && !PASSING.includes(name)) check(`${name}: ${how}: ends whole`, Math.abs(last[key] - 1) < 0.02, last[key]);
  }
  // C3.4: the veil starts over the whole of the new body, and nothing of it stays.
  check(`swap: ${how}: ${reduced ? "no veil" : "a veil from whole to gone"}`, (reduced ? !first.swap : Math.max(...first.swap.map((f) => f.opacity)) > 0.9 && first.swap.at(-1).opacity < 0.3) && (await page.locator('[data-testid="motion-swap"]').count()) === 0, distinct(first.swap, "opacity").slice(0, 6));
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
  // C3.5: a row whose line stays is out for 400 ms and then comes back (components/flow/swipeTurn.ts, RETURN_MS).
  await page.waitForTimeout(1200);
  const back = Math.round((await row.boundingBox()).x - rest0.x);
  check(`swipe: ${how}: follows the finger, acts once and is back in place`, places.at(-1) < -100 && new Set(places).size > 4 && back === 0 && (await page.getByText("Swipe left: 1").count()) === 1, `${places} then ${back}, ${await row.textContent()}`);
  // Press and Hold: a finger that stays down.
  const down = async (locator, ms) => {
    await locator.scrollIntoViewIfNeeded();
    const b = await locator.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    const frames = page.evaluate(record, { ms, touched: true });
    await reads(page);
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
  const whole = await page.evaluate(() => ["appear", "receipt", "tick", "advance"].map((n) => [...document.querySelectorAll(`[data-testid="motion-${n}"]`)].map((e) => getComputedStyle(e).opacity).join()));
  check(`${how}: three taps in a row end in the last state`, whole.every((o) => o === "1") && (await page.getByText(/^Advance: question/).count()) === 1 && (await page.getByText(/^Swap: the/).count()) === 1 && (await page.locator('[data-testid="motion-swap"]').count()) === 0, JSON.stringify(whole));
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
    const rest = await page.evaluate(watch, { ms: 600, touched: false });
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
}

/**
 * T-C3.7: the messages of "Not my case". A message comes and goes by its own motion (S-889, 2), its words are given 16 pt on both
 * sides (S-889, 3), and on the OR tab a new one takes the place of the last in one frame, as a tick's does: no frame is without one (S-888, 23).
 */
async function messages(browser, reduced) {
  const how = reduced ? "Reduce Motion" : "motion on";
  await served(1, async (base) => {
    const page = await seededPage(browser, base, "/catalogue", { width: 375, reduced });
    await storage.evaluate(page, (s) => {
      const all = s.read("pages");
      const lap = all.find((c) => c.draft.procedure === "Lap chole");
      const now = new Date();
      const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
      const more = ["Synthetic hernia repair", "Synthetic tonsillectomy", "Synthetic knee scope", "Synthetic hip pinning"].map((procedure, i) => ({ ...structuredClone(lap), id: `case-c37-${i}`, asks: [], createdAt: `${lap.createdAt.slice(0, 20)}00${i}Z`, draft: { ...lap.draft, procedure, date, caseId: `G-2222${i + 2}` } }));
      s.write("pages", [...all, ...more]);
    });
    const SAID = "cases? taken off";
    const mark = () => page.getByRole("button", { name: /^Not my case: / }).filter({ visible: true }).first();
    /** Its words at each frame of what `act` does: how clear each is. */
    const read = async (act, ms = 700, words = SAID) => {
      const got = page.evaluate(watchClear, { ms, words, inside: "body" });
      await reads(page);
      await act();
      return got;
    };
    const clear = (frames) => frames.map((f) => Math.max(0, ...Object.values(f).flat().map(([o]) => o)));
    const looks = (frames) => [...new Set(clear(frames))].slice(0, 6).join(", ");
    // The room the words are given, not where this message's happen to end: a full line of another ends there.
    const room = await page.evaluate(() => ["Sample saved.", "Sample item moved.", "Another sample removed."].map((words) => {
      const line = [...document.querySelectorAll("#root *")].find((e) => !e.childElementCount && e.textContent === words);
      let box = line;
      while (box && getComputedStyle(box).boxShadow === "none") box = box.parentElement;
      const [b, l] = [box.getBoundingClientRect(), line.getBoundingClientRect()];
      const act = [...box.querySelectorAll('[role="button"]')].map((e) => e.getBoundingClientRect()).filter((e) => e.top < l.bottom && e.bottom > l.top);
      return { words, left: l.left - b.left, right: (act.length ? Math.min(...act.map((e) => e.left)) + 12 : b.right) - l.right };
    }));
    check(`/catalogue: ${how}: a message's words have 16 pt on both sides, to its edge or to the words of its first button`, room.every((r) => Math.abs(r.left - 16) < 0.6 && r.right >= 15.5), JSON.stringify(room));
    for (const route of ["/today", "/or"]) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await waitForScreen(page, route);
      await page.waitForTimeout(700);
      const first = clear(await read(async () => mark().click())), way = first.filter((o) => o > 0.02 && o < 0.98).length;
      check(`${route}: ${how}: the message of the first case is ${route === "/or" || reduced ? "there at once" : "seen coming"}`, first[0] === 0 && first.at(-1) === 1 && (route === "/or" || reduced ? way === 0 : way > 2), [...new Set(first)].slice(0, 6).join(", "));
      if (route === "/or") {
        const next = await read(async () => mark().click());
        const o = clear(next), said = next.map((f) => Object.keys(f).join(" + "));
        check(`/or: ${how}: a second case's message takes the first one's place in one frame`, Math.min(...o) === 1 && new Set(said).size === 2 && /^1 case /.test(said[0]) && /^2 cases /.test(said.at(-1)), `${looks(next)}: ${[...new Set(said)].join(" | ")}`);
        await page.waitForTimeout(500);
      } else {
        const gone = await read(async () => page.getByRole("button", { name: /^Undo/ }).filter({ visible: true }).first().click()), o = clear(gone);
        const out = o.filter((v) => v > 0.02 && v < 0.98).length;
        check(`${route}: ${how}: undone, the message ${reduced ? "goes at once" : "leaves by its own exit"}`, o[0] === 1 && o.at(-1) === 0 && (reduced ? out === 0 : out > 2 && out < 16), `${out} frames on its way: ${looks(gone)}`);
      }
    }
    // The tab with no case to show has its own line for a mark the phone refused.
    await storage.evaluate(page, (s) => {
      const lap = s.read("pages").find((c) => c.draft.procedure === "Lap chole");
      const then = new Date();
      then.setDate(then.getDate() - 2);
      const date = [then.getFullYear(), then.getMonth() + 1, then.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
      s.write("pages", [{ ...lap, id: "case-c37-earlier", asks: [], notMine: undefined, draft: { ...lap.draft, procedure: "Synthetic cesarean", date } }]);
    });
    await page.goto(base + "/or", { waitUntil: "networkidle" });
    await waitForScreen(page, "/or");
    await page.waitForTimeout(700);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("no space"); }; });
    const refused = clear(await read(async () => mark().click(), 700, "did not save|Not saved")), part = refused.filter((o) => o > 0.02 && o < 0.98).length;
    check(`/or with no case: ${how}: a mark the phone refused is said at once`, refused[0] === 0 && refused.at(-1) === 1 && part === 0, [...new Set(refused)].slice(0, 6).join(", "));
    await page.context().close();
  });
}

const both = (part) => async (browser) => { for (const reduced of [false, true]) await part(browser, reduced); };
/** --only motions,taps: these alone. The gate runs all. */
const PARTS = {
  motions: both(motionsAndCrisis),
  lines: both(async (browser, reduced) => { for (const route of ["/case/case-demo-lap-chole", "/or"]) await caseLines(browser, reduced, route); }),
  slide: both(slideAndAdvance),
  taps: both(tapsInSheet),
  messages: both(messages),
  pops: async (browser) => { for (const scale of [1, 1.353, 1.7]) await checkPops(browser, scale); },
  built: builtWhole,
  turns: logSheetTurns,
  room: roomRow,
};
async function main() {
  const i = args.indexOf("--only"), only = i < 0 ? Object.keys(PARTS) : args[i + 1].split(",");
  if (only.some((name) => !PARTS[name])) throw new Error(`--only takes ${Object.keys(PARTS).join(", ")}`);
  const browser = await chromium.launch();
  try {
    for (const name of only) await PARTS[name](browser);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `motion-check: ${failed} FAILED` : "motion-check: all pass");
  process.exit(failed ? 1 : 0);
}
server.listen(port, () => main().catch((e) => (console.error(e), process.exit(1))));
