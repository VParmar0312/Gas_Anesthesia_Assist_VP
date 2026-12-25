/**
 * Craft program C0a step 3: nothing stands between a cold start and a crisis page.
 *
 * Why: over-the-air updates were added (expo-updates). A crisis aid must open with no network and no wait, with the app
 * lock on, inside the 2-tap budget of ops/design/IA.md §4.
 *
 * What this checks on the web export, with every request outside the export refused at once (as in airplane mode):
 *   1. A cold start (a new page: nothing in memory, the phone's storage kept) at the app's own start address reaches
 *      each of the 13 crisis protocols in 2 taps: the Crisis chip on Today, then the protocol's row. Reached means the
 *      protocol's own heading is on screen at the protocol's address, with no page error and no console error, within
 *      --max-ms (default 6000) of the start. A resident who set Gas to open on Plan is covered too (the bar's Crisis).
 *   2. The first launch ever (empty storage): the Crisis chip is on Today's first screen, above the tab bar, and can be
 *      tapped without putting anything away first.
 *   3. Nothing asked for the network: a request or a socket that tries to leave the export fails the run.
 *   4. The app lock (the web has none): expo/tests/crisis-offline-lock.test.ts is run from here. It reads the lock's
 *      own rules and the screens' source: a locked Today still draws the Crisis chip outside the lock, the crisis list
 *      and pages are never covered, and no update check can hold the launch.
 * What it cannot show: a drawn locked screen, the native tab bar, a network that accepts and never answers, or a real
 * iPhone in airplane mode. Those are phone checks: ops/TESTFLIGHT-REVIEW.md items 461 and 462.
 *
 * Run from the repository root after `cd expo && npx expo export --platform web`:
 *   NODE_PATH="$PWD/expo/node_modules" node scripts/offline-crisis-check.js expo/dist [--skip-lock-test] [--max-ms 6000]
 * Exit 0 only when every part that ran passed; the last line says which parts ran.
 */
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { chromium } = require("playwright");
const offlinePage = require("./offline-page");
const waitForScreen = require("./wait-for-screen");

const BUDGET = 2; // taps, ops/design/IA.md §4
// iPhone SE, the smallest screen Gas budgets for; the same settings scripts/offline-page.js gives a page.
const PHONE = { viewport: { width: 375, height: 667 }, reducedMotion: "reduce", serviceWorkers: "block" };
const maxAt = process.argv.indexOf("--max-ms");
const MAX_MS = maxAt > 0 ? Number(process.argv[maxAt + 1]) : 6000;
if (!(MAX_MS > 0)) {
  console.error("--max-ms needs a number of milliseconds");
  process.exit(2);
}
// The 13 protocols as the list shows them, with the address each opens. expo/tests/crisis-offline-lock.test.ts compares
// this list with the one the app draws (content/catalog.ts crisisEntries, content/crisisList.ts), so a new protocol
// cannot go unchecked.
const PROTOCOLS = [
  ["Malignant hyperthermia", "/or/crisis/mh"],
  ["Local anesthetic systemic toxicity", "/or/crisis/last"],
  ["Perioperative anaphylaxis", "/or/crisis/anaphylaxis"],
  ["Difficult / failed airway", "/or/crisis/failed-airway"],
  ["Major hemorrhage", "/or/crisis/hemorrhage"],
  ["Unexpected hypoxia", "/or/crisis/hypoxia"],
  ["Cardiac arrest", "/or/crisis/arrest"],
  ["High / Total Spinal", "/appstore/crisis/high-spinal"],
  ["Intraoperative Pulmonary Embolism", "/appstore/crisis/pulmonary-embolism"],
  ["Fire in the Operating Room", "/appstore/crisis/or-fire"],
  ["Severe Bronchospasm", "/appstore/crisis/bronchospasm-severe"],
  ["Difficult Extubation", "/appstore/crisis/difficult-extubation"],
  ["Venous Air Embolism (VAE)", "/appstore/crisis/venous-air-embolism"],
];
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const chip = (page) => page.getByRole("button", { name: "Crisis scenarios", exact: true }).filter({ visible: true }).first();
const pathOf = (page) => new URL(page.url()).pathname;

/**
 * A page of the export with the network refused. `seen` collects what must stay empty: every request or socket that
 * tried to leave the export, and every console error (a render error an error boundary caught raises no page error).
 */
async function coldPage(context, seen) {
  const { page, errors, go, origin } = await offlinePage(context);
  // The app's own start address: scripts/offline-page.js serves files only, so "/" is given index.html here.
  await page.route(`${origin}/`, (route) => route.fulfill({ path: path.join(path.resolve(process.argv[2] || "expo/dist"), "index.html") }));
  page.on("request", (r) => {
    if (new URL(r.url()).origin !== origin) seen.outside.push(r.url().slice(0, 100));
  });
  page.on("websocket", (w) => seen.outside.push(w.url().slice(0, 100)));
  const consoleErrors = [];
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text().split("\n")[0].slice(0, 140));
  });
  return { page, errors, consoleErrors, go };
}

/** Tap a protocol's row, then wait until that protocol is really on screen: its own heading, at its own address. */
async function openProtocol(page, title, target) {
  const row = page.getByRole("button", { name: new RegExp(`^${escape(title)}`) }).filter({ visible: true }).first();
  await row.click({ timeout: 10000 });
  await page.waitForURL((u) => new URL(u).pathname === target, { timeout: 8000 });
  await page.getByRole("heading", { name: title, exact: true }).filter({ visible: true }).first().waitFor({ timeout: 8000 });
  if (pathOf(page) !== target) throw new Error(`the page left ${target} for ${pathOf(page)}`);
}

/** Put the one-time first-run cards away, as a resident who has used Gas before has (not counted as taps). */
async function settle(page, choose) {
  const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
  if (await notNow.waitFor({ timeout: 4000 }).then(() => true, () => false)) {
    await notNow.click();
    await notNow.waitFor({ state: "hidden", timeout: 4000 }).catch(() => {});
  }
  const question = page.getByText("How will you use Gas?").filter({ visible: true }).first();
  if (await question.waitFor({ timeout: 4000 }).then(() => true, () => false)) {
    // Gas ignores a second tap that follows a first within a moment (its double-tap guard), as no person taps that
    // fast: wait as a person would, and tap again if the card is still there.
    for (let i = 0; i < 3 && (await question.isVisible().catch(() => false)); i++) {
      await page.waitForTimeout(900);
      await page.getByRole("button", { name: new RegExp(`^${escape(choose)}`) }).filter({ visible: true }).first().click();
      await question.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
    }
  }
}

(async () => {
  const browser = await chromium.launch();
  const failures = [];
  const seen = { outside: [] };
  const times = [];
  try {
    // 2. The first launch ever, before anything is put away.
    {
      const context = await browser.newContext(PHONE);
      const { page, errors, consoleErrors, go } = await coldPage(context, seen);
      await go("/");
      await page.waitForURL((u) => new URL(u).pathname === "/today", { timeout: 15000 });
      await waitForScreen(page, "/today");
      const c = chip(page);
      await c.waitFor({ timeout: 10000 });
      const box = await c.boundingBox();
      const bar = await page.getByRole("tablist").filter({ visible: true }).first().boundingBox();
      const onFirstScreen = !!box && !!bar && box.y + box.height <= bar.y;
      await c.click({ timeout: 5000 });
      await page.waitForURL((u) => new URL(u).pathname === "/or/crisis", { timeout: 8000 });
      await page.getByRole("heading", { name: "Crisis scenarios", exact: true }).filter({ visible: true }).first().waitFor({ timeout: 8000 });
      const rows = [];
      for (const [title] of PROTOCOLS) rows.push(await page.getByRole("button", { name: new RegExp(`^${escape(title)}`) }).filter({ visible: true }).count());
      const listed = rows.filter((n) => n === 1).length;
      console.log(`first launch ever: Gas opens on ${pathOf(page) === "/or/crisis" ? "Today" : "?"}; the Crisis chip is ${onFirstScreen ? "on the first screen, above the tab bar" : "NOT on the first screen"}; 1 tap opens the list; ${listed} of ${PROTOCOLS.length} protocols listed once; errors ${errors.length + consoleErrors.length}`);
      if (!onFirstScreen) failures.push("first launch: the Crisis chip is not whole above the tab bar (375x667)");
      if (listed !== PROTOCOLS.length) failures.push(`first launch: ${listed} of ${PROTOCOLS.length} protocols are listed once on the crisis list`);
      if (errors.length || consoleErrors.length) failures.push(`first launch: ${errors[0] || consoleErrors[0]}`);
      await context.close();
    }
    // 1. Cold starts of a phone that has been used: each protocol from the app's own start in 2 taps.
    const context = await browser.newContext(PHONE);
    {
      const { page, go } = await coldPage(context, seen);
      await go("/today");
      await waitForScreen(page, "/today");
      await settle(page, "Skip");
      await page.close();
    }
    for (const [title, target] of PROTOCOLS) {
      const { page, errors, consoleErrors, go } = await coldPage(context, seen); // a new page: a cold start with the storage kept
      const t0 = Date.now();
      let taps = 0;
      let detail = "";
      try {
        await go("/");
        await page.waitForURL((u) => new URL(u).pathname === "/today", { timeout: 15000 });
        await waitForScreen(page, "/today");
        await chip(page).click({ timeout: 10000 });
        taps += 1;
        await openProtocol(page, title, target);
        taps += 1;
      } catch (e) {
        detail = String(e.message).split("\n")[0].slice(0, 140);
      }
      const ms = Date.now() - t0;
      times.push(ms);
      if (!detail && (errors.length || consoleErrors.length)) detail = `error on the page: ${errors[0] || consoleErrors[0]}`;
      if (!detail && ms > MAX_MS) detail = `took ${ms} ms, over the ${MAX_MS} ms bound`;
      const ok = !detail && taps <= BUDGET;
      console.log(`${ok ? "ok  " : "FAIL"} cold start -> ${title}: ${taps} taps, ${ms} ms${detail ? `, ${detail}` : ""}`);
      if (!ok) failures.push(`${title}: ${detail || `${taps} taps`}`);
      await page.close();
    }
    await context.close();
    // A resident who told Gas they prepare tomorrow's cases: Gas opens on Plan, where the bar holds Crisis.
    {
      const planner = await browser.newContext(PHONE);
      const first = await coldPage(planner, seen);
      await first.go("/today");
      await waitForScreen(first.page, "/today");
      await settle(first.page, "Prepare tomorrow's cases");
      // The answer is stored a moment after the tap: wait for it, or the next start would not know it.
      await first.page
        .waitForFunction(() => /"use":"planner"/.test(localStorage.getItem("gas:preferences:v1") || ""), null, { timeout: 8000 })
        .catch(() => {});
      await first.page.close();
      const { page, errors, consoleErrors, go } = await coldPage(planner, seen);
      const [title, target] = PROTOCOLS[0];
      const t0 = Date.now();
      let detail = "";
      let opened = "";
      try {
        await go("/");
        await page.waitForURL((u) => new URL(u).pathname === "/plan", { timeout: 10000 }).catch(() => {});
        opened = pathOf(page);
        if (opened !== "/plan") throw new Error(`Gas opened on ${opened}, not on Plan: the use question was not answered as a Planner`);
        await waitForScreen(page, "/plan");
        await page.getByRole("button", { name: "Crisis", exact: true }).filter({ visible: true }).first().click({ timeout: 10000 });
        await openProtocol(page, title, target);
      } catch (e) {
        detail = String(e.message).split("\n")[0].slice(0, 140);
      }
      const ms = Date.now() - t0;
      if (!detail && (errors.length || consoleErrors.length)) detail = `error on the page: ${errors[0] || consoleErrors[0]}`;
      if (!detail && ms > MAX_MS) detail = `took ${ms} ms, over the ${MAX_MS} ms bound`;
      console.log(`${detail ? "FAIL" : "ok  "} cold start on Plan -> ${title}: 2 taps (the bar's Crisis, then the row), ${ms} ms${detail ? `, ${detail}` : ""}`);
      if (detail) failures.push(`from Plan: ${detail}`);
      await planner.close();
    }
  } finally {
    await browser.close();
  }
  // 3. Nothing may ask for the network.
  const origins = [...new Set(seen.outside.map((u) => { try { return new URL(u).origin; } catch { return u; } }))];
  console.log(`requests and sockets that tried to leave the export: ${seen.outside.length}${origins.length ? ` (${origins.join(", ")})` : ""}`);
  if (seen.outside.length) failures.push(`${seen.outside.length} requests tried to leave the export: ${origins.join(", ")}`);
  if (times.length) console.log(`slowest cold start to a protocol: ${Math.max(...times)} ms (bound ${MAX_MS} ms; a bound on waiting, not a speed measure)`);

  // 4. The lock's rules and the launch setting.
  let lock = "lock test skipped";
  if (!process.argv.includes("--skip-lock-test")) {
    const expo = path.join(__dirname, "..", "expo");
    const r = spawnSync("npx", ["tsx", "--test", "tests/crisis-offline-lock.test.ts"], { cwd: expo, encoding: "utf8" });
    const pass = Number((/^# pass (\d+)/m.exec(r.stdout || "") || [])[1] || 0);
    const fail = Number((/^# fail (\d+)/m.exec(r.stdout || "") || [])[1] || 0);
    console.log(`lock rules (expo/tests/crisis-offline-lock.test.ts): pass ${pass}, fail ${fail}, exit ${r.status}`);
    if (r.status !== 0 || fail > 0 || pass < 7) {
      console.log((r.stdout || "").split("\n").filter((l) => /not ok|Error|expected|actual/.test(l)).slice(0, 12).join("\n"));
      failures.push("the lock rules test failed or did not run whole");
    }
    lock = "lock rules hold (read from the lock's rules and the screens' source; a drawn locked screen is phone check 461)";
  }
  if (failures.length) {
    console.log(`OFFLINE CRISIS CHECK: FAIL (${failures.length})\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`OFFLINE CRISIS CHECK: PASS (${PROTOCOLS.length} protocols, each ${BUDGET} taps from a cold start with the network refused; also from Plan; ${lock})`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
