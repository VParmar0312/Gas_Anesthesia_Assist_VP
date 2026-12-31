// Run after web export: node scripts/shift-audit.js expo/dist
// Intercept every request. No ACGME page or external host is contacted.
const { chromium } = require("../expo/node_modules/playwright");
// The frozen on-device measurement (expo/content/ai/resultDetails.ts measuredRules), read so this audit follows it.
const MEASURED = (() => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "expo", "content", "ai", "resultDetails.ts"), "utf8");
  const m = src.slice(src.indexOf("measuredRules"));
  return { version: /version: "([^"]+)"/.exec(m)[1], total: Number(/total: (\d+)/.exec(m)[1]), anesthesia: Number(/anesthesia: (\d+)/.exec(m)[1]) };
})();
const assert = require("node:assert/strict");
const offlinePage = require("./offline-page");
const answerStarter = require("./answer-starter");
const storage = require("./case-storage");
async function audit(browser) {
  const { page, errors, go, text, tap, origin } = await offlinePage(browser);
  const rows = () => storage.readOr(page, "log", []);
  const store = (key, data) =>
    page.evaluate(
      ([k, v]) =>
        localStorage.setItem(k, JSON.stringify({ version: 1, data: v })),
      [key, data],
    );
  await go("/log");
  await tap("Labor epidural");
  // One refused write, then two immediate taps in the same JS turn.
  const refused = await storage.refuseNextWrite(page, "log");
  await tap("Save and finish later");
  await page
    .getByText(/This phone did not save/)
    .first()
    .waitFor();
  assert.ok(await refused(), "the write of the draft was never refused");
  assert.equal((await rows()).length, 0);
  await text("Save and finish later").evaluate((el) => {
    el.click();
    el.click();
  });
  // U3.5 (S-007): the saved draft waits under To finish as a case card that names what it still needs.
  await text("To finish (1)").waitFor();
  assert.equal((await rows()).length, 1);
  await page
    .getByRole("button", { name: /Needs: patient age band, site, attending, ASA class/ })
    .first()
    .click();
  for (const [label, value] of [
    ["Site", "Main OR"],
    ["Attending", "Attending A"],
  ]) {
    const name = label + " (as on your ACGME list)";
    await page
      .getByLabel(name, { exact: true })
      .or(page.getByPlaceholder(name))
      .first()
      .fill(value);
  }
  await answerStarter(page);
  await tap("Save case");
  await tap("Labor epidural");
  await answerStarter(page);
  await text("Save case").evaluate((el) => {
    el.click();
    el.click();
  });
  // T-C3.6a: the sheet starts higher, and the message's button now comes up where the last answer was tapped. A tap there
  // within BOUNCE_MS of the change is one finger bouncing (utils/tapGuard.ts), so the script waits, as a reader would.
  await page.waitForTimeout(600);
  await tap("File now on ACGME");
  const cases = await rows();
  assert.equal(cases.length, 2);
  const id = cases[1].caseId;
  await page.waitForURL(origin + "/file/" + id);
  await page.getByText(/Filing inside Gas needs/).waitFor();
  console.log(
    "Quick Log: failed draft retained, retry and rapid saves, direct filing receipt",
  );
  const pending = {
    status: "submitted",
    submittedAt: "2027-03-04",
    mapVersion: 1,
    fingerprint: "test",
  };
  // Interrupted between the durable tap and an acknowledgement. A cold
  // start must show the list check without offering another form.
  await storage.write(page, "filing", {
    [id]: { ...pending, awaitingReply: true, caseDate: cases[1].date },
  });
  await go("/file/" + id);
  await page.getByText(/Do not submit again/).waitFor();
  // At the default 375 px viewport, avoid a stranded word or count.
  // Leave the actual components free to wrap for larger text sizes.
  const lineCount = async (locator) => {
    await locator.waitFor();
    return locator.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((rect) => rect.top)).size;
    });
  };
  const subtitle = page.getByText(/Check case list/).first();
  assert.equal(await lineCount(subtitle), 1, "Filing split the pending subtitle");
  assert.equal(await page.getByText(/Submitted, not yet seen|Filing inside Gas needs/).count(), 0);
  // A missing value used to override the Confirm button's accessible
  // name with File. Even an incomplete pending case belongs in read-back.
  await storage.write(page, "log", [{ ...cases[1], attending: "" }]);
  await go("/log");
  await page.getByRole("button", { name: /Logged \(/ }).first().click();
  // U3.5: each logged case is one card button whose name is its text: the case ID, then what is next.
  await page
    .getByRole("button", { name: new RegExp(`${id}[\\s\\S]*Next: confirm on ACGME`) })
    .waitFor();
  assert.equal(await page.getByRole("button", { name: new RegExp(`${id}[\\s\\S]*Next: file on ACGME`) }).count(), 0);
  await go("/weekly-review");
  // U3.8 fix (rule 3): each count is its own row, the words then the number, read as one phrase ("Ready to file: 0").
  const count = (value) => page.getByLabel(value, { exact: true }).filter({ visible: true }).last();
  await count("Awaiting list confirmation: 1").waitFor();
  assert.equal(await lineCount(text("Awaiting list confirmation")), 1, "Weekly review isolated the pending count");
  await count("Ready to file: 0").waitFor();
  assert.equal(await page.getByRole("button", { name: /File ready cases/ }).count(), 0);
  console.log("Pending: accessible Confirm, one awaiting confirmation and no batch action");
  await storage.write(page, "log", cases);
  await storage.write(page, "filing", { [id]: pending });
  await go("/file/" + id);
  await page.getByText(/Do not submit again/).waitFor();
  assert.equal(await page.getByText(/Filing inside Gas needs/).count(), 0);
  await storage.write(page, "filing", {
    [id]: {
      ...pending,
      status: "filed",
      filedAt: "2027-03-04",
      acgmeCaseNumber: "123",
    },
  });
  await go("/file/" + id);
  await text("Filed · ACGME case 123").waitFor();
  // Simulate a saved receipt whose form values differ from the restored log.
  await storage.write(page, "filing", {
    [id]: {...pending, status:"filed", fingerprint:"12345678",filedAt:"2027-03-04",acgmeCaseNumber:"123"},
  });
  await go("/file/" + id);
  await text("Changed since filing · ACGME case 123").waitFor();
  assert.equal(await page.getByText(/Filing inside Gas needs/).count(),0);
  await go("/log");
  await page.getByRole("button", { name: /Logged \(/ }).first().click();
  const changedLine = () => page.getByText(/[Cc]hanged since filing\. Review the existing entry on ACGME\./).first();
  await changedLine().waitFor();
  assert.equal(await page.getByRole("button", { name: new RegExp(`${id}[\\s\\S]*Next: file on ACGME`) }).count(), 0);
  await tap("Delete " + id);
  await page.getByText(new RegExp("^Moved .*\\(" + id + "\\) to the trash \\(kept 30 days\\)\\.$")).filter({ visible: true }).first().waitFor();
  assert.equal((await rows()).length,1);
  await page.getByRole("button", { name: /^Undo: Moved / }).filter({ visible: true }).first().click();
  await changedLine().waitFor();
  assert.deepEqual(await rows(),cases);
  console.log("History: changed values kept out of filing, delete and Undo retain original data and receipt");
  await storage.write(page, "log", [{ ...cases[0], reconcile: ["Confirm"] }]);
  await go("/file/" + cases[0].caseId);
  await text("Open Log").waitFor();
  console.log("Filing: resumed submitted, filed and unconfirmed cases");
  const boardKey = "gas:board:v1";
  const earlier = {
    ...cases[0],
    caseId: "G-8H9G2",
    procedure: "Lap chole",
    date: "2025-01-04",
    anesthesia: ["General"],
  };
  await store(boardKey, [{ draft: earlier, unconfirmed: ["asa", "ageBand"] }]);
  await go("/board");
  await tap("Manage board");
  await page
    .getByText(/Earlier · 1 still on the board/)
    .first()
    .click();
  assert.equal(await page.getByRole("button", {name: /^Log all ready/}).count(), 0);
  await tap("Move to Plan");
  await page.waitForURL(origin + "/case/case-" + earlier.caseId);
  await text("Lap chole").waitFor();
  const data = (key) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data, key);
  assert.deepEqual(await data(boardKey), []);
  const plans = await storage.read(page, "pages");
  assert.equal(plans.length, 1);
  assert.equal(plans[0].draft.date, earlier.date);
  assert.ok(plans[0].checklist.length);
  assert.deepEqual(
    plans[0].asks.map((a) => a.field),
    ["asa", "ageBand"],
  );
  // S-416: a tap on the same spot this soon after the page opened is refused as a bounce (utils/tapGuard.ts).
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /^Before logging/ }).click();
  const defaults = page.getByRole("button", { name: /^(ASA class\?: 2|Patient age band\?: 12 to <65 years)$/ });
  assert.equal(await defaults.count(), 2);
  for (const chip of await defaults.all()) assert.equal(await chip.getAttribute("aria-pressed"), "false");
  // W-22c. The log sheet asks serially for this pair. Neither placeholder
  // is an answer. Skipping must leave both questions open after dismissal.
  await page.getByRole("button", { name: /^(?:Case done · log it|Log: case done)$/ }).first().click();
  const sheet = page.getByRole("dialog");
  for (const [question, value] of [["Patient age band?", "12 to <65 years"], ["ASA class?", "2"]]) {
    const option = sheet.getByRole("radio", { name: question + " " + value, exact: true });
    await option.waitFor();
    assert.equal(await option.getAttribute("aria-checked"), "false");
    await sheet.getByRole("button", { name: "Skip for now: " + question, exact: true }).click();
  }
  await sheet.getByText("Log it · finish later", { exact: true }).waitFor();
  await sheet.getByRole("button", { name: "Close", exact: true }).click();
  await sheet.waitFor({ state: "hidden" });
  assert.deepEqual(await storage.read(page, "pages"), plans);
  // Crash between writing the log and writing the workspace marker.
  await storage.write(page, "log", [earlier]);
  await go("/file/" + earlier.caseId);
  await tap("Review preparation");
  await page.waitForURL(origin + "/case/case-" + earlier.caseId);
  console.log(
    "Board: earlier case moved once with setup, open questions and direct review route",
  );
  const suggested = { ...plans[0], checklist: plans[0].checklist.map((item,i)=>i===0?{...item,suggested:true}:item) };
  await storage.write(page, "pages", [suggested]);
  await go("/case/" + suggested.id);
  await tap("About this result");
  await text("Version details were not saved for these suggestions.").waitFor();
  // S-888 (79): it opens over a case, so Crisis is in its bar. What is only read has Close and no Done.
  const about = page.getByRole("dialog");
  const inBar = (name) => about.getByRole("button", { name, exact: true });
  const [closes, crisis] = await Promise.all(["Close", "Crisis"].map((name) => inBar(name).boundingBox()));
  assert.ok(closes.x < crisis.x && Math.abs(closes.y + closes.height / 2 - crisis.y - crisis.height / 2) <= 2, "Close leads and Crisis is last in the bar of About this result");
  assert.equal(await inBar("Done").count(), 0);
  await inBar("Close").click();
  await about.waitFor({ state: "hidden" });
  await storage.write(page, "pages", [{...suggested, builds: [{at: "2026-12-12T12:00:00.000Z", model:"claude-haiku-5-5",prompt:"case-build-2026-12-09b",rules:MEASURED.version}]}]);
  await go("/case/" + suggested.id);
  await text("About this result").waitFor();
  assert.equal(await page.getByText(/claude-haiku/).count(), 0);
  await tap("About this result");
  await text("Prompt · case-build-2026-12-09b").waitFor();
  // Run 139: the sheet shows the measurement only for the current rules version, so both come from resultDetails.ts.
  await page.getByText(`${MEASURED.anesthesia} of ${MEASURED.total}`, { exact: false }).first().waitFor();
  await page.addScriptTag({path: require.resolve("../expo/node_modules/axe-core/axe.min.js")});
  const issues = await page.evaluate(async () => {
    const results = await window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return results.violations.map(v => [v.id,v.nodes.map(n=>n.html.slice(0,180))]);
  });
  assert.deepEqual(issues, []);
  await inBar("Crisis").click();
  await page.getByRole("button", { name: /Malignant hyperthermia/ }).filter({ visible: true }).first().waitFor();
  assert.equal(await about.count(), 0, "Crisis stands over About this result");
  await go("/case/" + suggested.id);
  await tap("About this result");
  await inBar("Close").click();
  await text("Prompt · case-build-2026-12-09b").waitFor({state:"hidden"});
  console.log("Suggestions: older cases, reported model and prompt, separate on-device measurement");
  const marked = { ...earlier, caseId: "G-5C4D3", procedure: "Ex lap for SBO, ASA 4E", emergency:false };
  await store(boardKey, [{ draft: marked, unconfirmed: ["asa", "ageBand"] }]);
  await go("/board");
  await tap("Manage board");
  await page.getByText(/Earlier · 1 still on the board/).first().click();
  await text("Confirm ASA 4 · Emergency").waitFor();
  assert.equal((await data(boardKey))[0].draft.emergency,false);
  await tap("Move to Plan");
  await page.waitForURL(origin + "/case/case-" + marked.caseId);
  await tap("Confirm ASA 4 · Emergency");
  await text("Confirm ASA 4 · Emergency").waitFor({state:"hidden"});
  const markedPlan = (await storage.read(page, "pages")).find(x => x.draft.caseId===marked.caseId);
  assert.equal(markedPlan.draft.asa,4);
  assert.equal(markedPlan.draft.emergency,true);
  assert.deepEqual(markedPlan.asks.map(a => a.field),["ageBand"]);
  console.log("Board: blank default chips, confirmed explicit ASA and emergency together, age still open");
  await go("/library/block-interscalene");
  await tap("Mirrored");
  await tap("Plain");
  const scan = page.getByRole("button", { name: /^Interscalene block: ultrasound/ }).first();
  await scan.press("Enter");
  await text("Mirrored · text reversed · Plain").waitFor();
  await tap("Labeled");
  await text("Mirrored · text reversed · Labeled").waitFor();
  await tap("Close");
  await scan.click();
  await text("Mirrored · text reversed · Labeled").waitFor();
  await page.setViewportSize({ width: 667, height: 375 });
  await tap("Close");
  await go("/library/block-peng");
  await page
    .getByLabel(/^PENG block: ultrasound/)
    .first()
    .click();
  await text("Close").waitFor();
  assert.equal(await text("Plain").count(), 0);
  await tap("Close");
  console.log(
    "Atlas: mirror notice, label round trip, landscape and labeled-only scan",
  );
  assert.deepEqual(errors, []);
}
(async () => {
  const browser = await chromium.launch();
  try {
    await audit(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
