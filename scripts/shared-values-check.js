#!/usr/bin/env node
// U4.8 (S-092, D-108): cross-tool values on the web export, iPhone SE size, light. Off by default (no chip); after
// Preferences "Offer these values in other tools" is set on, a weight typed in /tool/fluid is offered as a chip with
// its entry time in /tool/ebv and /tool/local-max, and one tap fills that field. A spy over localStorage and
// sessionStorage (the web's AsyncStorage) records every write during the flow: none may hold the value. The chip is
// gone after the tool's Reset inputs, after Clear shared values, after the setting is turned off and after a reload;
// /or/crisis/mh never shows one. The lock clear is covered by tests/shared-values.test.ts (the web has no lock); the
// away clear (fix a) runs here, since the web cannot lock: the page is hidden, the clock moved on, and shown again.
// Fix (b): a value typed the day before says "entered yesterday". Fix (target, AX5): the Clear link is at least 44 px
// tall, and at AX5 (3.571) no line of the chip starts with an orphan "·". S-225: a field left after the values were
// cleared (away, Clear) gives nothing back, and a chip's fill keeps its first time.
// Usage: node scripts/shared-values-check.js expo/dist (exits 1 on a failure). Synthetic values only, no network.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
let failed = 0;
const say = (ok, what) => {
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
const WEIGHT = "73.4";
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce", colorScheme: "light" });
  // Every storage write, kept in the page's window and read back before each navigation (a goto starts a new window).
  await context.addInitScript(() => {
    window.__writes = [];
    for (const name of ["localStorage", "sessionStorage"]) {
      const store = window[name];
      const set = store.setItem.bind(store);
      store.setItem = (k, v) => {
        window.__writes.push(`${name} ${k} ${String(v)}`);
        return set(k, v);
      };
    }
  });
  // Off-site requests are refused, so nothing leaves the page.
  await context.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const page = await context.newPage();
  const writes = [];
  const collect = async () => writes.push(...(await page.evaluate(() => window.__writes.splice(0)).catch(() => [])));
  // In-app navigation keeps the module's memory (a goto would reload the bundle, as a relaunch does).
  const go = async (route) => {
    await collect();
    await page.evaluate((r) => window.history.pushState({}, "", r), route);
    await page.evaluate(() => window.dispatchEvent(new PopStateEvent("popstate")));
    await page.waitForTimeout(900);
    if (new URL(page.url()).pathname !== route) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);
    }
  };
  const visible = (loc) => loc.filter({ visible: true });
  const button = (name) => visible(page.getByRole("button", { name, exact: true }));
  const chips = () => visible(page.getByRole("button", { name: / · entered (?:yesterday |\w{3} \d{1,2} \w{3}(?: \d{4})?, )?\d{1,2}:\d{2}\s[AP]M$/ }));
  // The page's clock moved on by `ms` (Date.now only, as the chip and the away rule read it); a reload resets it.
  const clockOn = (ms) => page.evaluate((d) => { const r = Date.now; Date.now = () => r() + d; }, ms);
  // Gas leaves the front (the page hidden: react-native-web's AppState says "background") and comes back.
  const visibility = (state) => page.evaluate((v) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
  const weightField = () => visible(page.getByLabel(/weight in kg$/i)).first();
  const setPref = async (v) => {
    await go("/today/about");
    const fold = visible(page.getByRole("button", { name: /Appearance: theme/ })).first();
    if ((await fold.getAttribute("aria-expanded")) !== "true") await fold.click();
    await page.waitForTimeout(300);
    await button(`Offer these values in other tools: ${v === "on" ? "On" : "Off"}`).first().click();
    await page.waitForTimeout(500);
  };
  await page.goto(base + "/today", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);

  // Off by default: a weight typed in fluid is not offered in EBV.
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await go("/tool/ebv");
  say((await chips().count()) === 0, `off by default: /tool/ebv shows ${await chips().count()} chips`);
  const prefRow = async () => {
    await go("/today/about");
    const fold = visible(page.getByRole("button", { name: /Appearance: theme/ })).first();
    if ((await fold.getAttribute("aria-expanded")) !== "true") await fold.click();
    await page.waitForTimeout(300);
    const row = visible(page.getByRole("button", { name: /^Offer these values in other tools: (On|Off)$/ }));
    const names = await row.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") || e.textContent));
    const pressed = await visible(page.getByRole("button", { name: "Offer these values in other tools: Off", exact: true })).getAttribute("aria-pressed").catch(() => null);
    return { pressed, names };
  };
  const { pressed: offPressed, names: prefNames } = await prefRow();
  say(offPressed === "true", `Preferences shows "Offer these values in other tools" Off by default (pressed ${offPressed})`);
  // On | Off, the order Haptics uses on the same screen.
  const hapticNames = await visible(page.getByRole("button", { name: /^Haptics: (On|Off)$/ })).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") || e.textContent));
  const order = (names) => names.map((n) => (/On$/.test(String(n).trim()) ? "On" : "Off")).join("|");
  say(order(prefNames) === "On|Off" && order(hapticNames) === "On|Off", `option order: setting ${order(prefNames)}, Haptics ${order(hapticNames)}`);

  // On: typed in fluid, offered in EBV and local-max with the time, one tap fills.
  await setPref("on");
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await page.waitForTimeout(300);
  for (const route of ["/tool/ebv", "/tool/local-max"]) {
    await go(route);
    const chip = chips();
    const label = (await chip.count()) ? await chip.first().innerText() : "";
    const before = await weightField().inputValue();
    say(new RegExp(`^${WEIGHT.replace(".", "\\.")}\\skg\\s·\\sentered\\s\\d{1,2}:\\d{2}\\s[AP]M$`).test(label.trim()) && before === "",
      `${route}: chip "${label.trim()}", field empty before the tap (${JSON.stringify(before)})`);
    const notice = await visible(page.getByText("Check against the chart", { exact: true })).count();
    say(notice === 1, `${route}: "Check against the chart" beside the chip (${notice})`);
    if (label) await chip.first().click();
    await page.waitForTimeout(300);
    const after = await weightField().inputValue();
    say(after === WEIGHT && (await chips().count()) === 0, `${route}: one tap fills ${JSON.stringify(after)}; the chip goes`);
  }

  // A field already typed in is never overwritten without a tap: body takes 30 to 250 kg, so a typed 25 is not kept,
  // stays in the field, and the kept 73.4 is offered beside it.
  await go("/tool/body");
  await weightField().fill("25");
  await page.waitForTimeout(500);
  const typed = await weightField().inputValue(), offeredOver = await chips().count();
  const overLabel = offeredOver ? (await chips().first().innerText()).trim() : "";
  say(typed === "25" && offeredOver === 1 && overLabel.startsWith(WEIGHT),
    `/tool/body: typed 25 stays ${JSON.stringify(typed)} with ${offeredOver} chip offering ${JSON.stringify(overLabel)}`);

  // Fix (backspace): typed key by key in fluid it is offered; deleted key by key in the field that gave it, neither the
  // value nor any fragment of it ("73.", "73", "7") is offered.
  const typeKeys = async () => {
    await go("/tool/fluid");
    const field = weightField();
    await field.click();
    await field.fill("");
    await field.pressSequentially(WEIGHT, { delay: 40 });
    await page.waitForTimeout(300);
  };
  await typeKeys();
  await go("/tool/ebv");
  const keyed = (await chips().count()) ? (await chips().first().innerText()).trim() : "";
  await typeKeys();
  for (let i = 0; i < WEIGHT.length; i++) await page.keyboard.press("Backspace", { delay: 40 });
  await page.waitForTimeout(300);
  const emptied = await weightField().inputValue();
  await go("/tool/ebv");
  const afterBackspace = await chips().count();
  await go("/tool/local-max");
  const afterBackspace2 = await chips().count();
  say(keyed.startsWith(WEIGHT) && emptied === "" && afterBackspace === 0 && afterBackspace2 === 0,
    `backspace: typed key by key /tool/ebv offered ${JSON.stringify(keyed)}; after ${WEIGHT.length} backspaces in fluid (${JSON.stringify(emptied)}) /tool/ebv shows ${afterBackspace}, /tool/local-max ${afterBackspace2} chips`);
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await page.waitForTimeout(300);

  // Reset inputs clears (the chip was there on a fresh tool first).
  await go("/tool/burns");
  const beforeReset = await chips().count();
  await button("Reset inputs").first().click();
  await page.waitForTimeout(300);
  await go("/tool/block-plan");
  say(beforeReset === 1 && (await chips().count()) === 0,
    `Reset inputs: /tool/burns offered ${beforeReset} before; /tool/block-plan shows ${await chips().count()} after`);

  // Clear shared values clears.
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await go("/tool/ebv");
  const offered = await chips().count();
  // Fix (hierarchy): the link sits in the chip's row (beside it, or on the line under it where the row wraps at SE
  // width), start-aligned, not centred on a row of its own; and only one Clear shared values on the page.
  const chipBox = await chips().first().boundingBox();
  const linkBox = await button("Clear shared values").first().boundingBox();
  const resetBox = await button("Reset inputs").first().boundingBox();
  const gap = chipBox && linkBox ? Math.round(linkBox.y - chipBox.y) : NaN;
  const links = await button("Clear shared values").count();
  const rowOk = !!chipBox && !!linkBox && gap >= 0 && gap <= chipBox.height + 8 && linkBox.x < chipBox.x + chipBox.width + 200
    && (linkBox.y + linkBox.height / 2) < resetBox.y && links === 1;
  say(rowOk, `Clear shared values in the chip row: ${gap} px below the chip's top (chip ${chipBox && Math.round(chipBox.height)} px tall), x ${linkBox && Math.round(linkBox.x)} vs chip x ${chipBox && Math.round(chipBox.x)}, ${links} on the page`);
  say(!!linkBox && linkBox.height >= 44, `Clear shared values target: ${linkBox && Math.round(linkBox.height)} px tall (44 or more)`);
  await button("Clear shared values").first().click();
  await page.waitForTimeout(300);
  say(offered === 1 && (await chips().count()) === 0, `Clear shared values: ${offered} chip before, ${await chips().count()} after`);

  // Fix (AX5): every text in the chip at 3.571 times its size, as scripts/dynamic-type-check.js scales; the "·" is
  // never the first thing on a line (it sits on the line of the character before it).
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await go("/tool/ebv");
  const dot = await chips().first().evaluate((chip) => {
    for (const el of chip.querySelectorAll("*")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const s = getComputedStyle(el);
      el.style.fontSize = `${parseFloat(s.fontSize) * 3.571}px`;
      if (s.lineHeight !== "normal") el.style.lineHeight = `${parseFloat(s.lineHeight) * 3.571}px`;
    }
    const walker = document.createTreeWalker(chip, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const chars = nodes.flatMap((n) => [...n.textContent].map((c, i) => ({ n, i, c })));
    const at = chars.findIndex((x) => x.c === "·");
    const rect = (x) => { const r = document.createRange(); r.setStart(x.n, x.i); r.setEnd(x.n, x.i + 1); return r.getBoundingClientRect(); };
    const prev = chars.slice(0, at).reverse().find((x) => x.c.trim());
    const d = rect(chars[at]), p = rect(prev);
    const lines = new Set(chars.filter((x) => x.c.trim()).map((x) => Math.round(rect(x).bottom))).size;
    return { same: Math.abs(d.bottom - p.bottom) < 2, prev: prev.c, lines };
  });
  say(dot.same && dot.lines > 1, `AX5: the chip wraps to ${dot.lines} lines and "·" stays on the line of "${dot.prev}"`);
  await go("/tool/burns");

  // Fix (b): a value typed yesterday names its day. The clock moves on a day; the chip says "entered yesterday".
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await clockOn(24 * 60 * 60_000);
  await go("/tool/ebv");
  const dayLabel = (await chips().count()) ? (await chips().first().getAttribute("aria-label")) || "" : "";
  const dayShown = (await chips().count()) ? (await chips().first().innerText()).trim() : "";
  say(/· entered yesterday \d{1,2}:\d{2}\s[AP]M$/.test(dayLabel.replace(/\s+/g, " ")) && dayShown.replace(/\s+/g, " ") === dayLabel.replace(/\s+/g, " "),
    `a day later: chip shows "${dayShown}", spoken "${dayLabel}"`);

  // Fix (a): the web cannot lock (canLock false), yet a return after the lock's timeout (5 minutes, the default)
  // away clears. A minute away keeps the values; five minutes away clears them.
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await go("/tool/ebv");
  await visibility("hidden");
  await clockOn(60_000);
  await visibility("visible");
  await page.waitForTimeout(300);
  const afterMinute = await chips().count();
  await visibility("hidden");
  await clockOn(5 * 60_000);
  await visibility("visible");
  await page.waitForTimeout(300);
  const afterFive = await chips().count();
  say(afterMinute === 1 && afterFive === 0, `away: ${afterMinute} chip after 1 minute away, ${afterFive} after 5 minutes away (no lock on the web)`);

  // S-225: a field still focused when the values are cleared gives nothing back when it is left, and a chip's fill
  // keeps the time the value was first typed. Taps are sent as clicks that leave the focus where it is, as on iOS.
  const offers = async () => ((await chips().count()) ? (await chips().first().innerText()).replace(/\s+/g, " ").trim() : "none");
  const heightField = () => visible(page.getByLabel(/height in cm$/i)).first();
  const typeIn = async (field, text) => {
    await field.click();
    await field.fill("");
    await field.pressSequentially(text, { delay: 40 });
    await page.waitForTimeout(200);
  };
  const leave = async (field) => {
    await field.evaluate((e) => e.blur());
    await page.waitForTimeout(200);
  };
  const tapKeepingFocus = async (loc) => {
    await loc.first().evaluate((e) => e.click());
    await page.waitForTimeout(200);
    return page.evaluate(() => document.activeElement.tagName);
  };
  await go("/tool/fluid");
  await typeIn(weightField(), WEIGHT);
  await visibility("hidden");
  await clockOn(6 * 60 * 60_000);
  await visibility("visible");
  await page.waitForTimeout(300);
  await leave(weightField());
  await go("/tool/ebv");
  const afterAway = await offers();
  say(afterAway === "none", `typed, away 6 hours, then left: /tool/ebv offers ${afterAway}`);

  await go("/tool/lung-protective");
  await typeIn(heightField(), "170");
  await go("/tool/body");
  await typeIn(weightField(), "82");
  const clearFocus = await tapKeepingFocus(button("Clear shared values"));
  await leave(weightField());
  await go("/tool/ebv");
  const afterClear = await offers();
  say(clearFocus === "INPUT" && afterClear === "none", `typed, Clear with the field focused (${clearFocus}), then left: /tool/ebv offers ${afterClear}`);

  await go("/tool/lung-protective");
  await button("Reset inputs").first().click(); // only the height is kept, so the one chip in body is the height's
  await typeIn(heightField(), "170");
  await leave(heightField());
  await clockOn(24 * 60 * 60_000);
  await go("/tool/body");
  await typeIn(heightField(), "1");
  const chipFocus = await tapKeepingFocus(chips());
  const filled = await heightField().inputValue();
  await leave(heightField());
  await go("/tool/lung-protective");
  await heightField().fill("");
  await page.waitForTimeout(200);
  const afterChip = await offers();
  say(chipFocus === "INPUT" && filled === "170" && /^170 cm · entered yesterday /.test(afterChip),
    `a day-old chip tapped after one key (${chipFocus}, filled ${filled}), then left: /tool/lung-protective offers ${afterChip}`);

  // The crisis page never offers one.
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await go("/or/crisis/mh");
  const crisisChips = await visible(page.getByText(/ · entered /)).count();
  say(crisisChips === 0, `/or/crisis/mh shows ${crisisChips} "entered" chips`);

  // Turning the setting off clears; on again, nothing comes back.
  await setPref("off");
  await setPref("on");
  await go("/tool/ebv");
  say((await chips().count()) === 0, `after the setting off and on: /tool/ebv shows ${await chips().count()} chips`);

  // A reload (the app closed and opened) clears: memory only.
  await go("/tool/fluid");
  await weightField().fill(WEIGHT);
  await go("/tool/ebv");
  const beforeReload = await chips().count();
  await collect();
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  say(beforeReload === 1 && (await chips().count()) === 0, `reload: ${beforeReload} chip before, ${await chips().count()} after`);

  await collect();
  const leaked = writes.filter((w) => w.includes(WEIGHT));
  const prefs = writes.filter((w) => /shareToolValues/.test(w)).length;
  say(writes.length > 0 && prefs > 0 && leaked.length === 0,
    `storage spy: ${writes.length} writes (${prefs} carry the preference), ${leaked.length} hold ${WEIGHT}${leaked.length ? `: ${leaked[0].slice(0, 120)}` : ""}`);
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
});
