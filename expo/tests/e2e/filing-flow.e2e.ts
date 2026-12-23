/**
 * D-22, D-31 (D-57): the filing screen's own steps (content/acgme/filingFlow.ts) on the mock ACGME pages. The first
 * case teaches Gas the entry form and the case list; the second files with no teaching. Synthetic data only.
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
  learnPage,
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

const base: FillSite = {
  hosts: ["127.0.0.1"],
  entryPaths: [],
  listPaths: [],
  allowHttp: true,
};

test("first case teaches Gas the form and the list, then files; the second case files with no teaching", async () => {
  const ctxBase = {
    today: "2027-03-04",
    yearInProgram: 2 as const,
    site: "Main OR",
    attending: "Attending A",
  };
  let n = 0;
  const rnd = () => [0.13, 0.57, 0.91, 0.22, 0.48, 0.66, 0.05, 0.84, 0.37, 0.71][n++ % 10];
  const cases: AcgmeCase[] = ["labor-epidural", "cesarean-spinal"].map((id) => {
    const t = starterTemplates.find((x) => x.id === id)!;
    const d = draftFromTemplate(t, ctxBase, rnd);
    assert.ok(canSave(d));
    return cleanPrivateFields(d, ["Attending A"]).case;
  });
  const states: Record<string, FilingState> = Object.fromEntries(
    cases.map((c) => [c.caseId, initialFiling(caseProblems(c).length === 0)]),
  );
  let learned: LearnedSite = {};

  const page: Page = await browser.newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => void inbox.push(s));
  await page.goto(mock.url + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);

  for (const [k, c] of cases.entries()) {
    const intended = intendedValues(c);
    const ctx = (): FlowContext => ({
      map: fieldMap,
      c,
      intended,
      learned,
      now: new Date("2027-03-04T21:00:00Z"),
      base,
    });
    let flow: Flow = startFlow();
    // Carry out the effects the screen would, feeding each script's message back in.
    const run = async (r: { flow: Flow; effects: Effect[] }) => {
      flow = r.flow;
      for (const e of r.effects) {
        if (e.type === "learned") learned = e.learned;
        else if (e.type === "filing")
          states[c.caseId] = nextFiling(states[c.caseId], e.event);
        else {
          inbox.length = 0;
          await page.evaluate(e.script);
          const msg = inbox.shift();
          if (msg) await run(onTabMessage(ctx(), flow, msg));
        }
      }
    };

    await page.goto(mock.url + PATHS.entry);
    if (k === 0) {
      // Nothing known yet: loading the form does nothing until the resident names it.
      await run(onPageLoaded(ctx(), flow, mock.url + PATHS.entry));
      assert.equal(flow.step, "open");
      await run(learnPage(ctx(), flow, "entry", PATHS.entry));
      assert.equal(learned.entryPath, PATHS.entry);
    } else {
      await run(onPageLoaded(ctx(), flow, mock.url + PATHS.entry));
    }
    assert.equal(flow.step, "filled");
    assert.ok(flow.card?.ready, String(flow.card?.summary));

    // The resident taps Submit in Gas.
    const card = flow.card!;
    const site = { ...base, entryPaths: [learned.entryPath!], listPaths: learned.listPath ? [learned.listPath] : [] };
    inbox.length = 0;
    await page.evaluate(
      buildSubmitScript(fieldMap, c.caseId, intended, card, confirmationFor(c.caseId, intended, card), site)!,
    );
    await run(onTabMessage(ctx(), flow, inbox.shift()!));
    assert.equal(flow.step, "submitted");
    assert.equal(states[c.caseId].status, "submitted");
    await page.waitForURL("**" + PATHS.list);

    if (k === 0) await run(learnPage(ctx(), flow, "list", PATHS.list));
    else await run(onPageLoaded(ctx(), flow, mock.url + PATHS.list));
    assert.equal(flow.step, "filed", String(flow.note));
    assert.equal(states[c.caseId].status, "filed");
    assert.equal(learned.listPath, PATHS.list);
  }
  assert.equal(mock.submits, 2);
});

test("naming the sign-in page as the form saves nothing and fills nothing", async () => {
  const page = await browser.newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => void inbox.push(s));
  await page.goto(mock.url + PATHS.signIn);
  const t = starterTemplates.find((x) => x.id === "labor-epidural")!;
  const c = cleanPrivateFields(
    draftFromTemplate(t, { today: "2027-03-04", yearInProgram: 2, site: "Main OR", attending: "Attending A" }, () => 0.3),
    ["Attending A"],
  ).case;
  const ctx: FlowContext = { map: fieldMap, c, intended: intendedValues(c), learned: {}, now: new Date(), base };
  const r = learnPage(ctx, startFlow(), "entry", PATHS.signIn);
  await page.evaluate((r.effects[0] as { script: string }).script);
  const next = onTabMessage(ctx, r.flow, inbox.shift()!);
  assert.equal(next.flow.step, "open");
  assert.match(next.flow.note ?? "", /password field/);
  assert.deepEqual(next.effects, []);
});
