/** Synthetic local dates. Do not reload the app between the two halves of an action. */
const { chromium } = require("../expo/node_modules/playwright");
const assert = require("node:assert/strict");
const offlinePage = require("./offline-page");
const answerStarter = require("./answer-starter");
const storage = require("./case-storage");

// Leaving a pristine editor untouched must refresh its relative defaults
// without relying on another keystroke, route transition or storage update.
async function idle(browser) {
  const { page, go, text, errors } = await offlinePage(browser);
  await page.clock.install({ time: new Date("2026-12-31T23:59:25") });
  await go("/case/new");
  await text("Fri 1 Jan").waitFor();
  await page.clock.fastForward(40000);
  await text("Sat 2 Jan").waitFor();
  assert.deepEqual(errors, []);
  await page.close();
  console.log("Idle editor: tomorrow advanced without input");
}

// S-241: a case worked in the room at 23:30 is still the one OR, Today and the case buttons name at 00:30, with the app
// left open; its date of service does not move.
async function nightCases(browser) {
  const view = await offlinePage(browser);
  const { page, go, tap } = view;
  await page.clock.install({ time: new Date("2026-12-31T23:30:00") });
  const button = (name) => page.getByRole("button", { name }).filter({ visible: true });
  const start = async (when, name) => {
    await go("/case/new");
    await page.getByRole("button", { name: "When: " + when, exact: true }).click();
    await page.getByLabel("Note or board").fill(name);
    await tap("Start the case");
    await page.waitForURL(/case\/case-/);
  };
  await start("Today", "Lap chole");
  await start("Tomorrow", "TKA");
  // OR's title, then the bar's once the page is scrolled.
  const titles = () => page.getByRole("heading", { name: /^(Lap chole|TKA)$/ }).filter({ visible: true }).allInnerTexts();
  return { ...view, button, titles };
}

async function night(browser) {
  const { page, go, text, errors, button, titles } = await nightCases(browser);
  await go("/or");
  await page.getByRole("checkbox").filter({ visible: true }).first().click();
  await text("Undo").waitFor();
  await page.clock.fastForward(3600000);
  await page.waitForTimeout(1000);
  assert.deepEqual([...new Set(await titles())], ["Lap chole"], "OR still shows the night case");
  await page.getByText(/^Yesterday · /).filter({ visible: true }).first().waitFor();
  await page.getByRole("tab", { name: /^Today/ }).click();
  await button(/^Yesterday\s+Lap chole/).waitFor();
  await go("/library/drug-1");
  await button("Add to case · Lap chole · Yesterday").waitFor();
  await button("Dose to case notes · Lap chole · Yesterday").click();
  await button("Dose in case notes · open Lap chole · Yesterday").waitFor();
  const [next, held] = await storage.read(page, "pages");
  assert.equal(held.draft.procedure, "Lap chole");
  assert.equal(held.draft.date, "2026-12-31");
  assert.match(held.notes, /Gas drug page/);
  assert.equal(next.notes, undefined);
  assert.deepEqual(errors, []);
  await page.close();
  console.log("Night case: current on OR, Today and the case buttons at 00:30, its date kept");
}

// S-241: the same after other work on the night case than a tick: its log sheet half answered, a dose from a drug page,
// a result from a calculator opened from the case. 24 hours after that work the next day's case takes its place.
async function nightWork(browser) {
  const work = {
    "log sheet": async ({ page, go, button, text }) => {
      await go("/or");
      await button("Case done · log it").click();
      await page.getByRole("radio", { name: "ASA class? 3" }).click();
      return async () => assert.ok(await text("Lap chole").count(), "the page under the sheet is still the night case");
    },
    dose: async ({ go, button }) => {
      await go("/library/drug-1");
      await button("Dose to case notes · Lap chole").click();
      return () => button("Dose in case notes · open Lap chole · Yesterday").waitFor();
    },
    result: async ({ page, go, button }) => {
      const id = (await storage.read(page, "pages")).find((c) => c.draft.procedure === "Lap chole").id;
      await go(`/tool/body?weight=70&height=170&caseId=${id}`);
      await button(/: female$/).click();
      await button(/^Add result to notes · Lap chole/).click();
      return () => page.getByText(/^Result in case notes/).filter({ visible: true }).first().waitFor();
    },
  };
  for (const [name, run] of Object.entries(work)) {
    const view = await nightCases(browser);
    const { page, go, titles, errors } = view;
    const still = await run(view);
    await page.waitForTimeout(500);
    await page.clock.fastForward(3600000);
    await page.waitForTimeout(1000);
    await still();
    await go("/or");
    await page.waitForTimeout(1000);
    assert.deepEqual([...new Set(await titles())], ["Lap chole"], `OR still shows the night case after its ${name}`);
    await page.clock.fastForward(23 * 3600000);
    await page.waitForTimeout(1000);
    assert.deepEqual([...new Set(await titles())], ["TKA"], `24 hours after its ${name}, the next day's case`);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("Night case: a half-answered log sheet, a dose or a result written before midnight also keeps it current, for 24 hours");
}

async function replay(browser) {
  const { page, go, tap, text, errors } = await offlinePage(browser);
  const at = (day, hour) =>
    page.clock.setFixedTime(new Date(day + "T" + hour + ":30:00"));
  const before = () => at("2026-12-31", "23");
  const after = () => at("2027-01-01", "00");
  const data = (key) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.data, key);
  const logs = () => storage.readOr(page, "log");
  const board = () => data("gas:board:v1");
  const starts = () => storage.readOr(page, "pages");
  const date = () =>
    text("CASE DATE").evaluate((e) => e.parentElement.innerText);
  const field = page.getByLabel("Note or board");

  await before();
  await go("/case/new");
  await field.fill("Lap");
  const original = await date();
  await after();
  await field.fill("Lap chole");
  assert.equal(await date(), original);
  await tap("Start the case");
  await page.waitForURL(/case\/case-/);
  assert.equal((await starts())[0].draft.date, "2027-01-01");

  // Yesterday's explicit selection must remain visible, and still be editable.
  await before();
  await go("/case/new");
  await page.getByRole("button", { name: "When: Today", exact: true }).click();
  await after();
  await field.fill("TKA");
  // U3.2 (S-082): after midnight the day picked before it is yesterday, and its chip says so. It must still be the
  // selected chip (pressed), or the pick did not survive midnight; the third chip then opens the other days.
  await page
    .getByRole("button", { name: "When: Yesterday", exact: true, pressed: true })
    .waitFor();
  await page
    .getByRole("button", { name: "When: Other day", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Day: Tomorrow", exact: true })
    .click();
  await tap("Start the case");
  await page.waitForURL(/case\/case-/);
  assert.equal((await starts())[0].draft.date, "2027-01-02");
  console.log(
    "Preparation: kept tomorrow through midnight and honored a deliberate change",
  );

  await before();
  await go("/board");
  await tap("Manage board");
  const lines = page.getByLabel("OR board", { exact: true });
  await lines.fill("Lap chole");
  await after();
  await tap("Read the board");
  // U3.8 (S-084): the board names the day as Today writes it; storage keeps YYYY-MM-DD (asserted below).
  await text("1 case for Fri 1 Jan").waitFor();
  await tap("Looks clean · add 1");
  await text("1 planned for Fri 1 Jan").waitFor();
  assert.equal((await board())[0].draft.date, "2027-01-01");
  await lines.fill("TKA");
  await tap("Read the board");
  await text("1 case for Sat 2 Jan").waitFor();
  await tap("Discard");
  assert.equal((await board()).length, 1);
  console.log(
    "Board: retained the input day during review and refreshed the next intake",
  );

  await before();
  await go("/paste-plan");
  await tap("More options");
  await tap("Detailed plan review");
  const plan = page.getByLabel("Plan (as you would text it)");
  await plan.fill("58 yo F, for lap chole, ASA 2, GETA");
  // S-409 to S-416: each of the next two buttons is where the one before it was, and a second tap there within 500 ms is
  // taken for a bounce.
  await page.waitForTimeout(600);
  await tap("Check for identifiers");
  await text("Use this text").waitFor();
  await page.waitForTimeout(600);
  await after();
  await tap("Use this text");
  await text("Case day").waitFor();
  for (const label of ["Site", "Attending"])
    await page
      .getByLabel(label + " (as the ACGME form spells it)", { exact: true })
      .fill(label + " A");
  await tap("Add to tonight's board");
  await page
    .getByText(/^Added for Fri 1 Jan/)
    .first()
    .waitFor();
  assert.equal((await board()).at(-1).draft.date, "2027-01-01");
  console.log("Paste: review across midnight preserved the date on the board");

  await before();
  await go("/log");
  await text("Labor epidural").waitFor();
  await after();
  await tap("Labor epidural");
  await at("2027-01-02", "00");
  for (const label of ["Site", "Attending"])
    await page
      .getByLabel(label + " (as on your ACGME list)", { exact: true })
      .fill(label + " A");
  await answerStarter(page);
  await tap("Save case");
  await text("Undo").waitFor();
  assert.deepEqual(
    (await logs()).map((x) => x.date),
    ["2027-01-01"],
  );

  await go("/today");
  for (const title of ["How will you use Gas?", "About your training"]) {
    if (await text(title).isVisible()) await tap("Skip");
  }
  const shortcut = page.getByRole("button", { name: /^Repeat last ·/ }).first();
  await shortcut.waitFor();
  await at("2027-01-03", "00");
  await shortcut.click({ delay: 850 });
  await page
    .getByText(/^Logged G-/)
    .first()
    .waitFor();
  assert.deepEqual(
    (await logs()).map((x) => x.date),
    ["2027-01-01", "2027-01-03"],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Quick Log: date at draft creation, preserved through editing. Held repeat: local day at press",
  );
}
(async () => {
  const browser = await chromium.launch();
  try {
    await night(browser);
    await nightWork(browser);
    await replay(browser);
    await idle(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
