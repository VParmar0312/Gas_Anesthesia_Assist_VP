#!/usr/bin/env node
// C3.1 (T-C3.1, craft program §3.4): every named motion on /catalogue, "Named motions", in a web export of either engine.
//   Motion on: each is seen at least once strictly between its start and its end, and comes to its end state.
//   Reduce Motion: no frame is ever between them, and the end state is there.
//   Crisis: the list opened by the Crisis chip, a protocol opened from it, and a list row, a check, a button and a fold each
//     held down change at once; so do the v1.0.0 list and a protocol with a step ticked (the v1 card's own press aside, D-12):
//     every piece of the page is read at every frame, and none is ever seen between its two looks. (Neither engine uses the browser's
//     own animations, so asking the browser for those sees nothing.) One moving press in the catalogue shows the reading can tell.
// Every frame is read inside the page (opacity, transform, size, place and colours). The gate runs it inside its "flow" step.
// Usage: node scripts/motion-check.js expo/dist [--port 0]     (exits 1 when a check fails)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));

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
const distinct = (frames, key) => [...new Set((frames ?? []).map((f) => (typeof f[key] === "number" ? Math.round(f[key] * 1000) / 1000 : f[key])))];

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
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `motion-check: ${failed} FAILED` : "motion-check: all pass");
  process.exit(failed ? 1 : 0);
}
server.listen(port, () => main().catch((e) => (console.error(e), process.exit(1))));
