/**
 * D-23 (and the base for D-30, D-41): the fill script against the mock ACGME pages in a real browser. Needs Playwright
 * with Chromium (preinstalled in the cloud image; on a Mac: npx playwright install chromium). Run: npm run test:e2e
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, Browser, Page } from "playwright";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import {
  buildFillScript,
  buildListReadScript,
  buildStructureScript,
  FillMessage,
  FillSite,
  ListMessage,
  parseFillMessage,
  parseListMessage,
  parseStructureMessage,
} from "../../content/acgme/fillScript";
import {
  findOnList,
  fingerprint,
  initialFiling,
  nextFiling,
} from "../../content/acgme/filingStatus";
import { AcgmeCase } from "../../content/acgme/caseModel";
import { spellingOffer, withSpelling } from "../../content/acgme/spelling";
import { matchCard } from "../../content/acgme/matchCard";
import {
  buildSubmitScript,
  confirmationFor,
  parseSubmitMessage,
  SubmitMessage,
} from "../../content/acgme/submitGate";
import { startMockAcgme, MockAcgme } from "../mock-acgme/server";
import { PATHS } from "../mock-acgme/pages";
import { pickByKeys } from "../helpers/filingPhone";

let browser: Browser;
let mock: MockAcgme;
const site = (): FillSite => ({
  hosts: ["127.0.0.1"],
  entryPaths: [PATHS.entry],
  listPaths: [PATHS.list],
  allowHttp: true,
});

before(async () => {
  mock = await startMockAcgme();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await mock?.close();
});

async function signedInPage(url = mock.url): Promise<{
  page: Page;
  messages: FillMessage[];
}> {
  const page = await browser.newPage();
  const messages: FillMessage[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => {
    const m = parseFillMessage(s);
    if (m) messages.push(m);
  });
  await page.goto(url + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);
  return { page, messages };
}

const header = {
  date: "2027-03-04",
  yearInProgram: 2 as const,
  site: "Children's",
  attending: "Attending B",
};

test("a procedure case fills and reads back exactly, and nothing is submitted", async () => {
  const c: AcgmeCase = {
    ...header,
    caseId: "G-7K3Q9",
    kind: "procedure",
    ageBand: "3 to <12 years",
    asa: 3,
    emergency: true,
    anesthesia: ["General", "Peripheral nerve block, single shot"],
    category: "Intrathoracic, non-cardiac",
    lifeThreatening: "Trauma",
    difficultAirway: "None",
    airwayTechniques: ["Technique B"],
    vascularAccess: [],
    monitoring: [],
  };
  const { page, messages } = await signedInPage();
  const intended = intendedValues(c);
  await page.evaluate(buildFillScript(fieldMap, intended, site()));
  await page.waitForTimeout(50);
  assert.equal(messages.length, 1);
  const m = messages[0];
  assert.equal(m.type, "filled");
  if (m.type !== "filled") return;
  assert.deepEqual(m.notFound, []);
  assert.deepEqual(m.notOffered, {});
  for (const v of intended) assert.deepEqual(m.readBack[v.id], v.value, v.id);
  assert.equal(
    await page.isVisible("text=Procedure category"),
    true,
    "Body switched the procedure section on",
  );
  assert.equal(mock.submits, 0, "the fill script never submits");
  await page.close();
});

test("a pain case fills, and an option the page does not offer is reported, not guessed", async () => {
  const c: AcgmeCase = {
    ...header,
    caseId: "G-8M4R2",
    kind: "pain",
    ageBand: "≥65 years",
    pain: "Pain procedure",
  };
  const { page, messages } = await signedInPage();
  const intended = intendedValues(c);
  await page.evaluate(buildFillScript(fieldMap, intended, site()));
  const m = messages[0];
  assert.equal(m?.type, "filled");
  if (m?.type !== "filled") return;
  for (const v of intended) assert.deepEqual(m.readBack[v.id], v.value, v.id);

  const odd: AcgmeCase = {
    ...c,
    caseId: "G-8M4R3",
    site: "Not on the program list",
  };
  const { page: p2, messages: m2 } = await signedInPage();
  await p2.evaluate(buildFillScript(fieldMap, intendedValues(odd), site()));
  const r = m2[0];
  assert.equal(r?.type, "filled");
  if (r?.type !== "filled") return;
  assert.deepEqual(r.notOffered, { site: ["Not on the program list"] });
  assert.equal(r.readBack.site, null);
  assert.equal(mock.submits, 0);
  await page.close();
  await p2.close();
});

test("on the sign-in page the script refuses and leaves the password field alone", async () => {
  const page = await browser.newPage();
  const messages: FillMessage[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => {
    const m = parseFillMessage(s);
    if (m) messages.push(m);
  });
  await page.goto(mock.url + PATHS.signIn);
  await page.fill("#p", "synthetic-password");
  const c: AcgmeCase = {
    ...header,
    caseId: "G-9N5S3",
    kind: "pain",
    ageBand: "≥65 years",
    pain: "Pain procedure",
  };
  // Even with the sign-in path wrongly listed, the password field stops the script.
  const forced = { ...site(), entryPaths: [PATHS.signIn] };
  await page.evaluate(buildFillScript(fieldMap, intendedValues(c), forced));
  await page.evaluate(buildFillScript(fieldMap, intendedValues(c), site()));
  assert.deepEqual(messages, [
    { type: "refused", reason: "password-field" },
    { type: "refused", reason: "path" },
  ]);
  assert.equal(await page.inputValue("#p"), "synthetic-password");
  assert.equal(await page.inputValue("#u"), "");
  await page.close();
});

test("after Submit the list read finds the case, and only then is it filed", async () => {
  const c: AcgmeCase = {
    ...header,
    caseId: "G-2P6T4",
    kind: "procedure",
    ageBand: "≥65 years",
    asa: 2,
    emergency: false,
    anesthesia: ["Spinal"],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  };
  const { page, messages } = await signedInPage();
  const lists: ListMessage[] = [];
  await page.exposeFunction("__gasList", (s: string) => {
    const m = parseListMessage(s);
    if (m) lists.push(m);
  });
  const intended = intendedValues(c);
  await page.evaluate(buildFillScript(fieldMap, intended, site()));
  assert.equal(messages[0]?.type, "filled");
  // The list reader refuses the entry page.
  await page.evaluate(
    "window.__gasBridge = window.__gasList;" +
      buildListReadScript(fieldMap, site()),
  );
  assert.deepEqual(lists, [{ type: "refused", reason: "path" }]);
  let state = initialFiling(true);
  const before = mock.submits;
  // Stand-in for the Submit-in-Gas proxy (D-39): the test presses Submit once, as the resident's confirmed tap would.
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.list);
  state = nextFiling(state, {
    type: "submitted",
    at: "2027-03-04T20:00:00.000Z",
    mapVersion: 1,
    fingerprint: fingerprint(intended),
  });
  assert.equal(state.status, "submitted");
  assert.equal(mock.submits, before + 1);
  await page.evaluate(
    "window.__gasBridge = window.__gasList;" +
      buildListReadScript(fieldMap, site()),
  );
  const read = lists[1];
  assert.equal(read?.type, "list");
  if (read?.type !== "list") return;
  assert.equal(read.tableFound, true);
  const found = findOnList(c.caseId, c.date, read.rows, fieldMap);
  assert.match(found ?? "", /^M-\d{4}$/);
  state = nextFiling(state, {
    type: "listRead",
    at: "2027-03-04T20:00:05.000Z",
    found,
    mapVersion: 1,
  });
  assert.equal(state.status, "filed");
  const entry = mock.entries.find((e) => e.values["Case ID"] === c.caseId)!;
  assert.deepEqual(entry.values["Anesthesia type"], ["Spinal"]);
  assert.equal(entry.values.ASA, "2");
  assert.equal(entry.values["Patient Age"], "≥65 years");
  await page.close();
});

async function filledCase(c: AcgmeCase) {
  const { page, messages } = await signedInPage();
  const subs: SubmitMessage[] = [];
  await page.exposeFunction("__gasSubmit", (s: string) => {
    const m = parseSubmitMessage(s);
    if (m) subs.push(m);
  });
  const intended = intendedValues(c);
  await page.evaluate(buildFillScript(fieldMap, intended, site()));
  const m = messages[0];
  assert.equal(m?.type, "filled");
  if (m?.type !== "filled") throw new Error("not filled");
  const card = matchCard(intended, m);
  assert.equal(card.ready, true, card.summary);
  return { page, intended, card, subs };
}
const submitVia = (script: string) =>
  "window.__gasBridge = window.__gasSubmit;" + script;
const painCase = (caseId: string): AcgmeCase => ({
  ...header,
  caseId,
  kind: "pain",
  ageBand: "12 to <65 years",
  pain: "New patient evaluation",
});

test("Submit in Gas presses ACGME's Submit once, only for the confirmed case", async () => {
  const c = painCase("G-3Q7U5");
  const { page, intended, card, subs } = await filledCase(c);
  const before = mock.submits;
  const script = buildSubmitScript(
    fieldMap,
    c.caseId,
    intended,
    card,
    confirmationFor(c.caseId, intended, card),
    site(),
  )!;
  await page.evaluate(submitVia(script));
  await page.waitForURL("**" + PATHS.list);
  assert.deepEqual(subs, [{ type: "submitClicked", mapVersion: 1 }]);
  assert.equal(mock.submits, before + 1);
  assert.ok(mock.entries.some((e) => e.values["Case ID"] === c.caseId));
  await page.close();
});

test("if the page changed after the resident reviewed it, Gas stops and does not submit", async () => {
  const c = painCase("G-4R8V6");
  const { page, intended, card, subs } = await filledCase(c);
  const before = mock.submits;
  // Someone changes the age on ACGME's page after the match card was shown.
  const ageSelect = page
    .locator("label", { hasText: "Patient Age" })
    .locator("xpath=following-sibling::select");
  await ageSelect.selectOption({ label: "≥65 years" });
  const script = buildSubmitScript(
    fieldMap,
    c.caseId,
    intended,
    card,
    confirmationFor(c.caseId, intended, card),
    site(),
  )!;
  await page.evaluate(submitVia(script));
  await page.waitForTimeout(100);
  assert.deepEqual(subs, [
    { type: "submitStopped", differs: ["patientAge"], reason: "changed" },
  ]);
  assert.equal(mock.submits, before);
  assert.equal(page.url(), mock.url + PATHS.entry);
  await page.close();
});

/** S-357: fill, or read the page again, and return the match card. */
async function readCard(page: Page, messages: FillMessage[], c: AcgmeCase) {
  await page.evaluate(buildFillScript(fieldMap, intendedValues(c), site()));
  const m = messages.at(-1);
  if (m?.type !== "filled") throw new Error("not filled");
  const card = matchCard(intendedValues(c), m);
  return { card, row: (id: string) => card.rows.find((r) => r.id === id) };
}
const lineCase = (vascularAccess: string[]): AcgmeCase => ({
  ...header,
  caseId: "G-5T9W7",
  kind: "procedure",
  ageBand: "≥65 years",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess,
  monitoring: [],
});
const attendingSelect = (page: Page) =>
  page
    .locator("label", { hasText: "Attending" })
    .locator("xpath=following-sibling::select");
const attendingIndex = (page: Page) =>
  attendingSelect(page).evaluate((s) => (s as HTMLSelectElement).selectedIndex);

test("S-357: with a word the form lacks, reading again keeps the resident's tick, and only that tick opens Submit (S-329)", async () => {
  const c = lineCase(["Arterial line", "Access B"]);
  const { page, messages } = await signedInPage();
  const before = mock.submits;
  await readCard(page, messages, c);
  await page.getByLabel("Access A").evaluate((x) => (x as HTMLInputElement).click());
  const { card, row } = await readCard(page, messages, c);
  assert.equal(await page.getByLabel("Access A").isChecked(), true);
  assert.equal(await page.getByLabel("Access B").isChecked(), true);
  assert.equal(row("vascularAccess")?.status, "check");
  assert.equal(
    row("vascularAccess")?.why,
    "Not offered on the form: Arterial line · page: Access A, Access B",
  );
  assert.equal(card.ready, false);
  const intended = intendedValues(c);
  assert.equal(
    buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      card,
      confirmationFor(c.caseId, intended, card),
      site(),
    ),
    null,
  );
  await page.getByLabel("Access A").uncheck();
  await page.getByLabel("Access A").check();
  const own = await readCard(page, messages, c);
  assert.deepEqual([own.card.ready, own.row("vascularAccess")?.by, own.row("vascularAccess")?.why], [true, "resident", "Not offered on the form: Arterial line. You ticked Access A there instead."]);
  assert.equal(mock.submits, before);
  await page.close();
});

test("when the form offers every word, reading again still clears an extra tick", async () => {
  const c = lineCase(["Access A"]);
  const { page, messages } = await signedInPage();
  await readCard(page, messages, c);
  await page.getByLabel("Access B").check();
  const { card } = await readCard(page, messages, c);
  assert.equal(await page.getByLabel("Access B").isChecked(), false);
  assert.equal(card.ready, true);
  await page.close();
});

for (const chosen of [undefined, 1])
  test(`S-357: a name listed twice is left to the resident, and the pick is kept (page opens with ${chosen === undefined ? "none" : "one"} chosen)`, async () => {
    const twice = await startMockAcgme(0, fieldMap, {
      sites: ["Children's"],
      attendings: ["Attending A", "Attending B", "Attending B"],
      chosen,
    });
    try {
      const c = painCase("G-6V2X8");
      const { page, messages } = await signedInPage(twice.url);
      const first = await readCard(page, messages, c);
      assert.equal(await attendingIndex(page), 0, "neither is chosen");
      assert.equal(first.row("attending")?.status, "set");
      assert.match(
        first.row("attending")?.why ?? "",
        /^Listed more than once on the form: Attending B/,
      );
      assert.equal(first.card.ready, false);
      // Still blank on a second read; a different name is cleared, never kept.
      assert.equal(
        (await readCard(page, messages, c)).row("attending")?.status,
        "set",
      );
      await pickByKeys(page, "Attending", 1);
      assert.equal(
        (await readCard(page, messages, c)).row("attending")?.status,
        "set",
      );
      assert.equal(await attendingIndex(page), 0);
      for (const index of [2, 3]) {
        await pickByKeys(page, "Attending", index);
        const again = await readCard(page, messages, c);
        assert.equal(
          await attendingIndex(page),
          index,
          "the resident's own pick stays",
        );
        assert.equal(again.card.ready, true);
      }
      // Another case in the same page load starts again: the old pick is not this case's.
      const other = await readCard(page, messages, painCase("G-6V2X9"));
      assert.equal(other.row("attending")?.status, "set");
      await pickByKeys(page, "Attending", 3);
      assert.equal(
        (await readCard(page, messages, c)).row("attending")?.status,
        "set",
      );
      // The other case has no attending in Gas; the one picked for it is not kept for this case either.
      const none = { ...painCase("G-6V2X9"), attending: "" };
      await readCard(page, messages, none);
      await pickByKeys(page, "Attending", 3);
      assert.equal((await readCard(page, messages, none)).card.ready, true);
      assert.equal(
        (await readCard(page, messages, c)).row("attending")?.status,
        "set",
      );
      assert.equal(await attendingIndex(page), 0);
      // A new page load starts again too, whatever that page opens with.
      await page.goto(twice.url + PATHS.entry);
      assert.equal(
        (await readCard(page, messages, c)).row("attending")?.status,
        "set",
      );
      assert.equal(await attendingIndex(page), 0);
      assert.equal(twice.submits, 0);
      await page.close();
    } finally {
      await twice.close();
    }
  });

test("S-358: the offer comes only from what the form lacks and the resident chose; with it on the case, every field matches", async () => {
  const names = { sites: ["Main OR"], attendings: ["A, Attending", "B, Attending", "B, Attending"] };
  const own = await startMockAcgme(0, fieldMap, names);
  try {
    let c: AcgmeCase = { ...lineCase(["Arterial line", "Access B"]), site: "Main OR", attending: "Attending A" };
    const { page, messages } = await signedInPage(own.url);
    let listed: string | undefined;
    await page.exposeFunction("__heard", (s: string) => void (listed = s));
    const offers = async () => {
      await readCard(page, messages, c);
      const m = messages.at(-1)!;
      await page.evaluate(`{ const was = window.__gasBridge; window.__gasBridge = window.__heard; ${buildStructureScript(fieldMap, site())}; window.__gasBridge = was; }`);
      await page.waitForTimeout(50);
      const shapes = parseStructureMessage(listed!);
      if (m.type !== "filled" || shapes?.type !== "structure") throw new Error("not read");
      return intendedValues(c).flatMap((f) => spellingOffer(f, m, shapes.fields[f.id]?.options ?? []) ?? []);
    };
    assert.deepEqual(await offers(), [], "nothing chosen yet");
    await attendingSelect(page).selectOption({ index: 2 });
    assert.deepEqual(await offers(), [], "a name listed twice");
    await attendingSelect(page).selectOption({ index: 1 });
    await page.getByLabel("Access A").check();
    const found = await offers();
    assert.deepEqual(found.map((o) => o.pair), [
      { field: "attending", gas: "Attending A", acgme: "A, Attending" },
      { field: "vascularAccess", gas: "Arterial line", acgme: "Access A" },
    ]);
    assert.equal((await readCard(page, messages, c)).card.ready, false);
    c = found.reduce(withSpelling, c);
    assert.equal((await readCard(page, messages, c)).card.ready, true);
    assert.equal(own.submits, 0);
    await page.close();
  } finally {
    await own.close();
  }
});
