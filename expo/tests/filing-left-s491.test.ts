/**
 * S-491, S-493 (D-13): what each page that follows ACGME's form does to a case, and an empty case table. The walk on
 * the mock host is tests/e2e/filing-left.e2e.ts. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile } from "../content/acgme/batch";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { onPageLoaded, onTabMessage, pageClosed, startFlow, type Flow, type FlowContext } from "../content/acgme/filingFlow";
import { stallSignal, startAll, stepRun } from "../content/acgme/filingRun";
import { applyFilingEvents, isFilingStates, nextFiling, type FilingEvent, type FilingState } from "../content/acgme/filingStatus";
import { parseFormMessage, parseStructureMessage, type FieldShape } from "../content/acgme/fillScript";
import { settleTap, type Attempt } from "../services/filingAttempt";
import { byWord, filed, heldBy, row, submitted } from "./helpers/cases";

const c = row("G-7K3Q9");
const ctx: FlowContext = {
  map: fieldMap, c, intended: intendedValues(c), learned: { entryPath: "/ads/Entry", listPath: "/ads/List" }, now: new Date(2026, 11, 22),
};
const at = (path: string) => `https://apps.acgme.org${path}`;
const FORM = at("/ads/Entry"), LIST = at("/ads/List"), HOME = at("/ads/Home"), SIGN_IN = at("/ads/Account/SignIn");

const shapes = Object.fromEntries(
  fieldMap.fields.map((f) => [f.id, { found: true, type: f.type, options: Array.isArray(f.options) ? f.options : null }]),
) as Record<string, FieldShape>;
const checked = (page: string, fields: object = shapes) => JSON.stringify({ type: "structure", mapVersion: 1, fields, page });
const said = (what: string) => JSON.stringify({ type: "form", what });
const filledIn = JSON.stringify({
  type: "filled", mapVersion: 1, readBack: Object.fromEntries(ctx.intended.map((f) => [f.id, f.value])), notFound: [], notOffered: {},
});
const listOf = (...labels: string[]) =>
  JSON.stringify({ type: "list", mapVersion: 1, tableFound: true, rows: labels.map((id, i) => ({ caseNumber: `M-${i}`, cells: { "Case ID": id, "Case Date": c.date } })) });

/** Page loads (addresses) and messages, in turn, from a case that was never sent. */
function walk(...steps: string[]) {
  let flow: Flow = startFlow();
  let state: FilingState = { status: "ready" };
  let read = false;
  for (const step of steps) {
    const r = step.startsWith("https:") ? onPageLoaded(ctx, flow, step) : onTabMessage(ctx, flow, step);
    flow = r.flow;
    const events = r.effects.flatMap((e) => (e.type === "filing" ? [e.event] : []));
    state = applyFilingEvents(state, events);
    read = r.effects.some((e) => e.type === "inject" && e.script.includes("caseNumberColumn"));
  }
  return { flow, state, read };
}
const FILLED = [FORM, checked("new"), filledIn];
const CHANGED = [FORM, checked("new", {})]; // ACGME's form is not the one Gas knows: Gas fills nothing

test("S-491: every page after the form, and what it does to the case", () => {
  for (const [what, status, ...steps] of [
    ["signing in, before any form", "ready", SIGN_IN],
    ["a form opened and not filled, then left", "ready", ...CHANGED, HOME],
    ["the same, then the list", "ready", ...CHANGED, LIST, listOf("G-ZZZZZ")],
    ["the list with no form opened", "ready", LIST, listOf("G-ZZZZZ")],
    ["a filled form, still open", "ready", ...FILLED],
    ["a filled form, read again by Gas", "ready", ...FILLED, checked("same"), filledIn],
    ["a filled form, reloaded", "ready", ...FILLED, FORM, checked("reload"), filledIn],
    ["a form that is not the one Gas knows, typed in, reloaded, then left", "ready", ...CHANGED, said("typed"), FORM, checked("reload", {}), HOME],
    ["a filled form that times out to the sign-in page", "ready", ...FILLED, SIGN_IN],
    ["the same, at another sign-in address", "ready", ...FILLED, at("/connect/authorize")],
    ["then ACGME's home page", "ready", ...FILLED, SIGN_IN, HOME],
    ["a filled form, then the list", "held", ...FILLED, LIST],
    ["a filled form, then any other page", "held", ...FILLED, HOME],
    ["a filled form, then its own address again", "held", ...FILLED, FORM, checked("new")],
    ["the same, and the answer is not a form", "held", ...FILLED, FORM, checked("new", {})],
    ["a filled form, sent, before any answer", "held", ...FILLED, said("sent")],
    ["the same, then a sign-in: a timeout, or a log-off after ACGME took the case", "held", ...FILLED, said("sent"), SIGN_IN],
    ["the same, then the form again", "held", ...FILLED, said("sent"), SIGN_IN, FORM, checked("new"), filledIn],
    ["the same, and another page answers first", "held", ...FILLED, said("sent"), HOME, SIGN_IN],
    ["the same, and the answer's address only looks like a sign-in", "held", ...FILLED, said("sent"), at("/ads/CaseLogs/CaseLogInsert")],
    ["the same", "held", ...FILLED, said("sent"), at("/ads/CaseLogs/VerifyCase")],
    ["a filled form, then an account page", "held", ...FILLED, at("/ads/Account/Profile")],
    ["typed by hand in a form Gas does not know, then left", "held", ...CHANGED, said("typed"), HOME],
    ["the same, sent", "held", ...CHANGED, said("typed"), said("sent")],
    ["the same, typed after a reload", "held", ...CHANGED, FORM, checked("reload", {}), said("typed"), HOME],
    ["the same, typed on a second visit", "held", ...CHANGED, HOME, FORM, checked("new", {}), said("typed"), HOME],
    ["a filled form, then the list, which shows it", "filed", ...FILLED, LIST, listOf("G-ZZZZZ", c.caseId)],
    ["the list with no form opened, which shows it", "filed", LIST, listOf(c.caseId)],
    ["the same, twice: Gas cannot match one", "held", LIST, listOf(c.caseId, c.caseId)],
  ] as [string, string, ...string[]][]) {
    const { state, flow } = walk(...steps);
    assert.equal(state.status, status, what);
    assert.equal(!!flow.held, status === "held", what);
    assert.equal(readyToFile([c], { [c.caseId]: state }, undefined, "2026-12-22").length, status === "ready" ? 1 : 0, what);
  }
  assert.equal(walk(...FILLED, LIST).read, true, "the list is read when it takes the form's place");
  assert.equal(walk(LIST).read, true);
  assert.equal(walk(...FILLED, HOME, FORM).read, false);
  // A new page listens only once Gas has checked it.
  for (const again of [[FORM], [HOME, FORM]])
    assert.deepEqual(onPageLoaded(ctx, walk(...CHANGED, ...again.slice(0, -1)).flow, FORM).effects.map((e) => e.type), ["inject"]);
  // The page's process ends before ACGME answers.
  const dead = pageClosed(walk(...FILLED, said("sent")).flow).flow;
  assert.deepEqual([dead.held, onPageLoaded(ctx, dead, SIGN_IN).effects], [true, []]);
});

test("S-491: only a case not yet sent is held", () => {
  const left: FilingEvent = { type: "leftForm", at: "t" };
  const mine: FilingState = { status: "held", heldAt: "t", from: "form" };
  for (const s of [{ status: "ready" }, { status: "draft" }] as FilingState[]) assert.deepEqual(nextFiling(s, left), mine);
  for (const s of [heldBy, byWord, submitted, filed(), { ...filed(), status: "changed" } as FilingState])
    assert.equal(nextFiling(s, left), s, s.status);
  assert.ok(isFilingStates({ a: mine }));
});

test("S-491: after Gas's own message to submit on the page the case is held; a changed field or a sign-in reopens it", async () => {
  for (const [reply, status] of [
    [{ type: "submitStopped", reason: "button", differs: [] }, "held"],
    [{ type: "refused", reason: "path" }, "held"],
    [{ type: "refused", reason: "password-field" }, "ready"],
    [{ type: "submitStopped", reason: "changed", differs: ["asa"] }, "ready"],
    [{ type: "cancelledBeforeDispatch" }, "ready"],
  ] as const) {
    const receipt = { ...submitted, awaitingReply: true } as Attempt["receipt"];
    let data: Record<string, FilingState> = { [c.caseId]: receipt };
    const store = { snapshot: () => ({ data }), update: async (f: (s: typeof data) => typeof data) => void (data = f(data)) };
    await settleTap(store as never, { id: c.caseId, receipt, previous: { status: "ready" } }, reply as never);
    assert.equal(data[c.caseId].status, status, JSON.stringify(reply));
  }
});

test("S-491: Submit all stops at a case whose form was left, and presses nothing", () => {
  const run = startAll(c.caseId, [c.caseId, "G-AAAA2"], "t");
  const r = stepRun(run, stallSignal(run, c.caseId, "leftBefore")!);
  assert.deepEqual(r.effect, {
    type: "report",
    message: `Submit all stopped at ${c.caseId}: Gas filled its form earlier and the form was left. If it is not on your ACGME list, tap Submit in Gas. 0 of 2 filed.`,
  });
});

test("S-491: a message about the form is taken only in its own shape", () => {
  assert.deepEqual(parseFormMessage(said("sent")), { type: "form", what: "sent" });
  for (const bad of ["", "{}", said("filed"), said("stayed"), JSON.stringify({ type: "typed" })]) assert.equal(parseFormMessage(bad), null, bad);
  assert.equal(parseStructureMessage(checked("other")), null);
});

test("S-493: a case table with no rows releases nothing and says no case is missing", () => {
  for (const from of [heldBy, submitted]) {
    const r = onTabMessage(ctx, startFlow(from), listOf());
    assert.deepEqual([r.flow.missed, r.flow.seen, r.effects], [undefined, undefined, []], from.status);
    assert.equal(r.flow.note, "No cases are shown on this page yet. Wait a moment, then check again.");
  }
  // The resident named an empty page as their list: its address is kept, the case is not.
  const named = onTabMessage(ctx, { ...startFlow(submitted), learning: { kind: "list", path: "/ads/List" } }, listOf());
  assert.deepEqual(named.effects.map((e) => e.type), ["learned"]);
  assert.equal(onTabMessage(ctx, startFlow(heldBy), listOf("G-ZZZZZ")).flow.missed, true);
});
