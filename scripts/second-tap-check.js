#!/usr/bin/env node
/**
 * S-409 to S-418: a second tap in the OR never does something nobody chose, and nothing is lost without a way back.
 *
 *   node scripts/second-tap-check.js expo/dist [--port 0] [--only S-409,S-416] [--shot <dir>] [--still | --motion]
 *   node scripts/second-tap-check.js expo/dist --sweep [--motion] [--only "OR tab;Today"] [--json out.json]
 *
 * The rows: one line each, "OK  S-409 ..." or "FAIL S-409 ...". Exit 0: every row passed. Exit 1: one failed.
 * They run with Reduce Motion, and then those with a double tap again with motion on and the taps 40 and 80 ms apart, less than
 * the 120 ms in which a thing leaves (S-888, 41). --still, --motion: one of the two alone.
 *
 * --sweep taps every control of the OR tab, the crisis pages, the case page, Today and the log sheet once, and twice at
 * the same point (120, 250 and 400 ms apart; with --motion, motion on and 40 and 80 ms too), each time from the same fresh synthetic scene, and compares what is stored
 * and what is on screen. A double tap must end as one tap does, or back where it began (a tick taken back). Anything else
 * is printed with what the second tap did. Exit 1 when one does. All pages take about 40 minutes.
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
  console.error("usage: node scripts/second-tap-check.js expo/dist [--port <n>] [--only S-409,...] [--shot <dir>] [--sweep]");
  process.exit(2);
}
const only = opt("only") ? opt("only").split(args.includes("--sweep") ? ";" : ",") : null; // the sweep's page names hold commas
const shotDir = opt("shot");
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
const SE = { width: 375, height: 667 }, PRO = { width: 402, height: 874 };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".ttf": "font/ttf" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});
let browser, base, scene;
/** S-888 (41): motion on. Then the two taps come at these gaps, whatever a row asks for. */
let motion = false;
const SHORT = [40, 80];
const gaps = (list) => (motion ? SHORT : list);
const CRISIS = "gas:crisis:v1";

/** Runs `fn` on a fresh context holding the demo scene. */
async function open({ size = PRO, scheme = "light", prefs = { glove: "on" } }, fn) {
  const ctx = await browser.newContext({ viewport: size, reducedMotion: motion ? "no-preference" : "reduce", colorScheme: scheme, hasTouch: true });
  await ctx.route((u) => u.hostname !== "localhost", (r) => r.abort());
  const key = "gas:preferences:v1", p = JSON.parse(scene[key]);
  p.data = { ...p.data, theme: "system", ...prefs };
  const seed = { ...scene, [key]: JSON.stringify(p) };
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem("seeded", "1"); } }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const u = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    fresh: async (route) => {
      if (page.url().startsWith(base)) await page.evaluate((s) => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }, seed);
      await u.go(route);
    },
    go: async (route) => { await page.goto(base + route, { waitUntil: "networkidle" }); await waitForScreen(page, route); await page.waitForTimeout(800); },
    path: () => new URL(page.url()).pathname,
    el: (name, role = "button") => page.getByRole(role, { name }).filter({ visible: true }).first(),
    text: (t) => page.getByText(t).filter({ visible: true }).first(),
    store: (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null")?.data, k),
    lap: async () => (await storage.read(page, "pages")).find((c) => c.draft.procedure === "Lap chole"),
    done: async () => (await u.lap()).checklist.filter((i) => i.done).map((i) => i.text),
    ticks: async () => (await u.store(CRISIS) || []).map((s) => s.checked.join(",")).join(";"),
    /** Brings the control in view and gives its middle, or `fy` of its height. */
    at: async (l, fy = 0.5) => { await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height * fy }; },
    tap: (p) => page.touchscreen.tap(p.x, p.y),
    twice: async (l, gap, fy) => { const p = await u.at(l, fy); if (motion) { if ((await twoTaps(page, p, p, gap)) === null) throw new Missed(gap); return p; } await u.tap(p); await page.waitForTimeout(gap); await u.tap(p); await page.waitForTimeout(900); return p; },
    swipeLeft: async (l) => {
      await u.at(l); const box = await l.boundingBox(), cdp = await ctx.newCDPSession(page), y = box.y + box.height / 2, x = box.x + box.width - 20;
      const send = (type, px) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: px === null ? [] : [{ x: px, y }] });
      await send("touchStart", x);
      for (let i = 1; i <= 10; i++) { await send("touchMove", x - 17 * i); await page.waitForTimeout(16); }
      await send("touchEnd", null); await page.waitForTimeout(900);
    },
    /** Whether the whole of it is in the window and on top. */
    seen: (l) => l.evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && (e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))); }, null, { timeout: 1500 }).catch(() => false),
    shot: async (n) => { if (shotDir) await page.screenshot({ path: path.join(shotDir, `${n}.png`) }); },
  };
  try { return await fn(u); } finally { await ctx.close(); }
}

const rows = {
  "S-409": ["a double tap on 'Delete this case' keeps the page, with Undo in view", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const gap of gaps([150, 200, 350])) {
      await u.fresh("/or"); await u.el(/^History and delete/).click(); await u.wait(400);
      await u.twice(u.el("Delete this case"), gap);
      const undo = u.el(/^Undo: Case deleted/), here = u.path() === "/or" && (await u.seen(undo));
      if (gap === gaps([150])[0]) { await u.shot("S-409"); await undo.click({ timeout: 2000 }).catch(() => {}); await u.wait(6500); }
      const kept = gap !== gaps([150])[0] || !!(await u.lap());
      ok &&= here && kept; said.push(`${gap} ms: ${u.path()}, Undo ${here ? "in view" : "not in view"}${gap === gaps([150])[0] ? `, case after Undo ${kept ? "kept" : "gone"}` : ""}`);
    }
    // Crisis is another control: a first tap on it 300 ms later opens the list.
    await u.fresh("/or"); await u.el(/^History and delete/).click(); await u.wait(400);
    await u.tap(await u.at(u.el("Delete this case"))); await u.wait(300);
    const b = await u.el("Crisis scenarios").boundingBox(); await u.tap({ x: b.x + b.width / 2, y: b.y + b.height / 2 }); await u.wait(900);
    ok &&= u.path() === "/or/crisis"; said.push(`Crisis 300 ms after Delete: ${u.path()}`);
    return [ok, said.join("; ")];
  })],
  "S-410": ["v1 crisis pages: a double tap on Reset leaves its question up and keeps the ticks", async () => {
    const said = []; let ok = true;
    for (const glove of motion ? ["on"] : ["on", "off"]) await open({ prefs: { glove } }, async (u) => {
      let bad = 0, all = 0;
      const start = async () => { await u.fresh("/appstore/crisis/high-spinal"); for (let i = 0; i < 3; i++) { await u.page.getByRole("checkbox").nth(i).click(); await u.wait(60); } await u.wait(300); };
      for (const gap of gaps([90, 200, 350])) for (const fy of motion ? [0.5] : [0.3, 0.5, 0.8]) {
        all++; await start(); await u.twice(u.el(/^Reset \/ start/), gap, fy);
        if ((await u.ticks()) !== "hs1,hs2,hs3" || !(await u.el("Confirm new event").count())) bad++;
      }
      await u.shot(`S-410-${glove}`);
      // The answer, given once the question has been up for half a second; Keep event, another control, after 300 ms.
      const asked = await u.el("Confirm new event").click({ timeout: 2000 }).then(() => true, () => false); await u.wait(500); const cleared = asked && (await u.ticks()) === "";
      await start(); await u.tap(await u.at(u.el(/^Reset \/ start/))); await u.wait(300);
      const k = await u.el("Keep event").boundingBox(); await u.tap({ x: k.x + k.width / 2, y: k.y + k.height / 2 }); await u.wait(500);
      const kept = !(await u.el("Confirm new event").count()) && (await u.ticks()) === "hs1,hs2,hs3";
      ok &&= !bad && cleared && kept; said.push(`glove ${glove}: ${all - bad} of ${all} double taps kept hs1,hs2,hs3 and the question; Confirm then ${cleared ? "clears" : "does not clear"}; Keep event at 300 ms ${kept ? "works" : "does not"}`);
    });
    return [ok, said.join("; ")];
  }],
  "S-411": ["crisis pages: a double tap on 'Confirm end event' ticks nothing", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const id of ["/appstore/crisis/high-spinal", "/appstore/crisis/pulmonary-embolism", "/or/crisis/anaphylaxis", "/or/crisis/arrest"].filter((id) => !motion || !/embolism|arrest/.test(id))) for (const gap of gaps([120, 300])) {
      await u.fresh(id); for (let i = 0; i < 2; i++) await u.page.getByRole("checkbox").filter({ visible: true }).nth(i).click();
      await u.el("End this event").click(); await u.wait(700);
      await u.twice(u.el("Confirm end event"), gap);
      const left = await u.store(CRISIS); ok &&= left.length === 0; said.push(`${id.split("/").pop()} ${gap} ms: ${left.length ? `new event ${left[0].checked}` : "no event"}`);
    }
    // A first tap on a step elsewhere on the screen, 300 ms after End, counts.
    await u.fresh("/appstore/crisis/high-spinal"); await u.page.getByRole("checkbox").first().click(); await u.el("End this event").click(); await u.wait(700);
    const p = await u.at(u.el("Confirm end event")); await u.tap(p); await u.wait(300);
    const step = await u.page.getByRole("checkbox").evaluateAll((els, y) => { const b = els.map((e) => e.getBoundingClientRect()).findLast((b) => b.top > 60 && b.bottom < y - 60); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, p.y);
    await u.tap(step); await u.wait(500); const now = await u.ticks(); ok &&= !!now; said.push(`another step, 300 ms after End: ${now || "ignored"}`);
    return [ok, said.join("; ")];
  })],
  "S-412": ["a double tap on 'Undo delete' or 'Delete' ticks nothing and deletes one line", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const gap of gaps([150, 300])) {
      await u.fresh("/or"); const n = (await u.lap()).checklist.length, was = (await u.done()).length;
      await u.swipeLeft(u.page.getByRole("checkbox").filter({ visible: true }).nth(1));
      const less = (await u.lap()).checklist.length; await u.twice(u.el("Undo delete"), gap);
      const c = await u.lap(), ticked = (await u.done()).length - was;
      ok &&= less === n - 1 && c.checklist.length === n && ticked === 0; said.push(`Undo delete ${gap} ms: ${c.checklist.length} of ${n} lines, ${ticked} ticked`);
    }
    for (const gap of gaps([150, 200, 350])) {
      await u.fresh("/or"); const n = (await u.lap()).checklist.length, was = (await u.done()).length;
      await u.el(/^Edit list/).click(); await u.wait(400); await u.twice(u.el(/^Delete “/), gap);
      const c = await u.lap(), ticked = (await u.done()).length - was;
      if (gap === 150) await u.shot("S-412");
      ok &&= c.checklist.length === n - 1 && ticked === 0; said.push(`Delete ${gap} ms: ${n - c.checklist.length} deleted, ${ticked} ticked`);
    }
    return [ok, said.join("; ")];
  })],
  "S-413": ["malignant hyperthermia: after Calculate the whole dose is above the timer bar, and is a spoken region", async () => {
    const said = []; let ok = true;
    for (const size of [SE, PRO]) for (const glove of ["on", "off"]) await open({ size, prefs: { glove } }, async (u) => {
      await u.go("/or/crisis/mh"); await u.page.getByRole("checkbox").filter({ visible: true }).first().click();
      await u.page.getByLabel("Confirmed patient weight").fill("70"); await u.el(/^Exact vial formulation: Dantrium|^Dantrium/).click(); await u.el(/^I confirm/, "checkbox").click(); await u.wait(300);
      const calc = u.el(/^Calculate 2.5/), bar = async () => (await u.el(/^Copy summary/).boundingBox()).y - 9;
      const foot = await bar(); await calc.evaluate((e, foot) => { let p = e.parentElement; while (!/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement; p.scrollTop += e.getBoundingClientRect().bottom - (foot - 40); }, foot); await u.wait(300);
      const b = await calc.boundingBox(), p = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      const before = await u.ticks(); await u.tap(p); await u.wait(150); await u.tap(p); await u.wait(900);
      const top = await u.text("Initial bolus amount").boundingBox(), last = await u.text(/^Reconstitute each vial/).boundingBox(), end = await u.el(/^Copy summary/).boundingBox();
      const live = await u.text("Initial bolus amount").evaluate((e) => e.closest("[aria-live=polite]")?.textContent ?? "");
      const good = !!top && top.y > 60 && last.y + last.height <= end.y && live.startsWith("Initial bolus amount175 mg") && (await u.ticks()) === before;
      if (glove === "on") await u.shot(`S-413-${size.width}`);
      ok &&= good; said.push(`${size.width}, glove ${glove}: dose from y ${Math.round(top.y)}, last line ends ${Math.round(end.y - last.y - last.height)} px above Copy summary, ${live ? "live region" : "not spoken"}`);
    });
    return [ok, said.join("; ")];
  }],
  "S-414": ["Undo of a setup's items says so, and Redo brings the case back as it was", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const ticked of [0, 2]) {
      await u.fresh("/or"); for (let i = 0; i < ticked; i++) { await u.page.getByRole("checkbox").filter({ visible: true }).first().click(); await u.wait(700); }
      await u.el(/^History and delete/).click(); await u.wait(400);
      const strip = (c) => JSON.stringify({ ...c, updatedAt: 0 }), was = await u.lap();
      await u.twice(u.el(/^Undo: \+24/), 200); const off = await u.lap(), redo = u.el("Redo");
      const offered = await u.seen(redo); if (!ticked) await u.shot("S-414");
      if (offered) await redo.click(); await u.wait(600); const now = await u.lap();
      const same = !!now && strip(now) === strip(was);
      ok &&= offered && same && !!off && off.checklist.length === ticked; said.push(`${ticked} ticked: ${was.checklist.length} > ${off?.checklist.length} items, Redo ${offered ? "in view" : "missing"}, then ${now?.checklist.length}, ${same ? "as it was" : "not as it was"}`);
    }
    return [ok, said.join("; ")];
  })],
  "S-415": ["a calculator opened from the case keeps its answers over a trip to Crisis; Close forgets them", () => open({}, async (u) => {
    const picks = ["Female sex: Yes", "History of PONV or motion sickness: Yes", "Nonsmoker: No", "Postoperative opioids expected: Yes"];
    const on = async () => (await Promise.all(picks.map((p) => u.el(p).getAttribute("aria-pressed", { timeout: 2000 }).catch(() => null)))).filter((v) => v === "true").length;
    await u.go("/or"); await u.el(/^Apfel/).click(); await u.wait(800); const first = await on();
    for (const p of picks) await u.el(p).click();
    const set = await on();
    await u.page.getByRole("dialog").getByRole("button", { name: "Crisis" }).click(); await u.wait(900); await u.el(/^Local anesthetic systemic/).click(); await u.wait(900);
    await u.el(/^Back$/).click(); await u.wait(900); await u.el(/^Back$/).click(); await u.wait(900);
    const back = await on(); await u.shot("S-415");
    const stored = await u.page.evaluate(() => JSON.stringify({ ...localStorage }).includes("Postoperative opioids expected"));
    await u.el("Close").click(); await u.wait(600); await u.el(/^Apfel/).click(); await u.wait(800); const again = await on();
    return [set === 4 && back === 4 && again === first && !stored, `${set} answered, ${back} after Crisis and back, ${again} after Close (${first} at first), ${stored ? "stored" : "not stored"}`];
  })],
  "S-416": ["a double tap on the Crisis chip, or All tools, opens that page only; another row 300 ms later opens", async () => {
    const said = []; let ok = true;
    // A page takes over 80 ms to come: only a later tap finds it there.
    const PAGE = motion ? [...SHORT, 350] : [120, 250, 300, 350, 400, 450];
    for (const [from, name, to] of [["/today", "Crisis scenarios", "/or/crisis"], ["/or", "Crisis scenarios", "/or/crisis"], ["/or", /^All tools, |^All tools(?! \()/, "/or/tools"]]) await open({}, async (u) => {
      const wrong = [];
      for (const gap of PAGE) { await u.fresh(from); await u.twice(u.el(name), gap); if (u.path() !== to) wrong.push(`${gap} ms: ${u.path()}`); }
      ok &&= !wrong.length; said.push(`${from} to ${to}: ${wrong.join(", ") || `all ${PAGE.length}`}`);
    });
    // S-1011: the row's centre now lands almost on top of the chip. Check both sides of
    // the 44 pt guard on that same row, each from a fresh page. Measure before starting the clock.
    for (const near of [true, false]) await open({}, async (u) => {
      await u.go("/today"); await u.el("Crisis scenarios").click(); await u.wait(900);
      const row = u.el(/^Local anesthetic systemic/), b = await row.boundingBox();
      const q = { x: b.x + b.width * (near ? 0.5 : 0.25), y: b.y + b.height / 2 };
      const onRow = await row.evaluate((el, point) => el.contains(document.elementFromPoint(point.x, point.y)), q);
      await u.el(/^Back$/).click(); await u.wait(900);
      const p = await u.at(u.el("Crisis scenarios")), away = Math.hypot(q.x - p.x, q.y - p.y);
      await u.tap(p); await u.wait(300); await u.tap(q); await u.wait(900);
      ok &&= onRow && (near ? away <= 44 && u.path() === "/or/crisis" : away > 44 && u.path() === "/or/crisis/last");
      said.push(`${onRow ? "row" : "missed row"} ${away.toFixed(1)} pt away, 300 ms after the chip: ${u.path()}`);
    });
    return [ok, said.join("; ")];
  }],
  "S-417": ["a line ticked in the room is named beside the footer, with Undo", () => open({}, async (u) => {
    const said = []; let ok = true;
    for (const [n, size] of [[0, SE], [1, PRO], [2, PRO]]) {
      await u.page.setViewportSize(size); await u.fresh("/or"); const was = JSON.stringify((await u.lap()).checklist);
      const line = u.page.getByRole("checkbox").filter({ visible: true }).nth(n), name = await line.getAttribute("aria-label");
      await u.tap(await u.at(line)); await u.wait(2000); const ticked = await u.done();
      const undo = u.el(/^Undo: Ticked/), there = await u.seen(undo), label = there ? await undo.getAttribute("aria-label") : "";
      if (n < 2) await u.shot(`S-417-${size.width}`);
      const named = there && name.startsWith(label.replace(/^Undo: Ticked “|…?”\.?$/g, ""));
      if (there) await undo.click(); await u.wait(600); const back = JSON.stringify((await u.lap()).checklist) === was && (await line.getAttribute("aria-label")) === name;
      ok &&= ticked.length > 0 && named && back; said.push(`line ${n + 1}: ${label || "no Undo"}, then ${back ? "back in its place" : "not back"}`);
    }
    return [ok, said.join("; ")];
  })],
  "S-418": ["tomorrow's case, logged from the OR tab, shows under 'Logged today'", async () => {
    const said = []; let ok = true;
    for (const size of [SE, PRO]) await open({ size }, async (u) => {
      await u.go("/or"); const c = await u.lap(), n = (await storage.read(u.page, "log")).length, d = new Date(); d.setDate(d.getDate() + 1);
      const tomorrow = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      // As when the checklist has been worked down before logging.
      await u.page.getByRole("checkbox").filter({ visible: true }).nth(3).scrollIntoViewIfNeeded();
      await u.el("Case done · log it").click(); await u.wait(900); await u.twice(u.el("Log case"), 200); await u.wait(600);
      const logged = (await storage.read(u.page, "log")).length - n, head = await u.seen(u.text(/^Logged today \(1\)$/)), card = await u.seen(u.el(/^TomorrowLap chole|^Tomorrow.*Lap chole/));
      await u.shot(`S-418-${size.width}`);
      ok &&= c.draft.date === tomorrow && logged === 1 && head && card && u.path() === "/or"; said.push(`${size.width}: ${logged} logged, heading ${head ? "in view" : "not in view"}, card ${card ? "in view" : "not in view"}, on ${u.path()}`);
    });
    return [ok, said.join("; ")];
  }],
  "S-441": ["three ticks on one spot 700 ms apart, where the message will come, tick three lines; then Undo shows", async () => {
    const said = []; let ok = true;
    for (const size of [SE, PRO]) await open({ size }, async (u) => {
      await u.go("/or"); const foot = await u.el(/^Case done/).boundingBox();
      // The second line, which has more than two under it in its phase, scrolled to just above the footer.
      const y = await u.page.getByRole("checkbox").filter({ visible: true }).nth(1).evaluate((e, to) => {
        let s = e.parentElement; while (!(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
        const mid = () => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; };
        s.scrollTop += mid() - to; return mid();
      }, foot.y - 45);
      await u.wait(400); const n = [];
      for (let i = 0; i < 3; i++) { await u.tap({ x: size.width - 36, y }); await u.wait(700); n.push((await u.done()).length); }
      await u.wait(1300); const undo = await u.seen(u.el(/^Undo: Ticked/)); await u.shot(`S-441-${size.width}`);
      ok &&= n.join() === "1,2,3" && undo; said.push(`${size.width}: ${n.join(", ")} ticked, Undo ${undo ? "in view" : "not in view"}`);
    });
    return [ok, said.join("; ")];
  }],
  // Cases of earlier days: one that comes back and is then the case the tab shows has its page drawn anew, and hides the fault.
  "S-888-23": ["OR tab, two earlier cases marked Not my case: a double tap on Undo brings back one", () => open({}, async (u) => {
    const said = []; let ok = true;
    await u.go("/or"); const lap = await u.lap();
    const back = (days) => { const d = new Date(); d.setDate(d.getDate() - days); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-"); };
    const made = (id, procedure, days) => ({ ...structuredClone(lap), id, asks: [], checklist: [], draft: { ...lap.draft, procedure, date: back(days), caseId: `G-2222${days + 2}` } });
    const earlier = [["e1", "Synthetic cesarean"], ["e2", "Synthetic craniotomy"], ["e3", "Synthetic tonsillectomy"]].map(([id, title], i) => made(id, title, 2 + i));
    const marked = async () => (await storage.read(u.page, "pages")).filter((c) => c.notMine).map((c) => c.id).join();
    for (const [where, cases] of [["no case today", earlier], ["one today", [made("t1", "Synthetic hernia repair", 0), ...earlier]]]) for (const gap of gaps([200, 350])) {
      await storage.write(u.page, "pages", cases); await u.go("/or");
      for (const title of ["Synthetic cesarean", "Synthetic craniotomy"]) { await u.el(new RegExp(`^Not my case: ${title}`)).click(); await u.wait(700); }
      const both = await marked(); await u.twice(u.el(/^Undo: /), gap); const left = await marked();
      ok &&= both === "e1,e2" && left === "e1"; said.push(`${where}, ${gap} ms: ${both || "none"} > ${left || "none"}`);
    }
    return [ok, said.join("; ")];
  })],
};

/** The rows whose fault a double tap was. */
const TWICE = ["S-409", "S-410", "S-411", "S-412", "S-416", "S-888-23"];

// ---- the sweep ----
const tickTwo = async (u) => { for (let i = 0; i < 2; i++) { await u.page.getByRole("checkbox").filter({ visible: true }).nth(i).click(); await u.wait(80); } await u.wait(500); };
/** S-237: the saved event is 7 h old when the page is opened again. */
const leftForHours = (route) => async (u) => {
  await u.page.evaluate((k) => { const v = JSON.parse(localStorage.getItem(k)); for (const s of v.data) s.startedAt -= 7 * 36e5; localStorage.setItem(k, JSON.stringify(v)); }, CRISIS);
  await u.go(route);
};
const press = (name, role) => async (u) => { await u.el(name, role).click(); await u.wait(700); };
/** The case still asks for the first `n` of these. */
const asking = (n) => async (u) => {
  await storage.evaluate(u.page, (s, n) => {
    const all = s.read("pages");
    for (const c of all) if (c.draft.procedure === "Lap chole") c.asks = [["asa", "ASA class?"], ["ageBand", "Patient age band?"], ["category", "Procedure category?"], ["attending", "Attending?"]].slice(0, n).map(([field, question]) => ({ field, question, options: [] }));
    s.write("pages", all);
  }, n);
  await u.go("/case/case-demo-lap-chole");
};
const V2 = ["mh", "last", "anaphylaxis", "failed-airway", "hemorrhage", "hypoxia", "arrest"];
const V1 = ["high-spinal", "pulmonary-embolism", "or-fire", "bronchospasm-severe", "difficult-extubation", "venous-air-embolism"];
/** page name: [route, steps before the tap] */
const pages = {
  "Today": ["/today"],
  "OR tab": ["/or"],
  "OR tab, history open": ["/or", press(/^History and delete/)],
  "OR tab, adding": ["/or", press(/^Add to this case/)],
  "OR tab, editing the list": ["/or", press(/^Edit list/)],
  "OR tab, a line deleted": ["/or", press(/^Edit list/), press(/^Delete “/)],
  "OR tab, a line ticked": ["/or", async (u) => { await u.page.getByRole("checkbox").filter({ visible: true }).first().click(); await u.wait(2000); }],
  "OR tab, case deleted": ["/or", press(/^History and delete/), press("Delete this case")],
  "OR tab, setup undone": ["/or", press(/^History and delete/), press(/^Undo: \+24/)],
  "OR tab, no case": ["/or", press("Case done · log it"), press("Log case")],
  "OR tab, log sheet": ["/or", press("Case done · log it")],
  "OR tab, log sheet, ASA": ["/or", press("Case done · log it"), press(/^Change ASA/)],
  ...Object.fromEntries([2, 4].flatMap((n) => [[`Case page, ${n} questions`, ["/case/case-demo-lap-chole", asking(n)]], [`Case page, log sheet, ${n} questions`, ["/case/case-demo-lap-chole", asking(n), press(/^Case done/)]]])),
  "OR tab, calculator": ["/or", press(/^Apfel/)],
  "OR tools": ["/or/tools"],
  "Case page": ["/case/case-demo-lap-chole"],
  "Case page, preparation open": ["/case/case-demo-lap-chole", async (u) => { await u.page.locator('[role=button][aria-expanded=false]').filter({ hasText: /Before logging|prep step|Preparation/ }).first().click(); await u.wait(500); }],
  "Case page, history open": ["/case/case-demo-lap-chole", press(/^History and delete/)],
  "Case page, case deleted": ["/case/case-demo-lap-chole", press(/^History and delete/), press("Delete this case")],
  "Crisis list": ["/or/crisis"],
  ...Object.fromEntries(V2.map((id) => [`Crisis ${id}`, [`/or/crisis/${id}`]])),
  "Crisis anaphylaxis, starting": ["/or/crisis/anaphylaxis", press("Start new event")],
  "Crisis anaphylaxis, event": ["/or/crisis/anaphylaxis", tickTwo],
  "Crisis anaphylaxis, ending": ["/or/crisis/anaphylaxis", tickTwo, press("End this event")],
  "Crisis anaphylaxis, resetting": ["/or/crisis/anaphylaxis", tickTwo, press(/^Reset \/ start/)],
  ...Object.fromEntries(V1.map((id) => [`v1 ${id}`, [`/appstore/crisis/${id}`]])),
  "v1 high-spinal, event": ["/appstore/crisis/high-spinal", tickTwo],
  "v1 high-spinal, ending": ["/appstore/crisis/high-spinal", tickTwo, press("End this event")],
  "v1 high-spinal, resetting": ["/appstore/crisis/high-spinal", tickTwo, press(/^Reset \/ start/)],
  "Crisis anaphylaxis, earlier event": ["/or/crisis/anaphylaxis", tickTwo, leftForHours("/or/crisis/anaphylaxis")],
  "v1 high-spinal, event of 7 h": ["/appstore/crisis/high-spinal", tickTwo, leftForHours("/appstore/crisis/high-spinal")],
  "v1 high-spinal, earlier event": ["/appstore/crisis/high-spinal", tickTwo, (u) => u.go("/appstore/crisis/high-spinal")],
};
/** What is stored and what is on screen, without clocks. */
const state = (u) => u.page.evaluate(() => {
  const plain = (t) => t.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, "T").replace(/\bG-[0-9A-Z]{5}\b/g, "ID").replace(/\b1[78]\d{11}\b/g, "T").replace(/\b\d+:\d\d(:\d\d)?( [AP]M)?/g, "T");
  const store = {};
  for (const k of Object.keys(localStorage).sort()) if (!/:previous|recent/.test(k)) store[k] = plain(localStorage.getItem(k));
  // A crisis event counts by its ticks, in any order; one begun and unticked is the same as none.
  const ticks = (JSON.parse(localStorage.getItem("gas:crisis:v1") || "null")?.data ?? []).map((s) => [...s.checked].sort().join());
  delete store["gas:crisis:v1"];
  if (ticks.join("")) store["gas:crisis:v1"] = ticks.join(";");
  const screen = [];
  for (const e of document.querySelectorAll("body *")) {
    if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || e.closest("[aria-hidden=true]")) continue;
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join("");
    const st = ["aria-checked", "aria-pressed", "aria-expanded", "aria-selected"].map((a) => (e.hasAttribute(a) ? `${a.slice(5)}=${e.getAttribute(a)}` : "")).filter(Boolean).join(" ");
    if (own || st) screen.push(plain(`${own || (e.getAttribute("aria-label") || "").slice(0, 60)}${st ? ` [${st}]` : ""}`));
  }
  return { path: location.pathname, store, screen };
});
const CONTROLS = "[role=button],[role=checkbox],[role=radio],[role=tab],[role=switch],[role=link],a[href]";
/** The controls that can be tapped now, in page order, with a point to tap once scrolled to the middle. */
const control = (u, i) => u.page.evaluate(({ CONTROLS, i }) => {
  const modal = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.checkVisibility()).pop();
  const on = (e) => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); };
  const all = [...(modal || document).querySelectorAll(CONTROLS)].filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest("[aria-hidden=true]") && e.getAttribute("aria-disabled") !== "true");
  if (i < 0) return all.map((e) => { e.scrollIntoView({ block: "center" }); return on(e); }).map((ok, k) => (ok ? k : -1)).filter((k) => k >= 0);
  const e = all[i]; if (!e) return null;
  e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, name: `${e.getAttribute("aria-label") || e.textContent}`.trim().slice(0, 60), role: e.getAttribute("role") };
}, { CONTROLS, i });
const same = (a, b) => a.path === b.path && JSON.stringify(a.store) === JSON.stringify(b.store) && a.screen.join("|") === b.screen.join("|");
/** What the second tap did, in words. */
function differs(one, two) {
  const out = [];
  if (one.path !== two.path) out.push(`opens ${two.path} (one tap: ${one.path})`);
  for (const k of new Set([...Object.keys(one.store), ...Object.keys(two.store)])) if (one.store[k] !== two.store[k]) out.push(`stored ${k} differs`);
  const a = [...one.screen], extra = two.screen.filter((x) => { const i = a.indexOf(x); if (i >= 0) a.splice(i, 1); return i < 0; });
  if (one.path === two.path && (extra.length || a.length)) out.push(`on screen +${JSON.stringify(extra.slice(0, 4))} -${JSON.stringify(a.slice(0, 4))}`);
  return out.join("; ");
}
async function sweep() {
  const jobs = [], results = [];
  const names = Object.keys(pages).filter((n) => !only || only.includes(n));
  let count = 0, ran = 0;
  const prep = async (u, name) => { const [route, ...steps] = pages[name]; await u.fresh(route); for (const s of steps) await s(u); };
  await Promise.all(Array.from({ length: 4 }, () => open({}, async (u) => {
    for (let name; (name = names.shift());) {
      try { await prep(u, name); for (const i of await control(u, -1)) { jobs.push([name, i]); count++; } } catch (e) { results.push({ page: name, control: "-", verdict: `not reached: ${e.message.split("\n")[0]}` }); }
    }
  })));
  await Promise.all(Array.from({ length: 6 }, () => open({}, async (u) => {
    for (let job; (job = jobs.shift());) {
      const [name, i] = job;
      const run = async (gap) => {
        await prep(u, name); const p = await control(u, i); await u.wait(150); const before = await state(u);
        if (gap && gap < 120) { if ((await twoTaps(u.page, p, p, gap, 1100)) === null) throw new Missed(gap); }
        else { await u.tap(p); if (gap) { await u.wait(gap); await u.tap(p); } await u.wait(gap ? 1100 : 1100 + 250); }
        return { p, before, after: await state(u) };
      };
      try {
        const one = await run(0);
        for (const gap of motion ? [...SHORT, 120, 250, 400] : [120, 250, 400]) {
          let two = await again(() => run(gap)), verdict = same(two.after, one.after) ? "as one tap" : same(two.after, two.before) ? "back where it began" : "";
          // Once more before it is called a difference: the page's own late changes are not the tap's.
          if (!verdict) { const more = await again(() => run(gap)), once = await run(0); verdict = same(more.after, once.after) ? "as one tap" : same(more.after, more.before) ? "back where it began" : differs(once.after, more.after); }
          results.push({ page: name, control: `${one.p.role}: ${one.p.name}`, gap, verdict, odd: !/^(as one tap|back where)/.test(verdict) });
        }
      } catch (e) { results.push({ page: name, control: `#${i}`, verdict: `error: ${e.message.split("\n")[0]}`, odd: true }); }
      if (++ran % 50 === 0) console.error(`${ran} of ${count} controls`);
    }
  })));
  const by = new Map();
  for (const r of results) { const k = `${r.page} | ${r.control}`; by.set(k, [...(by.get(k) ?? []), r]); }
  let bad = 0;
  for (const [k, rs] of [...by].sort()) {
    const odd = rs.filter((r) => r.odd || r.verdict.startsWith("not reached"));
    if (odd.length) bad++;
    console.log(`${odd.length ? "ODD" : "OK "} ${k}: ${odd.length ? odd.map((r) => `${r.gap ?? ""} ms ${r.verdict}`).join(" || ") : [...new Set(rs.map((r) => r.verdict))].join(", ")}`);
  }
  if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(results, null, 1));
  console.log(`${by.size} controls, ${results.length} double taps, ${bad} controls whose second tap did something else`);
  return bad;
}

(async () => {
  scene = Object.fromEntries(Object.entries(sceneSeed("demo")).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  await new Promise((r) => server.listen(PORT, r));
  base = `http://localhost:${server.address().port}`;
  browser = await chromium.launch();
  let bad = 0;
  if (args.includes("--sweep")) { motion = args.includes("--motion"); bad = await sweep(); }
  else for (motion of args.includes("--still") ? [false] : args.includes("--motion") ? [true] : [false, true]) {
    const names = Object.keys(rows).filter((n) => (!only || only.includes(n)) && (!motion || TWICE.includes(n)));
    let failed = 0;
    const read = (n) => again(rows[n][1]).catch((e) => [false, e.message.split("\n")[0]]);
    // With motion on side by side, each in its own window: a gap that was missed is taken again.
    const all = motion ? names.map(read) : [];
    for (const [i, n] of names.entries()) {
      const [what] = rows[n], [ok, said] = await (all[i] ?? read(n));
      if (!ok) failed++;
      console.log(`${ok ? "OK  " : "FAIL"} ${n}${motion ? ", motion on," : ""} ${what}: ${said}`);
    }
    bad += failed;
    console.log(`${names.length - failed} of ${names.length} passed${motion ? " with motion on" : ""}`);
  }
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
})();
