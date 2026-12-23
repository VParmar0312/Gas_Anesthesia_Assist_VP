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
  buildListReadScript,
  buildStructureScript,
  FillMessage,
  FillSite,
  parseFillMessage,
  parseStructureMessage,
  StructureMessage,
} from "../../content/acgme/fillScript";
import { Store } from "../../services/store";
import { recordTap } from "../../services/filingAttempt";
import { readyToFile } from "../../content/acgme/batch";
import {
  acceptMessage,
  newNonce,
  stampScript,
} from "../../content/acgme/messageGuard";
import { startFlow, onTabMessage } from "../../content/acgme/filingFlow";
import {
  type FilingState,
  isFilingStates,
  nextFiling,
} from "../../content/acgme/filingStatus";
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
import { currentFilings } from "../../content/acgme/currentFilings";
import { submitAllQueue } from "../../content/acgme/filingRun";
import { isAcgmeCases } from "../../content/acgme/quickLog";
import { isGasCases, newCase, type GasCase } from "../../content/caseWorkspace";
import { changeLogAnswer } from "../../content/logQuestions";
import { casesOver } from "../../services/caseChange";
import { editCaseFields } from "../../services/workspaceLog";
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

async function session(
  observe?: (data: string) => void,
): Promise<{ page: Page; messages: FillMessage[] }> {
  const page = await browser.newPage();
  page.on("request", (r) => {
    if (!r.url().startsWith(mock.url)) foreign.push(r.url());
  });
  const messages: FillMessage[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => {
    observe?.(s);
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

test("D-31g: lose the Submit reply, restart, confirm from the list without another submission", async () => {
  const before = mock.submits;
  const c = synthetic(21, seeded(21));
  const intended = intendedValues(c);
  const responses: string[] = [];
  const { page, messages } = await session((data) => responses.push(data));
  try {
    await page.evaluate(buildFillScript(fieldMap, intended, site()));
    const fill = messages[0];
    assert.ok(fill?.type === "filled");
    const card = matchCard(intended, fill);
    const script = buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      card,
      confirmationFor(c.caseId, intended, card),
      site(),
    );
    assert.ok(script);
    const disk = new Map<string, string>();
    const open = () =>
      new Store<Record<string, FilingState>>(
        {
          getItem: async (key) => disk.get(key) ?? null,
          setItem: async (key, val) => {
            disk.set(key, val);
          },
        },
        "receipts",
        {},
        isFilingStates,
      );
    const now = new Date("2027-06-11T15:00:00Z");
    const writes: Promise<unknown>[] = [];
    // The bridge in session() deliberately accepts only fill replies.
    const attempt = await recordTap(
      open(),
      c.caseId,
      card,
      now,
      () => true,
      () => {
        assert.ok(disk.has("receipts"));
        writes.push(page.evaluate(stampScript(script, newNonce())));
      },
    );
    assert.equal(attempt, "sent");
    await Promise.all(writes);
    await page.waitForURL("**" + PATHS.list);
    assert.equal(mock.submits - before, 1);
    const restored = open();
    await restored.load();
    const states = restored.snapshot().data;
    assert.deepEqual(readyToFile([c], states, undefined, "2027-06-11"), []);
    assert.equal(
      await recordTap(
        restored,
        c.caseId,
        card,
        now,
        () => true,
        () => assert.fail("second dispatch"),
      ),
      "pending",
    );
    const flow = startFlow(states[c.caseId]);
    assert.equal(flow.step, "submitted");
    const nonce = newNonce();
    // Discard everything from before the restart, including the page reply.
    responses.length = 0;
    await page.evaluate(
      stampScript(buildListReadScript(fieldMap, site()), nonce),
    );
    const message = acceptMessage([nonce], responses[0]).data;
    assert.ok(message);
    const result = onTabMessage(
      { map: fieldMap, c, intended, now, learned: {}, base: site() },
      flow,
      message,
    );
    const action = result.effects[0];
    assert.ok(action.type === "filing" && action.event.type === "listRead");
    const event = action.event;
    assert.equal(event.found, mock.entries.at(-1)?.caseNumber);
    await restored.update((s) => ({
      ...s,
      [c.caseId]: nextFiling(s[c.caseId], event),
    }));
    const final = open();
    await final.load();
    assert.equal(final.snapshot().data[c.caseId].status, "filed");
    assert.equal(mock.submits - before, 1);
  } finally {
    await page.close();
  }
});

test("U3.3 (ADR-001): a filed case edited in Gas is changed since filing; no new submission, not in Ready to file or Submit all", async () => {
  const c = synthetic(22, seeded(22));
  const intended = intendedValues(c);
  const responses: string[] = [];
  const { page, messages } = await session((data) => responses.push(data));
  try {
    // File the case on the mock: fill, the resident's Submit, then the list read finds it (D-13).
    await page.evaluate(buildFillScript(fieldMap, intended, site()));
    const fill = messages.at(-1);
    assert.ok(fill?.type === "filled");
    const card = matchCard(intended, fill);
    const script = buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      card,
      confirmationFor(c.caseId, intended, card),
      site(),
    );
    assert.ok(script);
    const disk = new Map<string, string>();
    const kv = {
      getItem: async (key: string) => disk.get(key) ?? null,
      setItem: async (key: string, val: string) => {
        disk.set(key, val);
      },
    };
    const receipts = new Store<Record<string, FilingState>>(
      kv,
      "receipts",
      {},
      isFilingStates,
    );
    const now = new Date("2027-06-12T15:00:00Z");
    const before = mock.submits;
    const writes: Promise<unknown>[] = [];
    assert.equal(
      await recordTap(receipts, c.caseId, card, now, () => true, () => {
        writes.push(page.evaluate(stampScript(script, newNonce())));
      }),
      "sent",
    );
    await Promise.all(writes);
    await page.waitForURL("**" + PATHS.list);
    assert.equal(mock.submits - before, 1);
    responses.length = 0;
    const nonce = newNonce();
    await page.evaluate(
      stampScript(buildListReadScript(fieldMap, site()), nonce),
    );
    const message = acceptMessage([nonce], responses[0]).data;
    assert.ok(message);
    const result = onTabMessage(
      { map: fieldMap, c, intended, now, learned: {}, base: site() },
      startFlow(receipts.snapshot().data[c.caseId]),
      message,
    );
    const action = result.effects[0];
    assert.ok(action.type === "filing" && action.event.type === "listRead");
    const event = action.event;
    await receipts.update((s) => ({
      ...s,
      [c.caseId]: nextFiling(s[c.caseId], event),
    }));
    const states = receipts.snapshot().data;
    assert.equal(states[c.caseId].status, "filed");
    const filed = mock.submits;

    // The resident changes the site from the log sheet (LogFlow's reopened question).
    const workspace = new Store<GasCase[]>(
      kv,
      "workspace",
      [
        {
          ...newCase("case-u33", c, "manual", "synthetic", now),
          loggedAt: now.toISOString(),
        },
      ],
      isGasCases,
    );
    const log = new Store<AcgmeCase[]>(kv, "log", [c], isAcgmeCases);
    const site2 = defaultLists.sites.find((x) => x !== c.site)!;
    await editCaseFields(casesOver({ pages: workspace, log }), "case-u33", (x) => changeLogAnswer(x, "site", [site2], now), ["site"]);
    const rows = log.snapshot().data;
    assert.equal(rows[0].site, site2);
    const view = currentFilings(rows, receipts.snapshot().data);
    assert.equal(view[c.caseId].status, "changed");
    assert.equal(receipts.snapshot().data[c.caseId].status, "filed");
    const ready = readyToFile(rows, view, undefined, "2027-06-12").map((r) => r.caseId);
    assert.ok(!ready.includes(c.caseId), "not in Ready to file");
    assert.ok(
      !submitAllQueue("G-ZZZZZ", ready).includes(c.caseId),
      "not in Submit all",
    );
    assert.equal(startFlow(view[c.caseId]).step, "filed");
    // Even a Submit tap on the edited values is held: the receipt is not ready, so nothing is sent.
    await page.goto(mock.url + PATHS.entry);
    const edited = intendedValues(rows[0]);
    await page.evaluate(buildFillScript(fieldMap, edited, site()));
    const refill = messages.at(-1);
    assert.ok(refill?.type === "filled");
    assert.equal(
      await recordTap(
        receipts,
        c.caseId,
        matchCard(edited, refill),
        now,
        () => true,
        () => assert.fail("an edited filed case was dispatched"),
      ),
      "pending",
    );
    assert.equal(mock.submits - filed, 0, "the mock counts no new submission");
  } finally {
    await page.close();
  }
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

test("D-31h: a second case table, repeated heading or shifted cells cannot confirm a filing", async () => {
  const replies: string[] = [];
  const { page } = await session((s) => replies.push(s));
  try {
    await page.goto(mock.url + PATHS.list);
    const c = synthetic(21, seeded(21));
    const ctx = {
      map: fieldMap,
      c,
      intended: intendedValues(c),
      now: new Date(),
      learned: {},
      base: site(),
    };
    for (const problem of ["tables", "header", "shifted", "merged"]) {
      await page.setContent(`<table><thead><tr><th>Case Number</th><th>Case ID</th><th>Case Date</th></tr></thead>
      <tbody><tr><td>123</td><td>${c.caseId}</td><td>${c.date}</td></tr></tbody></table>`);
      await page.evaluate((which) => {
        const table = document.querySelector("table")!;
        if (which === "tables") table.after(table.cloneNode(true));
        if (which === "header") table.rows[0].cells[2].textContent = "Case ID";
        if (which === "shifted") table.rows[1].deleteCell(2);
        if (which === "merged") table.rows[1].cells[0].colSpan = 2;
      }, problem);
      await page.evaluate(buildListReadScript(fieldMap, site()));
      const result = onTabMessage(
        ctx,
        { step: "submitted", caseDate: c.date },
        replies.shift()!,
      );
      assert.equal(result.flow.step, "submitted", problem);
      assert.match(result.flow.note ?? "", /complete case table/, problem);
      assert.deepEqual(result.effects, []);
    }
  } finally {
    await page.close();
  }
});
