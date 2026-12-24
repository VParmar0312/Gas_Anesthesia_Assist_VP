/**
 * S-360: which of ACGME's words the match card offers, which remembered ones go on a case before its first fill, and what
 * the card says. The browser half is tests/e2e/filing-spelling.e2e.ts. Synthetic names only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caseProblems, minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { fieldMap, intendedValues, type Intended } from "../content/acgme/fieldmap";
import { onTabMessage, type FlowContext } from "../content/acgme/filingFlow";
import { runSummary, stallSignal, startAll, stepRun } from "../content/acgme/filingRun";
import { type FieldShape, parseFillMessage } from "../content/acgme/fillScript";
import { matchCard, type MatchRow } from "../content/acgme/matchCard";
import { type Pair, rememberedOffers, replacedBy, type Replaced, spellingOffer, stillReplaced, withSpelling } from "../content/acgme/spelling";
import { DEMO_ATTENDINGS } from "../content/devScenes";
import { FORGET_SPELLINGS } from "../features/filing/confirmForget";
import { writeSpellings } from "../services/workspaceLog";
import { filed, launch, later, oldPhone, page, row } from "./helpers/cases";
import { button, press, screen, textIn } from "./helpers/screen";
import { otherLists, startMockAcgme } from "./mock-acgme/server";
import { PATHS } from "./mock-acgme/pages";

const ID = "G-AAAAA";
const lined = (more: object = {}) => row(ID, "2026-12-01", { vascularAccess: ["Arterial line"], ...more });
const field = (c: AcgmeCase, id: string) => intendedValues(c).find((f) => f.id === id)!;
/** What the resident chose on a form with these words, after Gas read it. */
const offered = (id: string, more: object, chosen: string | string[], form: string[]) => {
  const f = field(lined(more), id);
  const missing = [f.value].flat().filter((w) => !form.includes(w!)) as string[];
  return spellingOffer(f, { type: "filled", mapVersion: 1, readBack: { [id]: chosen }, notFound: [], notOffered: { [id]: missing } }, form);
};

test("S-360: nothing is offered when another name on the form could be Gas's, whichever the resident picked", () => {
  const offers = (gas: string, chosen: string, ...others: string[]) => !!offered("attending", { attending: gas }, chosen, [chosen, ...others]);
  for (const [gas, chosen, other] of [
    ["Smith", "Smith, John", "Smith, Jane"],
    ["Dr Smith", "Smith, John", "Smith, Jane"],
    ["Dr. J. Smith", "Smith, John", "Smith, Jane"],
    ["John Smith", "Smith, J", "Smith, John A"],
    ["Prof Muñoz", "Munoz, Ana", "MUÑOZ, Luis"],
    ["O'Brien", "OBrien, Pat", "O’Brien, Sam"],
    ["Chris Lee", "Lee, Christopher", "Lee, Christina"],
    ["Smith", "Jones, Ann", "Smith, John"],
    ["Dr", "Jones, Ann", "Smith, John"],
    // A degree or a note after the name says nothing about which Smith.
    ["Dr. Smith, M.D.", "Smith, John", "Smith, Jane"],
    ["Smith M.D., Ph.D.", "Smith, John", "Smith, Jane"],
    ["Smith, D.O", "Smith, John", "Smith, Jane"],
    ["Smith, MBBS", "Smith, M", "Smith, Jane"],
    ["Smith (cardiac)", "Smith, John", "Smith, Jane"],
    ["Smith, M. D.", "Smith, John", "Smith, Jane"],
    ["Smith, M. D.", "Smith, Mary", "Smith, Jane"],
    ["Smith, CRNA", "Smith, John", "Smith, Jane"],
    ["J.A. Smith", "Smith, John A", "Smith, Jane A"],
    ["J S", "Smith, John", "Smith, Jane"],
    ["J Smith", "Smith, John", "Smith, Ann J"],
  ]) {
    assert.equal(offers(gas, chosen, other), false, `${gas}: ${chosen} | ${other}`);
    assert.deepEqual(rememberedOffers([{ field: "attending", gas, acgme: chosen }], [field(lined({ attending: gas }), "attending")], () => [chosen, other]), [], gas);
  }
  for (const [gas, chosen, ...others] of [
    ["Dr Smith", "Smith, John", "Jones, Ann", "Lopez, Jo"],
    ["John Smith", "Smith, John", "Smith, Jane"],
    ["J Smith", "Smith, John", "Smith, Ann"],
    ["Attending A", "A, Attending", "B, Attending"],
    ["Dr Smyth", "Smith, John", "Jones, Ann"],
    // Someone else's initial is not the name.
    ["Dr Smith", "Smith, John A", "Jones, Ann S", "Lopez, Maria T"],
    ["Dr Smith", "Smith, John A", "Jones, Ann S.", "Lopez, S. Maria"],
    ["J Smith", "Smith, John", "Jones, Ann S"],
    ["Dr. Smith, M.D.", "Smith, John", "Miller, Dan S"],
    ["Smith (cardiac)", "Smith, John A", "Jones, Ann S"],
  ]) {
    assert.equal(offers(gas, chosen, ...others), true, `${gas}: ${chosen}`);
    assert.equal(rememberedOffers([{ field: "attending", gas, acgme: chosen }], [field(lined({ attending: gas }), "attending")], () => [chosen, ...others]).length, 1, gas);
  }
  assert.equal(offered("site", { site: "Main OR" }, "Main Operating Room", ["Main Operating Room", "Main Campus OR"]), null);
  assert.equal(offered("vascularAccess", {}, ["Arterial line, radial"], ["Arterial line, radial", "Arterial line, femoral"]), null);
  assert.equal(offered("vascularAccess", {}, ["Arterial catheter"], ["Arterial catheter", "Central line"])?.pair?.acgme, "Arterial catheter");
});

test("S-360: middle initials on ACGME's list hide the button for few of its names", () => {
  let seed = 7;
  const n = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
  const LAST = "Adams Baker Clark Davis Evans Foster Garcia Hall Irwin Jones Khan Lopez Miller Nguyen Owens Patel Quinn Reyes Smith Turner Usman Vargas White Xiong Young Zhang".split(" ");
  const FIRST = "Ann Ben Cara Dan Eve Finn Gail Hugo Ivy Jack Kate Leo Mia Ned Olga Paul Rosa Sam Tess Umar".split(" ");
  const share = (gas: (last: string, first: string) => string, initials: boolean) => {
    let [yes, all] = [0, 0];
    for (let i = 0; i < 40; i++) {
      const people = LAST.map((last) => ({ last, first: FIRST[n(FIRST.length)] }));
      const form = people.map((p) => `${p.last}, ${p.first}${initials ? ` ${String.fromCharCode(65 + n(26))}` : ""}`);
      people.forEach((p, k) => {
        all++;
        if (offered("attending", { attending: gas(p.last, p.first) }, form[k], form)) yes++;
      });
    }
    return yes / all;
  };
  for (const [what, gas] of [["Dr Last", (l: string) => `Dr ${l}`], ["First Last", (l: string, f: string) => `${f} ${l}`]] as const) {
    const [without, withThem] = [share(gas, false), share(gas, true)];
    assert.ok(without > 0.95 && withThem > without - 0.05, `${what}: ${without} without, ${withThem} with initials`);
  }
});

const PAIRS: Pair[] = [
  { field: "site", gas: "Main OR", acgme: "Main Operating Room" },
  { field: "vascularAccess", gas: "Arterial line", acgme: "Access A" },
];
const put = (c: AcgmeCase, form: Record<string, string[]>, pairs = PAIRS) => rememberedOffers(pairs, intendedValues(c), (id) => form[id] ?? []);

test("S-360: a remembered word goes on the case only where the form lacks Gas's word and has ACGME's once", () => {
  const form = { site: ["Main Operating Room", "Ambulatory"], vascularAccess: ["Access A", "Access B"] };
  const c = lined({ vascularAccess: ["Arterial line", "Access A"] });
  const offers = put(c, form);
  assert.deepEqual(offers.map((o) => [o.field, o.value, o.pair]), [
    ["site", "Main Operating Room", PAIRS[0]],
    ["vascularAccess", ["Access A"], PAIRS[1]],
  ]);
  assert.deepEqual(offers.map((o) => replacedBy("", o).gas), [["Main OR"], ["Arterial line"]], "also when the word was there already");
  const none = (sites: string[]) => assert.deepEqual(put(lined({ vascularAccess: [] }), { site: sites }), [], sites.join());
  none(["Main OR", "Main Operating Room"]);
  none(["Operating Pavilion"]);
  none(["Main Operating Room", "Main Operating Room"]);
  none(["Main Operating Room", "Main Campus OR"]);
  none([]);
});

test("S-360, generated: remembered words change only what the form lacks, settle in one go, and never touch the counts (D-88)", () => {
  let seed = 360;
  const n = (max: number) => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * max);
  const some = <T,>(all: readonly T[], p = 2) => all.filter(() => n(p) === 0);
  const pick = <T,>(all: readonly T[]) => all[n(all.length)];
  const NAMES = ["Smith", "Dr Smith", "Smith, John", "Smith, Jane", "Jones", "Jones, Ann", "Lee", "Leeson, Bo", "J Smith"];
  const LINES = ["Arterial line", "Central line", "PICC", "Access A", "Access B", "Access C", "Arterial catheter"];
  let changed = 0;
  for (let i = 0; i < 20000; i++) {
    const pairs = Array.from({ length: n(5) }, (): Pair =>
      n(2) ? { field: "attending", gas: pick(NAMES), acgme: pick(NAMES) } : { field: "vascularAccess", gas: pick(LINES), acgme: pick(LINES) },
    );
    const form: Record<string, string[]> = { attending: [...some(NAMES), ...some(NAMES, 9)], vascularAccess: some(LINES), site: ["Main OR"] };
    const c = lined({ attending: pick(NAMES), vascularAccess: some(LINES, 3) });
    const offers = put(c, form, pairs);
    const next = offers.reduce(withSpelling, c);
    const what = JSON.stringify({ pairs, form, c: [c.attending, field(c, "vascularAccess").value], next: [next.attending, field(next, "vascularAccess").value] });
    for (const o of offers) {
      const { gas, acgme } = o.pair!;
      assert.ok(!form[o.field].includes(gas), what);
      assert.equal(form[o.field].filter((w) => w === acgme).length, 1, what);
      assert.ok(pairs.some((p) => p.field === o.field && p.gas === gas && p.acgme === acgme), what);
    }
    assert.deepEqual({ ...next, attending: "", vascularAccess: [] }, { ...c, attending: "", vascularAccess: [] }, what);
    for (const id of ["attending", "vascularAccess"]) {
      const [was, now] = [field(c, id), field(next, id)].map((f) => [f.value ?? []].flat());
      for (const w of was) assert.ok(now.includes(w) || offers.some((o) => o.pair!.gas === w), what);
      for (const w of now) assert.ok(was.includes(w) || form[id].includes(w), what);
    }
    assert.deepEqual(put(next, form, pairs), [], `no second round: ${what}`);
    assert.deepEqual([caseProblems(next), minimumsCountedBy(next)], [caseProblems(c), minimumsCountedBy(c)]);
    if (offers.length) changed++;
  }
  assert.ok(changed > 1000, String(changed));
});

const filledWith = (c: AcgmeCase, readBack: object, notOffered: Record<string, string[]>, answered?: Record<string, string[]>) =>
  matchCard(intendedValues(c), {
    type: "filled",
    mapVersion: fieldMap.version,
    readBack: { ...Object.fromEntries(intendedValues(c).map((f) => [f.id, f.value])), ...readBack },
    notFound: [],
    notOffered,
    ...(answered ? { answered } : {}),
  });
const rowOf = (card: ReturnType<typeof matchCard>, id: string) => card.rows.find((r) => r.id === id)!;

test("S-360: an offer never makes a match, and only what the resident chose is offered; else the row says how to go on", () => {
  const c = lined();
  const page = { site: "Main Operating Room" };
  const lacks = { site: ["Main OR"] };
  const chosen = filledWith(c, page, lacks, { site: ["Main Operating Room", "Ambulatory"] });
  assert.deepEqual([chosen.ready, rowOf(chosen, "site").status, rowOf(chosen, "site").offer?.value, rowOf(chosen, "site").next], [false, "check", "Main Operating Room", undefined]);
  const byPage = filledWith(c, page, lacks);
  assert.deepEqual([byPage.ready, rowOf(byPage, "site").status, rowOf(byPage, "site").offer], [false, "check", undefined]);
  assert.match(rowOf(byPage, "site").next!, /^Pick ACGME's word for it .* pick another one and then this one again.* tap Edit this case and write it as ACGME does\.$/);
  const ticked = filledWith(c, { vascularAccess: ["Access A"] }, { vascularAccess: ["Arterial line"] });
  assert.match(rowOf(ticked, "vascularAccess").next!, /^Tick .* untick it and tick it again.* tap Change in Gas to change this word or take it off the case\.$/);
  const two = filledWith(lined({ attending: "Dr Smith" }), { attending: "Smith, John" }, { attending: ["Dr Smith"] }, { attending: ["Smith, John", "Smith, Jane"] });
  assert.doesNotMatch(rowOf(two, "attending").next!, /again, /, "chosen by the resident: choosing again changes nothing");
  const blank = filledWith(c, { vascularAccess: null }, { vascularAccess: ["Arterial line"] }, { vascularAccess: ["Access A"] });
  assert.deepEqual([rowOf(blank, "vascularAccess").status, rowOf(blank, "vascularAccess").offer], ["set", undefined]);
  assert.match(rowOf(blank, "vascularAccess").next!, /^Tick .* If that does not settle it, tap Change in Gas to change this word or take it off the case\.$/);
  const other = filledWith(c, { asa: "4" }, {});
  assert.deepEqual([rowOf(other, "asa").status, rowOf(other, "asa").next, rowOf(other, "site").next], ["check", undefined, undefined]);
});

test("S-360: the list of the form's names is optional, and anything but lists of words is ignored", () => {
  const base = { type: "filled", mapVersion: 1, readBack: {}, notFound: [], notOffered: {} };
  const good = { ...base, answered: { site: ["Main OR"] } };
  assert.deepEqual(parseFillMessage(JSON.stringify(good)), good);
  for (const answered of [null, 3, "site", { site: "Main OR" }, { site: [1] }, [1]])
    assert.equal(parseFillMessage(JSON.stringify({ ...base, answered })), null, JSON.stringify(answered));
});

test("S-360: with a remembered word the form check puts it on the case and fills nothing; without one it fills", () => {
  const c = lined({ vascularAccess: [] });
  const shape = (f: (typeof fieldMap.fields)[number]): FieldShape => ({
    found: true,
    type: f.type,
    options: f.id === "site" ? ["Main Operating Room"] : f.id === "attending" ? ["Attending A"] : Array.isArray(f.options) ? f.options : f.options ? [] : null,
  });
  const fields = Object.fromEntries(fieldMap.fields.map((f) => [f.id, shape(f)]));
  const message = JSON.stringify({ type: "structure", mapVersion: fieldMap.version, fields, page: "new" });
  const ctx: FlowContext = { map: fieldMap, c, intended: intendedValues(c), learned: {}, now: later(0), pairs: PAIRS };
  const types = (x: FlowContext, flow: Parameters<typeof onTabMessage>[1]) => {
    const r = onTabMessage(x, flow, message);
    return [r.flow.step, r.effects.map((e) => e.type), r.effects.some((e) => "script" in e && e.script.includes('"action"'))];
  };
  const learning = { step: "checking" as const, learning: { kind: "entry" as const, path: "/CaseEntry" } };
  assert.deepEqual(types(ctx, { step: "checking" }), ["checking", ["spell"], false]);
  assert.deepEqual(types(ctx, learning), ["checking", ["learned", "spell"], false]);
  assert.deepEqual(types({ ...ctx, pairs: undefined }, { step: "checking" }), ["checking", ["inject"], true]);
  assert.deepEqual(types({ ...ctx, pairs: [] }, learning), ["checking", ["learned", "inject"], true]);
  const now = withSpelling(c, put(c, { site: ["Main Operating Room"] })[0]);
  assert.deepEqual(types({ ...ctx, c: now, intended: intendedValues(now) }, { step: "checking" }), ["checking", ["inject"], true]);
});

test("S-360: all remembered words are saved at once on the log and the page, and on no case that is on ACGME", async () => {
  const phone = async (filing: object) => {
    const a = await launch(await oldPhone({ pages: [page("p1", ID)], log: [lined()], filing: filing as never }));
    const offers = put(a.lists().log[0], { site: ["Main Operating Room"], vascularAccess: ["Access A"] });
    assert.equal(offers.length, 2);
    return { a, ok: await writeSpellings(a.cases, a.lists().log[0], offers, () => false, later(1)) };
  };
  const { a, ok } = await phone({});
  const has = (c: AcgmeCase) => [c.site, field(c, "vascularAccess").value];
  assert.deepEqual([ok, has(a.lists().log[0]), has(a.lists().pages[0].draft)], [true, ["Main Operating Room", ["Access A"]], ["Main Operating Room", ["Access A"]]]);
  const sent = await phone({ [ID]: filed() });
  assert.deepEqual([sent.ok, has(sent.a.lists().log[0])], [false, ["Main OR", ["Arterial line"]]]);
});

test("S-360, D-72: a replaced word stops Submit all at that case, with its reason, and a stopped run sends nothing", () => {
  const run = startAll(ID, [ID, "G-BBBBB"]);
  const stop = stepRun(run, stallSignal(run, ID, "replaced")!);
  assert.equal(stop.effect.type, "report");
  assert.deepEqual(runSummary(stop.run), { filed: [], stoppedAt: ID, why: "ACGME's spelling took the place of a word on it. Check it below, then tap Submit in Gas." });
  assert.equal(stallSignal(stop.run, ID, "replaced"), null);
  assert.deepEqual(stepRun(stop.run, { type: "cardReady", caseId: ID }).effect, { type: "none" });
});

test("S-360: a line is shown only for a word the case still has", () => {
  const site: Replaced = { field: "site", gas: ["Main OR"], acgme: ["Main Operating Room"] };
  const intended = (s: string): Intended[] => intendedValues(lined({ site: s }));
  assert.deepEqual(stillReplaced([site], intended("Main Operating Room")), [site]);
  assert.deepEqual(stillReplaced([site], intended("Main OR")), []);
  const line: Replaced = { field: "vascularAccess", gas: ["Arterial line"], acgme: ["Access A"] };
  const lines = (...vascularAccess: string[]) => stillReplaced([line], intendedValues(lined({ vascularAccess })));
  assert.deepEqual([lines("Access A"), lines("Arterial line", "Access A")], [[line], []], "nothing took the place of a word that is still there");
});

test("S-360: the card shows both words and one button, and the replaced word unfolded", async () => {
  const s = screen("features/filing/MatchCardView.tsx", {} as never);
  const c = lined();
  const card = filledWith(c, { site: "Main Operating Room" }, { site: ["Main OR"] }, { site: ["Main Operating Room"] });
  const taken: unknown[] = [];
  const draw = (props: object) => s.draw("default", { card, caseId: ID, onReadAgain() {}, onSubmit: () => assert.fail("the tap submits nothing"), onSpelling: async (o: unknown) => void taken.push(o), ...props });
  const tree = draw({});
  const said = tree.map(textIn);
  assert.ok(said.includes("Not offered on the form: Main OR · page: Main Operating Room"));
  assert.ok(said.includes("This case will say Main Operating Room, not Main OR. Gas will do the same on your next cases."));
  assert.equal(button(tree, "Use ACGME's spelling").label, "Use ACGME's spelling for Site");
  assert.ok(!tree.some((n) => n.props.title === "Submit in Gas"));
  // S-528 (D-60): one tap settles it, so it is not drawn as a wrong value; a value nobody chose still is.
  const toneOf = (x: typeof tree) => x.find((n) => n.type === "Card" && textIn(n).includes("To check: Site"))!.props.tone;
  assert.equal(toneOf(tree), "amber");
  assert.equal(toneOf(draw({ card: filledWith(c, { site: "Main Operating Room" }, { site: ["Main OR"] }, {}) })), "rose");
  await press(tree, "Use ACGME's spelling");
  assert.deepEqual(taken, [rowOf(card, "site").offer]);
  assert.deepEqual([false, true].map((taking) => button(draw({ taking }), "Use ACGME's spelling").disabled), [false, true], "one at a time");

  const once: MatchRow = { ...rowOf(card, "site"), offer: { field: "site", value: "Main Operating Room" } };
  const single = draw({ card: { ...card, rows: [once] } }).map(textIn);
  assert.ok(single.includes("This case will say Main Operating Room, not Main OR."), "nothing is promised for the next cases");

  const ready = filledWith(lined({ site: "Main Operating Room" }), {}, {});
  const line = (kept: object) => draw({ card: ready, replaced: [{ field: "site", gas: ["Main OR"], acgme: ["Main Operating Room"], ...kept }] });
  const at = (t: ReturnType<typeof line>, words: string) => {
    const fold = t.find((n) => n.type === "Accordion")!;
    assert.ok(!textIn(fold).includes(words) && !(fold.props.children as unknown[]).some((x) => textIn(x).includes(words)));
    return t.map(textIn).includes(words);
  };
  assert.ok(at(line({}), "ACGME's spelling: Main Operating Room, for Main OR"));
  assert.ok(at(line({ kept: false }), "ACGME's spelling: Main Operating Room, for Main OR. Gas could not save this for your next cases."));
});

test("S-360: the question before Forget names nobody and no place (B-14b)", () => {
  assert.equal(FORGET_SPELLINGS.title, "Forget remembered spellings?");
  assert.doesNotMatch(Object.values(FORGET_SPELLINGS).join(" "), /G-[A-Z0-9]{5}|Attending|Main OR/);
  assert.match(FORGET_SPELLINGS.message, /Preferences and checklists you saved under your own words may no longer open on those cases\.$/);
});

test("S-360: MOCK_ACGME_NAMES=other starts the simulator's mock with names the demo cases do not have", async (t) => {
  const names = async () => {
    const mock = await startMockAcgme();
    t.after(() => mock.close());
    return (await fetch(mock.url + PATHS.entry, { headers: { cookie: "mock_session=ok" } })).text();
  };
  assert.match(await names(), />Main OR</);
  process.env.MOCK_ACGME_NAMES = "other";
  t.after(() => delete process.env.MOCK_ACGME_NAMES);
  const html = await names();
  assert.match(html, />Main Operating Room</);
  for (const name of [...DEMO_ATTENDINGS, "Main OR", "Children&#39;s", "Ambulatory"]) assert.ok(!html.includes(`>${name}</option>`), name);
  assert.equal(otherLists.sites.length, 3);
});
