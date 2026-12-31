/**
 * S-329, S-644, S-646, S-658, S-762: the pure parts of a case that could not be sent, or could be sent short. The walk on the mock
 * host is tests/e2e/filing-stuck.e2e.ts. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { learnPage, LIST_DRAWN_MS, onTabMessage, startFlow, type Flow, type FlowContext } from "../content/acgme/filingFlow";
import type { FilingState } from "../content/acgme/filingStatus";
import { parseFillMessage } from "../content/acgme/fillScript";
import { matchCard } from "../content/acgme/matchCard";
import { buildSubmitScript, confirmationFor } from "../content/acgme/submitGate";
import { heldBy, row, submitted } from "./helpers/cases";
import { screen, textIn } from "./helpers/screen";

const c = row("G-7K3Q9", "2026-12-01", { vascularAccess: ["Arterial line", "Access B"] } as object);
const ctx: FlowContext = { map: fieldMap, c, intended: intendedValues(c), learned: { listPath: "/ads/List" }, now: new Date(2026, 11, 22) };
const LINES = "vascularAccess";
const read = (more: object = {}, page: object = {}) => ({
  type: "filled" as const,
  mapVersion: 1,
  readBack: { ...Object.fromEntries(ctx.intended.map((f) => [f.id, f.value])), ...page },
  notFound: [],
  notOffered: {},
  ...more,
});
const lacks = { notOffered: { [LINES]: ["Arterial line"] } };
const listed = { answered: { [LINES]: ["Access A", "Access B", "Access C"] } };
const site = { hosts: ["x.test"], entryPaths: ["/entry"], listPaths: [] };
const script = (card: ReturnType<typeof matchCard>) => buildSubmitScript(fieldMap, c.caseId, ctx.intended, card, confirmationFor(c.caseId, ctx.intended, card), site);

test("S-329 (D-13): a line word the form lacks is settled only by a tick of the resident's own, beside every word the form has", () => {
  const now = (more: object, page: string[] | null) => {
    const card = matchCard(ctx.intended, read(more, { [LINES]: page }));
    const line = card.rows.find((r) => r.id === LINES)!;
    return { card, line, shut: script(card) === null };
  };
  const ok = now({ ...lacks, ...listed }, ["Access A", "Access B"]);
  assert.deepEqual([ok.line.status, ok.line.by, ok.line.why, ok.shut], ["match", "resident", "Not offered on the form: Arterial line. You ticked Access A there instead.", false]);
  assert.deepEqual(ok.line.offer?.value, ["Access B", "Access A"], "its spelling can still be taken, by a tap");
  for (const [name, more, page] of [
    ["not seen to be the resident's", lacks, ["Access A", "Access B"]],
    ["nothing ticked for it", { ...lacks, ...listed }, ["Access B"]],
    ["nothing at all", { ...lacks, ...listed }, null],
    ["a word the form has is off", { ...lacks, ...listed }, ["Access A"]],
    ["one name twice on the form, not the one that was clicked", { ...lacks, ...listed, twice: [LINES] }, ["Access A", "Access B"]],
    ["the form has the word after all", listed, ["Access A", "Access B"]],
  ] as [string, object, string[] | null][]) {
    const no = now(more, page);
    assert.deepEqual([no.line.status === "match", no.card.ready, no.shut], [false, false, true], name);
  }
  // A site or an attending still waits for the tap in Gas.
  const other = matchCard(ctx.intended, read({ notOffered: { site: ["Main OR"] }, answered: { site: ["North OR"] } }, { site: "North OR" }));
  assert.deepEqual([other.ready, other.rows.find((r) => r.id === "site")?.status], [false, "check"]);
});

test("S-329, S-658: the ready card shows what Gas did not put there, unfolded, with both words", () => {
  const s = screen("features/filing/MatchCardView.tsx", {} as never);
  const draw = (card: object) => s.draw("default", { card, caseId: c.caseId, onReadAgain() {}, onSubmit() {}, onSpelling: async () => {}, onWords: async () => {} });
  const all = matchCard(ctx.intended, read({ ...lacks, ...listed, off: ["blockSite"] }, { [LINES]: ["Access A", "Access B"], blockSite: "Block A" }));
  assert.equal(all.ready, true);
  const tree = draw(all);
  const folded = textIn(tree.find((n) => n.type === "Accordion")!);
  for (const words of ["Not offered on the form: Arterial line. You ticked Access A there instead.", "Gas left it blank. ACGME's page has Block A and does not let you change it."]) {
    assert.ok(tree.map(textIn).includes(words), words);
    assert.ok(!folded.includes(words), words);
  }
  const said = tree.map(textIn);
  assert.ok(said.includes(`${c.caseId}: every field on ACGME's page reads back as Gas filled it, except what is shown below.`));
  assert.ok(said.includes("Optional: this case will say Access A, not Arterial line. Gas will do the same on your next cases."));
  assert.ok(tree.some((n) => n.props.title === "Submit in Gas"));
  assert.ok(draw(matchCard(ctx.intended, read())).map(textIn).includes(`${c.caseId}: every field on ACGME's page reads back as Gas filled it.`));
});

test("S-658 (7): a value in a field Gas left blank is let stand only while it is switched off there, and the press asks again", () => {
  const card = (off?: string[]) => matchCard(ctx.intended, read(off ? { off } : {}, { blockSite: "Block A" }));
  assert.deepEqual([card(["blockSite"]).ready, card().ready, card(["neuraxialSite"]).ready], [true, false, false]);
  assert.match(script(card(["blockSite"]))!, /"id":"blockSite"[^}]*"value":"Block A","off":true/);
  assert.ok(!script(matchCard(ctx.intended, read()))!.includes('"off":true'));
  // Never a field Gas fills.
  assert.equal(matchCard(ctx.intended, read({ off: ["asa"] }, { asa: "4" })).ready, false);
  assert.equal(parseFillMessage(JSON.stringify(read({ off: [1] }))), null);
});

const noTable = JSON.stringify({ type: "list", mapVersion: 1, tableFound: false, rows: [] });
const reads = (flow: Flow, ...pages: string[]) => pages.reduce((f, data, i) => onTabMessage({ ...ctx, now: new Date(ctx.now.getTime() + i * LIST_DRAWN_MS) }, f, data).flow, flow);
const row1 = (id: string) => JSON.stringify({ type: "list", mapVersion: 1, tableFound: true, rows: [{ caseNumber: "M-1", cells: { "Case ID": id, "Case Date": "2026-11-02" } }] });

test("S-762 (D-13): a value the form would be sent without is To check with the reason and the resident's way out; one that did not match keeps its own reason", () => {
  const card = (more: object, page: object = {}) => {
    const x = matchCard(ctx.intended, read(more, page));
    return { x, row: (id: string) => x.rows.find((r) => r.id === id)!, shut: script(x) === null };
  };
  const site = card({ unsent: ["site"] });
  assert.deepEqual([site.row("site").status, site.x.ready, site.x.toCheck, site.shut], ["check", false, 1, true]);
  assert.equal(site.row("site").why, "ACGME's form does not send this field, so ACGME would not get Main OR.");
  assert.match(site.row("site").next!, /^Gas does not press Submit without it\. Tap Submit on ACGME's page yourself, then open your case list there: Gas looks for the case on it\./);
  // Also what the resident set or ticked there.
  assert.match(card({ ...lacks, ...listed, unsent: [LINES] }, { [LINES]: ["Access A", "Access B"] }).row(LINES).why!, /would not get all of Access A, Access B\.$/);
  assert.equal(card({ theirs: ["blockSite"], unsent: ["blockSite"] }, { blockSite: "Block A" }).row("blockSite").status, "check");
  for (const [id, more, page, why] of [
    ["site", { unsent: ["site"] }, { site: "North OR" }, "Gas: Main OR · page: North OR"],
    ["blockSite", { unsent: ["blockSite"] }, { blockSite: "Block A" }, "Gas left it blank · page: Block A"],
  ] as const)
    assert.equal(card(more, page).row(id).why, why);
  // An answer without the list, and one with something else in its place.
  assert.equal(card({}).x.ready, true);
  assert.ok(parseFillMessage(JSON.stringify(read({ unsent: ["site"] }))));
  assert.equal(parseFillMessage(JSON.stringify(read({ unsent: "site" }))), null);
});

test("S-644: a list page with no table says from its second read that a submitted case was missed; never for a held one, one whose label was seen, or a refused page", () => {
  const start = startFlow(submitted);
  assert.deepEqual([reads(start, noTable).missed, reads(start, noTable, noTable).missed, reads(start, noTable, noTable, noTable).missed], [undefined, true, true]);
  assert.equal(reads(start, noTable, noTable).note, "No case table found. Open your ACGME case list and try again.");
  assert.equal(reads(startFlow(heldBy), noTable, noTable, noTable).missed, undefined);
  assert.equal(reads(start, row1(c.caseId), noTable, noTable).missed, undefined);
  const refused = JSON.stringify({ type: "refused", reason: "path" });
  assert.equal(reads(start, refused, refused, refused).missed, undefined, "another page");
  // Read again sooner, it says nothing, and the first read still counts.
  const soon = onTabMessage(ctx, reads(start, noTable), noTable).flow;
  assert.deepEqual([soon.missed, onTabMessage({ ...ctx, now: new Date(ctx.now.getTime() + LIST_DRAWN_MS) }, soon, noTable).flow.missed], [undefined, true]);
  assert.equal(reads(start, noTable, refused, noTable).missed, undefined, "in a row");
});

test("S-644: before Gas knows the list, the page the resident names counts, and only the same one named twice", () => {
  const name = (flow: Flow, path: string, now = ctx.now) => onTabMessage({ ...ctx, now }, learnPage(ctx, flow, "list", path).flow, noTable);
  const later = new Date(ctx.now.getTime() + LIST_DRAWN_MS);
  const once = name(startFlow(submitted), "/ads/List");
  assert.deepEqual([once.flow.missed, once.effects], [undefined, []], "it is not learned either");
  assert.equal(name(once.flow, "/ads/List").flow.missed, undefined, "too soon: it may still be loading");
  assert.equal(name(once.flow, "/ads/List", later).flow.missed, true);
  assert.equal(name(once.flow, "/ads/Home", later).flow.missed, undefined);
});

test("S-646 (2): a case whose label the list showed starts as seen, sent or held", () => {
  for (const s of [submitted, heldBy] as FilingState[]) assert.deepEqual([startFlow(s, true).seen, startFlow(s).seen], [true, undefined]);
  assert.deepEqual(startFlow({ status: "ready" }, true), { step: "open" });
});
