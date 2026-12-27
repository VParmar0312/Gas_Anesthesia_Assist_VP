#!/usr/bin/env node
/**
 * Y-04: walk the IA §4 tap budgets (ops/design/IA.md) on the web export and count the taps and the time each flow
 * takes, as a resident would do it, from a clean phone. Every tap goes through `tap()`, which counts it; typing a value
 * is counted apart. Time is the app's own response time from the first tap to the result on screen (CPU throttled), and
 * a human estimate from the keystroke-level model (Card, Moran and Newell 1980: point and tap 1.2 s, think 1.35 s per
 * decision, typing 0.28 s per character for an average typist), so "≤ 10 s" can be checked without a stopwatch.
 *
 * Synthetic only: the case titles are made-up procedure names; nothing leaves the browser.
 * Filing on ACGME (2 taps after the match card) needs the ACGME web view and is device-only (D-13).
 *
 *   node scripts/flow-audit.js expo/dist [--throttle 4] [--json out.json]
 */
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const storage = require("./case-storage");

const dist = process.argv[2] || "expo/dist";
const opt = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const throttle = Number(opt("throttle", "4"));
const jsonOut = opt("json", null);

const KLM = { tap: 1.2, think: 1.35, char: 0.28 };
const TAB_OR = "OR: your case now, crisis protocols and tools";

/**
 * Screens a crisis can start from: the five tabs and the stack screens a resident sits on during a case. `via` taps
 * (not counted) reach a screen the way the app does, so the stack and its back button are as on the phone; a deep link
 * straight into a stack screen has no history behind it.
 */
const CRISIS_FROM = [
  { route: "/today" }, { route: "/plan" }, { route: "/log" }, { route: "/library" },
  { route: "/or", via: ["All tools"], name: "/or/tools" },
  { route: "/case/new" }, { route: "/library/drug-1" }, { route: "/library/setup-lap-chole" }, { route: "/tool/apfel" },
  { route: "/capture" }, { route: "/board" }, { route: "/weekly-review" }, { route: "/my-checklists" }, { route: "/account" },
  { route: "/log/new-case" },
  { route: "/or", via: ["Calculators"], name: "v1 Calculators (from OR)" },
  { route: "/or", via: ["Pediatric sizing"], name: "v1 Pediatric sizing (from OR)" },
  { route: "/or", via: ["Airway assessment"], name: "v1 Airway assessment (from OR)" },
  // S-009: one crisis entry. S-215: the App Store set left the OR tab's fold (it lists all 13 protocols now); it is the
  // "Version 1.0 crisis cards" row on the list the Crisis chip opens. /^Crisis$/: the chip's visible word alone.
  { route: "/or", via: [/^Crisis$/, "Version 1.0 crisis cards"], name: "v1 Crisis protocols (from OR)" },
  { route: "/or", via: ["All tools", "Drug reference"], name: "v1 Drug reference (from OR, All tools)" },
];

const server = http
  .createServer((q, r) => {
    let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      const h = f + ".html";
      f = fs.existsSync(h) ? h : path.join(dist, "index.html");
    }
    fs.createReadStream(f).pipe(r);
  })
  .listen(0, async () => {
    const base = `http://localhost:${server.address().port}`;
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
    // `let`: the first-run flows at the end start again on a clean phone (a new browser context, U3.7).
    let page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });

    let flow;
    const start = (name, budget) => (flow = { name, budget, taps: 0, typed: 0, decisions: 0, path: [], t0: 0, waited: 0 });
    /** One counted tap on the first visible control with this accessible name (or text). */
    const tap = async (name, { exact = true, hold = false } = {}) => {
      // Any visible control with this name (screens left in the stack stay in the DOM, hidden); waiting on the union
      // lets a screen that is still opening finish before the tap.
      const el = ["button", "tab", "link"]
        .map((role) => page.getByRole(role, { name, exact }))
        .concat([page.getByLabel(name, { exact }), page.getByText(name, { exact })])
        .reduce((a, b) => a.or(b))
        .filter({ visible: true })
        .first();
      await el.waitFor({ state: "visible", timeout: 8000 });
      if (!flow.t0) flow.t0 = Date.now();
      if (hold) {
        // A control below the fold (Repeat last on Today, S-006) is scrolled to first, as a thumb would.
        await el.scrollIntoViewIfNeeded();
        const box = await el.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(800);
        await page.mouse.up();
      } else await el.click();
      flow.taps += 1;
      flow.decisions += 1;
      flow.path.push(hold ? `hold "${name}"` : `"${name}"`);
    };
    const type = async (label, text) => {
      let el = page.getByLabel(label, { exact: true });
      if (!(await el.first().isVisible().catch(() => false))) el = page.getByPlaceholder(label);
      el = el.first();
      await el.fill(text);
      flow.typed += text.length;
      flow.path.push(`type ${text.length} chars`);
    };
    const results = [];
    const shortcutSizes = [];
    let ok;
    const finish = async (ok, detail) => {
      const ms = flow.t0 ? Date.now() - flow.t0 - flow.waited : 0; // the script's own pauses taken out
      const human = flow.taps * KLM.tap + flow.decisions * KLM.think + flow.typed * KLM.char;
      results.push({
        flow: flow.name, budget: flow.budget, taps: flow.taps, typedChars: flow.typed, appMs: ms,
        humanS: Math.round(human * 10) / 10, ok, detail, path: flow.path.join(" → "),
      });
    };
    const go = async (route) => {
      await page.goto(base + route, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
    };
    const visible = (text) =>
      page.getByText(text, { exact: false }).filter({ visible: true }).first().isVisible().catch(() => false);

    // One-time question on a clean phone ("How will you use Gas?"): answered before the flows, not counted.
    await go("/today");
    {
      // Z-02e: on a clean phone the welcome sample comes first and the use question waits behind it; put it away.
      const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
      if (await notNow.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
        await notNow.click();
        await notNow.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
      }
    }
    // Wait for it: under the 4x CPU throttle it can render after the 300 ms settle, and a one-shot check then missed
    // it (Y-09 run: the question stayed on Today and "Repeat last" matched one of its answers).
    const question = page.getByText("How will you use Gas?").filter({ visible: true }).first();
    if (await question.waitFor({ timeout: 6000 }).then(() => true, () => false)) {
      await page.getByText("Skip", { exact: true }).filter({ visible: true }).first().click();
      await question.waitFor({ state: "hidden", timeout: 6000 });
    }
    // B-18: the optional "About your training" card follows; skipped too, so the flows start from the same Today.
    const training = page.getByText("About your training").filter({ visible: true }).first();
    if (await training.waitFor({ timeout: 4000 }).then(() => true, () => false)) {
      await page.getByRole("button", { name: "Skip", exact: true }).filter({ visible: true }).first().click();
      await training.waitFor({ state: "hidden", timeout: 6000 });
    }

    // 1. Crisis protocol from any screen: the Crisis chip (Today, OR), the OR tab or the header's Crisis button, then
    // the protocol in the crisis list. S-041 (D-74): one Crisis chip that opens the list replaced the seven protocol
    // chips, so the OR tab costs a tap more; the header Crisis button opens the list itself.
    const MH = /^CRISIS\s*Malignant hyperthermia|Malignant hyperthermia/;
    const CHIP = "Crisis scenarios";
    const seen = (n) =>
      page.getByLabel(n, { exact: false }).or(page.getByRole("button", { name: n, exact: true }))
        .filter({ visible: true }).first().isVisible().catch(() => false);
    const mhRow = () => page.getByRole("button", { name: MH }).filter({ visible: true }).first();
    const seenMH = () => mhRow().isVisible().catch(() => false);
    // Only the button named exactly "Crisis": getByLabel's substring match would also hit the OR tab's label.
    const headerCrisis = () =>
      page.getByRole("button", { name: "Crisis", exact: true }).filter({ visible: true }).first().isVisible().catch(() => false);
    for (const from of CRISIS_FROM) {
      await go(from.route);
      for (const v of from.via ?? []) {
        await page.getByText(v, { exact: false }).filter({ visible: true }).first().click();
        await page.waitForTimeout(600);
      }
      start(`Crisis (MH) from ${from.name ?? from.route}`, 2);
      try {
        // The shortest visible way, one tap at a time: the MH row, the Crisis chip, the OR tab, the header's Crisis
        // button, or back.
        while (flow.taps < 4 && !/crisis\/(mh|malignant-hyperthermia)$/.test(page.url())) {
          await page.getByLabel(TAB_OR).or(page.getByRole("button", { name: "Crisis", exact: true }))
            .or(page.getByLabel("Back", { exact: true })).or(page.getByLabel(CHIP)).filter({ visible: true }).first()
            .waitFor({ timeout: 8000 }).catch(() => {});
          const before = page.url();
          if (await seenMH()) {
            flow.taps += 1;
            flow.decisions += 1;
            flow.path.push('"Malignant hyperthermia"');
            await mhRow().click();
          } else if (await seen(CHIP)) {
            await tap(CHIP, { exact: true });
            await mhRow().waitFor({ timeout: 3000 });
            continue;
          } else if ((await headerCrisis()) || (await seen(TAB_OR))) {
            // The header Crisis button opens the crisis list, the OR tab its Crisis chip, so the header button comes
            // first when both show (S-041). The URL may change while the outgoing tab is still visible. Require one
            // tap to reveal the Crisis chip or the crisis list within the navigation deadline. Charge the entire wait
            // to app time.
            await tap((await headerCrisis()) ? "Crisis" : TAB_OR);
            await page.getByLabel(CHIP).filter({ visible: true }).first().or(mhRow())
              .waitFor({ timeout: 3000 });
            continue;
          }
          else await tap("Back", { exact: true }); // S-667: a v1 page draws the kit's Back.
          // A back or protocol tap changes the route.
          await page.waitForURL((u) => u.toString() !== before, { timeout: 3000 }).catch(() => {});
          await page.waitForTimeout(400);
          flow.waited += 400;
        }
        await page.waitForURL(/crisis\/(mh|malignant-hyperthermia)$/, { timeout: 8000 });
        await finish(flow.taps <= 2, page.url().replace(base, ""));
      } catch (e) {
        await finish(false, `no route: ${String(e.message).split("\n")[0].slice(0, 80)}`);
      }
    }

    // U4.5 (S-089): every one of the 13 v1.0.0 crisis protocols opens in 2 taps from the OR tab: the Crisis chip, then
    // its row on /or/crisis. Seven open their 2.0 page; the six with no 2.0 page open their v1.0.0 screen (D-12). The
    // titles are the rows' visible titles (content/catalog.ts crisisEntries, content/appstore/crisisProtocols.v1.ts);
    // tests/or-crisis-steps.test.ts checks that every v1.0.0 id is named here.
    const CRISIS_13 = [
      ["malignant-hyperthermia", "Malignant hyperthermia", "/or/crisis/mh"],
      ["last", "Local anesthetic systemic toxicity", "/or/crisis/last"],
      ["anaphylaxis", "Perioperative anaphylaxis", "/or/crisis/anaphylaxis"],
      ["failed-airway", "Difficult / failed airway", "/or/crisis/failed-airway"],
      ["mtp", "Major hemorrhage", "/or/crisis/hemorrhage"],
      ["hypoxia", "Unexpected hypoxia", "/or/crisis/hypoxia"],
      ["high-spinal", "High / Total Spinal", "/appstore/crisis/high-spinal"],
      ["cardiac-arrest-or", "Cardiac arrest", "/or/crisis/arrest"],
      ["pulmonary-embolism", "Intraoperative Pulmonary Embolism", "/appstore/crisis/pulmonary-embolism"],
      ["or-fire", "Fire in the Operating Room", "/appstore/crisis/or-fire"],
      ["bronchospasm-severe", "Severe Bronchospasm", "/appstore/crisis/bronchospasm-severe"],
      ["difficult-extubation", "Difficult Extubation", "/appstore/crisis/difficult-extubation"],
      ["venous-air-embolism", "Venous Air Embolism (VAE)", "/appstore/crisis/venous-air-embolism"],
    ];
    const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const [v1Id, title, target] of CRISIS_13) {
      await go("/or");
      start(`Crisis protocol ${v1Id} from /or (chip, then its row)`, 2);
      try {
        await tap(CHIP, { exact: true });
        // The row's accessible name is its visible text: the title, then the summary (the list shows no kind line).
        const row = page.getByRole("button", { name: new RegExp(`^${escape(title)}`) }).filter({ visible: true }).first();
        await row.waitFor({ timeout: 8000 });
        flow.taps += 1;
        flow.decisions += 1;
        flow.path.push(`"${title}"`);
        await row.click();
        await page.waitForURL((u) => new URL(u).pathname === target, { timeout: 8000 });
        await finish(flow.taps <= 2, page.url().replace(base, ""));
      } catch (e) {
        await finish(false, `no route: ${String(e.message).split("\n")[0].slice(0, 80)}`);
      }
    }

    // 2. Log a routine case from a template, from Today. First case of a clean phone, then a second one.
    // Through the Log tab (the route a clean phone has): the first case asks site and attending once, so both are
    // recorded for information; the budgeted route is the Today shortcut below.
    for (const n of ["first case", "second case"]) {
      await go("/today");
      start(`Log from a template via the Log tab (${n})`, null);
      await tap("Log");
      await tap("Labor epidural");
      // A clean phone asks for site and attending once (typed, as on the resident's ACGME list).
      for (const [label, value] of [["Site (as on your ACGME list)", "Main OR"], ["Attending (as on your ACGME list)", "Attending A"]])
        if (await page.getByLabel(label, { exact: true }).first().isVisible().catch(() => false)) {
          flow.taps += 1;
          flow.decisions += 1;
          await type(label, value);
        }
      await tap("ASA: 2"); // S-436: a starter asks for the ASA class and age.
      await tap("Patient age: 12 to <65 years");
      await tap("Save case");
      const ok = await page.getByText(/^Saved /).filter({ visible: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
      await finish(ok, ok ? "Saved notice shown" : "no Saved notice");
    }
    // S-006 (packet 006) moved Today's template shortcuts to the Log tab. Y-09 checked that the two side-by-side
    // shortcuts matched; Today's side-by-side pair is now the pace and week cards, held to the same rule.
    await go("/today");
    for (const [w, h] of [[375, 667], [393, 852]]) {
      await page.setViewportSize({ width: w, height: h });
      const pair = page.getByRole("button", { name: /^(Pace|\d+%)|^This week/ }).filter({ visible: true });
      // Storage hydration can finish after the resize. Require a complete
      // pair, then sample the same paint, before timing the next interaction.
      const both = await pair.nth(1).waitFor({ timeout: 8000 }).then(() => true, () => false);
      const boxes = both ? await pair.evaluateAll(async (els) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return els.map((e) => {
          const { y, height } = e.getBoundingClientRect();
          return { top: Math.round(y), height: Math.round(height) };
        });
      }) : [];
      const aligned = boxes.length === 2 && boxes[0].height >= 48 &&
        boxes[0].height === boxes[1].height && boxes[0].top === boxes[1].top;
      shortcutSizes.push({ width: w, boxes, aligned });
      console.log(`${aligned ? "INFO" : "FAIL"} Today pace and week card heights at ${w} px wide: ${boxes.map(b => b.height).join(", ") || "missing"} px`);
    }
    // S-436: a hold on a built-in starter opens the case and logs nothing; with site and attending known it is five
    // taps from Today: Log, hold, ASA class, age, Save.
    const logged = () => storage.read(page, "log").then((rows) => rows.length);
    start("Log from a built-in starter from Today (Log tab, press and hold)", 5);
    try {
      const before = await logged();
      await tap("Log");
      await tap("Labor epidural", { hold: true });
      await page.getByText("Confirm case", { exact: true }).filter({ visible: true }).first().waitFor({ timeout: 8000 });
      const none = (await logged()) === before;
      await tap("ASA: 2");
      await tap("Patient age: 12 to <65 years");
      await tap("Save case");
      ok = await page.getByText(/^Saved /).filter({ visible: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
      await finish(ok && none && flow.taps <= 5, ok ? (none ? "Saved notice shown" : "the hold logged a case") : "no Saved notice");
    } catch (e) {
      await finish(false, `no starter: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }
    // Y-04a budget kept: a routine case from a template in 2 taps from Today, now Log tab and press and hold on one of
    // the resident's own templates (a complete draft is logged at once, with Undo, as Repeat last's hold does).
    start("setup", null);
    await page.getByRole("button", { name: "Save the last case as a template", exact: true }).filter({ visible: true }).first().click();
    await page.getByText(/^Template saved/).filter({ visible: true }).first().waitFor({ timeout: 8000 });
    await go("/today");
    start("Log from a template from Today (Log tab, press and hold)", 2);
    try {
      await tap("Log");
      await tap("Vaginal delivery · Epidural", { hold: true });
      ok = await page.getByText(/^Saved /).filter({ visible: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
      await finish(ok && flow.taps <= 2, ok ? "Saved notice shown" : "no Saved notice");
    } catch (e) {
      await finish(false, `no template: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }

    // 3. Log the last case again from Today: tap (check the copy, Save) and press-and-hold (logs at once).
    await go("/today");
    start("Repeat last (tap, check, Save) from Today", 2);
    await tap("Repeat last", { exact: false });
    await tap("Save case");
    ok = await page.getByText(/^Saved /).filter({ visible: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    await finish(ok && flow.taps <= 2, ok ? "Saved notice shown" : "no Saved notice");
    await go("/today");
    start("Repeat last (press and hold) from Today", 2);
    await tap("Repeat last", { exact: false, hold: true });
    ok = await page.getByText(/^Logged /).filter({ visible: true }).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    await finish(ok && flow.taps <= 2, ok ? "Logged notice with Undo" : "no Logged notice");

    // 4. Preparation page for the next case, from Today (a case started for tomorrow first, not counted).
    await go("/case/new");
    await page.getByLabel("Note or board").or(page.getByPlaceholder("Note or board")).first().fill("Laparoscopic cholecystectomy");
    // U3.2 (S-082): the third day chip ("When: Tomorrow" on a fresh sheet) opens the other days; Tomorrow is chosen
    // there (2 setup taps, was 1; setup is not counted against the flow's budget).
    await page.getByRole("button", { name: "When: Tomorrow", exact: true }).click();
    await page.getByRole("button", { name: "Day: Tomorrow", exact: true }).click();
    await page.getByRole("button", { name: "Start the case" }).click();
    await page.waitForURL(/\/case\/[^n]/, { timeout: 8000 }).catch(() => {});
    await go("/today");
    start("Next case's preparation page from Today", 1);
    try {
      // S-006: the next case is Today's hero card, named by its visible text (S-043).
      await tap("Laparoscopic cholecystectomy", { exact: false });
      await page.waitForURL(/\/case\//, { timeout: 8000 });
      await finish(flow.taps <= 1, page.url().replace(base, "").replace(/case\/.+/, "case/<id>"));
    } catch (e) {
      await finish(false, `no route: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }

    // S-106 (U2.6): the Crisis chip on Today's first screen at 375×667 (iPhone SE), seen with no tap and no scroll. Today
    // is seeded by the flows above (the cases they logged, the case started for tomorrow). Counted against 0 taps: its
    // top must be inside the 667 px viewport with nothing scrolled; its bottom is logged against the tab bar's top.
    await page.setViewportSize({ width: 375, height: 667 });
    await go("/today");
    start("Crisis chip on Today's first screen at 375x667, no scroll", 0);
    try {
      const chip = page.getByRole("button", { name: CHIP, exact: true }).filter({ visible: true }).first();
      await chip.waitFor({ timeout: 8000 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const box = await chip.boundingBox();
      const tabBox = await page.getByRole("tab").filter({ visible: true }).first().boundingBox().catch(() => null);
      const scrolled = await page.evaluate(() =>
        window.scrollY + [...document.querySelectorAll("*")].reduce((n, e) => n + (e.scrollTop || 0), 0));
      const top = Math.round(box.y), bottom = Math.round(box.y + box.height), tabTop = tabBox ? Math.round(tabBox.y) : null;
      const clear = tabTop === null ? "no tab bar found" : bottom <= tabTop ? `clears the tab bar top (${tabTop} px) by ${tabTop - bottom} px` : `under the tab bar top (${tabTop} px) by ${bottom - tabTop} px`;
      await finish(top < 667 && scrolled === 0 && flow.taps <= 0, `chip top ${top} px, bottom ${bottom} px, ${clear}; scrolled ${scrolled} px`);
    } catch (e) {
      await finish(false, `no chip: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }
    await page.setViewportSize({ width: 393, height: 852 });

    // 5. Pediatric sizing for a weight: OR tab, Pediatric sizing, then the weight (typed: one tap on "Type a value").
    await go("/today");
    start("Pediatric sizing for 14 kg from Today", "2 plus the weight");
    await tap(TAB_OR);
    await tap("Pediatric sizing", { exact: false });
    const navTaps = flow.taps;
    await tap("Type a value");
    await type("Weight (kg)", "14");
    ok = await visible("ETT Cuffed");
    await finish(ok && navTaps <= 2, `${navTaps} taps to the screen, then 1 tap and 2 characters for the weight`);

    // S-003. Charge the tap to focus the field even with autofocus.
    await go("/today");
    start("Capture three words from Today", 3);
    await tap("Paste or type a case");
    await page.getByLabel("Note or board",{exact:true}).click();
    flow.taps++;
    flow.decisions++;
    flow.path.push("Focus note");
    await type("Note or board","Lap chole GA");
    await tap("Start the case");
    await page.waitForURL(/\/case\/case-/, {timeout:10000});
    await page.getByLabel(/^Checklist, \d+ of \d+ done$/).first().waitFor();
    await finish(flow.taps <= 3,"case and checklist open");

    // S-223: a drug's dose from Today through search. The field takes the cursor by itself, so the taps are Today's search
    // bar and the drug's row; the dose must be on the drug page's first screen with nothing scrolled.
    await go("/today");
    start("A drug's dose from Today through search (rocuronium)", 2);
    try {
      await tap("Search drugs, tools, labs…");
      await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Search names, aliases or topics",
        null, { timeout: 8000 });
      await page.keyboard.type("rocuronium");
      flow.typed += 10;
      flow.path.push("type 10 chars");
      const row = page.getByRole("button", { name: /^DRUG\s*Rocuronium/ }).filter({ visible: true }).first();
      await row.waitFor({ timeout: 8000 });
      flow.taps += 1;
      flow.decisions += 1;
      flow.path.push('"Rocuronium"');
      await row.click();
      await page.waitForURL(/\/library\/drug-9$/, { timeout: 8000 });
      const dose = page.getByTestId("dose-chip").filter({ visible: true }).first();
      await dose.waitFor({ timeout: 8000 });
      const box = await dose.boundingBox();
      const bottom = Math.round(box.y + box.height);
      const text = (await dose.innerText()).replace(/\s+/g, " ");
      await finish(flow.taps <= 2 && box.y >= 0 && bottom <= 852, `dose "${text}" on screen, bottom ${bottom} of 852 px, no scroll`);
    } catch (e) {
      await finish(false, `no dose: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }

    // U3.7 (S-083): first run, on a clean phone again (a new browser context, so nothing from the flows above). The
    // welcome card's sample is logged (budget 5 taps, 0 characters), the first-run sheet that follows is answered, and
    // then the first real countable case is logged the way review-journeys.js's capture journey logs it ("Capture:
    // first log with no saved staff or site": Paste a plan, When: Today, Paste, Just log it, then attending and site
    // typed, Log case; 7 taps + 18 characters before U3.7), so the two compare directly. A field the log sheet still
    // asks for is typed and counted here as it is there.
    await ctx.close();
    const fresh = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
    page = await fresh.newPage();
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    await (await fresh.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: throttle });
    const stored = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null")?.data, key);
    await go("/today");
    start("Sample logged from the welcome card (clean phone)", 5);
    try {
      await tap("Try the sample note");
      await tap("Build case");
      await tap("Case done · log it");
      await tap("Log case");
      const logged = await storage.waitFor(page, (s) => {
        const rows = s.readOr("log", []);
        // S-347: a new phone keeps its first case as a record, so every flow below runs on records.
        return s.source() === "records" && rows.length === 1 && rows[0].sample === true;
      }, null, { timeout: 10000 }).then(() => true, () => false);
      // Fix pass (copy): the note is short ("Sample logged."); "never counted, never filed" is the row under the title.
      const line = await page.getByText(/^Sample logged\./).filter({ visible: true }).first()
        .waitFor({ timeout: 8000 }).then(() => true, () => false);
      await finish(logged && line && flow.taps <= 5 && flow.typed === 0,
        `${logged ? "the sample is in the log" : "no sample in the log"}; ${line ? "its note shown" : "no sample note"}`);
    } catch (e) {
      await finish(false, `no sample: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }
    await go("/today");
    // Fix pass (the year): the sheet is answered as a CA-2 in a three-year programme, so the first real case below must
    // default to year 2 in program (content/acgme/quickLog.ts defaultsFrom with the residency), not year 1.
    const CA2_START = await page.evaluate(() => {
      const d = new Date();
      const y = d.getFullYear() - (d.getMonth() < 6 ? 1 : 0); // the academic year begins on 1 July
      return `${y - 1}-07-01`;
    });
    start("First run: the training sheet after the sample (CA-2, site, attending)", null);
    try {
      await page.getByText("About your training", { exact: true }).filter({ visible: true }).first().waitFor({ timeout: 8000 });
      // U3.7 review fix: the sheet opens only from Today's card (never by itself over the Crisis chip), so Set up counts.
      await tap("Set up");
      await tap("Year: CA-2");
      for (const [label, value] of [["Main site (optional)", "Main OR"], ["Usual attending (optional)", "Attending A"]]) {
        flow.taps += 1;
        flow.decisions += 1;
        await type(label, value);
      }
      await tap("Done");
      await page.getByText("About your training", { exact: true }).filter({ visible: true }).first()
        .waitFor({ state: "hidden", timeout: 6000 });
      const p = await stored("gas:preferences:v1");
      const saved = p?.homeSite === "Main OR" && p?.homeAttending === "Attending A" && p?.trainingAsked === true &&
        p?.residencyStart === CA2_START && p?.residencyYears === "3";
      await finish(saved, saved ? `site, attending and the CA-2 residency start (${p.residencyStart}) saved`
        : `the sheet's answers were not saved as asked (start ${p?.residencyStart ?? "none"}, expected ${CA2_START})`);
    } catch (e) {
      await finish(false, `no sheet: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }
    // Budget (review fix): 5 taps and 0 typed characters, the site and attending coming from the sheet above, so a
    // capture path that stops passing the onboarding attending fails the audit instead of typing it here.
    start("First run: first real countable case after onboarding (was 7 taps + 18 chars)", 5);
    try {
      await go("/plan");
      await tap("Paste a plan");
      await tap("When: Today");
      // The Paste button reads an in-memory synthetic clipboard, as in review-journeys.js; never the host clipboard.
      await page.evaluate((v) => Object.defineProperty(navigator, "clipboard", {
        configurable: true, value: { readText: async () => v },
      }), "45M for lap chole, ASA 2. General anesthesia with ETT.");
      await tap("Paste");
      await tap("Just log it");
      await page.getByRole("button", { name: "Log case", exact: true }).or(page.getByLabel("Attending, as on your ACGME list", { exact: true }))
        .or(page.getByLabel("Site, as on your ACGME list", { exact: true })).filter({ visible: true }).first().waitFor({ timeout: 8000 });
      for (const [label, value] of [["Attending, as on your ACGME list", "Attending A"], ["Site, as on your ACGME list", "Main OR"]])
        if (await page.getByLabel(label, { exact: true }).filter({ visible: true }).first().isVisible().catch(() => false)) {
          flow.taps += 1;
          flow.decisions += 1;
          await type(label, value);
        }
      await tap("Log case");
      const real = await storage.waitFor(page, (s) => {
        const rows = s.readOr("log", []);
        const work = s.readOr("pages", []);
        const c = rows[0];
        // Countable (D-88): every field the ACGME form requires is set; the sample has left the log and the cases.
        return rows.length === 1 && !c.sample && c.site === "Main OR" && c.attending === "Attending A" &&
          c.asa === 2 && c.ageBand === "12 to <65 years" && c.anesthesia.includes("General") &&
          !work.some((w) => w.draft.sample);
      }, null, { timeout: 10000 }).then(() => true, () => false);
      // The year the CA-2 chip set (an ACGME field; LogNotices flags a case whose year differs from its date's).
      const year = (await storage.readOr(page, "log", []))[0]?.yearInProgram;
      await finish(real && year === 2 && flow.typed === 0 && flow.taps <= 5,
        real ? `a countable case with the onboarding site and attending, year in program ${year} (expected 2 for CA-2); the sample is gone${flow.typed ? `; ${flow.typed} chars typed (budget 0)` : ""}` : "no countable case, or the sample is still there");
    } catch (e) {
      await finish(false, `no case: ${String(e.message).split("\n")[0].slice(0, 80)}`);
    }
    {
      // The first-run cost as a whole (review fix): the sheet's taps and characters plus the first real case's, against
      // the capture journey's 7 taps + 18 characters before U3.7 (the sheet's answers moved there, not away).
      const [sheet, first] = results.slice(-2);
      results.push({
        flow: "First run: training sheet + first real countable case, combined (was 7 taps + 18 chars)", budget: null,
        taps: sheet.taps + first.taps, typedChars: sheet.typedChars + first.typedChars, appMs: sheet.appMs + first.appMs,
        humanS: Math.round((sheet.humanS + first.humanS) * 10) / 10, ok: sheet.ok && first.ok,
        detail: `sheet ${sheet.taps} taps + ${sheet.typedChars} chars; first case ${first.taps} taps + ${first.typedChars} chars`,
        path: `${sheet.path} ‖ ${first.path}`,
      });
    }

    console.log(`CPU throttle ${throttle}x, 393x852, clean phone, synthetic cases; page errors: ${errors.length}`);
    for (const r of results)
      console.log(
        `${r.budget === null ? (r.ok ? "INFO" : "FAIL") : r.ok ? "PASS" : "MISS"}  ${r.flow}: ${r.taps} taps (budget ${r.budget ?? "none"})${r.typedChars ? ` + ${r.typedChars} chars` : ""}, app ${r.appMs} ms, human ≈ ${r.humanS} s · ${r.detail}\n      ${r.path}`,
      );
    const budgeted = results.filter((r) => r.budget !== null);
    const miss = budgeted.filter((r) => !r.ok).length;
    const broken = results.filter((r) => r.budget === null && !r.ok).length;
    console.log(
      `${budgeted.length} budgeted flows, ${budgeted.length - miss} within budget, ${miss} over; ${results.length - budgeted.length} for information${broken ? `, ${broken} broken` : ""}`,
    );
    process.exitCode = miss || broken || errors.length || shortcutSizes.some((s) => !s.aligned) ? 1 : 0;
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ throttle, errors, results, shortcutSizes }, null, 1));
    await browser.close();
    server.close();
  });
