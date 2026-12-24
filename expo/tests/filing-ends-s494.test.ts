/**
 * S-494, S-483, S-475: the pure parts of what ACGME's form can refuse, repeat or fill by itself. The walk on the mock host
 * is tests/e2e/filing-ends.e2e.ts. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile } from "../content/acgme/batch";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { KEEPS_CLOSING, learnPage, LIST_DRAWN_MS, onTabMessage, pageClosed, readAfter, readAgain, startFlow, type Flow, type FlowContext } from "../content/acgme/filingFlow";
import { applyFilingEvents, isFilingStates, nextFiling, wasPressed, type FilingState } from "../content/acgme/filingStatus";
import { parseFillMessage } from "../content/acgme/fillScript";
import { matchCard } from "../content/acgme/matchCard";
import { buildSubmitScript, confirmationFor, parseSubmitMessage } from "../content/acgme/submitGate";
import { confirmForget, NEVER_ARRIVED } from "../features/filing/confirmForget";
import { settleTap, type Attempt } from "../services/filingAttempt";
import { readBackMismatch } from "../utils/hapticRules";
import { resetFilings } from "../services/filingRestore";
import { byWord, filed, heldBy, launch, oldPhone, row, submitted } from "./helpers/cases";

const c = row("G-7K3Q9");
const ctx: FlowContext = {
  map: fieldMap, c, intended: intendedValues(c), learned: { entryPath: "/ads/Entry", listPath: "/ads/List" }, now: new Date(2026, 11, 22),
};
const perfect = {
  type: "filled" as const, mapVersion: 1, readBack: Object.fromEntries(ctx.intended.map((f) => [f.id, f.value])), notFound: [], notOffered: {},
};
const listOf = (...labels: string[]) =>
  JSON.stringify({ type: "list", mapVersion: 1, tableFound: true, rows: labels.map((id, i) => ({ caseNumber: `M-${i}`, cells: { "Case ID": id, "Case Date": "2026-11-02" } })) });

test("S-494: a field ACGME's form would refuse keeps the card from ready, and Submit is not built for it", () => {
  const site = { hosts: ["x.test"], entryPaths: ["/entry"], listPaths: [] };
  const script = (card: ReturnType<typeof matchCard>) => buildSubmitScript(fieldMap, c.caseId, ctx.intended, card, confirmationFor(c.caseId, ctx.intended, card), site);
  assert.ok(script(matchCard(ctx.intended, { ...perfect, refused: [] })));
  const unknown = matchCard(ctx.intended, { ...perfect, refused: ["Case complexity"] });
  assert.deepEqual([unknown.ready, unknown.toSet, unknown.toCheck, script(unknown)], [false, 1, 0, null]);
  assert.deepEqual(unknown.rows.at(-1), {
    id: "page:Case complexity", label: "Case complexity", status: "set", intended: null, onPage: null, why: "ACGME's page needs this, and Gas does not fill it in.",
  });
  // A field with its own line already is not said twice.
  const site2 = matchCard(ctx.intended, { ...perfect, readBack: { ...perfect.readBack, site: null }, notOffered: { site: ["Main OR"] }, refused: ["Site"] });
  assert.deepEqual([site2.toSet, site2.toCheck, site2.rows.filter((r) => r.label === "Site").length], [1, 0, 1]);
  const wrong = matchCard(ctx.intended, { ...perfect, refused: ["Case ID"] });
  assert.deepEqual([wrong.ready, wrong.toCheck, wrong.rows.find((r) => r.id === "caseId")?.why], [false, 1, `ACGME's page does not take ${c.caseId}`]);
});

test("S-483: a message with the new parts is taken only in its own shape", () => {
  const whole = { ...perfect, theirs: ["site"], unseen: { site: "Main OR", anesthesiaType: ["General"] }, refused: ["Case complexity"] };
  assert.deepEqual(parseFillMessage(JSON.stringify(whole)), whole);
  for (const bad of [{ theirs: "site" }, { theirs: [1] }, { unseen: null }, { unseen: { site: 1 } }, { unseen: { site: [1] } }, { refused: [null] }, { refused: {} }])
    assert.equal(parseFillMessage(JSON.stringify({ ...perfect, ...bad })), null, JSON.stringify(bad));
});

test("S-494: Gas pressed nothing as the form would refuse: the reason is said and the case is as it was before the tap", async () => {
  const reply = (differs: string[]) => JSON.stringify({ type: "submitStopped", differs, reason: "form" });
  assert.deepEqual(parseSubmitMessage(reply(["Case complexity"])), { type: "submitStopped", differs: ["Case complexity"], reason: "form" });
  assert.equal(parseSubmitMessage(JSON.stringify({ type: "submitStopped", differs: [], reason: "other" })), null);
  const note = (differs: string[]) => onTabMessage(ctx, { step: "filled" }, reply(differs)).flow.note;
  assert.equal(note(["Case complexity", "Shift"]), "Gas pressed nothing: ACGME's page still needs Case complexity, Shift. Set it there, then tap Check the form again.");
  for (const previous of [{ status: "ready" }, undefined] as (FilingState | undefined)[]) {
    const receipt = { ...submitted, awaitingReply: true } as Attempt["receipt"];
    let data: Record<string, FilingState> = { [c.caseId]: receipt };
    const store = { snapshot: () => ({ data }), update: async (f: (s: typeof data) => typeof data) => void (data = f(data)) };
    await settleTap(store as never, { id: c.caseId, receipt, ...(previous ? { previous } : {}) }, { type: "submitStopped", differs: ["Case complexity"], reason: "form" });
    assert.deepEqual(data, previous ? { [c.caseId]: previous } : {});
  }
});

test("S-494 (D-13): only a submitted case can be said never to have arrived; a list read still files it first", () => {
  const said = (complete: boolean) => ({ type: "saidNeverArrived", complete }) as const;
  assert.deepEqual([nextFiling(submitted, said(true)), nextFiling(submitted, said(false))], [{ status: "ready", pressed: true }, { status: "draft", pressed: true }]);
  for (const s of [{ status: "ready" }, { status: "draft" }, heldBy, byWord, filed(), { ...filed(), status: "changed" }] as FilingState[])
    assert.equal(nextFiling(s, said(true)), s, s.status);
  // Submit all stops at it, after an edit and a restart too.
  const back = nextFiling(submitted, said(true));
  const edited = nextFiling(nextFiling(back, { type: "saved", complete: false, fingerprint: "x" }), { type: "saved", complete: true, fingerprint: "y" });
  assert.deepEqual([edited, wasPressed(edited), wasPressed({ status: "ready" }), wasPressed(submitted), wasPressed(undefined)], [back, true, false, false, false]);
  assert.deepEqual([isFilingStates({ a: back }), isFilingStates({ a: { status: "ready", pressed: "no" } })], [true, false]);
  assert.equal(nextFiling(back, { type: "submitted", at: "t", mapVersion: 1, fingerprint: "y" }).status, "submitted");
  const arrived = applyFilingEvents(submitted, [{ type: "listRead", at: "t", found: "M-7", mapVersion: 1 }, said(true)]);
  assert.equal(arrived.status, "filed");
  assert.equal(readyToFile([c], { [c.caseId]: submitted }, undefined, "2026-12-22").length, 0);
});

test("S-494 (D-13): the mark of a press stays while the case is held or on ACGME by the resident's word, and after a reset", async () => {
  const back = nextFiling(submitted, { type: "saidNeverArrived", complete: true });
  const not = { type: "saidNotOnAcgme", complete: true } as const;
  for (const e of [{ type: "leftForm", at: "t" }, { type: "saidOnAcgme", at: "t" }] as const) {
    const state = nextFiling(back, e);
    assert.ok(isFilingStates({ a: state }), e.type);
    assert.deepEqual(nextFiling(state, not), back, e.type);
  }
  assert.deepEqual(nextFiling(heldBy, not), { status: "ready" });
  assert.equal(isFilingStates({ a: { ...heldBy, pressed: "no" } }), false);
  const on = await launch(await oldPhone({ log: [c], filing: { [c.caseId]: back } }));
  await resetFilings({ filing: on.filing, log: on.log, workspace: on.pages, trash: on.trash });
  const reset = on.filing.snapshot().data[c.caseId];
  assert.deepEqual([reset.status, nextFiling(reset, not)], ["held", back]);
});

test("S-494: a submitted case is said to be missed only by a list page that was read whole and does not show its label", () => {
  const start = startFlow(submitted);
  const missed = onTabMessage(ctx, start, listOf("G-ZZZZZ"));
  assert.deepEqual([missed.flow.missed, missed.flow.seen, missed.flow.held], [true, undefined, undefined]);
  assert.equal(missed.flow.note, `${c.caseId} is not on this list yet. Wait a moment, then tap Check again.`);
  assert.equal(applyFilingEvents(submitted, missed.effects.flatMap((e) => (e.type === "filing" ? [e.event] : []))), submitted, "the read changes nothing");
  for (const data of [listOf(), JSON.stringify({ type: "list", mapVersion: 1, tableFound: true, rows: [], incomplete: true }), JSON.stringify({ type: "refused", reason: "path" })])
    assert.equal(onTabMessage(ctx, start, data).flow.missed, undefined, data);
  // Its label with another date: not offered, also after a page without it.
  let flow: Flow = onTabMessage(ctx, missed.flow, listOf(c.caseId)).flow;
  assert.equal(flow.seen, true);
  for (const data of [listOf("G-ZZZZZ"), listOf()]) {
    flow = onTabMessage(ctx, flow, data).flow;
    assert.equal(flow.seen, true);
  }
});

test("S-494, S-493: an empty list read twice says that a submitted case was missed; it says nothing of a held one, nor of one whose label was seen", () => {
  const at = (ms: number) => ({ ...ctx, now: new Date(ctx.now.getTime() + ms) });
  const reads = (state: FilingState, ...pages: string[]) => pages.reduce((flow, data, i) => onTabMessage(at(i * LIST_DRAWN_MS), flow, data).flow, startFlow(state));
  // A script may still be drawing the list: read again sooner, it says nothing, and what counts is the time since the first read.
  const [first, soon] = [0, LIST_DRAWN_MS - 1].reduce<Flow[]>((all, ms) => [...all, onTabMessage(at(ms), all.at(-1) ?? startFlow(submitted), listOf()).flow], []);
  assert.deepEqual([first.missed, soon.missed, onTabMessage(at(LIST_DRAWN_MS), soon, listOf()).flow.missed], [undefined, undefined, true]);
  const none = "No cases are shown on this page yet. Wait a moment, then check again.";
  assert.deepEqual([reads(submitted, listOf()).missed, reads(submitted, listOf(), listOf()).missed, reads(submitted, listOf(), listOf()).note], [undefined, true, none]);
  assert.equal(reads(heldBy, listOf(), listOf(), listOf()).missed, undefined);
  assert.deepEqual(reads(submitted, listOf(c.caseId), listOf(), listOf()).missed, undefined);
});

test("S-494: the question before Not on ACGME says what a second entry needs, and names no case (B-14b)", async () => {
  const asked: string[] = [];
  const yes = await confirmForget({ os: "web", alert: () => assert.fail(), confirm: (m) => (asked.push(m), true), words: NEVER_ARRIVED });
  assert.equal(yes, true);
  assert.deepEqual(asked, [
    "Is it on no page of your ACGME list? Gas pressed Submit for it, and ACGME can take a while to show a case. If it is there, filing it again makes a second entry.",
  ]);
});

test("S-609: a changed word asks the form first; a spelling taken there only reads, and Read the page again fills all", () => {
  const card = matchCard(ctx.intended, perfect);
  const flow: Flow = { step: "filled", card, entered: true };
  const script = (r: ReturnType<typeof readAfter>) => (r.effects[0] as { script: string }).script;
  const word = readAfter(ctx, flow, "vascularAccess");
  assert.equal(script(word), script(readAgain(ctx, flow)));
  assert.equal(word.flow.only?.id, "vascularAccess");
  assert.ok(script(readAfter(ctx, flow, null)).includes('"look":true'));
  const fields = Object.fromEntries(fieldMap.fields.map((f) => [f.id, { found: true, type: f.type, options: Array.isArray(f.options) ? f.options : ["Access A"] }]));
  const checked = JSON.stringify({ type: "structure", mapVersion: 1, fields, page: "same" });
  const filling = onTabMessage(ctx, word.flow, checked);
  assert.ok(script(filling).includes('"only":"vascularAccess"'));
  // The remembered word goes on the case first; then the same one field.
  const line = { ...c, vascularAccess: ["Arterial line"], site: "Old OR" } as typeof c;
  const pairs = [{ field: "vascularAccess", gas: "Arterial line", acgme: "Access A" }, { field: "site", gas: "Old OR", acgme: "Access A" }] as FlowContext["pairs"];
  const spelled = onTabMessage({ ...ctx, c: line, intended: intendedValues(line), pairs }, word.flow, checked);
  const [effect] = spelled.effects;
  assert.ok(effect.type === "spell");
  assert.deepEqual(effect.offers.map((o) => o.field), ["vascularAccess"], "no other field's");
  assert.equal(spelled.flow.only?.id, "vascularAccess");
  assert.ok(!script(onTabMessage(ctx, readAgain(ctx, flow).flow, checked)).includes('"only"'));
});

test("S-608: only the check of a form the resident has just shown Gas looks for what they set before", () => {
  const script = (r: { effects: unknown[] }) => (r.effects[0] as { script: string }).script;
  assert.match(script(learnPage({ ...ctx, learned: {} }, startFlow(), "entry", "/ads/Entry")), /, true\);\ntrue;$/);
  assert.match(script(readAgain(ctx)), /, false\);\ntrue;$/);
});

test("S-475: the third close in a row says to try later, and is no read-back mismatch", () => {
  assert.equal(KEEPS_CLOSING, "ACGME's page keeps closing, so Gas stopped opening it. Try again later.");
  assert.equal(readBackMismatch(KEEPS_CLOSING), false);
  assert.deepEqual(pageClosed({ step: "submitted", missed: true }, KEEPS_CLOSING), { flow: { step: "submitted", missed: true, learning: undefined, note: KEEPS_CLOSING }, effects: [] });
});
