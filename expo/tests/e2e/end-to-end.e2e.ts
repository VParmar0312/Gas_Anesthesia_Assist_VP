/**
 * D-41: log in Gas, file on the mock ACGME pages, confirm by list read, then reconcile, in one browser session.
 * Every step uses the same functions the app uses. Synthetic data only. Run: npm run test:e2e
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, Browser } from "playwright";
import {
  draftFromTemplate,
  canSave,
  cleanPrivateFields,
} from "../../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "../fixtures/starters";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import {
  buildFillScript,
  buildListReadScript,
  buildStructureScript,
  FillSite,
  parseFillMessage,
  parseListMessage,
  parseStructureMessage,
} from "../../content/acgme/fillScript";
import { structureProblems } from "../../content/acgme/structure";
import { matchCard } from "../../content/acgme/matchCard";
import {
  buildSubmitScript,
  confirmationFor,
  parseSubmitMessage,
} from "../../content/acgme/submitGate";
import {
  FilingState,
  findOnList,
  fingerprint,
  initialFiling,
  nextFiling,
} from "../../content/acgme/filingStatus";
import {
  advance,
  current,
  finished,
  progressLabel,
  readyToFile,
  startBatch,
} from "../../content/acgme/batch";
import { importRow, reconcile } from "../../content/acgme/reconcile";
import { AcgmeCase, caseProblems } from "../../content/acgme/caseModel";
import { startMockAcgme, MockAcgme } from "../mock-acgme/server";
import { PATHS } from "../mock-acgme/pages";

let browser: Browser;
let mock: MockAcgme;
before(async () => {
  mock = await startMockAcgme();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await mock?.close();
});

test("log three cases, file two (skip one), confirm both, then reconcile an entry made on ACGME directly", async () => {
  const site: FillSite = {
    hosts: ["127.0.0.1"],
    entryPaths: [PATHS.entry],
    listPaths: [PATHS.list],
    allowHttp: true,
  };
  // 1. Log in Gas: two-tap templates, private note cleaned before saving.
  const ctx = {
    today: "2027-03-04",
    yearInProgram: 2 as const,
    site: "Main OR",
    attending: "Attending A",
  };
  let n = 0;
  const rnd = () =>
    [
      0.11, 0.52, 0.93, 0.34, 0.75, 0.16, 0.57, 0.98, 0.29, 0.6, 0.21, 0.42,
      0.63, 0.84, 0.05,
    ][n++ % 15];
  const cases: AcgmeCase[] = [
    "labor-epidural",
    "cesarean-spinal",
    "pain-new",
  ].map((id) => {
    const t = starterTemplates.find((x) => x.id === id)!;
    const d = {
      ...draftFromTemplate(t, ctx, rnd),
      note: "Synthetic note, no identifiers",
    };
    assert.ok(canSave(d));
    return cleanPrivateFields(d, ["Attending A"]).case;
  });
  const states: Record<string, FilingState> = Object.fromEntries(
    cases.map((c) => [c.caseId, initialFiling(caseProblems(c).length === 0)]),
  );

  // 2. Batch: Ready to file holds all three; skip the second.
  let batch = startBatch(readyToFile(cases, states, undefined, "2027-03-04").map((c) => c.caseId));
  assert.equal(progressLabel(batch), "Filing 1 of 3");

  const page = await browser.newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => void inbox.push(s));
  await page.goto(mock.url + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);

  while (!finished(batch)) {
    const id = current(batch)!;
    const c = cases.find((x) => x.caseId === id)!;
    if (id === cases[1].caseId) {
      batch = advance(batch, id, "skipped");
      continue;
    }
    await page.goto(mock.url + PATHS.entry);
    inbox.length = 0;
    // 3. Structure check, then fill and read back.
    await page.evaluate(buildStructureScript(fieldMap, site));
    const shape = parseStructureMessage(inbox.shift()!);
    assert.equal(shape?.type, "structure");
    if (shape?.type !== "structure") return;
    assert.deepEqual(structureProblems(fieldMap, c.kind, shape.fields), []);
    const intended = intendedValues(c);
    await page.evaluate(buildFillScript(fieldMap, intended, site));
    const filled = parseFillMessage(inbox.shift()!);
    if (filled?.type !== "filled") throw new Error("not filled");
    const card = matchCard(intended, filled);
    assert.equal(card.summary, `All ${card.matched} match`);
    // 4. The resident taps Submit in Gas.
    await page.evaluate(
      buildSubmitScript(
        fieldMap,
        c.caseId,
        intended,
        card,
        confirmationFor(c.caseId, intended, card),
        site,
      )!,
    );
    assert.deepEqual(parseSubmitMessage(inbox.shift()!), {
      type: "submitClicked",
      mapVersion: 1,
    });
    states[id] = nextFiling(states[id], {
      type: "submitted",
      at: "2027-03-04T21:00:00.000Z",
      mapVersion: 1,
      fingerprint: fingerprint(intended),
    });
    await page.waitForURL("**" + PATHS.list);
    // 5. Confirm on the list.
    await page.evaluate(buildListReadScript(fieldMap, site));
    const list = parseListMessage(inbox.shift()!);
    if (list?.type !== "list") throw new Error("no list");
    const found = findOnList(id, c.date, list.rows, fieldMap);
    states[id] = nextFiling(states[id], {
      type: "listRead",
      at: "2027-03-04T21:00:01.000Z",
      found,
      mapVersion: 1,
    });
    batch = advance(
      batch,
      id,
      states[id].status === "filed" ? "filed" : "unconfirmed",
    );
  }
  assert.equal(progressLabel(batch), "2 filed · 1 skipped");
  assert.deepEqual(
    cases.map((c) => states[c.caseId].status),
    ["filed", "ready", "filed"],
  );
  assert.equal(mock.submits, 2);

  // 6. The resident files one case on ACGME directly, with a free-text Case ID.
  await page.goto(mock.url + PATHS.entry);
  await page.getByLabel("Case ID").fill("Room 4 first case");
  await page.getByLabel("Case Date").fill("2027-03-03");
  await page.getByLabel("Patient Age").selectOption({ label: "≥65 years" });
  await page.getByRole("radio", { name: "Pain" }).check();
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.list);

  // 7. Reconcile: two in the log, one new from ACGME, imported without its free-text label.
  inbox.length = 0;
  await page.evaluate(buildListReadScript(fieldMap, site));
  const list = parseListMessage(inbox.shift()!);
  if (list?.type !== "list") throw new Error("no list");
  const r = reconcile(cases, list.rows, fieldMap);
  assert.deepEqual(
    r.inLog.map((x) => x.caseId).sort(),
    [cases[0].caseId, cases[2].caseId].sort(),
  );
  assert.equal(r.needsResolution.length, 0);
  assert.equal(r.newFromAcgme.length, 1);
  const imported = importRow(
    r.newFromAcgme[0],
    fieldMap,
    new Set(cases.map((c) => c.caseId)),
    "2027-03-04T22:00:00.000Z",
  )!;
  assert.ok(!JSON.stringify(imported).includes("Room 4"));
  assert.equal(imported.case.date, "2027-03-03");
  assert.equal(imported.case.ageBand, "≥65 years");
  assert.equal(imported.state.status, "filed");
  assert.equal(mock.submits, 3);
  await page.close();
});
