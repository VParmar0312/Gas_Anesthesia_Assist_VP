#!/usr/bin/env node
// S-004 (spec 05 §5 (b)): tool chips on single to-do items of the case page, on the web export. Starts a synthetic
// bariatric case, opens every closed section, and checks: the STOP-Bang chip sits on the STOP-Bang line (not only in
// the tool row), opening it shows the calculator in a sheet without leaving the case (the URL does not change), Close
// returns to the case; a cataract case shows the fire-risk chip on its oxygen line; a hypospadias case shows the
// pediatric fluid chip with the weight the plan gave; axe and contrast on the open chip state, light and dark. U4.6:
// the STOP-Bang result shows once every question is answered, with no Calculate, and Add result to notes adds one line to this case;
// a drip result the notes' de-identifier would change is not offered and writes nothing (D-07).
// Usage: node scripts/item-tools-check.js expo/dist (exits 1 on a failure). Synthetic cases only, no network.
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const contrast = require("./contrast-measure");

async function startCase(page, go, tap, board) {
  await go("/case/new");
  await page.getByLabel("Note or board").fill(board);
  await page.waitForTimeout(300);
  // One line reads as a few words ("Start the case"); a line and a plan read as a note ("Build case").
  const build = page.getByText("Build case", { exact: true }).filter({ visible: true });
  await ((await build.count()) ? build.last().click() : tap("Start the case"));
  await page.waitForURL(/case\/case-/);
  await page.waitForTimeout(400);
  // Open every closed section (headers read "Airway, 0 of 8 done") so each item is drawn.
  for (let i = 0; i < 20; i++) {
    const closed = page
      .locator('[aria-expanded="false"][aria-label$=" done"]')
      .filter({ visible: true })
      .first();
    if (!(await closed.count())) break;
    await closed.click();
    await page.waitForTimeout(80);
  }
}
/** The item whose spoken label starts with `line`: its column holds the row and the item's chip row. */
const itemColumn = (page, line) =>
  page.locator(`[aria-label^="${line.replace(/"/g, '\\"')}"]`).first().locator("xpath=../..");
/** The chips drawn on that item (their accessible names). */
async function chipsOnItem(page, line) {
  const col = itemColumn(page, line);
  if (!(await col.count())) return null;
  return col.getByRole("button").evaluateAll((els) =>
    els.map((b) => b.getAttribute("aria-label") || b.innerText).filter((x) => x && !x.startsWith("Why:")),
  );
}

(async () => {
  const browser = await chromium.launch();
  const out = [];
  let failed = 0;
  const ok = (name, pass, extra = "") => {
    out.push(`${pass ? "ok  " : "FAIL"} ${name}${extra ? " · " + extra : ""}`);
    if (!pass) failed++;
  };
  for (const scheme of ["light", "dark"]) {
    const { page, go, tap, errors } = await offlinePage(browser);
    await page.emulateMedia({ colorScheme: scheme });
    await startCase(page, go, tap, "Lap sleeve gastrectomy GA\n45 yo F, 140 kg, 165 cm. Snores.");
    const chips = await chipsOnItem(page, "OSA is often undiagnosed");
    ok(`${scheme}: STOP-Bang chip on the STOP-Bang line`, !!chips && chips.some((c) => /STOP-Bang/.test(c)), JSON.stringify(chips));
    const airway = await chipsOnItem(page, "Airway: neck circumference");
    ok(`${scheme}: airway chip on the airway line`, !!airway && airway.some((c) => /Airway assessment/.test(c)), JSON.stringify(airway));
    const url = page.url();
    const chip = itemColumn(page, "OSA is often undiagnosed").getByRole("button", { name: /^STOP-Bang/ }).first();
    await chip.scrollIntoViewIfNeeded();
    await chip.click();
    const sheet = page.getByRole("dialog");
    await sheet.waitFor();
    ok(`${scheme}: the chip opens the calculator in a sheet`, (await sheet.innerText()).includes("STOP-Bang"));
    ok(`${scheme}: the case stays open (URL unchanged)`, page.url() === url);
    await page.addScriptTag({ path: require.resolve("../expo/node_modules/axe-core/axe.min.js") });
    const violations = await page.evaluate(async () =>
      (await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map((v) => v.id),
    );
    const m = await contrast(page);
    ok(`${scheme}: axe on the open sheet`, violations.length === 0, JSON.stringify(violations));
    ok(`${scheme}: contrast on the open sheet`, m.n > 0 && m.fail === 0, `${m.n} texts, min ${m.min}`);
    // U4.6 (S-090): the result shows as the questions are answered (no Calculate), and "Add result to notes" puts one
    // line on this case's notes and changes nothing else.
    ok(`${scheme}: no Calculate on a live tool`, (await sheet.getByRole("button", { name: "Calculate", exact: true }).count()) === 0);
    const STOP = ["Snoring loudly", "Tired, fatigued or sleepy in the daytime", "Observed to stop breathing or choke during sleep",
      "High blood pressure, treated or not", "BMI over 35 kg/m²", "Age over 50", "Neck circumference over 40 cm", "Male sex"];
    // The case states four of the answers (E-17), so the result waits for the other four.
    ok(`${scheme}: no result before the answers`, (await sheet.getByText(/^Source: /).count()) === 0);
    for (const [i, q] of STOP.entries()) {
      await sheet.getByLabel(`${q}: ${i % 2 ? "No" : "Yes"}`, { exact: true }).first().click();
    }
    await page.waitForTimeout(300);
    ok(`${scheme}: the result and one source line after every answer`, (await sheet.getByText(/^Source: /).count()) === 1);
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data);
    const toNotes = sheet.getByRole("button", { name: /^Add result to notes · / });
    ok(`${scheme}: Add result to notes offered`, (await toNotes.count()) === 1);
    // U4.6 fix 7 (copy): opened from the case, the page's own Add to case names what it attaches, so the two read apart.
    ok(`${scheme}: no "Add to case" beside it; the tool's link reads "Link this tool to case"`,
      (await sheet.getByRole("button", { name: /^Add to case · / }).count()) === 0 &&
        (await sheet.getByRole("button", { name: /^Link this tool to case · / }).count()) === 1);
    if (await toNotes.count()) await toNotes.first().click();
    await page.waitForTimeout(600);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:cases-workspace:v1")).data);
    const caseId = new URL(url).pathname.split("/").pop();
    const mine = after.find((x) => x.id === caseId);
    const lines = (mine?.notes || "").split("\n").filter((l) => l.startsWith("STOP-Bang (Gas tool): "));
    ok(`${scheme}: one STOP-Bang line on this case's notes`, lines.length === 1, lines[0]);
    const others = (list) => JSON.stringify(list.filter((x) => x.id !== caseId));
    const strip = (x) => ({ ...x, notes: undefined, updatedAt: undefined });
    const was = before.find((x) => x.id === caseId);
    ok(`${scheme}: nothing else written`, others(before) === others(after) && JSON.stringify(strip(was)) === JSON.stringify(strip(mine)) && (mine.notes || "") === [was.notes, lines[0]].filter(Boolean).join("\n"));
    ok(`${scheme}: then reads Result in case notes`, (await sheet.getByText("Result in case notes.", { exact: true }).count()) === 1);
    await sheet.getByRole("button", { name: "Close", exact: true }).click();
    await sheet.waitFor({ state: "hidden" });
    ok(`${scheme}: Close returns to the case`, page.url() === url);
    await page.addScriptTag({ path: require.resolve("../expo/node_modules/axe-core/axe.min.js") }).catch(() => {});
    const caseViolations = await page.evaluate(async () =>
      (await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map((v) => v.id),
    );
    const cm = await contrast(page);
    ok(`${scheme}: axe and contrast on the case with every section open`, caseViolations.length === 0 && cm.fail === 0, `${JSON.stringify(caseViolations)} ${cm.n} texts, min ${cm.min}`);
    if (scheme === "light") {
      // U4.6 review (D-07): a drip result whose long decimal the notes would read as an ID number ("0.0266667") is not
      // offered, and nothing is written to the case.
      const held = await page.evaluate(() => localStorage.getItem("gas:cases-workspace:v1"));
      const q = new URLSearchParams({ caseId, weight: "70", drug: "Norepinephrine", mix: "v1 standard mix", direction: "mL/h → dose" });
      await go(`/tool/drip?${q}`);
      await page.getByLabel(/^Dose or pump rate/).filter({ visible: true }).first().fill("7");
      await page.waitForTimeout(400);
      ok("drip from a case: the result shows", (await page.getByText(/0\.0266667/).filter({ visible: true }).count()) > 0);
      ok("drip from a case: Add result to notes not offered for a line the de-identifier would change; the plain next step shows",
        (await page.getByRole("button", { name: /^Add result to notes/ }).count()) === 0 &&
          (await page.getByText("Not added automatically: type the result into the case notes yourself.", { exact: true }).filter({ visible: true }).count()) === 1);
      ok("drip from a case: nothing written", (await page.evaluate(() => localStorage.getItem("gas:cases-workspace:v1"))) === held);
      await startCase(page, go, tap, "Cataract MAC\n78 yo M");
      const fire = await chipsOnItem(page, "Oxygen under the drape");
      ok("cataract: fire-risk chip on the oxygen line", !!fire && fire.some((c) => /fire risk/i.test(c)), JSON.stringify(fire));
      await startCase(page, go, tap, "Hypospadias repair GA\n4 yo M, 18 kg. Healthy.");
      const fluids = await chipsOnItem(page, "Maintenance balanced salt by 4-2-1");
      ok("hypospadias: pediatric fluid chip with the plan's weight", !!fluids && fluids.some((c) => /Maintenance and fasting deficit/.test(c)), JSON.stringify(fluids));
      const fluidText = await itemColumn(page, "Maintenance balanced salt by 4-2-1").getByRole("button", { name: /Maintenance and fasting deficit/ }).first().innerText();
      ok("hypospadias: the chip shows 18 kg", /18 kg/.test(fluidText), fluidText.replace(/\s+/g, " "));
    }
    ok(`${scheme}: no page errors`, errors.length === 0, errors.join(" | ").slice(0, 200));
    await page.close();
  }
  await browser.close();
  console.log(out.join("\n"));
  console.log(`item-tools-check: ${out.length - failed}/${out.length}`);
  process.exit(failed ? 1 : 0);
})();
