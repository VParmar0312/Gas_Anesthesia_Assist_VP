/** S-358: which words may be paired with ACGME's, and the one write that puts ACGME's word on a case. Synthetic data. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { caseProblems, minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { isPairs, remember, replacedBy, spellingOffer, type Offer, type Pair } from "../content/acgme/spelling";
import type { FilingState } from "../content/acgme/filingStatus";
import { recordNumber } from "../content/storedCase";
import { Store } from "../services/store";
import { takeSpelling } from "../services/workspaceLog";
import { byWord, filed, heldBy, launch, later, NOW, OLD_KEYS, oldPhone, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";

const FORM = ["Access A", "Access B", "Access C"];
function offer(field: string, value: string | string[], missing: string[], onPage: unknown, listed = FORM) {
  const key = { airwayTechnique: "airwayTechniques" }[field] ?? field;
  const f = intendedValues(row("G-AAAAA", "2026-12-01", { [key]: value } as Partial<AcgmeCase>)).find((x) => x.id === field)!;
  return spellingOffer(f, { type: "filled", mapVersion: fieldMap.version, readBack: { [field]: onPage as string }, notFound: [], notOffered: missing.length ? { [field]: missing } : {} }, listed);
}

test("S-358: one missing word against one word on the page is remembered; 2 to 1 and 1 to 2 are for this case only", () => {
  const LINE = "Arterial line";
  assert.deepEqual(offer("vascularAccess", [LINE], [LINE], ["Access A"]), {
    field: "vascularAccess", value: ["Access A"], pair: { field: "vascularAccess", gas: LINE, acgme: "Access A" },
  });
  assert.deepEqual(offer("vascularAccess", [LINE, "Access B"], [LINE], ["Access A", "Access B"])?.value, ["Access B", "Access A"]);
  assert.deepEqual(offer("vascularAccess", [LINE, "Central line"], [LINE, "Central line"], ["Access A"]), { field: "vascularAccess", value: ["Access A"] });
  assert.deepEqual(offer("vascularAccess", [LINE], [LINE], ["Access A", "Access C"]), { field: "vascularAccess", value: ["Access A", "Access C"] });
  assert.deepEqual(offer("airwayTechnique", ["Mask"], ["Mask"], ["Access A"]), {
    field: "airwayTechnique", value: ["Access A"], pair: { field: "airwayTechnique", gas: "Mask", acgme: "Access A" },
  });
  assert.deepEqual(offer("monitoring", ["TEE"], ["TEE"], ["Access B"])?.pair, { field: "monitoring", gas: "TEE", acgme: "Access B" });
  assert.deepEqual(offer("site", "Main OR", ["Main OR"], "Main Operating Room", ["Main Operating Room"])?.pair, { field: "site", gas: "Main OR", acgme: "Main Operating Room" });
});

test("S-358: no offer for a blank or repeated name, a word the form has, or any other field", () => {
  const LINE = "Arterial line";
  for (const blank of [null, "", " ", []]) assert.equal(offer("site", "Main OR", ["Main OR"], blank), null);
  assert.equal(offer("attending", "Dr A", ["Dr A"], "Dr B", ["Dr B", "Dr B"]), null);
  assert.equal(offer("attending", "Dr A", ["Dr A"], "Dr B", ["Dr C"]), null, "not on the form's list");
  assert.equal(offer("vascularAccess", ["Access A"], [], ["Access A", "Access B"]), null);
  assert.equal(offer("vascularAccess", [LINE, "Access B"], [LINE], ["Access B"]), null, "nothing chosen for it");
  assert.equal(offer("vascularAccess", [LINE, "Access B"], [LINE], ["Access A"]), null, "a word the form has is off on the page");
  for (const [field, value, onPage] of [
    ["vascularAccess", [LINE], [{}]],
    ["vascularAccess", [LINE], "Access A"],
    ["vascularAccess", [LINE], ["Access A", "Access A"]],
    ["site", "Main OR", ["Access A"]],
  ] as [string, string | string[], unknown][])
    assert.equal(offer(field, value, [value].flat(), onPage), null, "the page is not trusted");
  assert.equal(offer("caseId", "G-AAAAA", ["G-AAAAA"], "G-BBBBB", ["G-BBBBB"]), null);
  for (const f of intendedValues(row("G-AAAAA")).filter((x) => !["site", "attending", "airwayTechnique", "vascularAccess", "monitoring"].includes(x.id)))
    assert.equal(offer(f.id, "x", [String(f.value)], "Other", ["Other"]), null, f.id);
});

test("S-358: a newer pair replaces the older ones", () => {
  const p = (gas: string, acgme: string, field = "site") => ({ field, gas, acgme }) as Pair;
  assert.deepEqual(remember([p("a", "X"), p("b", "Y"), p("a", "X", "attending")], p("a", "Z")), [p("b", "Y"), p("a", "X", "attending"), p("a", "Z")]);
  assert.deepEqual(remember([p("a", "X")], p("b", "X")), [p("b", "X")]);
  assert.deepEqual(remember([p("a", "X")], p("X", "Z")), [p("X", "Z")], "the form no longer has X");
  assert.ok(isPairs([p("a", "X")]) && isPairs([]));
  for (const bad of [null, {}, [null], [p("a", "")], [p("a", "X", "caseId")], [p("a", "X", "toString")]]) assert.ok(!isPairs(bad));
});

const ID = "G-LGGED";
const SITE: Offer = { field: "site", value: "Main Operating Room", pair: { field: "site", gas: "Main OR", acgme: "Main Operating Room" } };
const LINES: Offer = { field: "vascularAccess", value: ["Access A"], pair: { field: "vascularAccess", gas: "Arterial line", acgme: "Access A" } };
const AIRWAY: Offer = { field: "airwayTechnique", value: ["Access B"], pair: { field: "airwayTechnique", gas: "Mask", acgme: "Access B" } };
const CASE_FIELD = { site: "site", vascularAccess: "vascularAccess", airwayTechnique: "airwayTechniques" } as Record<string, string>;
const PHONES = {
  records: (d: Disk) => launch(d),
  "old stores": (d: Disk) => launch(d, NOW, new IosStorage(d, Infinity, (_, __, key) => !!recordNumber(key))),
};
const lined = row(ID, "2026-12-01", { vascularAccess: ["Arterial line"] });
async function phone(on: keyof typeof PHONES, state?: FilingState, more: { log?: AcgmeCase; page?: boolean; filedAt?: string } = {}) {
  const a = await PHONES[on](
    await oldPhone({
      pages: more.page === false ? [] : [{ ...page("p1", ID), ...(more.filedAt ? { filedAt: more.filedAt } : {}) }],
      log: [more.log ?? lined, row("G-OTHER")],
      filing: state ? { [ID]: state } : {},
    }),
  );
  const pairs = new Store<Pair[]>(a.storage, "gas:acgme-spellings:v1", [], isPairs);
  await pairs.load();
  return { a, pairs, seen: a.lists().log[0] };
}
const take = (a: Launch, pairs: Store<Pair[]>, seen: AcgmeCase, o: Offer, sent = () => false) => takeSpelling(a.cases, pairs, seen, o, sent, later(1));

for (const on of Object.keys(PHONES) as (keyof typeof PHONES)[]) {
  test(`S-358, ${on}: the log and the case page get the same word, the pair is kept, and nothing else changes (D-88)`, async () => {
    for (const o of [SITE, LINES, AIRWAY])
      for (const state of [undefined, { status: "ready" }, { status: "draft" }] as (FilingState | undefined)[]) {
        const { a, pairs, seen } = await phone(on, state);
        const other = a.lists().log[1];
        const was = a.lists().pages[0];
        assert.equal(await take(a, pairs, seen, o), "remembered");
        const { log, pages, filing } = a.lists();
        const [r, d] = [log[0], pages[0].draft] as unknown as Record<string, unknown>[];
        const key = CASE_FIELD[o.field];
        assert.deepEqual([r[key], d[key]], [o.value, o.value]);
        // S-522: beside the word, only what it took the place of.
        const respelled = [replacedBy((seen as never)[key], o)];
        assert.deepEqual({ ...log[0], [key]: null }, { ...seen, [key]: null, respelled });
        const { respelled: _, ...draft } = { ...pages[0].draft, [key]: null } as AcgmeCase;
        assert.deepEqual({ ...pages[0], draft }, { ...was, updatedAt: later(1).toISOString(), draft: { ...was.draft, [key]: null } });
        assert.equal(log[1], other);
        assert.deepEqual([minimumsCountedBy(log[0]), caseProblems(log[0])], [minimumsCountedBy(seen), caseProblems(seen)]);
        assert.deepEqual(filing[ID], state);
        assert.deepEqual(pairs.snapshot().data, [o.pair]);
        assert.equal(same((await PHONES[on](a.disk)).lists()), same(a.lists()), "and it is saved");
      }
  });

  test(`S-358, ${on}: a case with no page takes the word in the log alone; one word for two is not remembered`, async () => {
    const { a, pairs, seen } = await phone(on, undefined, { page: false });
    assert.equal(await take(a, pairs, seen, { field: "vascularAccess", value: ["Access A"] }), "saved");
    assert.deepEqual((a.lists().log[0] as { vascularAccess: string[] }).vascularAccess, ["Access A"]);
    assert.deepEqual([a.lists().pages, pairs.snapshot().data], [[], []]);
  });

  test(`S-358, ${on}: a case that is or may be on ACGME, a sample, or one edited meanwhile is not written (D-13)`, async () => {
    const refused = async (p: Awaited<ReturnType<typeof phone>>, sent = () => false, what = "") => {
      const before = same(p.a.lists());
      assert.equal(await take(p.a, p.pairs, p.seen, SITE, sent), "refused", what);
      assert.equal(same(p.a.lists()), before, what);
      assert.deepEqual(p.pairs.snapshot().data, [], what);
    };
    const changed = { ...filed(), status: "changed" } as FilingState;
    for (const s of [submitted, filed(), changed, heldBy, byWord]) await refused(await phone(on, s), undefined, s.status);
    await refused(await phone(on, undefined, { log: { ...lined, sample: true } }), undefined, "sample");
    await refused(await phone(on), () => true, "may be sent");
    await refused(await phone(on, undefined, { filedAt: NOW.toISOString() }), undefined, "page filed");
    // Edited, or submitted, in the same queue just before.
    const p = await phone(on);
    const edit = p.a.log.update((l) => l.map((r) => (r.caseId === ID ? { ...r, attending: "Attending B" } : r)));
    assert.equal(await take(p.a, p.pairs, p.seen, SITE), "refused");
    await edit;
    assert.deepEqual([p.a.lists().log[0].site, p.a.lists().log[0].attending], ["Main OR", "Attending B"]);
    const q = await phone(on);
    const tap = q.a.filing.update((s) => ({ ...s, [ID]: submitted }));
    assert.equal(await take(q.a, q.pairs, q.seen, SITE), "refused");
    await tap;
    assert.equal(q.a.lists().log[0].site, "Main OR");
  });

  test(`S-358, ${on}: a refused case write leaves the case and the pairs as they were; a refused pair leaves the case saved`, async () => {
    const { a, pairs, seen } = await phone(on);
    const before = same(a.lists());
    a.raw.refuse = () => true;
    await assert.rejects(take(a, pairs, seen, SITE));
    a.raw.refuse = (_, __, key) => on === "old stores" && !!recordNumber(key);
    assert.equal(same(a.lists()), before);
    assert.equal(same((await PHONES[on](a.disk.clone())).lists()), before);
    assert.deepEqual([pairs.snapshot().data, await pairs.raw()], [[], null]);
    pairs.update = async () => {
      throw new Error("full");
    };
    assert.equal(await take(a, pairs, a.lists().log[0], SITE), "saved");
    assert.equal(a.lists().log[0].site, SITE.value);
  });
}

test("S-358, old stores: with the case pages or the filing record unreadable, nothing is written", async () => {
  for (const list of ["pages", "filing"] as const) {
    const disk = await oldPhone({ pages: [page("p1", ID)], log: [lined], filing: {} });
    await new IosStorage(disk).setItem(OLD_KEYS[list], "{not json");
    const a = await PHONES["old stores"](disk);
    const pairs = new Store<Pair[]>(a.storage, "gas:acgme-spellings:v1", [], isPairs);
    const before = same(a.lists());
    await assert.rejects(take(a, pairs, a.lists().log[0], SITE), /Storage is unavailable/, list);
    assert.equal(same(a.lists()), before);
    assert.deepEqual(pairs.snapshot().data, []);
  }
});
