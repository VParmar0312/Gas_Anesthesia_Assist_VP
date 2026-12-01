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
  FillMessage,
  FillSite,
  parseFillMessage,
} from "../../content/acgme/fillScript";
import { AcgmeCase } from "../../content/acgme/caseModel";
import { startMockAcgme, MockAcgme } from "../mock-acgme/server";
import { PATHS } from "../mock-acgme/pages";

let browser: Browser;
let mock: MockAcgme;
const site = (): FillSite => ({
  hosts: ["127.0.0.1"],
  entryPaths: [PATHS.entry],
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

async function signedInPage(): Promise<{
  page: Page;
  messages: FillMessage[];
}> {
  const page = await browser.newPage();
  const messages: FillMessage[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => {
    const m = parseFillMessage(s);
    if (m) messages.push(m);
  });
  await page.goto(mock.url + PATHS.signIn);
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
