#!/usr/bin/env node
// S-034: on a pasted board, a titled staff name not in the staff list is offered as "Keep as attending" for its own row
// only. Keeping it for row 2 sets row 2's attending and no other; a deselected row's choice is dropped; an edit drops
// every choice. S-034a: the single-case strip offers a titled name only where the board reader reads it as staff ("Dr.
// Example 45M lap chole" is the patient: no offer; "Lap chole GA w/ Dr. Example": offered). Synthetic names only
// ("Dr. Example", "Dr Sample"). S-034b: "Attending: Dr. Example" offers "Example" for its row, never "Dr".
// Usage: node scripts/board-staff-check.js expo/dist (exits 1 on a failure)
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const BOARD =
  "OR 3 0730 Lap chole GA Dr. Example\nOR 3 0930 Inguinal hernia GA LMA Dr Sample\nOR 3 1130 TKA spinal\nOR 3 1330 Appendectomy GA Attending: Dr. Example";
(async () => {
  const browser = await chromium.launch();
  const out = [];
  try {
    const { page, go, errors } = await offlinePage(browser);
    const btn = (name) => page.getByRole("button", { name }).filter({ visible: true });
    const keep = () => btn(/^Keep as attending · /);
    const open = async () => {
      await go("/capture?mode=board");
      await page.getByLabel("Note or board").waitFor();
      await page.getByRole("button", { name: "When: Today", exact: true }).click();
      await page.getByLabel("Note or board").fill(BOARD);
      await page.waitForTimeout(800);
      await btn(/^Build all$/).first().click();
      await page.waitForTimeout(600);
    };
    await open();
    out.push(["one choice per row with a titled name", (await keep().count()) === 3]);
    const second = btn(/^Keep as attending · Sample · case 2, /);
    out.push(["row 2 offers its own name", (await second.count()) === 1]);
    const box = await second.first().boundingBox();
    out.push(["44-pt target", !!box && box.height >= 44]);
    out.push(["no name offered for row 3", (await btn(/· case 3, /).count()) === 0]);
    out.push(["row 4 \"Attending: Dr. Example\" offers Example", (await btn(/^Keep as attending · Example · case 4, /).count()) === 1]);
    out.push(["no row offers \"Dr\" as a name", (await btn(/^Keep as attending · Dr · /).count()) === 0]);
    // Choose for case 1, then deselect case 1: its choice goes away.
    await btn(/^Keep as attending · Example · case 1, /).first().click();
    await page.waitForTimeout(300);
    out.push(["chosen shows as pressed", (await btn(/^Keep as attending · Example · case 1, /).first().getAttribute("aria-pressed")) === "true"]);
    await page.getByRole("checkbox", { name: /^Lap chole/ }).first().click();
    await page.waitForTimeout(300);
    out.push(["deselected row offers nothing", (await btn(/· case 1, /).count()) === 0]);
    await page.getByRole("checkbox", { name: /^Lap chole/ }).first().click();
    await page.waitForTimeout(300);
    out.push(["reselected row: choice not kept", (await btn(/^Keep as attending · Example · case 1, /).first().getAttribute("aria-pressed")) !== "true"]);
    // Keep only row 2's name and build.
    await second.first().click();
    await page.waitForTimeout(300);
    await btn(/^Looks right$/).first().click();
    await page.waitForURL(/\/plan/);
    await page.waitForTimeout(800);
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data.map((c) => [c.title || c.draft.label || "", c.draft.attending || ""]),
    );
    const att = saved.map(([, a]) => a).filter(Boolean);
    out.push(["four cases built", saved.length === 4]);
    out.push(["only one case has the kept attending, and it is Sample", att.length === 1 && att[0] === "Sample"]);
    const stored = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
    out.push(["Example stored nowhere on the phone", !stored.includes("Example")]);
    // An edit drops every choice.
    await open();
    await btn(/^Keep as attending · Example · case 1, /).first().click();
    await page.waitForTimeout(300);
    await page.getByLabel("Note or board").fill(BOARD + "\n");
    await page.waitForTimeout(800);
    await btn(/^Build all$/).first().click();
    await page.waitForTimeout(600);
    out.push(["after an edit: no choice kept", (await btn(/^Keep as attending · Example · case 1, /).first().getAttribute("aria-pressed")) !== "true"]);
    // S-034a: the single-case strip.
    const single = async (note) => {
      await go("/capture");
      await page.getByLabel("Note or board").waitFor();
      await page.getByLabel("Note or board").fill(note);
      await page.waitForTimeout(800);
      await btn(/^(Build case|Start the case)$/).first().click();
      await page.waitForTimeout(600);
      await btn(/^Looks right$/).first().waitFor();
    };
    await single("Dr. Example 45M lap chole GA");
    out.push(["single: a name before age and sex is not offered", (await btn(/^Keep as attending · /).count()) === 0]);
    await single("pt Dr. Example lap chole GA");
    out.push(["single: a name after a patient cue is not offered", (await btn(/^Keep as attending · /).count()) === 0]);
    await single("45M lap chole GA w/ Dr. Example");
    out.push(["single: a staff name is still offered", (await btn(/^Keep as attending · Example$/).count()) === 1]);
    out.push(["no page errors", errors.length === 0]);
  } catch (e) {
    out.push(["ran without error: " + e.message.split("\n")[0], false]);
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  await browser.close();
  process.exit(out.every(([, v]) => v) ? 0 : 1);
})();
