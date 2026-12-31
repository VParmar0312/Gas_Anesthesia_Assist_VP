#!/usr/bin/env node
/**
 * Bug bash round 1 (S-272 to S-280, S-313 to S-320): crisis, double taps, large text and spoken names on the web export.
 *
 *   node scripts/bug-bash-taps-check.js expo/dist [--port 0] [--only S-314,S-319] [--shot <dir>] [--still | --motion]
 *
 * One line per report: "OK  S-314 ..." or "FAIL S-314 ...", with what was read. Every check starts from the synthetic
 * demo scene in a fresh browser context. Large text is emulated: the bundle's fontScale is served as 3.571 (AX5), so the
 * app takes its own large-text layouts, and the text itself is scaled in the page (caps read from data-fscap).
 * --shot saves the changed states at 375x667 and 440x956, light and dark, default and AX5.
 * They run with Reduce Motion; those with a double tap then again with motion on and the taps 40 and 80 ms apart, less than the
 * 120 ms in which a thing leaves (S-888, 41). --still, --motion: one of the two alone.
 * Exit 0: every check passed. Exit 1: one failed. Exit 2: bad arguments.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const waitForScreen = require("./wait-for-screen");
const { sceneSeed } = require("./synthetic-lists");
const storage = require("./case-storage");
const { twoTaps, Missed, again } = require("./two-taps");
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : ""; };
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/bug-bash-taps-check.js expo/dist [--port <n>] [--only S-314,...] [--shot <dir>]");
  process.exit(2);
}
const only = opt("only") ? opt("only").split(",") : null;
const shotDir = opt("shot");
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
const AX5 = 3.571;
const SE = { width: 375, height: 667 }, MAX = { width: 440, height: 956 };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".ttf": "font/ttf" };

/** In the page: scales every text by `scale` up to its cap, and again whenever the page changes. */
function scaler(scale) {
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  let obs, waiting = false;
  const run = () => {
    if (obs) obs.disconnect();
    for (const e of document.querySelectorAll("[data-xs]")) { e.style.fontSize = e._f; e.style.lineHeight = e._l; e.removeAttribute("data-xs"); }
    const plan = [];
    for (const e of document.querySelectorAll("body *")) {
      if (["STYLE", "SCRIPT", "NOSCRIPT"].includes(e.tagName) || (!own(e) && !["INPUT", "TEXTAREA"].includes(e.tagName))) continue;
      const s = getComputedStyle(e), capped = e.closest("[data-fscap]");
      const f = e.closest('[role="heading"][aria-level="1"]') ? 1 : Math.min(scale, capped ? Number(capped.getAttribute("data-fscap")) : Infinity);
      plan.push([e, parseFloat(s.fontSize) * f, s.lineHeight === "normal" ? null : parseFloat(s.lineHeight) * f]);
    }
    for (const [e, size, line] of plan) {
      e._f = e.style.fontSize; e._l = e.style.lineHeight; e.setAttribute("data-xs", "");
      e.style.fontSize = `${size}px`; if (line !== null) e.style.lineHeight = `${line}px`;
    }
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    waiting = false;
  };
  const start = () => { obs = new MutationObserver((ms) => {
    // An alert is scaled at once: a phone lays it out at its full size before the page scrolls to it.
    if (ms.some((m) => [...m.addedNodes].some((n) => n.querySelector?.("[role=alert]")))) run();
    else if (!waiting) { waiting = true; setTimeout(run, 30); }
  }); run(); };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
}

let large = false; // the server serves the AX5 bundle while a large-text page is open
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  if (large && f.endsWith(".js")) return r.end(fs.readFileSync(f, "utf8").replace(/fontScale:1,/g, `fontScale:${AX5},`));
  fs.createReadStream(f).pipe(r);
});

let browser, base;
/** S-888 (41): motion on, for the checks named here, whose two taps then come at these gaps. */
let motion = false;
// Not S-319: 40 and 80 ms after the first tap the list is not there yet, so that one passes with every guard switched off.
const TWICE = ["S-315", "S-313"], SHORT = [40, 80];
const gaps = (list) => (motion ? SHORT : list);
/** Runs `fn` on a fresh context holding the demo scene. */
async function open({ size = SE, ax = false, scheme = "light", prefs = {} }, fn) {
  large = ax;
  const ctx = await browser.newContext({ viewport: size, reducedMotion: motion ? "no-preference" : "reduce", colorScheme: scheme, hasTouch: true });
  await ctx.route((u) => u.hostname !== "localhost", (r) => r.abort());
  const seed = Object.fromEntries(Object.entries(sceneSeed("demo")).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  const key = "gas:preferences:v1", p = JSON.parse(seed[key]);
  p.data = { ...p.data, theme: "system", ...prefs };
  seed[key] = JSON.stringify(p);
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem("seeded", "1"); } }, seed);
  if (ax) await ctx.addInitScript(scaler, AX5);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const u = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    go: async (route) => { await page.goto(base + route, { waitUntil: "networkidle" }); await waitForScreen(page, route); await page.waitForTimeout(900); },
    path: () => new URL(page.url()).pathname,
    el: (name, role = "button") => page.getByRole(role, { name }).filter({ visible: true }).first(),
    /** Two taps at one point, by `tap`; with motion on, a finger's, as near as asked. */
    twice: async ({ x, y }, gap, tap) => {
      if (!motion) { await tap(x, y); await page.waitForTimeout(gap); await tap(x, y); return page.waitForTimeout(900); }
      if ((await twoTaps(page, { x, y }, { x, y }, gap)) === null) throw new Missed(gap);
    },
    text: (t) => page.getByText(t).filter({ visible: true }).first(),
    store: (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null")?.data, k),
    lap: async () => (await storage.read(page, "pages")).find((c) => c.draft.procedure === "Lap chole"),
    center: async (l) => { await l.evaluate((e) => e.scrollIntoView({ block: "center" })); await page.waitForTimeout(300); const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: b }; },
    swipeLeft: async (l) => {
      const { box } = await u.center(l), cdp = await ctx.newCDPSession(page), y = box.y + box.height / 2, x = box.x + box.width - 20;
      const send = (type, px) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: px === null ? [] : [{ x: px, y }] });
      await send("touchStart", x);
      for (let i = 1; i <= 10; i++) { await send("touchMove", x - 17 * i); await page.waitForTimeout(16); }
      await send("touchEnd", null); await page.waitForTimeout(900);
    },
    /** The box of the first visible element whose own text matches, and whether its text is cut. */
    drawn: (source) => page.evaluate((source) => {
      const re = new RegExp(source);
      const e = [...document.querySelectorAll("body *")].find((e) => e.checkVisibility() && re.test([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("")));
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, cut: e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2 };
    }, source),
    shot: async (n) => { if (shotDir) await page.screenshot({ path: path.join(shotDir, `${n}.png`) }); },
  };
  try { return await fn(u); } finally { await ctx.close(); }
}
const overlap = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

/** Opens the operating room fire page on a synthetic event left open two hours ago, its first three steps ticked. */
async function oldFire(u) {
  await u.go("/today");
  await u.page.evaluate(() => localStorage.setItem("gas:crisis:v1", JSON.stringify({ version: 1, data: [{ protocol: "or-fire", startedAt: Date.now() - 2 * 36e5, checked: [] }] })));
  await u.go("/appstore/crisis/or-fire");
  for (let i = 0; i < 3; i++) { await u.page.getByRole("checkbox").filter({ visible: true }).nth(i).evaluate((e) => e.click()); await u.wait(200); }
  await u.go("/appstore/crisis/or-fire");
}

/** The crisis protocols with only their v1.0.0 screen (content/crisisList.ts). */
const V1_ONLY = ["high-spinal", "pulmonary-embolism", "or-fire", "bronchospasm-severe", "difficult-extubation", "venous-air-embolism"];

const checks = {
  "S-314": ["Back from the header Crisis returns to the page it was opened from, as it was", () => open({}, async (u) => {
    const said = []; let ok = true;
    const flows = {
      calculators: async () => { await u.go("/or"); await u.el(/^Calculators/).click(); },
      "tool with an answer": async () => { await u.go("/library"); await u.page.getByRole("textbox").first().fill("adult tracheal tube"); await u.wait(700); await u.el(/Adult tracheal tube size/).click(); },
      case: async () => { await u.go("/plan"); await u.el(/Lap chole/).click(); },
      drug: async () => { await u.go("/library"); await u.page.getByRole("textbox").first().fill("rocuronium"); await u.wait(700); await u.el(/Rocuronium/).click(); },
    };
    for (const [name, start] of Object.entries(flows)) {
      await start(); await u.wait(900);
      const from = u.path(), choice = u.el("Patient: Female"), answered = name.startsWith("tool");
      if (answered) { await choice.click(); await u.wait(200); }
      await u.el("Crisis").click(); await u.wait(900);
      const list = u.path();
      await u.el(/^Perioperative anaphylaxis/).click(); await u.wait(900);
      await u.el(/^Back$/).click(); await u.wait(900);
      const again = u.path();
      if (await u.el(/^Back$/).count()) await u.el(/^Back$/).click();
      await u.wait(900);
      const kept = !answered || (u.path() === from && (await choice.getAttribute("aria-pressed")) === "true");
      const good = from !== "/library" && list === "/or/crisis" && again === "/or/crisis" && u.path() === from && kept;
      ok &&= good; said.push(`${name}: back on ${u.path() === from ? "its page" : u.path()}${answered ? `, answer ${kept ? "kept" : "lost"}` : ""}`);
    }
    // Once another tab was opened in the copy, Back leaves the copy, and what was typed in that tab, alone.
    // The one in front: the screens under this one, and the other tabs, stay in the page.
    const front = async (name, role = "button") => {
      for (const l of await u.page.getByRole(role, { name }).filter({ visible: true }).all()) {
        await l.scrollIntoViewIfNeeded().catch(() => {});
        if (await l.evaluate((e) => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })) return l;
      }
      throw Error(`no ${role} ${name} in front on ${u.path()}`);
    };
    const press = async (name, role) => { await (await front(name, role)).click(); await u.wait(900); }, tab = (name) => press(name, "tab");
    await u.go("/or"); await press(/^Calculators/); await press("Crisis"); await tab(/^Log/);
    await press(/^More/); await press(/^Log a case \(detailed form\)/);
    const form = u.path(), field = () => front(/^Procedure category/, "textbox");
    await (await field()).fill("synthetic lap chole"); await press("Crisis"); await press(/^Back$/);
    const after = u.path(); await tab(/^Log/);
    const typed = await field().then((l) => l.inputValue(), () => "nothing");
    ok &&= form === "/log/new-case" && after !== "/appstore/calculators" && u.path() === form && typed === "synthetic lap chole";
    said.push(`a form typed in the copy's Log tab: Back to ${after}, then Log on ${u.path()} with "${typed}"`);
    await u.go("/or"); await press(/^Calculators/); await press("Crisis"); await tab(/^Plan/); await press("Crisis"); await press(/^Back$/);
    ok &&= u.path() !== "/appstore/calculators"; said.push(`Crisis from the copy's Plan: Back to ${u.path()}`);
    // From a tab root and from All tools nothing changes: Crisis opens in the same tabs, one Back leaves it.
    await u.go("/or"); await u.el(/^All tools/).click(); await u.wait(700); await u.el("Crisis").click(); await u.wait(800); await u.el(/^Back$/).click(); await u.wait(800);
    ok &&= u.path() === "/or/tools"; said.push(`All tools: ${u.path()}`);
    return [ok, said.join("; ")];
  })],
  "S-319": ["a double tap on the header Crisis opens the list once", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const [via, home] of [[/^All tools/, "/or/tools"], [/^Calculators/, "/appstore/calculators"]])
      for (const gap of [0, 150]) {
        await u.go("/or"); await u.el(via).click(); await u.wait(900);
        const b = await u.el("Crisis").boundingBox();
        await u.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await u.wait(gap); await u.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        await u.wait(900);
        const opened = u.path();
        await u.el(/^Back$/).click(); await u.wait(900);
        ok &&= opened === "/or/crisis" && u.path() === home; said.push(`${home} ${gap} ms: one Back leads to ${u.path()}`);
      }
    return [ok, said.join("; ")];
  })],
  "S-315": ["a double tap on a line in the room ticks that line only; Prep can untick it", () => open({ prefs: { glove: "on" } }, async (u) => {
    const said = []; let ok = true;
    const done = async () => (await u.lap()).checklist.filter((i) => i.done).map((i) => i.text);
    // 700 ms apart is two taps, not a bounce: the next line ticks as before.
    for (const gap of gaps([700, 60, 120, 250, 400])) {
      await u.go("/or");
      const before = await done(), line = u.page.getByRole("checkbox").filter({ visible: true }).first();
      const { x, y } = await u.center(line), name = await line.getAttribute("aria-label");
      await u.twice({ x, y }, gap, (x, y) => u.page.mouse.click(x, y));
      const now = (await done()).filter((t) => !before.includes(t));
      ok &&= now.length === (gap === 700 ? 2 : 1) && now.some((t) => name.includes(t)); said.push(`${gap} ms: ${now.length} ticked`);
    }
    await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900);
    const ticked = u.page.locator('[role=checkbox][aria-checked="true"]').filter({ visible: true }).first(), m = (await done()).length;
    if (!(await ticked.count())) await u.el(/^Before the case/).click();
    await ticked.click(); await u.wait(500);
    ok &&= (await done()).length === m - 1; said.push(`unticked in Prep: ${m - (await done()).length}`);
    return [ok, said.join("; ")];
  })],
  "S-313": ["a double tap on 'Case done · log it' changes nothing in the sheet", async () => {
    const said = []; let ok = true;
    for (const [glove, size] of [["on", { width: 390, height: 844 }], ["off", { width: 390, height: 844 }], ["on", SE]])
      for (const gap of gaps([150, 300, 400])) await open({ prefs: { glove }, size }, async (u) => {
        await u.go("/or");
        const before = JSON.stringify((await u.lap()).draft), b = await u.el("Case done · log it").boundingBox();
        await u.twice({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, gap, (x, y) => u.page.touchscreen.tap(x, y));
        const c = await u.lap(), sheet = await u.page.getByText("Ready to log").filter({ visible: true }).count();
        const same = JSON.stringify(c.draft) === before && !c.loggedAt && sheet === 1;
        ok &&= same; if (!same) said.push(`glove ${glove}, ${size.width}, ${gap} ms: emergency ${c.draft.emergency}, sheet ${sheet}`);
        // Afterwards the switch works.
        if (gap === gaps([150, 300, 400]).at(-1) && same) { await u.el("Emergency", "switch").click(); await u.wait(500); const on = (await u.lap()).draft.emergency !== c.draft.emergency; ok &&= on; if (!on) said.push("the switch did not work after the wait"); }
      });
    return [ok, said.join("; ") || `${motion ? 6 : 9} of ${motion ? 6 : 9} double taps left the case as it was`];
  }],
  "S-316": ["the dantrolene helper's refusal shows beside Calculate, on screen above the tab bar", async () => {
    const said = []; let ok = true;
    for (const [ax, event] of [[false, false], [false, true], [true, false]]) await open({ ax }, async (u) => {
      const tick = () => u.el(/action acknowledged/i, "checkbox");
      await u.go("/or/crisis/mh");
      if (event) { await tick().click(); await u.wait(400); }
      const calc = u.el(/^Calculate 2.5/), floor = () => u.page.evaluate(() => {
        // The foot of the page's scroll view: the top of the timer footer or, without one, of the tab bar.
        let e = [...document.querySelectorAll("[role=button]")].find((x) => x.checkVisibility() && /^Calculate 2.5/.test(x.textContent));
        while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY)) e = e.parentElement;
        return Math.min(e.getBoundingClientRect().bottom, ...[...document.querySelectorAll("[role=tablist]")].filter((x) => x.checkVisibility()).map((x) => x.getBoundingClientRect().top));
      });
      // Twice, for the same reason: each time from the button's last 10 px at the foot of the screen.
      for (const again of [false, true]) {
        await calc.evaluate((e) => e.scrollIntoView({ block: "start" })); await u.wait(200);
        const foot = await floor(), at = await calc.boundingBox();
        await calc.evaluate((e, by) => { let p = e; while (!/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement; p.scrollTop -= by; }, foot - 10 - at.y);
        await u.wait(200);
        const b = await calc.boundingBox();
        await u.page.mouse.click(b.x + b.width / 2, foot - 5); await u.wait(400);
        const a = await u.page.getByRole("alert").filter({ hasText: "Confirm weight and formulation first" }).filter({ visible: true }).first().boundingBox({ timeout: 2000 }).catch(() => null), c = await calc.boundingBox();
        const good = Math.abs(b.y - (foot - 10)) < 2 && !!a && a.y >= c.y + c.height && a.y - c.y - c.height <= 40 && a.y + a.height <= foot && a.y > 60;
        ok &&= good; said.push(`${ax ? "AX5" : "default"}${event ? " with the timer" : ""}${again ? ", second refusal" : ""}: ${a ? `${Math.round(foot - a.y - a.height)} px above the foot` : "no reason shown"}`);
      }
      // Scrolled away from and left alone: the reason does not pull the page back.
      if (!event && !ax) {
        await u.wait(400); await tick().evaluate((e) => e.scrollIntoView({ block: "center" })); await u.wait(200);
        const y = (await tick().boundingBox()).y;
        await tick().click(); await u.wait(500);
        const moved = Math.round((await tick().boundingBox()).y - y);
        ok &&= Math.abs(moved) < 60; said.push(`a later tick does not scroll the page back (its step moves ${moved} px)`);
      }
    });
    return [ok, said.join("; ")];
  }],
  "S-317": ["'Deleted' and Undo show where the line was, and every deletion can be undone", () => open({ size: { width: 390, height: 844 } }, async (u) => {
    const count = async () => (await u.lap()).checklist.length, texts = async () => (await u.lap()).checklist.map((i) => i.text).join("|");
    const said = []; let ok = true;
    const undo = u.el("Undo delete");
    await u.go("/or"); await u.el(/^After the case/).click(); await u.wait(500);
    const first = await texts(), n = await count();
    const line = u.page.getByRole("checkbox", { name: /shoulder-tip/ }).filter({ visible: true }).first(), { y } = await u.center(line);
    await u.swipeLeft(line);
    const at = (await undo.boundingBox())?.y; ok &&= (await count()) === n - 1 && at > 0 && at < 844 && Math.abs(at - y) < 200;
    said.push(`one line: Undo ${Math.round(at - y)} px from where it was`);
    const note = await u.text(/^Deleted “/).textContent(), whole = first.split("|").some((t) => note === `Deleted “${t}”.` || (note.endsWith("…”") && t.startsWith(note.slice(9, -2)) && /\w|\)/.test(note.at(-3))));
    ok &&= whole; said.push(`${note} ${whole ? "reads whole" : "is cut badly"}`);
    await undo.click(); await u.wait(600); ok &&= (await texts()) === first;
    await u.go("/or");
    for (let i = 0; i < 2; i++) { const l = u.page.getByRole("checkbox").filter({ visible: true }).first(); const c = await u.center(l); await u.swipeLeft(l); const z = (await undo.boundingBox())?.y; ok &&= z > 0 && z < 844 && Math.abs(z - c.y) < 250; }
    const two = await count(); await undo.click(); await u.wait(600);
    const one = await count(), left = await undo.count();
    if (left) { await undo.click(); await u.wait(600); }
    ok &&= two === n - 2 && one === n - 1 && left === 1 && (await texts()) === first;
    said.push(`two lines: ${n} > ${two} > ${one} > ${await count()}, order ${(await texts()) === first ? "kept" : "changed"}`);
    return [ok, said.join("; ")];
  })],
  "S-318": ["ticks on a crisis page with only its v1.0.0 screen survive Back, with End to clear them; a tick moves no step", async () => {
    const said = []; let ok = true;
    const steps = (u) => u.page.getByRole("checkbox").filter({ visible: true });
    const ticked = (u) => steps(u).evaluateAll((els) => els.flatMap((e, i) => (e.getAttribute("aria-checked") === "true" ? [i + 1] : [])).join(","));
    const tops = (u) => steps(u).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    /** Where the event's start is drawn: above the first step, under the last one, or nowhere. */
    const started = async (u) => { const l = u.text(/^(Started|Earlier event, started) /); if (!(await l.count())) return "nowhere"; return (await l.boundingBox()).y < (await steps(u).first().boundingBox()).y ? "above" : "under"; };
    await open({}, async (u) => {
      await u.go("/or/crisis"); await u.el(/^High \/ Total Spinal/).click(); await u.wait(900);
      for (let i = 0; i < 3; i++) await steps(u).nth(i).click();
      await u.wait(400);
      const now = await ticked(u), first = await started(u); await u.page.goBack(); await u.wait(700);
      await u.el(/^High \/ Total Spinal/).click(); await u.wait(900);
      const kept = await ticked(u), then = await started(u);
      await u.go("/or"); const row = u.el(/High \/ Total Spinal/), active = await u.page.getByText("Active events").filter({ visible: true }).count();
      said.push(`ticked ${now}, after Back ${kept || "none"}, Started ${first} then ${then}, Active events ${active}`);
      if (!(await row.count())) return void (ok = false);
      await row.click(); await u.wait(900);
      await u.el("End this event").click(); await u.el("Confirm end event").click(); await u.wait(600);
      const after = await ticked(u), saved = (await u.store("gas:crisis:v1")).length;
      ok &&= now === "1,2,3" && kept === now && first === "under" && then === "above" && active === 1 && after === "" && saved === 0;
      said.push(`after End ${after || "none"}`);
    });
    // An event left open two hours ago (one of 6 h or more is s6-crisis-age-check.js's, S-237): said, with one tap to start a new one, on the first screen; no step is shown as done
    // after it. A double tap on it, and Undo, move no step and tick none.
    for (const ax of [false, true]) await open({ ax }, async (u) => {
      await oldFire(u);
      const note = u.text(/^Earlier event, started /), fresh = u.el("Start a new event"), foot = async (l) => { const b = await l.boundingBox({ timeout: 2000 }).catch(() => null); return b ? Math.round(b.y + b.height) : Infinity; };
      const at = [await foot(note), await foot(fresh)], old = await ticked(u);
      if (at[1] === Infinity) { ok = false; return void said.push(`${ax ? "AX5" : "default"}: an old event with ${old} ticked has no way to start a new one above`); }
      await fresh.evaluate((e) => e.scrollIntoView({ block: "center" })); await u.wait(200);
      const before = await tops(u), b = await fresh.boundingBox(), y = b.y + b.height - 3;
      await u.page.touchscreen.tap(b.x + 60, y); await u.wait(150); await u.page.touchscreen.tap(b.x + 60, y); await u.wait(700);
      const cleared = await ticked(u), saved = (await u.store("gas:crisis:v1")).length, still = (await tops(u)).every((v, i) => v === before[i]);
      await u.el("Undo new event").click(); await u.wait(700); const undone = await ticked(u);
      await fresh.click(); await u.wait(600); await steps(u).nth(4).evaluate((e) => e.click()); await u.wait(300);
      const [event] = await u.store("gas:crisis:v1"), now = await ticked(u);
      const good = old === "1,2,3" && (ax || at.every((v) => v <= SE.height)) && cleared === "" && saved === 0 && still && undone === old && now === "5" && Date.now() - event.startedAt < 60e3;
      ok &&= good; said.push(`${ax ? "AX5" : "default"}, a two-hour-old event: said by y=${at[0]}, new event by y=${at[1]}; after a double tap ${cleared || "none"} ticked, steps ${still ? "still" : "moved"}; Undo ${undone}; then ${now} in a new event`);
    });
    // Once the new event has a tick, no single tap above the steps clears it, on the first round or after an Undo, and the
    // box names the event it closed, never the one whose ticks are shown. The start of a two-hour-old event has another time.
    for (const ax of [false, true]) await open({ ax }, async (u) => {
      await oldFire(u);
      const size = ax ? "AX5" : "default", fresh = u.el("Start a new event"), undo = u.el("Undo new event");
      const box = () => u.page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => !e.children.length && e.checkVisibility()).map((e) => e.textContent).find((t) => /^(Earlier event, started|Closed the event started)/.test(t)) || "no box");
      const offers = async () => ((await fresh.count()) ? "start" : "") + ((await undo.count()) ? "undo" : "") || "nothing";
      const saved = async () => (await u.store("gas:crisis:v1")).filter((s) => s.protocol === "or-fire");
      const tick = async (n) => { await steps(u).nth(n - 1).evaluate((e) => e.click()); await u.wait(500); };
      const oldBox = await box(), oldStart = (await saved())[0].startedAt, closedBox = oldBox.replace("Earlier event, started", "Closed the event started");
      if (!(await fresh.count())) { ok = false; return void said.push(`${size}: no 'Start a new event' above the steps`); }
      const seen = [], want = [];
      const see = async (step, expected) => { seen.push(`${step}: ${await offers()}, ${(await box()) === oldBox ? "earlier" : (await box()) === closedBox ? "closed old" : await box()}, ticks ${(await ticked(u)) || "none"}, saved ${(await saved()).map((s) => (s.startedAt === oldStart ? "old" : "new")).join() || "none"}`); want.push(`${step}: ${expected}`); };
      await see("opened", "start, earlier, ticks 1,2,3, saved old");
      await fresh.click(); await u.wait(600); await see("new", "undo, closed old, ticks none, saved none");
      await undo.click(); await u.wait(600); await see("undone", "start, earlier, ticks 1,2,3, saved old");
      await fresh.click(); await u.wait(600);
      const before = await tops(u), spot = await undo.boundingBox();
      await tick(4); await tick(5); const still = (await tops(u)).every((v, i) => v === before[i]);
      await see("ticked", "nothing, closed old, ticks 4,5, saved new");
      await u.page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2); await u.wait(600);
      await see("tap where the button was", "nothing, closed old, ticks 4,5, saved new");
      // Under the steps it still asks first.
      const reset = u.el("Reset / start a different event"); let asks = 0;
      if (await reset.count()) { await reset.click(); await u.wait(300); asks = await u.el("Confirm new event").count(); await u.el("Keep event").click(); await u.wait(300); }
      await see("asked and kept", "nothing, closed old, ticks 4,5, saved new");
      const wrong = seen.filter((v, i) => v !== want[i]), good = !wrong.length && still && asks === 1 && oldBox !== "no box";
      ok &&= good; said.push(`${size}, old > new > Undo > new > ticks: ${good ? "no one-tap clear of the new event, right label, steps still" : `${still ? "" : "steps moved; "}${wrong.join(" | ")}`}`);
    });
    // Every step of every such page, at both text sizes: ticking it moves no step above or below it.
    let moved = 0, most = 0, pages = 0;
    for (const ax of [false, true]) await open({ ax }, async (u) => {
      for (const id of V1_ONLY) {
        await u.go(`/appstore/crisis/${id}`); pages++;
        for (let i = 0; i < (await steps(u).count()); i++) {
          const before = await tops(u);
          await steps(u).nth(i).evaluate((e) => e.click()); await u.wait(ax ? 160 : 90);
          const by = (await tops(u)).map((y, k) => Math.abs(y - before[k])), max = Math.max(...by);
          if (max > 0) moved++; most = Math.max(most, max);
        }
      }
    });
    ok &&= moved === 0; said.push(`${pages} pages: ${moved} ticks moved a step, by up to ${most} px`);
    // A double tap at an edge of a step stays on that step: ticked and taken back, so no event is left either.
    for (const [n, edge] of [[2, "top"], [1, "bottom"]]) for (const gap of [40, 150, 350]) await open({}, async (u) => {
      await u.go("/appstore/crisis/high-spinal");
      const b = await steps(u).nth(n - 1).boundingBox(), y = edge === "top" ? b.y + 3 : b.y + b.height - 3;
      await u.page.touchscreen.tap(b.x + 60, y); await u.wait(gap); await u.page.touchscreen.tap(b.x + 60, y); await u.wait(500);
      const left = await ticked(u); if (left) { ok = false; said.push(`double tap at the ${edge} of step ${n}, ${gap} ms: ${left} ticked`); }
    });
    // A tick the phone could not save says so under its own step, and moves nothing above it.
    await open({}, async (u) => {
      await u.go("/appstore/crisis/high-spinal");
      await u.page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).startsWith("gas:crisis")) throw Error("no space"); return set.call(this, k, v); }; });
      const before = await tops(u); await steps(u).nth(1).click(); await u.wait(500);
      const now = await tops(u), note = await u.page.getByRole("alert").filter({ visible: true }).first().boundingBox({ timeout: 2000 }).catch(() => null);
      const good = !!note && now[0] === before[0] && now[1] === before[1] && note.y > now[1] && note.y < now[2] && (await ticked(u)) === "";
      ok &&= good; said.push(`a tick that is not saved: ${good ? "said under its step" : "not said there"}`);
    });
    return [ok, said.join("; ")];
  }],
  "S-273": ["each step's checkbox is named by its step", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const id of ["mh", "anaphylaxis"]) {
      await u.go(`/or/crisis/${id}`);
      const names = await u.page.getByRole("checkbox", { name: /action acknowledged/i }).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
      ok &&= names.length > 1 && new Set(names).size === names.length && names.every((n, i) => n.startsWith(`${i + 1}. `));
      said.push(`${id}: ${new Set(names).size} names for ${names.length} steps`);
    }
    return [ok, said.join("; ")];
  })],
  "S-272": ["at AX5 every anesthesia answer reads in full, with 'Only this' close under it and far from the next", async () => {
    const said = []; let ok = true;
    for (const size of [SE, MAX]) await open({ size, ax: true }, async (u) => {
      await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900);
      await u.el(/^Case done/).click(); await u.wait(900); await u.el(/^Change Anesthesia/).click(); await u.wait(700);
      const r = await u.page.evaluate(() => [...document.querySelectorAll('[role=checkbox][aria-label^="Anesthesia type?"]')].filter((e) => e.checkVisibility()).map((e) => {
        const b = e.getBoundingClientRect(), o = e.parentElement.querySelector('[aria-label^="Only this"]').getBoundingClientRect();
        const cut = [...e.querySelectorAll("*")].some((x) => { const c = x.getBoundingClientRect(); return x.textContent.trim() && (c.right > b.right + 1 || x.scrollWidth > x.clientWidth + 2); });
        return { width: Math.round(b.width), under: o.top >= b.bottom - 1, cut, top: b.top, bottom: b.bottom, onlyTop: o.top, onlyBottom: o.bottom };
      }));
      const within = Math.max(...r.map((x) => x.onlyTop - x.bottom)), between = Math.min(...r.slice(1).map((x, i) => x.top - r[i].onlyBottom));
      ok &&= r.length > 3 && r.every((x) => x.under && !x.cut) && within <= 4.5 && between >= 20; said.push(`${size.width}: answers ${r[0]?.width} px wide, ${r.filter((x) => x.cut || !x.under).length} of ${r.length} cut or beside, ${Math.round(within)} px to its own 'Only this', ${Math.round(between)} px to the next answer`);
    });
    return [ok, said.join("; ")];
  }],
  "S-274": ["at AX5 the entry's labels keep whole words and the Emergency switch stays in the card", async () => {
    const said = []; let ok = true;
    for (const size of [SE, MAX]) await open({ size, ax: true }, async (u) => {
      await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900); await u.el(/^Case done/).click(); await u.wait(900);
      const r = await u.page.evaluate(() => {
        const text = (t) => [...document.querySelectorAll("[role=dialog] *")].find((e) => !e.children.length && e.textContent === t && e.checkVisibility());
        const lines = (e) => { const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map((x) => Math.round(x.top))).size; };
        const sw = document.querySelector("[role=dialog] [role=switch]"), box = sw.getBoundingClientRect();
        return { attending: lines(text("Attending")), anesthesia: lines(text("Anesthesia")), over: Math.round(Math.max(...[...sw.querySelectorAll("*")].map((e) => e.getBoundingClientRect().right)) - box.right) };
      });
      ok &&= r.attending === 1 && r.anesthesia === 1 && r.over <= 0; said.push(`${size.width}: Attending on ${r.attending} lines, Anesthesia on ${r.anesthesia}, switch ${r.over} px past its row`);
    });
    return [ok, said.join("; ")];
  }],
  "S-275": ["at AX5 'Watch for' and '4 to know' are not drawn over each other", async () => {
    const said = []; let ok = true;
    for (const size of [SE, MAX]) await open({ size, ax: true }, async (u) => {
      await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900);
      const r = await u.page.evaluate(() => {
        const rect = (t) => { const e = [...document.querySelectorAll("body *")].find((e) => !e.children.length && t.test(e.textContent) && e.checkVisibility()); const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
        return [rect(/^Watch for$/), rect(/^\d+ to know$/)];
      });
      ok &&= !overlap(...r); said.push(`${size.width}: ${overlap(...r) ? "over each other" : "apart"}`);
    });
    return [ok, said.join("; ")];
  }],
  "S-276": ["the answer on the case is announced as the chosen one", () => open({}, async (u) => {
    await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900); await u.el(/^Case done/).click(); await u.wait(900);
    const said = []; let ok = true;
    for (const [field, value] of [["ASA", /2$/], ["Attending", /Attending B$/]]) {
      await u.el(new RegExp(`^Change ${field}`)).click(); await u.wait(500);
      const on = await u.page.locator('[role=radio][aria-checked="true"]').filter({ visible: true }).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
      ok &&= on.length === 1 && value.test(on[0]); said.push(`${field}: ${on.join(", ") || "none checked"}`);
      // Longer than utils/tapGuard.ts BOUNCE_MS: the next row to change can lie where this button was, and a tap there sooner is a bounce.
      await u.el(/^Keep it as it is/).click(); await u.wait(600);
    }
    return [ok, said.join("; ")];
  })],
  "S-277": ["each 'Set my target' button names its category", () => open({}, async (u) => {
    await u.go("/log"); await u.text(/^Progress$/).click(); await u.wait(900);
    const names = await u.page.getByRole("button", { name: /my target/ }).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") || e.textContent));
    return [names.length > 3 && new Set(names).size === names.length, `${new Set(names).size} names for ${names.length} buttons`];
  })],
  "S-278": ["at AX5 the case cards on Today and Log show every fact", () => open({ ax: true }, async (u) => {
    const said = []; let ok = true;
    // Each demo card's own anesthesia, first on its facts line; at AX5 the line breaks between facts (C2.R), so either follows.
    for (const [route, first] of [["/today", "General"], ["/log", "Epidural"]]) {
      await u.go(route);
      const r = await u.drawn(`^${first}(?: · |\\n)`); ok &&= !!r && !r.cut; said.push(`${route}: ${r ? (r.cut ? "cut" : "whole") : "no facts line"}`);
    }
    return [ok, said.join("; ")];
  })],
  "S-280": ["closing the log sheet gives focus back to the button that opened it", () => open({}, async (u) => {
    const said = []; let ok = true;
    const focused = () => u.page.evaluate(() => { const e = document.activeElement; return e === document.body ? "the page body" : e.getAttribute("aria-label") || e.textContent; });
    for (const route of ["/or", "/plan"]) {
      await u.go(route); if (route === "/plan") { await u.el(/Lap chole/).click(); await u.wait(900); }
      await u.el(/^Case done/).focus(); await u.page.keyboard.press("Enter"); await u.wait(1200);
      const inside = await u.page.evaluate(() => !!document.activeElement.closest("[role=dialog]"));
      await u.page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click(); await u.wait(900);
      const on = await focused(), open = await u.page.getByText("Ready to log").filter({ visible: true }).count();
      ok &&= inside && open === 0 && /^Case done/.test(on); said.push(`${route}: focus ${inside ? "in the sheet, then" : "not in the sheet, then"} on ${on}`);
    }
    return [ok, said.join("; ")];
  })],
  "S-279": ["at AX5 the tool summaries on /or/tools are whole", () => open({ ax: true }, async (u) => {
    await u.go("/or/tools");
    const cut = await u.page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => getComputedStyle(e).webkitLineClamp !== "none" && e.checkVisibility() && e.scrollHeight > e.clientHeight + 2).length);
    return [cut === 0, `${cut} summaries cut`];
  })],
  "S-320": ["the airway exam buttons are 64 px tall in glove mode, 48 without it, and hold their words at AX5", async () => {
    const said = []; let ok = true;
    for (const [glove, min] of [["on", 64], ["off", 48]]) await open({ prefs: { glove } }, async (u) => {
      await u.go("/appstore/airway");
      const h = await u.page.evaluate(() => ["Normal (", "Short (", "Adequate (", "Limited", "Full ROM", "Class I"].flatMap((t) => [...document.querySelectorAll("[role=button]")].filter((e) => e.checkVisibility() && e.textContent.startsWith(t)).map((e) => Math.round(e.getBoundingClientRect().height))));
      ok &&= h.length === 8 && h.every((x) => x >= min); said.push(`glove ${glove}: ${h.length} buttons, shortest ${Math.min(...h)}`);
    });
    for (const size of [SE, MAX]) await open({ prefs: { glove: "on" }, size, ax: true }, async (u) => {
      await u.go("/appstore/airway");
      const out = await u.page.evaluate(() => [...document.querySelectorAll("[role=button]")].filter((e) => e.checkVisibility() && /^(Normal|Short|Adequate|Limited|Full ROM)/.test(e.textContent)).map((e) => {
        const b = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e);
        return [...g.getClientRects()].some((c) => c.left < b.left || c.right > b.right || c.top < b.top - 1 || c.bottom > b.bottom + 1);
      }));
      ok &&= out.length >= 5 && !out.includes(true); said.push(`AX5 ${size.width}: ${out.filter(Boolean).length} of ${out.length} run out of their box`);
    });
    return [ok, said.join("; ")];
  }],
};

/** The changed states, for the before and after pictures. */
async function shots() {
  for (const [w, size] of [["375", SE], ["440", MAX]]) for (const scheme of ["light", "dark"]) for (const ax of [false, true]) {
    const tag = `${w}-${scheme}-${ax ? "ax5" : "default"}`;
    const run = (name, prefs, fn) => open({ size, scheme, ax, prefs }, async (u) => { await fn(u); await u.wait(300); await u.shot(`${name}-${tag}`); }).catch((e) => console.log(`no picture ${name}-${tag}: ${e.message.split("\n")[0]}`));
    const sheet = async (u) => { await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900); await u.el(/^Case done/).click(); await u.wait(900); };
    await run("log-sheet", {}, sheet);
    await run("log-sheet-emergency", {}, async (u) => { await sheet(u); await u.center(u.el("Emergency", "switch")); });
    await run("anesthesia", {}, async (u) => { await sheet(u); await u.el(/^Change Anesthesia/).click(); });
    await run("asa", {}, async (u) => { await sheet(u); await u.el(/^Change ASA/).click(); });
    await run("watch-for", {}, async (u) => { await u.go("/plan"); await u.el(/Lap chole/).click(); await u.wait(900); await u.center(u.el(/^Watch for/)); });
    await run("deleted-line", {}, async (u) => { await u.go("/or"); await u.swipeLeft(u.page.getByRole("checkbox").filter({ visible: true }).first()); });
    await run("mh-refusal", {}, async (u) => { await u.go("/or/crisis/mh"); const c = u.el(/^Calculate 2.5/); await c.click(); await u.center(c); });
    await run("high-spinal", {}, async (u) => { await u.go("/appstore/crisis/high-spinal"); const s = u.page.getByRole("checkbox").filter({ visible: true }); await s.nth(0).click(); await s.nth(1).click(); await u.center(u.text(/^Steps \(/)); });
    await run("high-spinal-end", {}, async (u) => { await u.go("/appstore/crisis/high-spinal"); const s = u.page.getByRole("checkbox").filter({ visible: true }); await s.nth(0).click(); await u.wait(300); await u.center(u.text(/^End this event$/).or(u.text(/^\+? ?Sources/)).first()); });
    await run("old-event", {}, oldFire);
    await run("new-event", {}, async (u) => { await oldFire(u); await u.el("Start a new event").click(); });
    await run("new-event-ticked", {}, async (u) => { await oldFire(u); await u.el("Start a new event").click(); await u.wait(600); await u.page.getByRole("checkbox").filter({ visible: true }).first().evaluate((e) => e.click()); });
    await run("today", {}, (u) => u.go("/today"));
    await run("log", {}, (u) => u.go("/log"));
    await run("tools", {}, (u) => u.go("/or/tools"));
    await run("airway-exam-glove", { glove: "on" }, async (u) => { await u.go("/appstore/airway"); await u.center(u.text(/^Adequate \(/)); });
  }
}

server.listen(PORT, async () => {
  base = `http://localhost:${server.address().port}`;
  browser = await chromium.launch();
  let failed = 0, ran = 0;
  for (motion of args.includes("--still") ? [false] : args.includes("--motion") ? [true] : [false, true]) {
    const wanted = Object.entries(checks).filter(([id]) => (!only || only.includes(id)) && (!motion || TWICE.includes(id)));
    const read = ([, [, fn]]) => again(fn).catch((e) => [false, `threw: ${e.message.split("\n")[0]}`]);
    // With motion on side by side, each in its own window: a gap that was missed is taken again.
    const all = motion ? wanted.map(read) : [];
    for (const [i, one] of wanted.entries()) {
      const [id, [what]] = one, r = await (all[i] ?? read(one));
      ran++;
      if (!r[0]) failed++;
      console.log(`${r[0] ? "OK  " : "FAIL"} ${id}${motion ? ", motion on," : ""} ${what}: ${r[1]}`);
    }
  }
  motion = false;
  if (shotDir) await shots();
  await browser.close(); server.close();
  console.log(`${ran - failed} of ${ran} passed`);
  process.exit(failed ? 1 : 0);
});
