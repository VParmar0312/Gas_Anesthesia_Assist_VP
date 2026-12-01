/**
 * D-30: filing safety in a real browser on the mock ACGME pages (ADR-001 §10): submits equal confirmed cases; the
 * page makes no request to any other host; 30 synthetic cases fill and read back exactly. Run: npm run test:e2e
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, Browser, Page } from "playwright";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import {
  buildFillScript,
  buildStructureScript,
  FillMessage,
  FillSite,
  parseFillMessage,
  parseStructureMessage,
  StructureMessage,
} from "../../content/acgme/fillScript";
import { structureProblems } from "../../content/acgme/structure";
import { matchCard } from "../../content/acgme/matchCard";
import {
  buildSubmitScript,
  confirmationFor,
} from "../../content/acgme/submitGate";
import {
  AcgmeCase,
  ageBands,
  anesthesiaTypes,
  procedureCategories,
} from "../../content/acgme/caseModel";
import { startMockAcgme, MockAcgme, defaultLists } from "../mock-acgme/server";
import { PATHS } from "../mock-acgme/pages";

let browser: Browser;
let mock: MockAcgme;
const site = (): FillSite => ({
  hosts: ["127.0.0.1"],
  entryPaths: [PATHS.entry],
  listPaths: [PATHS.list],
  allowHttp: true,
});
const foreign: string[] = [];

before(async () => {
  mock = await startMockAcgme();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await mock?.close();
});

async function session(): Promise<{ page: Page; messages: FillMessage[] }> {
  const page = await browser.newPage();
  page.on("request", (r) => {
    if (!r.url().startsWith(mock.url)) foreign.push(r.url());
  });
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

function seeded(seed: number) {
  return () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}
const pick = <T>(r: () => number, xs: readonly T[]) =>
  xs[Math.floor(r() * xs.length)];
function synthetic(i: number, r: () => number): AcgmeCase {
  const header = {
    caseId: `G-${"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[i]}BBBB`,
    date: `2027-0${1 + (i % 9)}-1${i % 10}`,
    yearInProgram: pick(r, [1, 2, 3, 4] as const),
    ageBand: pick(r, ageBands),
    site: pick(r, defaultLists.sites),
    attending: pick(r, defaultLists.attendings),
  };
  if (i % 5 === 4)
    return {
      ...header,
      kind: "pain",
      pain: pick(r, [
        "New patient evaluation",
        "Post-operative evaluation",
        "Pain procedure",
      ] as const),
    };
  return {
    ...header,
    kind: "procedure",
    asa: pick(r, [1, 2, 3, 4, 5, 6] as const),
    emergency: r() < 0.3,
    anesthesia: [
      ...new Set([pick(r, anesthesiaTypes), pick(r, anesthesiaTypes)]),
    ],
    category: r() < 0.6 ? pick(r, procedureCategories) : undefined,
    lifeThreatening: pick(r, ["None", "Trauma", "Non-trauma"] as const),
    difficultAirway: pick(r, ["None", "Anticipated", "Unanticipated"] as const),
    airwayTechniques: r() < 0.5 ? ["Technique A"] : [],
    vascularAccess: r() < 0.3 ? ["Access B"] : [],
    monitoring: [],
  };
}

test("30 synthetic cases fill and read back exactly on the mock form (field map coverage)", async () => {
  const r = seeded(30);
  const { page, messages } = await session();
  for (let i = 0; i < 30; i++) {
    const c = synthetic(i, r);
    await page.goto(mock.url + PATHS.entry);
    const before = messages.length;
    const intended = intendedValues(c);
    await page.evaluate(buildFillScript(fieldMap, intended, site()));
    const m = messages[before];
    assert.equal(m?.type, "filled", c.caseId);
    if (m?.type !== "filled") continue;
    const card = matchCard(intended, m);
    assert.ok(card.matched >= 8, c.caseId);
    assert.equal(
      card.summary,
      `All ${card.matched} match`,
      `${c.caseId}: ${JSON.stringify(card.rows.filter((x) => x.status !== "match"))}`,
    );
  }
  await page.close();
});

test("submits equal the cases the resident confirmed: 5 filled, 3 confirmed, 3 submitted", async () => {
  const r = seeded(5);
  const before = mock.submits;
  const confirmedIds: string[] = [];
  for (let i = 0; i < 5; i++) {
    const c = synthetic(i, r);
    const { page, messages } = await session();
    const intended = intendedValues(c);
    await page.evaluate(buildFillScript(fieldMap, intended, site()));
    const m = messages[0];
    if (m?.type !== "filled") throw new Error("not filled");
    const card = matchCard(intended, m);
    const tapped = i % 2 === 0; // the resident taps Submit in Gas for cases 0, 2 and 4 only
    const script = buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      card,
      tapped ? confirmationFor(c.caseId, intended, card) : null,
      site(),
    );
    assert.equal(script !== null, tapped);
    if (script) {
      confirmedIds.push(c.caseId);
      await page.evaluate(script);
      await page.waitForURL("**" + PATHS.list);
    }
    await page.close();
  }
  assert.equal(mock.submits - before, 3);
  const submittedIds = mock.entries.slice(-3).map((e) => e.values["Case ID"]);
  assert.deepEqual(submittedIds, confirmedIds);
});

test("the pages made no request to any host but the mock ACGME", () => {
  assert.deepEqual(foreign, []);
});

async function structureOn(url: string): Promise<StructureMessage[]> {
  const page = await browser.newPage();
  const got: StructureMessage[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => {
    const m = parseStructureMessage(s);
    if (m) got.push(m);
  });
  await page.goto(url + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);
  await page.evaluate(buildStructureScript(fieldMap, site()));
  await page.close();
  return got;
}

test("the structure check passes on a form built from the map", async () => {
  const [m] = await structureOn(mock.url);
  assert.equal(m?.type, "structure");
  if (m?.type !== "structure") return;
  assert.deepEqual(structureProblems(fieldMap, "procedure", m.fields), []);
  assert.deepEqual(structureProblems(fieldMap, "pain", m.fields), []);
});

test("the structure check catches a changed form: a new age option and a renamed field", async () => {
  // A form that changed after Gas's map: one more age band, and "ASA" renamed.
  const changedMap = {
    ...fieldMap,
    fields: fieldMap.fields.map((f) =>
      f.id === "patientAge" && Array.isArray(f.options)
        ? { ...f, options: [...f.options, "≥80 years"] }
        : f.id === "asa"
          ? { ...f, label: "ASA physical status" }
          : f,
    ),
  };
  const changed = await startMockAcgme(0, changedMap);
  try {
    const [m] = await structureOn(changed.url);
    assert.equal(m?.type, "structure");
    if (m?.type !== "structure") return;
    assert.deepEqual(structureProblems(fieldMap, "procedure", m.fields), [
      "Patient Age: new option ≥80 years",
      "ASA: not found",
    ]);
    assert.equal(changed.submits, 0);
  } finally {
    await changed.close();
  }
});
