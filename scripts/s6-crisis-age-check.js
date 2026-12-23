#!/usr/bin/env node
/**
 * S-237: a crisis event left for 6 h shows no ticks and no timer until Resume, on the web export.
 *
 *   node scripts/s6-crisis-age-check.js expo/dist [--port 0] [--only place,hours] [--shot <dir>]
 *
 * One line per check, with what was read. Synthetic events over the demo scene, 375x667, default text and AX5 (the
 * bundle's fontScale served as 3.571 and the text scaled in the page, caps from data-fscap). Hours pass on a fake clock.
 * --shot saves the pages with a 7 h event, after a new tick, after Resume and after a Resume that was not saved, at 375x667 and 440x956, light and dark, and
 * at AX5.
 * Exit 0: every check passed. Exit 1: one failed. Exit 2: bad arguments.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const waitForScreen = require("./wait-for-screen");
const { sceneSeed } = require("./synthetic-lists");
const args = process.argv.slice(2), dist = args[0];
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : ""; };
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/s6-crisis-age-check.js expo/dist [--port <n>] [--only place,...] [--shot <dir>]");
  process.exit(2);
}
const only = opt("only") ? opt("only").split(",") : null, shotDir = opt("shot");
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
const AX5 = 3.571, H = 36e5, KEY = "gas:crisis:v1";
const SE = { width: 375, height: 667 }, MAX = { width: 440, height: 956 };
const V1_ONLY = ["high-spinal", "pulmonary-embolism", "or-fire", "bronchospasm-severe", "difficult-extubation", "venous-air-embolism"];
/** Page address, and the protocol its event is saved under with its first three steps. */
const V2 = { route: "/or/crisis/mh", id: "mh", steps: ["1", "2", "3"] };
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".ttf": "font/ttf" };

/** In the page: scales every text by `scale` up to its cap, and again whenever the page changes. */
function scaler(scale) {
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const run = () => {
    for (const e of document.querySelectorAll("body *")) {
      if (e._x || ["STYLE", "SCRIPT", "NOSCRIPT"].includes(e.tagName) || (!own(e) && !["INPUT", "TEXTAREA"].includes(e.tagName))) continue;
      const s = getComputedStyle(e), capped = e.closest("[data-fscap]");
      const f = e.closest('[role="heading"][aria-level="1"]') ? 1 : Math.min(scale, capped ? Number(capped.getAttribute("data-fscap")) : Infinity);
      e._x = [parseFloat(s.fontSize) * f, s.lineHeight === "normal" ? null : parseFloat(s.lineHeight) * f];
    }
    for (const e of document.querySelectorAll("body *")) if (e._x) { e.style.fontSize = `${e._x[0]}px`; if (e._x[1]) e.style.lineHeight = `${e._x[1]}px`; }
  };
  const start = () => { new MutationObserver(run).observe(document.body, { subtree: true, childList: true, characterData: true }); run(); };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
}

let large = false, browser, base, scene;
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  if (large && f.endsWith(".js")) return r.end(fs.readFileSync(f, "utf8").replace(/fontScale:1,/g, `fontScale:${AX5},`));
  fs.createReadStream(f).pipe(r);
});

async function open({ size = SE, ax = false, scheme = "light", clock = false }, fn) {
  large = ax;
  const ctx = await browser.newContext({ viewport: size, reducedMotion: "reduce", colorScheme: scheme, hasTouch: true });
  await ctx.route((u) => u.hostname !== "localhost", (r) => r.abort());
  await ctx.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem("seeded", "1"); } }, scene);
  if (ax) await ctx.addInitScript(scaler, AX5);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  if (clock) await page.clock.install();
  const u = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    go: async (route) => { await page.goto(base + route, { waitUntil: "networkidle" }); await waitForScreen(page, route); await page.waitForTimeout(700); },
    /** Opens `route` with this event saved (`hours` old), or with none. */
    at: async (route, id, steps, hours) => {
      await u.go("/today");
      await page.evaluate(([k, id, steps, ms]) => localStorage.setItem(k, JSON.stringify({ version: 1, data: id ? [{ protocol: id, startedAt: Date.now() - ms, checked: steps }] : [] })), [KEY, id, steps, (hours ?? 0) * 36e5]);
      await u.go(route);
    },
    el: (name, role = "button") => page.getByRole(role, { name }).filter({ visible: true }).first(),
    resume: () => page.getByRole("button", { name: /^Resume the event started / }).filter({ visible: true }),
    /** A checklist step is a checkbox; the dantrolene confirm tick is not a step. */
    steps: () => page.getByRole("checkbox", { name: /^(?!I confirmed)/ }).filter({ visible: true }),
    ticked: () => u.steps().evaluateAll((els) => els.flatMap((e, i) => (e.getAttribute("aria-checked") === "true" ? [i + 1] : [])).join(",") || "none"),
    tops: () => u.steps().evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top * 10) / 10)),
    /** Without scrolling to it, as a finger already there. */
    tick: async (n) => { await u.steps().nth(n - 1).evaluate((e) => e.click()); await u.wait(400); },
    count: (text) => page.getByText(text).filter({ visible: true }).count(),
    saved: async () => (await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null")?.data, KEY)) ?? [],
    pass: async (hours) => { await page.clock.fastForward(hours * H); await u.wait(500); },
    /** The app is left (phone locked), hours pass, and it is opened again. */
    away: async (hours) => {
      const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, "visibilityState", { value: v, configurable: true }); Object.defineProperty(document, "hidden", { value: v === "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, v);
      await hide("hidden"); await u.pass(hours); await hide("visible"); await u.wait(500);
    },
    /** The phone refuses to save crisis events (a full disk), or saves them again. */
    refuse: (on) => page.evaluate((on) => {
      const own = (Storage.prototype._set ??= Storage.prototype.setItem);
      Storage.prototype.setItem = function (k, v) { if (on && /crisis/.test(k)) throw Error("QuotaExceededError"); return own.call(this, k, v); };
    }, on),
    notSaved: () => page.getByText(/^(This phone did not save the change|Not saved\. Try again)/).filter({ visible: true }),
    shot: async (n) => { if (shotDir) await page.screenshot({ path: path.join(shotDir, `${n}.png`) }); },
  };
  try { return await fn(u); } finally { await ctx.close(); }
}
const box = async (l) => ((await l.count()) ? l.first().boundingBox() : null);
const v1Steps = {};

const checks = {
  hours: ["1 h: ticks and timer; 6 h and over: none, on every page and OR", async (say) => {
    await open({}, async (u) => {
      for (const p of [V2, ...V1_ONLY.map((id) => ({ route: `/appstore/crisis/${id}`, id, steps: v1Steps[id] }))]) {
        const read = [];
        for (const hours of [1, 5.9, 6, 168]) {
          await u.at(p.route, p.id, p.steps, hours);
          const ticks = await u.ticked(), timer = p === V2 ? await u.page.getByRole("timer").count() : await u.count(/^(Started|Earlier event, started) /), offer = await u.resume().count();
          await u.go("/or"); const active = await u.count("Active events"), row = await u.count(/^Earlier event, /);
          read.push(`${hours} h ${ticks}/${timer}/${offer}, OR ${active}/${row}`);
        }
        say(read.join() === ["1 h 1,2,3/1/0, OR 1/0", "5.9 h 1,2,3/1/0, OR 1/0", "6 h none/0/1, OR 0/1", "168 h none/0/1, OR 0/1"].join(), `${p.id} (ticks/timer/Resume, OR active/earlier): ${read.join("; ")}`);
      }
      await u.at("/or", "or-fire", v1Steps["or-fire"], 7);
      await u.el(/Earlier event, /).click(); await u.wait(800);
      say(new URL(u.page.url()).pathname === "/appstore/crisis/or-fire" && (await u.resume().count()) === 1, "the OR row opens its page, with Resume");
    });
  }],
  place: ["2.0 page: the first step is where it is without an earlier event; Resume is in view, 44 px, one tap, and holds", async (say) => {
    for (const ax of [false, true]) await open({ ax }, async (u) => {
      const name = ax ? "AX5" : "default";
      await u.at(V2.route); const plain = await u.tops(), without = plain[0];
      // The page's own "Ticked 8:16 AM" line, under the step's title, moves that step's box with or without an earlier event.
      await u.tick(4); const own = (await u.tops()).map((y, i) => y - plain[i]);
      await u.at(V2.route, V2.id, V2.steps, 7);
      const withOne = (await u.tops())[0], b = await box(u.resume());
      if (!b) return say(false, `${name}: no Resume; first step ${without} and ${withOne}`);
      const foot = await u.page.evaluate((y) => { let e = document.elementFromPoint(20, y); while (e.parentElement && e.getBoundingClientRect().width < innerWidth) e = e.parentElement; const r = e.getBoundingClientRect(); return Math.round(r.height); }, b.y + b.height / 2);
      say(without === withOne && b.y >= 0 && b.y + b.height <= SE.height && b.height >= 44 && b.width >= 44, `${name}: first step at ${without} without, ${withOne} with; Resume ${Math.round(b.width)}x${Math.round(b.height)} at y=${Math.round(b.y)}, footer ${foot} px`);
      const before = await u.tops();
      await u.tick(4); const during = await u.tops(), one = await u.ticked(), n = await u.saved();
      await u.tick(4); const back = await u.ticked(), again = await u.saved();
      say(one === "4" && n.length === 1 && Date.now() - n[0].startedAt < 6e4 && back === "none" && again[0].checked.join() === "1,2,3" && (await u.resume().count()) === 1 && during.every((y, i) => Math.abs(y - before[i] - own[i]) < 0.2), `${name}: a first tick starts a new event (${one}); taken back, the earlier one and Resume return; the steps above moved ${Math.round(during[2] - before[2])} px, its box ${Math.round(during[3] - before[3])} px (${Math.round(own[3])} px with no earlier event)`);
      const r = await box(u.resume()), x = r.x + r.width / 2, y = r.y + r.height / 2;
      await u.page.touchscreen.tap(x, y); await u.wait(150); await u.page.touchscreen.tap(x, y); await u.wait(600);
      const now = await u.ticked(), timer = await u.page.getByRole("timer").count(), copied = await u.count("Summary copied");
      await u.go(V2.route); const held = await u.ticked(); await u.go("/or");
      say(now === "1,2,3" && timer === 1 && !copied && held === now && (await u.count("Active events")) === 1, `${name}: Resume, double tapped: ${now}, timer ${timer}; after a reload ${held}; active on OR ${await u.count("Active events")}`);
    });
  }],
  v1: ["v1.0.0-only pages: Resume above the steps, on the first screen at the default text size; the first tick and its untick move no step; one tap resumes and holds", async (say) => {
    for (const ax of [false, true]) await open({ ax }, async (u) => {
      for (const id of V1_ONLY) {
        const route = `/appstore/crisis/${id}`;
        await u.at(route, id, v1Steps[id], 168);
        const b = await box(u.resume());
        if (!b) { say(false, `${id} ${ax ? "AX5" : "default"}: no Resume`); continue; }
        const before = await u.tops(), moved = async () => Math.max(...(await u.tops()).map((y, i) => Math.abs(y - before[i])));
        await u.tick(2); const one = await u.ticked(), by = await moved(), offer = await u.resume().count();
        await u.tick(2); const back = await u.ticked(), by2 = await moved();
        const kept = (await u.saved())[0]?.checked.length;
        await u.resume().first().click(); await u.wait(500); const now = await u.ticked();
        await u.go(route); const held = await u.ticked();
        say(one === "2" && !offer && by === 0 && by2 === 0 && back === "none" && kept === 3 && now === "1,2,3" && held === now && b.height >= 44 && b.y + b.height <= (ax ? Infinity : SE.height), `${id} ${ax ? "AX5" : "default"}: Resume by y=${Math.round(b.y + b.height)}; tick ${one} moved ${by} px, untick ${by2} px; Resume ${now}, after a reload ${held}`);
      }
    });
  }],
  refused: ["a Resume the phone could not save says so beside the button, wherever the page is scrolled; nothing moves under the finger, and Resume works once the phone saves again", async (say) => {
    for (const ax of [false, true]) for (const p of [V2, { route: "/appstore/crisis/or-fire", id: "or-fire", steps: v1Steps["or-fire"] }]) await open({ ax }, async (u) => {
      const name = `${p.id} ${ax ? "AX5" : "default"}`;
      await u.at(p.route, p.id, p.steps, 7);
      // The 2.0 page: at the dantrolene card, where the page's own notice is off the screen.
      if (p === V2) await u.el(/^Calculate/).evaluate((e) => e.scrollIntoView({ block: "center" })); else await u.resume().first().evaluate((e) => e.scrollIntoView({ block: "center" }));
      await u.wait(300); await u.refuse(true);
      const b = await box(u.resume()), tops = await u.tops();
      const tap = async () => { await u.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await u.wait(700); };
      await tap();
      const n = await box(u.notSaved()), after = await box(u.resume()), then = await u.tops(), ticks = await u.ticked();
      if (!n || !after) return say(false, `${name}: notice ${!!n}, Resume ${!!after}`);
      const seen = await u.notSaved().first().evaluate((e) => { const r = e.getBoundingClientRect(); return [r.top + 4, r.bottom - 4].every((y) => { const hit = document.elementFromPoint(r.left + 20, y); return !!hit && (e.contains(hit) || hit.contains(e)); }); });
      const words = await box(u.page.getByText("Earlier event", { exact: true }).filter({ visible: true }));
      // The 2.0 page: the room left for the steps, between the bar and the notice.
      const room = p === V2 ? n.y - 64 : Infinity;
      const gap = p === V2 ? words.y - (n.y + n.height) : n.y - (after.y + after.height), moved = p === V2 ? Math.max(...then.map((y, i) => Math.abs(y - tops[i]))) : 0;
      const alerts = await u.page.getByRole("alert").filter({ visible: true }).count();
      await u.refuse(false); await tap();
      const now = await u.ticked(), left = await u.notSaved().count();
      say((seen || (ax && p !== V2)) && gap >= 0 && gap < 60 && room >= 200 && alerts === 1 && Math.abs(after.y - b.y) < 0.5 && moved === 0 && ticks === "none" && now === "1,2,3" && !left, `${name}: notice at y=${Math.round(n.y)} to ${Math.round(n.y + n.height)}, ${Math.round(gap)} px from the row, in view ${seen}${p === V2 ? `, ${Math.round(room)} px left for the steps` : ""}, ${alerts} alert; Resume at y=${Math.round(b.y)} then ${Math.round(after.y)}, steps moved ${moved} px, ticks ${ticks}; saved on the next tap: ${now}, notices ${left}`);
    });
  }],
  open: ["a page left open 24 h shows no old ticks, weight or dose when looked at again; Resume brings the ticks back", async (say) => {
    for (const how of ["phone locked", "never locked"]) {
      const sleep = (u, h) => (how === "phone locked" ? u.away(h) : u.pass(h));
      await open({ clock: true }, async (u) => {
        await u.go(V2.route);
        for (const n of [1, 2]) await u.tick(n);
        const weight = u.page.getByRole("textbox").first();
        await weight.fill("70"); await u.page.getByText(/^Dantrium/).filter({ visible: true }).first().click(); await u.el(/^I confirmed/, "checkbox").click(); await u.el(/^Calculate/).click(); await u.wait(400);
        const dose = await u.count("Initial bolus amount"), was = await u.ticked();
        await sleep(u, 24);
        const now = `${await u.ticked()}, weight "${await weight.inputValue()}", ${await u.count("Initial bolus amount")} dose, ${await u.page.getByRole("timer").count()} timer, confirm ${await u.el(/^I confirmed/, "checkbox").getAttribute("aria-checked")}`;
        if (await u.resume().count()) await u.resume().first().click(); await u.wait(500);
        say(dose === 1 && was === "1,2" && now === 'none, weight "", 0 dose, 0 timer, confirm false' && (await u.ticked()) === "1,2" && !(await u.count("Initial bolus amount")), `2.0 page, ${how}: ${was} and ${dose} dose, then ${now}; Resume ${await u.ticked()}`);
      });
      await open({ clock: true }, async (u) => {
        await u.go(V2.route); const weight = u.page.getByRole("textbox").first(); await weight.fill("70");
        await sleep(u, 24); say((await weight.inputValue()) === "", `2.0 page with no event, ${how}: weight "${await weight.inputValue()}"`);
      });
      for (const id of ["high-spinal", "malignant-hyperthermia", "anaphylaxis"]) await open({ clock: true }, async (u) => {
        await u.go(`/appstore/crisis/${id}`);
        for (const n of [1, 2]) await u.tick(n);
        const slider = u.page.getByRole("slider"), mh = id === "malignant-hyperthermia";
        if (mh) { const b = await slider.first().boundingBox(); await u.page.mouse.click(b.x + b.width * 0.8, b.y + b.height / 2); await u.wait(200); }
        const kg = async () => (mh ? await u.page.getByText(/^\d+ kg$/).first().textContent() : ""), set = await kg(), was = await u.ticked();
        await sleep(u, 24); const now = await u.ticked(), then = await kg(), before = await u.tops();
        await u.tick(3); const one = await u.ticked(), by = Math.max(...(await u.tops()).map((y, i) => Math.abs(y - before[i])));
        await u.tick(3); if (await u.resume().count()) await u.resume().first().click(); await u.wait(500);
        say(was === "1,2" && now === "none" && one === "3" && by === 0 && (await u.ticked()) === "1,2" && (!mh || (set !== "70 kg" && then === "70 kg")), `v1 ${id}, ${how}: ${was} ${set}, then ${now} ${then}; a tick ${one}, moved ${by} px; taken back and Resume ${await u.ticked()}`);
      });
    }
    await open({ clock: true }, async (u) => {
      await u.at("/or", V2.id, V2.steps, 1); const was = await u.count("Active events");
      await u.el(/^Library/, "tab").click(); await u.pass(24); await u.page.goBack().catch(() => {}); await u.wait(300);
      if (!u.page.url().endsWith("/or")) await u.el(/^OR/, "tab").click(); await u.wait(500);
      say(was === 1 && !(await u.count("Active events")) && (await u.count(/^Earlier event, /)) === 1, `OR tab behind another tab: ${was} active, then ${await u.count("Active events")}`);
    });
  }],
  stack: ["a page kept under another tab, whose event another page replaced: no earlier weight, dose or tick time; its own event keeps them", async (say) => {
    // [hours on page A before it is left, hours away, whether the other page ticks]
    for (const [stay, gone, tick] of [[4, 2.5, true], [0, 25, true], [1, 1, false]]) await open({ clock: true }, async (u) => {
      const crisis = async (tab) => { await u.el(tab, "tab").click(); await u.wait(500); await u.el(/^Crisis/).click(); await u.wait(500); await u.el(/^Malignant hyperthermia/i).click(); await u.wait(700); };
      const dose = async () => `weight "${await u.page.getByRole("textbox").filter({ visible: true }).first().inputValue()}", ${await u.count("Initial bolus amount")} dose`;
      const times = async () => (await u.page.getByText(/^Ticked( |$)/).filter({ visible: true }).allTextContents()).join(", ") || "none";
      await u.go("/or"); await crisis(/^OR/);
      for (const n of [1, 2]) await u.tick(n);
      const own = await times();
      await u.page.getByRole("textbox").filter({ visible: true }).first().fill("100"); await u.page.getByText(/^Dantrium/).filter({ visible: true }).first().click(); await u.el(/^I confirmed/, "checkbox").click(); await u.el(/^Calculate/).click(); await u.wait(400);
      const was = await dose();
      if (stay) { await u.pass(stay); await u.page.mouse.click(4, 300); }
      await u.el(/^Today/, "tab").click(); await u.wait(400); await u.pass(gone);
      await crisis(/^Today/);
      const other = `${await u.ticked()}, ${await dose()}`;
      if (tick) await u.tick(1);
      do { await u.el(/^Back$/).click(); await u.wait(600); } while (!(await u.steps().count()));
      const back = `${await u.ticked()}, ${await dose()}, ${await times()}`;
      await u.page.evaluate(() => { window.copied = ""; navigator.clipboard.writeText = async (t) => { window.copied = t; }; });
      await u.el("Copy summary").click(); await u.wait(300);
      const line = (await u.page.evaluate(() => window.copied)).split("\n").filter((l) => /^\d/.test(l)).map((l) => l.replace(/^(\d+)\..*, ticked/, "$1")).join("; ");
      const want = tick ? /^1, weight "", 0 dose, Ticked$/ : /^1,2, weight "100", 1 dose, Ticked \d.*, Ticked \d/;
      say(was === 'weight "100", 1 dose' && want.test(back) && (tick ? line === "1 (time not kept)" : back.endsWith(own)), `${stay + gone} h, ${tick ? "a tick on the other page" : "nothing ticked there"}: page A ${was}, ${own}; page B ${other}; back on A ${back}; summary ${line}`);
    });
  }],
  work: ["ticks stay while someone works on the page past 6 h, and go once it is left and looked at again", async (say) => {
    for (const p of [V2, { route: "/appstore/crisis/high-spinal", id: "high-spinal", steps: v1Steps["high-spinal"] }]) await open({ clock: true }, async (u) => {
      await u.at(p.route, p.id, p.steps, 5.99);
      const read = [await u.ticked()];
      await u.pass(0.1); read.push(await u.ticked());
      await u.tick(4); read.push(await u.ticked());
      // Touches and no ticks, for 8 h more.
      for (let i = 0; i < 4; i++) { await u.pass(2); await u.page.mouse.click(4, 300); }
      read.push(await u.ticked());
      await u.away(0.01); read.push(await u.ticked());
      say(read.join(" ") === "1,2,3 1,2,3 1,2,3,4 1,2,3,4 none", `${p.id}: at 5.99 h, 6.1 h, a tick, 14 h, left and back: ${read.join(" | ")}`);
    });
  }],
  read: ["back on the page before 6 h, then read without a touch: ticks, weight and dose stay", async (say) => {
    for (const [away, read] of [[5.9, 0.15], [5.5, 0.55]]) for (const p of [V2, { route: "/appstore/crisis/high-spinal", id: "high-spinal" }, { route: "/appstore/crisis/anaphylaxis", id: "twin" }]) await open({ clock: true }, async (u) => {
      await u.go(p.route); await u.tick(1); await u.tick(2);
      if (p === V2) { await u.page.getByRole("textbox").first().fill("70"); await u.page.getByText(/^Dantrium/).filter({ visible: true }).first().click(); await u.el(/^I confirmed/, "checkbox").click(); await u.el(/^Calculate/).click(); await u.wait(300); }
      const now = async () => `${await u.ticked()}${p === V2 ? `, weight "${await u.page.getByRole("textbox").first().inputValue()}", ${await u.count("Initial bolus amount")} dose` : ""}`;
      const was = await now(); await u.away(away); const back = await now(); await u.pass(read);
      const after = await now();
      say(was === after && back === was && !(await u.resume().count()), `${p.id}, away ${away} h, then ${Math.round(read * 60)} min: ${was} -> ${after}`);
    });
  }],
  clock: ["the phone's clock set back while the page is open: new ticks show, and stay one event", async (say) => {
    for (const p of [V2, { route: "/appstore/crisis/high-spinal", id: "high-spinal" }, { route: "/appstore/crisis/anaphylaxis", id: "twin" }]) await open({ clock: true }, async (u) => {
      await u.go(p.route); await u.page.clock.setSystemTime((await u.page.evaluate(() => Date.now())) - 7 * H); await u.wait(300);
      for (const n of [1, 2, 3]) await u.tick(n);
      say((await u.ticked()) === "1,2,3" && !(await u.resume().count()), `${p.id}, 7 h back: ${await u.ticked()}`);
    });
  }],
  closed: ["v1.0.0 page: a new event left for 7 h is named once, with no box about the one closed before it", async (say) => {
    await open({ clock: true }, async (u) => {
      await u.at("/appstore/crisis/or-fire", "or-fire", v1Steps["or-fire"], 2); await u.el("Start a new event").click(); await u.wait(400); await u.tick(4); await u.away(7);
      say((await u.resume().count()) === 1 && (await u.page.getByText(/Closed the event/).count()) === 0 && (await u.ticked()) === "none", `ticks ${await u.ticked()}, Resume ${await u.resume().count()}, closed box ${await u.page.getByText(/Closed the event/).count()}`);
    });
  }],
  axe: ["with an earlier event: axe (WCAG A and AA) finds nothing, and every control is 44 px or more", async (say) => {
    const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js", { paths: [path.join(__dirname, "..", "expo")] }), "utf8");
    for (const scheme of ["light", "dark"]) await open({ scheme }, async (u) => {
      for (const [route, id, steps] of [[V2.route, V2.id, V2.steps], ["/appstore/crisis/or-fire", "or-fire", v1Steps["or-fire"]], ["/or", "or-fire", v1Steps["or-fire"]]]) for (const after of ["", ", after a new tick", ", Resume not saved"]) {
        if (after && route === "/or") continue;
        await u.at(route, id, steps, 7); if (after.endsWith("tick")) await u.tick(1);
        if (after.endsWith("saved")) { await u.refuse(true); await u.resume().first().click(); await u.wait(500); }
        await u.page.evaluate(axe);
        const found = await u.page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] })).violations.map((v) => `${v.id} ${v.nodes.length}`));
        const small = await u.page.evaluate(() => [...document.querySelectorAll("[role=button],[role=checkbox],[role=slider],input,a[href]")].filter((e) => e.checkVisibility({ checkOpacity: true }) && !e.closest("[aria-hidden=true]")).map((e) => [e.getBoundingClientRect(), e]).filter(([b]) => b.width && (b.width < 44 || b.height < 44)).map(([b, e]) => `${(e.getAttribute("aria-label") || e.textContent).slice(0, 30)} ${Math.round(b.width)}x${Math.round(b.height)}`));
        say(!found.length && !small.length, `${route}${after}, ${scheme}: axe ${found.join(", ") || 0}, small targets ${small.join(", ") || 0}`);
      }
    });
  }],
};

async function shots() {
  /** At AX5 the v1 title card fills the first screen: this brings the Resume button there, or the words of its row. */
  const show = async (u) => {
    const at = (await u.resume().count()) ? u.resume().first() : u.page.getByText(/^(Earlier event|Closed the event started)/).filter({ visible: true }).first();
    if (await at.count()) await at.evaluate((e) => { const b = e.getBoundingClientRect(); if (b.bottom > innerHeight - 90) e.scrollIntoView({ block: "center" }); }); await u.wait(300);
  };
  for (const [name, o] of Object.entries({ "se-light": {}, "se-dark": { scheme: "dark" }, "promax-light": { size: MAX }, "promax-dark": { size: MAX, scheme: "dark" }, "se-ax5": { ax: true } })) await open(o, async (u) => {
    await u.at(V2.route, V2.id, V2.steps, 7); await u.shot(`mh-7h-${name}`);
    if (await u.resume().count()) { await u.resume().first().click(); await u.wait(500); await u.shot(`mh-resumed-${name}`); }
    // At the dantrolene card, far from the page's own notice.
    await u.at(V2.route, V2.id, V2.steps, 7); await u.el(/^Calculate/).evaluate((e) => e.scrollIntoView({ block: "center" })); await u.refuse(true);
    if (await u.resume().count()) { await u.resume().first().click(); await u.wait(500); await u.shot(`mh-resume-not-saved-${name}`); }
    await u.at("/appstore/crisis/or-fire", "or-fire", v1Steps["or-fire"], 7); await u.refuse(true);
    if (await u.resume().count()) { await u.resume().first().click(); await u.wait(500); await u.notSaved().first().evaluate((e) => { if (e.getBoundingClientRect().bottom > innerHeight - 20) e.scrollIntoView({ block: "center" }); }); await u.wait(300); await u.shot(`v1-fire-resume-not-saved-${name}`); }
    await u.at("/appstore/crisis/or-fire", "or-fire", v1Steps["or-fire"], 7); await show(u); await u.shot(`v1-fire-7h-${name}`);
    await u.tick(1); await show(u); await u.shot(`v1-fire-new-event-${name}`);
    await u.at("/appstore/crisis/or-fire", "or-fire", v1Steps["or-fire"], 7);
    if (await u.resume().count()) { await u.resume().first().click(); await u.wait(500); await show(u); await u.shot(`v1-fire-resumed-${name}`); }
    await u.at("/or", "or-fire", v1Steps["or-fire"], 7);
    const row = u.page.getByText(/^Earlier event, |^Active events$/).filter({ visible: true }).first();
    if (await row.count()) await row.evaluate((e) => e.scrollIntoView({ block: "center" })); await u.wait(300);
    await u.shot(`or-7h-${name}`);
    // The twin of a 2.0 page keeps its ticks on the screen only, so its earlier event comes from the clock.
    await open({ ...o, clock: true }, async (v) => {
      await v.go("/appstore/crisis/malignant-hyperthermia"); for (const n of [1, 2]) await v.tick(n);
      await v.away(24); await show(v); await v.shot(`v1-twin-24h-${name}`);
      if (await v.resume().count()) { await v.resume().first().click(); await v.wait(500); await v.page.getByText(/^Steps \(/).filter({ visible: true }).first().evaluate((e) => { if (e.getBoundingClientRect().bottom > innerHeight - 200) e.scrollIntoView({ block: "center" }); }); await v.wait(300); await v.shot(`v1-twin-resumed-${name}`); }
    });
  });
}

(async () => {
  scene = Object.fromEntries(Object.entries(sceneSeed("demo")).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  await new Promise((r) => server.listen(PORT, r));
  base = `http://localhost:${server.address().port}`;
  browser = await chromium.launch();
  // The v1.0.0 step ids, read from what three ticks save.
  await open({}, async (u) => { for (const id of V1_ONLY) { await u.at(`/appstore/crisis/${id}`); for (const n of [1, 2, 3]) await u.tick(n); v1Steps[id] = (await u.saved())[0].checked; } });
  let bad = 0, all = 0;
  for (const [name, [what, fn]] of Object.entries(checks)) {
    if (only && !only.includes(name)) continue;
    console.log(`${name}: ${what}`);
    const say = (ok, text) => { all++; if (!ok) bad++; console.log(`  ${ok ? "OK  " : "FAIL"} ${text}`); };
    await fn(say).catch((e) => say(false, e.message.split("\n").slice(0, 3).join(" ")));
  }
  if (shotDir) await shots();
  console.log(`${all - bad} of ${all} passed`);
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
})();
