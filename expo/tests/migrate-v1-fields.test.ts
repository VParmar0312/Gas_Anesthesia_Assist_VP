/**
 * S-258: everything the v1.0.0 app saved with a case (its day, anesthesia type, category and procedures) reaches the
 * new case, as a form value where both lists say the same thing and in words to confirm everywhere else. The lists are
 * v1.0.0's own, kept verbatim in content/appstore. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { matchCard } from "../content/acgme/matchCard";
import { fromCaseRecord, olderWords, unmigrated } from "../content/acgme/migrate";
import { type AcgmeCase, caseProblems, needsConfirming, type ProcedureCase } from "../content/acgme/caseModel";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { acgmeCategories, anesthesiaTypes, proceduresList } from "../content/appstore/acgmeRequirements.v1";
import { type CaseRecord, deriveRequirements, isCases, mergeCases, migrateCases } from "../content/cases";
import { scene, SCENE_KEYS } from "../content/devScenes";
import { hasTechnique, loggedInV1 } from "../features/log/olderLogModel";
import * as caseLine from "../features/log/caseLine";
import * as logListsModel from "../features/log/logListsModel";
import * as olderLogModel from "../features/log/olderLogModel";
import { confirmLogged } from "../services/workspaceLog";
import { oldPhone } from "./helpers/cases";
import { appStores, screen, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";

const TYPES = anesthesiaTypes;
const CATEGORIES = acgmeCategories;
const PROCEDURES = proceduresList;

/** The form value each v1.0.0 value becomes; a value not named here must be in words. */
const AS_TYPE: Record<string, string> = {
  General: "General",
  "MAC/Sedation": "MAC / sedation",
  Spinal: "Spinal",
  Epidural: "Epidural",
  CSE: "Combined spinal-epidural",
};
/** A neuraxial placement is on the case when its anesthesia type already says it. */
const AS_NEURAXIAL: Record<string, string[]> = {
  "Epidural Placement": ["Epidural", "Combined spinal-epidural"],
  "Spinal Placement": ["Spinal", "Combined spinal-epidural"],
};

type V1 = {
  id: string; date: string; patientAge: number; asaClass: number; procedureType: string;
  acgmeCategory: string; anesthesiaType: string; procedures: string[]; notes: string; isEmergency: boolean;
};
const v1 = (over: Partial<V1> = {}): V1 => ({
  id: "1700000000000", date: "2026-03-17", patientAge: 44, asaClass: 2, procedureType: "Synthetic label",
  acgmeCategory: "Orthopedic", anesthesiaType: "General", procedures: [], notes: "", isEmergency: false, ...over,
});
const bring = (...raw: V1[]) => migrateCases(JSON.stringify(raw)).map((r) => fromCaseRecord(r)) as ProcedureCase[];

/** The v1.0.0 fields of one case that are neither on the new case nor in its list to confirm, as "field: value". */
function lost(old: V1, c: AcgmeCase): string[] {
  const words = needsConfirming(c).join("; ");
  const p = c.kind === "procedure" ? c : undefined;
  const type: string[] = p?.anesthesia ?? [];
  return [
    ...(c.date === old.date.slice(0, 10) ? [] : [`date: ${old.date}`]),
    ...(type.includes(AS_TYPE[old.anesthesiaType]) || words.includes(old.anesthesiaType)
      ? []
      : [`anesthesiaType: ${old.anesthesiaType}`]),
    ...(words.includes(`says ${old.acgmeCategory}`) ? [] : [`acgmeCategory: ${old.acgmeCategory}`]),
    ...old.procedures
      .filter(
        (x) =>
          !(AS_NEURAXIAL[x] ?? []).some((a) => type.includes(a)) &&
          !words.includes(x),
      )
      .map((x) => `procedure: ${x}`),
  ];
}

test("S-258: every value of v1.0.0's three lists is on the case or in words; none is lost", () => {
  assert.deepEqual([TYPES.length, CATEGORIES.length, PROCEDURES.length], [7, 14, 18]);
  const all = [
    ...TYPES.map((anesthesiaType) => v1({ anesthesiaType })),
    ...CATEGORIES.map((acgmeCategory) => v1({ acgmeCategory })),
    ...TYPES.flatMap((anesthesiaType) => PROCEDURES.map((x) => v1({ anesthesiaType, procedures: [x] }))),
    v1({ procedures: PROCEDURES }),
  ];
  for (const old of all) {
    const [c] = bring(old);
    assert.deepEqual(lost(old, c), [], JSON.stringify(old));
    assert.ok(isAcgmeCases([c]));
  }
});

test("S-258: a type maps only where both lists say the same thing; the others are asked and never General", () => {
  for (const anesthesiaType of TYPES) {
    const [c] = bring(v1({ anesthesiaType }));
    const target = AS_TYPE[anesthesiaType];
    assert.deepEqual(c.anesthesia, target ? [target] : [], anesthesiaType);
    assert.equal(caseProblems(c).includes("Anesthesia type"), !target, anesthesiaType);
  }
  const [local] = bring(v1({ anesthesiaType: "Local" }));
  assert.ok(needsConfirming(local).includes("Anesthesia type (your older log says Local)"));
  // Two form values fit a named block (single shot, continuous), so neither is picked.
  const [block] = bring(v1({ anesthesiaType: "Regional Block", procedures: ["Interscalene Block", "TAP Block"] }));
  assert.deepEqual(block.anesthesia, []);
  assert.ok(needsConfirming(block).includes("Anesthesia type (your older log says Regional Block)"));
  assert.ok(
    needsConfirming(block).includes(
      "Nerve block, single shot or continuous (your older log says Interscalene Block, TAP Block)",
    ),
  );
  // No category of the older list has exactly one match on the form, so none is filled in.
  for (const acgmeCategory of CATEGORIES) assert.equal(bring(v1({ acgmeCategory }))[0].category, undefined, acgmeCategory);
});

test("S-258: airway and line procedures are asked in words, never put on the case unseen", () => {
  const [c] = bring(v1({ procedures: PROCEDURES }));
  assert.deepEqual([c.airwayTechniques, c.vascularAccess, c.monitoring], [[], [], []]);
  for (const line of [
    "Airway (your older log says Intubation (DL), Intubation (VL), Intubation (Fiberoptic), LMA Placement)",
    "Lines (your older log says Arterial Line, Central Line (IJ), Central Line (Subclavian), Central Line (Femoral))",
  ])
    assert.ok(needsConfirming(c).includes(line), line);
});

test("S-258: a finished v1.0.0 case matches ACGME's page when the page offers none of Gas's own labels", () => {
  // Fields whose option words are not known yet (D-31): this page offers none of what Gas would put there.
  const unknown = new Set(fieldMap.fields.filter((f) => f.options === "page").map((f) => f.id));
  assert.ok(unknown.has("airwayTechnique") && unknown.has("vascularAccess"));
  for (const x of PROCEDURES) {
    const [c] = bring(v1({ procedures: [x] }));
    assert.deepEqual(lost(v1({ procedures: [x] }), c), [], x);
    const { reconcile: _, ...done } = { ...c, site: "Main OR", attending: "Attending A" };
    assert.deepEqual(caseProblems(done), [], x);
    const intended = intendedValues(done);
    const missing = intended.filter((f) => unknown.has(f.id) && f.value !== null);
    const card = matchCard(intended, {
      type: "filled",
      mapVersion: fieldMap.version,
      readBack: Object.fromEntries(intended.map((f) => [f.id, unknown.has(f.id) ? null : f.value])),
      notFound: [],
      notOffered: Object.fromEntries(missing.map((f) => [f.id, [f.value].flat() as string[]])),
    });
    assert.equal(card.ready, true, `${x}: ${card.summary}`);
  }
});

test("S-258: a placement the anesthesia type does not say is asked, not credited", () => {
  const [c] = bring(v1({ anesthesiaType: "General", procedures: ["Spinal Placement"] }));
  assert.deepEqual(c.anesthesia, ["General"]);
  assert.ok(needsConfirming(c).includes("Spinal Placement (in your older log, not in its anesthesia type)"));
  const [cse] = bring(v1({ anesthesiaType: "CSE", procedures: ["Spinal Placement", "Epidural Placement"] }));
  assert.ok(!needsConfirming(cse).some((x) => x.includes("Placement")));
});

test("S-258: the saved day is kept and not asked again; an unusable day keeps the month's wording", () => {
  const [c] = bring(v1({ date: "2026-03-17" }));
  assert.equal(c.date, "2026-03-17");
  assert.deepEqual(needsConfirming(c).slice(0, 3), ["Site", "Attending", "Year in program"]);
  const [r] = migrateCases(JSON.stringify([v1({ date: "2026-03" })]));
  const month = fromCaseRecord(r);
  assert.equal(month.date, "2026-03-01");
  assert.equal(needsConfirming(month)[0], "Case date (the older log kept only the month)");
  // A record moved to another month in this app no longer has v1.0.0's day.
  const [moved] = migrateCases(JSON.stringify([v1()]));
  assert.equal(fromCaseRecord({ ...moved, month: "2026-04" }).date, "2026-04-01");
});

test("S-258: what the v1.0.0 form preselected is kept and listed to confirm", () => {
  const [c] = bring(v1({ patientAge: 50, acgmeCategory: "General", anesthesiaType: "General" }));
  assert.deepEqual(c.anesthesia, ["General"]);
  assert.equal(c.ageBand, "12 to <65 years");
  for (const line of [
    "Patient age (your older log says 50, which it preselected)",
    "Anesthesia type (your older log says General, which it preselected)",
    "Procedure category (your older log says General, which it preselected)",
  ])
    assert.ok(needsConfirming(c).includes(line), line);
  const [chosen] = bring(v1({ anesthesiaType: "Spinal" }));
  assert.ok(!needsConfirming(chosen).some((x) => /preselected|^Anesthesia type/.test(x)));
});

test("S-258: a string outside the v1.0.0 lists passes the de-identifier and is never mapped", () => {
  const [c] = bring(
    v1({ anesthesiaType: "spinal by Mrs. Eleanor Vance", acgmeCategory: "MRN 00482913", procedures: ["constructor", "Dr. Eleanor Vance line"] }),
  );
  const words = needsConfirming(c).join("; ");
  assert.doesNotMatch(words, /Vance|00482913/);
  assert.match(words, /\[NAME\]/);
  assert.match(words, /constructor/);
  assert.deepEqual(c.anesthesia, []);
  assert.deepEqual([c.airwayTechniques, c.vascularAccess], [[], []]);
});

test("S-258: a record without the v1 field is brought in exactly as before", () => {
  const old: CaseRecord = {
    id: "r1", month: "2027-03", ageMonths: 600, asa: 3, emergency: true, procedure: "Synthetic label",
    techniques: [], credits: [], note: "", legacy: true,
  };
  assert.deepEqual(
    { ...fromCaseRecord(old), caseId: "" },
    {
      caseId: "", date: "2027-03-01", yearInProgram: 1, ageBand: "12 to <65 years", site: "", attending: "",
      procedure: "Synthetic label", note: "", legacyId: "r1", kind: "procedure", asa: 3, emergency: true,
      anesthesia: ["General"], category: undefined, lifeThreatening: "None", difficultAirway: "None",
      airwayTechniques: [], vascularAccess: [], monitoring: [],
      reconcile: ["Case date (the older log kept only the month)", "Site", "Attending", "Year in program", "Anesthesia type"],
    },
  );
  assert.equal(fromCaseRecord({ ...old, v1: { date: "2027-03-09" } }).date, "2027-03-09", "only the field changes it");
});

test("S-258: a record edited in this app keeps its day, and the resident's own answers win", () => {
  const [r] = migrateCases(JSON.stringify([v1({ anesthesiaType: "Regional Block", procedures: ["Arterial Line"] })]));
  const edited: CaseRecord = { ...r, legacy: undefined, techniques: ["spinal"] };
  const c = fromCaseRecord(edited) as ProcedureCase;
  assert.equal(c.date, "2026-03-17");
  assert.deepEqual(c.anesthesia, ["Spinal"]);
  assert.ok(needsConfirming(c).includes("Lines (your older log says Arterial Line)"));
  assert.ok(!needsConfirming(c).some((x) => x.startsWith("Anesthesia type")));
  const pain = fromCaseRecord({ ...edited, techniques: [], credits: ["pain"] });
  assert.equal(pain.kind, "pain");
  assert.ok(needsConfirming(pain).includes("Your older log also says: Regional Block, Orthopedic, Arterial Line"));
  assert.match(fileText("app/(tabs)/log/new-case.tsx"), /existing\?\.v1 \? \{ v1: existing\.v1 \} : \{\}/);
});

test("S-258: isCases takes records with and without the field, and refuses a malformed one", () => {
  const records = migrateCases(JSON.stringify([v1({ procedures: PROCEDURES })]));
  const [r] = records;
  const { v1: _, ...without } = r;
  assert.ok(r.v1);
  assert.ok(isCases([r, { ...without, id: "2" }]));
  assert.deepEqual(JSON.parse(JSON.stringify(records)), records);
  assert.ok(isCases(JSON.parse(JSON.stringify(records))));
  for (const bad of [
    null, [], "x", { date: "2026-02-30" }, { date: 5 }, { anesthesiaType: "x".repeat(121) }, { acgmeCategory: 1 },
    { procedures: "LMA" }, { procedures: [1] }, { procedures: Array(41).fill("x") },
  ])
    assert.equal(isCases([{ ...r, v1: bad }]), false, JSON.stringify(bad));
  // The migration's own output is always accepted, whatever the raw record holds.
  const odd = { ...v1(), anesthesiaType: 4, acgmeCategory: "x".repeat(500), procedures: [null, "", ...Array(60).fill("y")] };
  assert.ok(isCases(migrateCases(JSON.stringify([odd]))));
});

test("S-258: a backup written before the field merges with the same record that has it, and keeps the day", () => {
  const records = migrateCases(JSON.stringify([v1()]));
  assert.equal(records[0].v1?.date, "2026-03-17");
  const older = records.map(({ v1: _, ...r }) => r);
  assert.deepEqual(mergeCases(records, older), records);
  assert.deepEqual(mergeCases(older, records), records);
  assert.throws(() => mergeCases(records, [{ ...records[0], v1: { date: "2026-03-18" } }]));
  assert.throws(() => mergeCases(records, [{ ...older[0], asa: 5 }]));
});

test("S-258: the older log's line reads the day and what was logged, in one line", () => {
  const [r] = migrateCases(JSON.stringify([v1({ anesthesiaType: "Spinal", procedures: ["Spinal Placement", "Arterial Line"] })]));
  assert.equal(loggedInV1(r), "Tue 17 Mar · Spinal · Orthopedic · Arterial Line");
  assert.equal(loggedInV1({ ...r, month: "2026-04" }), "Spinal · Orthopedic · Arterial Line");
  const [general] = migrateCases(JSON.stringify([v1({ acgmeCategory: "General", procedures: ["Spinal Placement"] })]));
  assert.equal(loggedInV1(general), "Tue 17 Mar · General · Spinal Placement");
  assert.equal(loggedInV1({ ...r, v1: undefined }), "");
  assert.match(fileText("features/log/OlderHistory.tsx"), /\{logged \? <Txt muted>\{logged\}<\/Txt> : null\}/);
});

const progress = (records: CaseRecord[], cases: AcgmeCase[]) =>
  Object.fromEntries(
    deriveRequirements(records, cases).filter((r) => r.completed).map((r): [string, number] => [r.id, r.completed]),
  );

test("S-258: the v1 scene brings in 8 cases with no field lost, once, and Progress only gains what they prove", () => {
  for (const today of ["2026-12-17", "2027-01-31"]) {
    const raw = scene("v1", today)[SCENE_KEYS.legacy];
    const old = JSON.parse(raw) as V1[];
    const records = migrateCases(raw);
    const cases = unmigrated(records, []).map((r) => fromCaseRecord(r));
    assert.equal(cases.length, 8);
    assert.ok(isAcgmeCases(cases));
    const gone = old.flatMap((o, i) => lost(o, cases[i]).map((x) => `${o.id} ${x}`));
    assert.equal(gone.length, 0, `${today}: ${gone.length} lost\n${gone.join("\n")}`);
    assert.deepEqual(unmigrated(records, cases), [], "bringing in twice adds nothing");
    // Not brought in: nothing counts, as before. Brought in: the two spinals, the epidural and the 6-year-old, once.
    assert.deepEqual(progress(records, []), {});
    assert.deepEqual(progress(records, cases), { p12: 1, epidural: 1, spinal: 2 });
  }
});

test("S-258: bringing in never lowers a count, whatever type and procedure v1.0.0 saved", () => {
  for (const anesthesiaType of TYPES)
    for (const x of PROCEDURES) {
      const records = migrateCases(JSON.stringify([v1({ anesthesiaType, procedures: [x] })]));
      const before = progress(records, []);
      const after = progress(records, records.map((r) => fromCaseRecord(r)));
      for (const [id, n] of Object.entries(before)) assert.ok((after[id] ?? 0) >= n, id);
      // Credit comes from the type the resident chose, never from a placement alone; a case counts once a minimum.
      const neuraxial = { Spinal: { spinal: 1 }, Epidural: { epidural: 1 }, CSE: { epidural: 1, spinal: 1 } }[anesthesiaType];
      assert.deepEqual(after, neuraxial ?? {}, `${anesthesiaType} + ${x}`);
    }
});

test("S-322: a case brought in with an arterial line still says so in the log after its details are saved, until it has lines of its own", async (t) => {
  const records = migrateCases(JSON.stringify([v1({ procedures: ["Arterial Line", "LMA Placement", "TAP Block"] })]));
  const c = fromCaseRecord(records[0]) as ProcedureCase;
  const { data } = appStores(t, await oldPhone({ pages: [], log: [c], filing: {} }));
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.caseStore.update(() => records);
  const list = screen("features/CaseList.tsx", data, {
    "features/log/logListsModel": logListsModel,
    "features/log/caseLine": caseLine,
    "features/log/QuickLog": { useQuickLog: () => null },
    "components/ui/usePagedCount": { usePagedCount: (_: string, n: number) => [n, () => {}] },
  });
  list.draw("default", {}).find((n) => n.props.title === "Logged (1)")!.props.onPress();
  const said = () => list.draw("default", {}).filter((n) => n.type === "Txt").map(textIn).filter((x) => x.startsWith("Older log"));
  const { reconcile: _, ...rest } = c;
  await confirmLogged(data.caseRecords, data.acgmeCaseStore.snapshot().data[0], { ...rest, site: "Main OR", attending: "Attending A", anesthesia: ["General"] } as AcgmeCase);
  const saved = () => data.acgmeCaseStore.snapshot().data[0] as ProcedureCase;
  assert.deepEqual([saved().reconcile, caseProblems(saved())], [undefined, []], "saved whole");
  assert.deepEqual(said(), ["Older log: Arterial Line, LMA Placement"]);
  await data.acgmeCaseStore.update(() => [{ ...saved(), vascularAccess: ["Arterial line"] }]);
  assert.deepEqual(said(), ["Older log: LMA Placement"]);
  assert.deepEqual([olderWords({ ...saved(), legacyId: undefined }, records), olderWords(saved(), [])], [[], []]);
});

test("S-323: in the v1 dev scene the older log's Spinal chip lists the 2 spinals, and each other chip the cards that read so", async (t) => {
  const records = migrateCases(scene("v1", "2026-12-22")[SCENE_KEYS.legacy]);
  const { data } = appStores(t, await oldPhone({ pages: [], log: [], filing: {} }));
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.caseStore.update(() => records);
  const list = screen("features/log/OlderHistory.tsx", data, {
    "features/log/olderLogModel": olderLogModel,
    "components/ui/usePagedCount": { usePagedCount: (_: string, n: number) => [n, () => {}] },
  });
  const draw = () => list.draw("OlderHistory");
  draw().find((n) => n.props.title === `Older log (${records.length})`)!.props.onPress();
  const listed = (chip: string) => {
    draw().find((n) => n.props.label === "History filter")!.props.onChange(chip);
    return draw().filter((n) => n.type === "Txt" && n.props.bold).map(textIn).sort();
  };
  assert.deepEqual(listed("spinal"), ["Cesarean delivery", "Total knee arthroplasty"]);
  assert.deepEqual(listed("epidural"), ["Labor epidural"]);
  assert.deepEqual(listed("block"), ["Shoulder arthroscopy"]);
  assert.deepEqual(listed("sedation"), ["Cataract extraction"]);
  assert.deepEqual(listed("general"), ["Craniotomy", "Lap chole", "Tonsillectomy"]);
  assert.equal(listed("all").length, records.length);
  const [cse] = migrateCases(JSON.stringify([v1({ anesthesiaType: "CSE", acgmeCategory: "General", procedures: ["Femoral Block"] })]));
  assert.deepEqual(["general", "sedation", "spinal", "epidural", "block"].map((x) => hasTechnique(cse, x)), [false, false, true, true, true]);
  assert.ok(hasTechnique({ ...cse, v1: undefined, techniques: ["general"] }, "general"));
});
