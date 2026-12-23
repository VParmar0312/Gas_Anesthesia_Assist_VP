/**
 * U3.4 (S-058, D-72; D-13): Submit all (n) on the mock ACGME pages, end to end. The harness is filing-flow.e2e.ts's: the
 * filing steps (content/acgme/filingFlow.ts) run against the mock in a real browser, and a small driver sends the run
 * signals the filing screen sends (app/file/[id].tsx): the card is ready, the list read found the case (only once the
 * saved status says filed) or did not. Submit all (content/acgme/filingRun.ts) answers each with the one effect the
 * screen carries out. The mock counts every Submit it receives, so a test can prove that submits equal the cases filed.
 * Synthetic data only: starter templates with "Main OR" and "Attending A", and the demo scene's ready case.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, Browser, Page } from "playwright";
import {
  canSave,
  cleanPrivateFields,
  draftFromTemplate,
} from "../../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "../fixtures/starters";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import { FillSite } from "../../content/acgme/fillScript";
import {
  FilingState,
  initialFiling,
  nextFiling,
} from "../../content/acgme/filingStatus";
import {
  Effect,
  Flow,
  FlowContext,
  onPageLoaded,
  onTabMessage,
  startFlow,
} from "../../content/acgme/filingFlow";
import { LearnedSite } from "../../content/acgme/learnedSite";
import {
  buildSubmitScript,
  confirmationFor,
} from "../../content/acgme/submitGate";
import { AcgmeCase, caseProblems } from "../../content/acgme/caseModel";
import { readyToFile } from "../../content/acgme/batch";
import {
  FilingRun,
  RunEffect,
  RunSignal,
  runSummary,
  startAll,
  stepRun,
} from "../../content/acgme/filingRun";
import { scene, SCENE_KEYS } from "../../content/devScenes";
import { startMockAcgme, MockAcgme } from "../mock-acgme/server";
import { listPage, PATHS } from "../mock-acgme/pages";

let browser: Browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

const base: FillSite = {
  hosts: ["127.0.0.1"],
  entryPaths: [],
  listPaths: [],
  allowHttp: true,
};
// Gas already knows the mock's entry form and case list (learned on an earlier case, as in filing-flow.e2e.ts).
const learned: LearnedSite = { entryPath: PATHS.entry, listPath: PATHS.list };
const site: FillSite = { ...base, entryPaths: [PATHS.entry], listPaths: [PATHS.list] };
const NOW = new Date("2027-03-04T21:00:00Z");

/** Four complete synthetic cases from the starter templates, all dated the same day. */
function fourCases(): AcgmeCase[] {
  const ctxBase = {
    today: "2027-03-04",
    yearInProgram: 2 as const,
    site: "Main OR",
    attending: "Attending A",
  };
  // A fixed low-discrepancy sequence (golden ratio steps), so the four case labels differ and are the same every run.
  let n = 0;
  const rnd = () => (++n * 0.6180339887) % 1;
  const cases = ["labor-epidural", "cesarean-spinal", "ga-block", "gi-mac"].map((id) => {
    const t = starterTemplates.find((x) => x.id === id)!;
    const d = draftFromTemplate(t, ctxBase, rnd);
    assert.ok(canSave(d), id);
    const c = cleanPrivateFields(d, ["Attending A"]).case;
    assert.deepEqual(caseProblems(c), [], id);
    return c;
  });
  assert.equal(new Set(cases.map((c) => c.caseId)).size, 4, "four different case labels");
  return cases;
}

/** A signed-in tab on a fresh mock, with the message bridge the filing scripts reply through. */
async function signedIn(mock: MockAcgme): Promise<{ page: Page; inbox: string[] }> {
  const page = await (await browser.newContext()).newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => void inbox.push(s));
  await page.goto(mock.url + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);
  return { page, inbox };
}

type Outcome = {
  report: string;
  run: FilingRun;
  states: Record<string, FilingState>;
  /** Per case, in the order filed: the status just before the list read, and the mock's submits then. */
  beforeRead: { caseId: string; status: string; submits: number }[];
};

/**
 * Submit all as the filing screen runs it: the resident taps Submit all (n) on the first case's ready card; each case
 * then opens on the entry form, fills, is submitted only on the cardReady signal's submit effect, and is read back on
 * the list. `onList` may change what the list page shows for a case before Gas reads it.
 */
async function submitAll(
  mock: MockAcgme,
  cases: AcgmeCase[],
  onList?: (page: Page, index: number) => Promise<void>,
): Promise<Outcome> {
  const { page, inbox } = await signedIn(mock);
  const states: Record<string, FilingState> = Object.fromEntries(
    cases.map((c) => [c.caseId, initialFiling(true)]),
  );
  const ready = () => readyToFile(cases, states, undefined, "2027-03-04").map((c) => c.caseId);
  const beforeRead: Outcome["beforeRead"] = [];
  let run: FilingRun | null = null;
  let report = "";
  let caseId: string | null = cases[0].caseId;

  while (caseId) {
    const c = cases.find((x) => x.caseId === caseId)!;
    const index = cases.indexOf(c);
    const intended = intendedValues(c);
    const ctx: FlowContext = { map: fieldMap, c, intended, learned, now: NOW, base };
    let flow: Flow = startFlow(states[c.caseId]);
    // Carry out the effects the screen would, feeding each script's message back in.
    const carry = async (r: { flow: Flow; effects: Effect[] }) => {
      flow = r.flow;
      for (const e of r.effects) {
        if (e.type === "learned") assert.fail("nothing is learned in a run");
        else if (e.type === "filing")
          states[c.caseId] = nextFiling(states[c.caseId], e.event);
        else {
          inbox.length = 0;
          await page.evaluate(e.script);
          const msg = inbox.shift();
          if (msg) await carry(onTabMessage(ctx, flow, msg));
        }
      }
    };
    // Send one signal and return its effect, as the screen's dispatch does.
    const send = (signal: RunSignal): RunEffect => {
      const r = stepRun(run!, signal);
      run = r.run;
      if (r.effect.type === "report") report = r.effect.message;
      return r.effect;
    };

    // The case opens on the learned entry form and fills.
    await page.goto(mock.url + PATHS.entry);
    await carry(onPageLoaded(ctx, flow, mock.url + PATHS.entry));
    assert.equal(flow.step, "filled", c.caseId);
    assert.ok(flow.card?.ready, String(flow.card?.summary));
    // The resident's one tap: Submit all (n) on the first case's card (the screen's submitAll).
    if (!run) {
      run = startAll(c.caseId, ready(), `tok-${c.caseId}`);
      assert.equal(run.mode === "all" ? run.batch.queue.length : 0, cases.length);
    }
    const effect = send({ type: "cardReady", caseId: c.caseId });
    assert.deepEqual(effect, { type: "submit", caseId: c.caseId }, "a ready card is submitted in a run");

    // Submit: Gas presses ACGME's Submit for this case only.
    const card = flow.card!;
    inbox.length = 0;
    await page.evaluate(
      buildSubmitScript(fieldMap, c.caseId, intended, card, confirmationFor(c.caseId, intended, card), site)!,
    );
    await carry(onTabMessage(ctx, flow, inbox.shift()!));
    assert.equal(flow.step, "submitted");
    await page.waitForURL("**" + PATHS.list);
    await onList?.(page, index);

    // The list read: `filed` only once Gas finds the case there (D-13).
    beforeRead.push({ caseId: c.caseId, status: states[c.caseId].status, submits: mock.submits });
    const was = flow;
    await carry(onPageLoaded(ctx, flow, page.url()));
    if (flow.step === "filed" && states[c.caseId].status === "filed") {
      const next = send({ type: "filed", caseId: c.caseId, ready: ready() });
      caseId = next.type === "open" ? next.caseId : null;
    } else {
      // The screen's notFiled signal: a list read after Submit that did not find the case.
      assert.equal(was.step, "submitted");
      assert.equal(flow.step, "submitted");
      assert.ok(flow.note, "the read says why");
      send({ type: "notFiled", caseId: c.caseId, reason: flow.note! });
      caseId = null;
    }
  }
  return { report, run: run!, states, beforeRead };
}

test("Submit all (4): every case is filed only after its list read, and ACGME receives exactly 4 submissions", async () => {
  const mock = await startMockAcgme();
  try {
    const cases = fourCases();
    const out = await submitAll(mock, cases);
    assert.equal(out.report, "Submit all finished: 4 of 4 filed.");
    assert.equal(mock.submits, 4);
    assert.equal(mock.entries.length, 4);
    assert.deepEqual(
      out.beforeRead,
      cases.map((c, i) => ({ caseId: c.caseId, status: "submitted", submits: i + 1 })),
      "each case was submitted, not filed, until its list read; one submission per case",
    );
    for (const c of cases) assert.equal(out.states[c.caseId].status, "filed", c.caseId);
    assert.deepEqual(runSummary(out.run), { filed: cases.map((c) => c.caseId) });
    // Each case was submitted once, with its own label.
    assert.deepEqual(
      mock.entries.map((e) => e.values["Case ID"]),
      cases.map((c) => c.caseId),
    );
  } finally {
    await mock.close();
  }
});

test("Submit all (4): a list read that does not find case 2 stops the run there, at 1 of 4 filed, after 2 submissions", async () => {
  const mock = await startMockAcgme();
  try {
    const cases = fourCases();
    const out = await submitAll(mock, cases, async (page, index) => {
      if (index !== 1) return;
      // ACGME's list does not show the second case yet: serve the list without its row, and read it again.
      const shown = mock.entries.slice(0, -1);
      await page.route("**" + PATHS.list, (route) =>
        route.fulfill({
          status: 200,
          contentType: "text/html; charset=utf-8",
          body: listPage(fieldMap, shown),
        }),
      );
      await page.reload();
    });
    assert.match(out.report, /^Submit all stopped at G-.*1 of 4 filed\.$/);
    assert.ok(out.report.startsWith(`Submit all stopped at ${cases[1].caseId}: `), out.report);
    assert.equal(mock.submits, 2, "the run submitted nothing after the case that did not read back");
    assert.equal(out.states[cases[0].caseId].status, "filed");
    assert.equal(out.states[cases[1].caseId].status, "submitted", "not filed without read-back (D-13)");
    assert.equal(out.states[cases[2].caseId].status, "ready");
    assert.equal(out.states[cases[3].caseId].status, "ready");
    assert.deepEqual(runSummary(out.run), {
      filed: [cases[0].caseId],
      stoppedAt: cases[1].caseId,
      why: `${cases[1].caseId} is not on this list yet. Wait a moment, then tap Check again.`,
    });
  } finally {
    await mock.close();
  }
});

test("the demo scene's ready case fills and reads back exactly on the mock, then files after its list read", async () => {
  const mock = await startMockAcgme();
  try {
    const today = "2026-12-20";
    const log = JSON.parse(scene("demo", today)[SCENE_KEYS.cases]).data as AcgmeCase[];
    const filing = JSON.parse(scene("demo", today)[SCENE_KEYS.filing]).data as Record<string, FilingState>;
    const c = log[log.length - 1];
    assert.equal(filing[c.caseId], undefined, "the newest demo case is the one not yet filed");
    assert.deepEqual(caseProblems(c), []);
    const { page, inbox } = await signedIn(mock);
    const intended = intendedValues(c);
    const ctx: FlowContext = { map: fieldMap, c, intended, learned, now: NOW, base };
    let flow: Flow = startFlow();
    let state = initialFiling(true);
    const carry = async (r: { flow: Flow; effects: Effect[] }) => {
      flow = r.flow;
      for (const e of r.effects) {
        if (e.type === "filing") state = nextFiling(state, e.event);
        else if (e.type === "inject") {
          inbox.length = 0;
          await page.evaluate(e.script);
          const msg = inbox.shift();
          if (msg) await carry(onTabMessage(ctx, flow, msg));
        }
      }
    };
    await page.goto(mock.url + PATHS.entry);
    await carry(onPageLoaded(ctx, flow, mock.url + PATHS.entry));
    assert.equal(flow.step, "filled");
    const card = flow.card!;
    assert.ok(card.ready, String(card.summary));
    assert.deepEqual(
      card.rows.filter((r) => r.status !== "match").map((r) => r.label),
      [],
      "every field reads back as Gas filled it",
    );
    // The site and attending are on the form, and the page holds them as filled.
    const chosen = await page.$eval("form", (f) =>
      Array.from((f as HTMLFormElement).querySelectorAll("select")).map((s) => s.options[s.selectedIndex]?.text),
    );
    assert.ok(chosen.includes(c.site), `${c.site} selected`);
    assert.ok(chosen.includes(c.attending), `${c.attending} selected`);

    inbox.length = 0;
    await page.evaluate(
      buildSubmitScript(fieldMap, c.caseId, intended, card, confirmationFor(c.caseId, intended, card), {
        ...base,
        entryPaths: [PATHS.entry],
        listPaths: [PATHS.list],
      })!,
    );
    await carry(onTabMessage(ctx, flow, inbox.shift()!));
    assert.equal(state.status, "submitted");
    await page.waitForURL("**" + PATHS.list);
    await carry(onPageLoaded(ctx, flow, page.url()));
    assert.equal(flow.step, "filed", String(flow.note));
    assert.equal(state.status, "filed");
    assert.equal(mock.submits, 1);
    // ACGME received the demo case's own site and attending (labels from the field map).
    assert.equal(mock.entries[0].values["Site"], c.site);
    assert.equal(mock.entries[0].values["Attending"], c.attending);
    assert.equal(mock.entries[0].values["Case ID"], c.caseId);
  } finally {
    await mock.close();
  }
});
