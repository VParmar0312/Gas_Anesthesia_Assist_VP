/**
 * S-254 (unit s5-c): Gas is killed after Submit and before the read-back. On reopening, the ACGME tab goes to the case
 * list, ACGME asks for a sign-in and lands on the entry form; nothing is filled there, and Check again opens the list,
 * whose read files the case. Submissions stay at one. Mock pages and synthetic data only.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, Browser, Page } from "playwright";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import { applyFilingEvents, type FilingEvent, type FilingState } from "../../content/acgme/filingStatus";
import { onPageLoaded, onTabMessage, startFlow, type Effect, type Flow } from "../../content/acgme/filingFlow";
import { emptyLearned } from "../../content/acgme/learnedSite";
import { firstAddress, hostModeFor, mockListUrl } from "../../content/acgme/devSite";
import { buildSubmitScript, confirmationFor } from "../../content/acgme/submitGate";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { recordTap } from "../../services/filingAttempt";
import { Store } from "../../services/store";
import { isFilingStates } from "../../content/acgme/filingStatus";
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

const c: AcgmeCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2027-03-04",
  yearInProgram: 2,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const now = new Date("2027-03-04T21:00:00Z");
const intended = intendedValues(c);
const isLive = (u: string) => /^https:\/\/([a-z.]+\.)?acgme\.org\//.test(u);

async function signIn(page: Page) {
  await page.waitForURL("**" + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);
}

/** A tab with the message bridge, in its own cookie jar, driven by the screen's own steps. */
async function tab(states: Store<Record<string, FilingState>>) {
  const mode = hostModeFor(true, mock.url);
  assert.ok(mode.kind === "mock");
  const context = await browser.newContext();
  const page = await context.newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => void inbox.push(s));
  const ctx = { map: fieldMap, c, intended, learned: emptyLearned, base: mode.site, now };
  let flow: Flow = startFlow(states.snapshot().data[c.caseId]);
  let injected = 0;
  const run = async (r: { flow: Flow; effects: Effect[] }) => {
    flow = r.flow;
    const events: FilingEvent[] = [];
    for (const e of r.effects) {
      if (e.type === "filing") events.push(e.event);
      if (e.type !== "inject") continue;
      injected++;
      inbox.length = 0;
      await page.evaluate(e.script);
      const msg = inbox.shift();
      if (msg) await run(onTabMessage(ctx, flow, msg));
    }
    if (events.length)
      await states.update((s) => ({ ...s, [c.caseId]: applyFilingEvents(s[c.caseId] ?? { status: "ready" }, events) }));
  };
  return {
    page,
    context,
    mode,
    flow: () => flow,
    injected: () => injected,
    loaded: () => run(onPageLoaded(ctx, flow, page.url())),
  };
}

test("S-254: submitted, killed, reopened, signed in again: the list read files it and ACGME has one submission", async () => {
  const disk = new Map<string, string>();
  const open = async () => {
    const s = new Store<Record<string, FilingState>>(
      { getItem: async (k) => disk.get(k) ?? null, setItem: async (k, v) => void disk.set(k, v) },
      "filing",
      {},
      isFilingStates,
    );
    await s.load();
    return s;
  };

  // An open case still starts on the entry form.
  const first = await open();
  const a = await tab(first);
  assert.equal(firstAddress(a.mode, undefined, isLive, ""), mock.url + PATHS.entry);
  await a.page.goto(mock.url + PATHS.entry);
  await signIn(a.page);
  await a.loaded();
  const card = a.flow().card;
  assert.ok(card?.ready, String(card?.summary));
  const script = buildSubmitScript(fieldMap, c.caseId, intended, card, confirmationFor(c.caseId, intended, card), a.mode.site)!;
  let pressed: Promise<unknown> = Promise.resolve();
  assert.equal(
    await recordTap(first, c.caseId, card, now, () => true, () => (pressed = a.page.evaluate(script))),
    "sent",
  );
  await pressed;
  await a.page.waitForURL("**" + PATHS.list);
  assert.equal(mock.submits, 1);
  await a.context.close(); // killed: no list read, and the session is gone

  const restored = await open();
  assert.equal(restored.snapshot().data[c.caseId].status, "submitted");
  const b = await tab(restored);
  assert.equal(b.flow().step, "submitted");
  const start = firstAddress(b.mode, mockListUrl(b.mode)!, isLive, "");
  assert.equal(start, mock.url + PATHS.list, "a submitted case starts on the case list");
  await b.page.goto(start);
  await signIn(b.page);
  await b.loaded();
  assert.equal(b.injected(), 0, "nothing runs on the entry form for a submitted case");
  assert.equal(b.flow().step, "submitted");
  assert.equal(restored.snapshot().data[c.caseId].status, "submitted", "a page load alone never files");

  await b.page.goto(start); // Check again
  await b.loaded();
  assert.equal(b.injected(), 1, "one list read");
  assert.equal(b.flow().step, "filed", String(b.flow().note));
  const final = (await open()).snapshot().data[c.caseId];
  assert.equal(final.status, "filed");
  assert.equal(final.status === "filed" && final.acgmeCaseNumber, mock.entries[0].caseNumber);
  assert.equal(mock.submits, 1, "submissions unchanged");
  await b.context.close();

  // S-238: the filing status is reset. The held case is looked up on the list, never filled or submitted again.
  const reset = await open();
  await reset.recoverWith({ [c.caseId]: { status: "held", heldAt: now.toISOString(), from: "reset" } });
  const h = await tab(reset);
  assert.equal(firstAddress(h.mode, mockListUrl(h.mode)!, isLive, ""), start);
  await h.page.goto(mock.url + PATHS.entry);
  await signIn(h.page);
  await h.loaded();
  assert.equal(h.injected(), 0, "nothing runs on the entry form for a held case");
  assert.equal(reset.snapshot().data[c.caseId].status, "held");
  await h.page.goto(start);
  await h.loaded();
  assert.equal(h.flow().step, "filed", String(h.flow().note));
  const back = reset.snapshot().data[c.caseId];
  assert.equal(back.status === "filed" && back.acgmeCaseNumber, mock.entries[0].caseNumber);
  assert.equal(back.status === "filed" && back.fingerprint, "imported");
  assert.equal(mock.submits, 1, "still one submission");
  await h.context.close();
});
