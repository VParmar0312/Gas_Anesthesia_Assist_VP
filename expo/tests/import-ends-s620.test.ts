/**
 * S-605 to S-607, S-620 to S-622: the last ends of the list import. Real screens over real stores. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { classifyHeader, readCaseList } from "../content/acgme/caseImport";
import { type AcgmeCase, asGiven, caseProblems } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import { describeRemoved, notKept } from "../content/acgme/listCells";
import { moveToTrash } from "../content/acgme/trash";
import * as logListsModel from "../features/log/logListsModel";
import { addRows, confirmLogged } from "../services/workspaceLog";
import cells from "./fixtures/import-cells-s620.json";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn } from "./helpers/screen";

const DAY = "2026-12-23";
type Data = ReturnType<typeof appStores>["data"];
type Procedure = Extract<AcgmeCase, { kind: "procedure" }>;

async function open(t: TestContext, log: AcgmeCase[] = [], disk = new Disk()) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 23, 12) });
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.acgmeCaseStore.update(() => log);
  return data;
}
function importer(data: Data) {
  const s = screen("features/CaseImport.tsx", data, { "features/QuickLog": { localDate: () => DAY }, "features/log/logListsModel": logListsModel, "features/log/DatesQuestion": DRAWN });
  const draw = () => s.draw();
  return {
    draw,
    question: () => draw().find((n) => n.type === "OnAcgmeQuestion")?.props,
    checks: (label: string) => draw().filter((n) => n.type === "Check" && n.props.label === label).map((n) => n.props),
    go: () => draw().find((n) => n.type === "AsyncButton" && /^(Add|Mark) \d/.test(n.props.title))?.props,
    cards: () => draw().filter((n) => n.type === "Card").map(textIn),
    note: () => draw().filter((n) => n.type === "Notice").map(textIn).join(" "),
    read: async (text: string) => {
      draw().find((n) => n.type === "Field")!.props.onChange(text);
      await press(draw(), "Read the list");
    },
  };
}
const logOf = (data: Data) => data.acgmeCaseStore.snapshot().data as Procedure[];
const ctx = { yearInProgram: 2 as const, site: "Last site", attending: "Last attending", today: DAY };
const read = (text: string, log: AcgmeCase[] = [], more: object = {}) => readCaseList(text, log, { ...ctx, ...more });
const here = (caseId: string, procedure: string, more: object = {}) => row(caseId, "2026-12-01", { procedure, attending: "Attending B", ...more } as Partial<AcgmeCase>);
const HEAD = "Date,Age,Procedure,Anesthesia,ASA,Site,Attending";
const line = (procedure: string, asa = 2, attending = "Attending B", site = "Main OR") => `2026-12-01,45,${procedure},General,${asa},"${site}","${attending}"`;
const list = (...lines: string[]) => [HEAD, ...lines].join("\n");
const table = (head: string, ...rows: string[]) => [`Date,Procedure,${head}`, ...rows.map((r) => `2026-12-01,TKA,${r}`)].join("\n");

type Cells = Record<"site" | "attending", { refuse: string[]; keep: string[] }>;
const wrongIn = (set: Cells) =>
  (["site", "attending"] as const).flatMap((field) => [
    ...set[field].refuse.filter((c) => !notKept(field, c).length).map((c) => `kept in ${field}: ${c}`),
    ...set[field].keep.filter((c) => notKept(field, c).length).map((c) => `refused in ${field}: ${c}`),
  ]);

test("S-620, S-621: on 200 cells written before the rule no patient's is kept, and nothing is refused that was not before", () => {
  assert.deepEqual([cells.site, cells.attending].map((x) => [x.refuse.length, x.keep.length]), [[43, 78], [37, 42]]);
  // Scored once, 23 Dec 2026: before, 65 of a patient were kept and 10 others refused, these 5 among them ("Mother Baby Unit" until S-427).
  assert.deepEqual(wrongIn(cells), ["Cook County", "WakeMed Cary", "Cooper Camden", "Jefferson Einstein", "John Hunter"].map((c) => `refused in site: ${c}`));
});

const SITES = ["Parkland John Smith", "newborn girl Smith", "BB Smith", "Smith twin A"];
const ATTENDINGS = ["Okafor for John Smith", "Okafor, Mr. Smith", "Okafor newborn Smith"];

test("S-620 close test: a patient's name after a place or after the attending comes in empty and owed, is counted, and is stored nowhere", async (t) => {
  const disk = new Disk();
  const data = await open(t, [row("G-22222", "2026-11-02", { site: "VA", attending: "Attending Z" })], disk);
  const s = importer(data);
  await s.read(list(...[...SITES, "newborn"].map((x, i) => line(`Case ${i}`, 2, "Dr. Okafor", x)), ...[...ATTENDINGS, "newborn"].map((x, i) => line(`Other ${i}`, 2, x, "Parkland")), line("Last", 2, "Smith, John", "Parkland North"), line("Two", 2, "Okafor / Patel")));
  const [sum, ...cards] = s.cards();
  assert.match(sum, /Removed from other cells: 9 names/);
  for (const card of cards.slice(0, 5)) assert.match(card, /Dr\. Okafor · site to set.*The list’s site was not kept/);
  for (const card of cards.slice(5, 9)) assert.match(card, /attending to set · Parkland.*The list’s attending was not kept/);
  s.question()!.onAnswer("No");
  await s.go()!.action();
  const added = logOf(data).slice(1);
  assert.deepEqual(added.map((c) => c.site), [...Array(5).fill(""), ...Array(5).fill("Parkland").with(4, "Parkland North"), "Main OR"]);
  assert.deepEqual(added.map((c) => c.attending), [...Array(5).fill("Dr. Okafor"), ...Array(4).fill(""), "Smith, John", "Okafor / Patel"]);
  assert.ok(caseProblems(added[0]).includes("Site") && caseProblems(added[5]).includes("Attending"));
  // Without the Gas IDs, which are drawn at random and can hold "BB".
  assert.doesNotMatch(JSON.stringify([disk.manifest, [...disk.files]]).replace(/G-[2-9A-HJ-NP-Z]{5}/g, ""), /newborn|twin|BB|Mr\.|for John/);
});

test("S-620, S-621: the cells of the two rows, and places that were refused before", () => {
  const set: Cells = {
    site: {
      refuse: [...SITES, "newborn", "Smith J", "Qi Ng", "Smith Austin", "Smith", "OR 3 Smith", "St. Mary's John Baker", "Baby Smith", "Main x4412"],
      keep: ["Parkland North", "Ward 3-F", "M5", "Pavilion M 4", "UCLA Ronald Reagan", "Out Patient Surgery", "Newborn nursery", "Twin Falls", "Fort Smith", "Santa Barbara Cottage", "UC Davis", "Moffitt B", "Level C", "Trauma A", "Memorial Hermann Katy", "St. Thomas Midtown", "Women & Infants", "Smith Tower"],
    },
    attending: {
      refuse: [...ATTENDINGS, "newborn", "Okafor 3/14", "Okafor x4412", "Doe (67)", "Jane Doe female", "Okafor for Smith", "Okafor / twin B", "Okafor on John Smith", "Okafor/67", "Lee MD for Ms. Ortega", "Okafor 44120"],
      keep: ["Attending 3", "Attending 31", "Okafor CA-3", "Smith (OR 12)", "Okafor OR 4F", "Okafor / Patel", "Smith, John", "Okafor for Dr. Patel", "Okafor covering for Patel", "Okafor for OB", "Okafor on call", "Okafor / Ms. Ortega CRNA", "Okafor 7-3", "Okafor until 1500", "Okafor 24/7", "Okafor 50%", "Okafor 1:2", "Okafor 2", "Dr. BB King", "Dr. Newborn", "Okafor OR 3/4"],
    },
  };
  assert.deepEqual(wrongIn(set), []);
  assert.deepEqual(["Doe (67)", "Okafor 3/14", "Okafor x4412", "Okafor 44120"].map((c) => describeRemoved(notKept("attending", c))), ["1 age", "1 date", "1 contact detail", "1 record or ID number"]);
  assert.deepEqual([notKept("site", "Out Patient Surgery", true), notKept("site", "Grace Hopper", true), notKept("site", "BB Smith", true).length], [[], [], 1], "of a site already in Gas");
});

test("S-622 close test: an identifier that an older version kept is not the default of a blank cell, nor a name to leave in an operation", async (t) => {
  const old = row("G-22222", "2026-11-02", { site: "BB Smith", attending: "Jane Doe 67F MRN 123456" });
  const data = await open(t, [old]);
  const s = importer(data);
  await s.read(list(line("TKA for Jane Doe", 2, "", "")));
  assert.match(s.cards()[1], /^TKA(?! for).*attending to set · site to set/);
  assert.doesNotMatch(s.cards()[1], /not kept/, "the list gave none");
  s.question()!.onAnswer("No");
  await s.go()!.action();
  const added = logOf(data)[1];
  assert.deepEqual([added.site, added.attending, caseProblems(added).filter((x) => x === "Site" || x === "Attending").length], ["", "", 2]);
  assert.doesNotMatch(JSON.stringify(added), /Jane|Doe|Smith|123456/);
  // A site and an attending that today's rule keeps are offered as before, also a hospital's name that the resident typed.
  const good = [row("G-22222", "2026-11-02", { site: "Memorial Hospital", attending: "Dr. Okafor" })];
  assert.deepEqual(read(list(line("TKA", 2, "", "")), good, good[0]).rows.map((r) => [r.draft.site, r.draft.attending]), [["Memorial Hospital", "Dr. Okafor"]]);
});

test("S-620, S-621: a name after a place written with \"&\", an initial, or a surname that is a place's word too is no part of a place", () => {
  const refuse = ["L&D Maria Hernandez", "L&D Smith", "L & D: Grace Kowalczyk", "Brigham & Women's Maria Hernandez", "Women's & Children's J. Smith", "Main OR J. Smith", "MGH J. Smith", "Riverside J Smith"].concat(
    ["Main OR Linda Park", "PACU Susan Hill", "ICU Robert Day", "St. Mary's James Woods", "L&D Linda Park", "Main OR Linda B. Park", "OB & Linda Park", "OB & Smith", "PACU Linda Jackson", "ICU Michael Harris", "Main OR J. Whitlock"],
  );
  const keep = ["L&D", "L & D 4", "OB/L&D", "Brigham & Women's", "Brigham & Women's Faulkner", "Baylor Scott & White", "Scott & White Temple", "Women & Infants", "Women's & Children's", "NYC H&H Jacobi", "Labor & Delivery", "OR 3 & 4"].concat(
    ["Univ. of N. Carolina", "Lincoln Park", "Kaiser Baldwin Park", "UNC Chapel Hill", "Swedish Cherry Hill", "HCA Orange Park", "AdventHealth Winter Park", "Advocate Park Ridge", "MUSC Shawn Jenkins", "Ng Teng Fong", "UVA Martha Jefferson"],
  );
  assert.deepEqual(wrongIn({ site: { refuse, keep }, attending: { refuse: [], keep: [] } }), []);
});

test("S-620: a second person whom the attending's cell calls the patient after the name is the patient", () => {
  const refuse = ["Okafor / John Smith (patient)", "Okafor (Maria Gomez, patient)", "Linda Park (patient)", "Okafor / Tran - patient", "Okafor / John Smith (pt)", "Okafor / Tran, Pt"];
  const keep = ["Lee, PT", "Lee PT", "Lee (PT)", "lee, pt", "Okafor outpatient", "Okafor (inpatient)", "Okafor, in-patient", "Okafor out patient"];
  assert.deepEqual(wrongIn({ site: { refuse: [], keep: [] }, attending: { refuse, keep } }), []);
});

const owed = (c: AcgmeCase) => (asGiven(c).ageBand as string) || "owed";
const bands = (head: string, ...rows: string[]) => read(table(head, ...rows)).rows.map((r) => owed(r.draft));
const [NEW, INFANT, CHILD, ADULT, OLD] = ["<3 months", "3 months to <3 years", "3 to <12 years", "12 to <65 years", "≥65 years"];

test("S-606 close test: an age is read with the unit of its own column, on every row, or is owed", async (t) => {
  for (const h of ["Age Units", "Age Unit", "AGE_UNIT", "Age (units)", "Unit of Age", "Age UOM", "Units", "Unit", "Y/M", "Age Type"])
    assert.deepEqual(bands(`Age,${h}`, "8,months", "10,days", "8,years", "72,yrs", "6,wks"), [INFANT, NEW, CHILD, OLD, NEW], h);
  assert.deepEqual(bands("Age Units,Age", "mo,8", "y,8"), [INFANT, CHILD], "in either order");
  assert.deepEqual(bands("Age,Age Units", ...["2,months", "3,months", "11,mo.", "12,Month(s)", "35,m", "36,m", "0,days", "88,d", "90,days", "92,d", "12,weeks", "13,weeks", "14,wk", "0,years", "1,y", "64,Y", "65,YO"]), [NEW, INFANT, INFANT, INFANT, INFANT, CHILD, NEW, NEW, "owed", INFANT, NEW, "owed", INFANT, "owed", INFANT, ADULT, OLD]);
  assert.deepEqual(bands("Age,Age Units", "8,months", "8,", "8,decades", "8,"), [INFANT, "owed", "owed", "owed"], "a unit missing or not known is no guess");
  // The age cell's own unit: alone, the same, or another.
  assert.deepEqual(bands("Age,Age Units", "8 mo,", "8 mo,months", "8 mo,years", "2 months 29 days,months", "2 months 29 days,", "8 F,months", "72 F,years", "72yoF,"), [INFANT, INFANT, "owed", NEW, NEW, INFANT, OLD, OLD]);
  assert.deepEqual(bands("Age (years),Age Units", "8,months", "8,years"), ["owed", CHILD], "the header says another");
  assert.deepEqual(bands("Age,Patient Age Units", "8,months"), ["owed"], "a column that is dropped unread");
  assert.deepEqual(bands("Age (years),Age (months)", "0,8", "3,36", "3,40", "67,3", "5,0", "1,1", "2,11", ",8", "8,", "5,24"), [INFANT, CHILD, CHILD, OLD, CHILD, INFANT, INFANT, INFANT, CHILD, "owed"], "two columns of age: the months in all, or those left over");
  assert.deepEqual(bands("Age (months),Age (years)", "8,0", "3,67"), [INFANT, OLD]);
  // Of two ages only the case's own gives the band, whichever stands first.
  for (const h of ["Maternal Age", "Mother's Age", "Gestational Age", "Bone Age", "Age at diagnosis"]) {
    assert.deepEqual(bands(`Age,${h}`, "0,31", ",38", "67,60", "10 days,31"), ["owed", "owed", OLD, NEW], h);
    assert.deepEqual(bands(`${h},Age`, "31,0", "38,", "60,67", "31,10 days"), ["owed", "owed", OLD, NEW], `${h} first`);
    assert.deepEqual(bands(`Age,Age Units,${h}`, "5,,31", "70,,60", "10,days,31"), ["owed", "owed", NEW], `${h} after the units`);
    assert.deepEqual(bands(`${h},ASA`, "31,2"), ["owed"], `${h} alone`);
  }
  // A column of another thing beside the age is not one of units.
  for (const [h, x] of [["Unit", "4 West"], ["Sex", "M"], ["State", "MO"], ["Year", "3"]]) assert.deepEqual(bands(`Age,${h}`, `45,${x}`), [ADULT], h);
  assert.deepEqual(bands("Age,Unit", "45,Day", "50,Day"), ["owed", "owed"], "a day surgery unit or days");
  assert.deepEqual(bands("Age,", "45,M", "50,M"), [ADULT, ADULT], "two men under no header");
  assert.deepEqual(bands("Age,Units", "8,months", "5,N/A", "8,years"), [INFANT, "owed", CHILD], "one word not known");
  assert.deepEqual(bands("Age (unit)", "8 mo", "45 y"), [INFANT, ADULT], "the age itself");
  // A row whose cells are out of place does not turn the units off for the others.
  assert.deepEqual(read("Date,MRN,Age,Age Units\n2026-12-01,1,8,months\n2026-12-01,2,x,8,months\n2026-12-01,3,9").rows.map((r) => [r.skip, r.draft.ageBand]), [[undefined, INFANT], ["not read", ADULT], ["not read", ADULT]]);
  assert.deepEqual(bands("Age", "8", "8 mo", "2 months 29 days", "10 days", "39 weeks", "0", "72 yo F", "8 M"), [CHILD, INFANT, NEW, NEW, "owed", "owed", OLD, CHILD]);
  assert.equal(classifyHeader("Age Units"), "age unit");

  const data = await open(t);
  const s = importer(data);
  await s.read(table("Age,Age Units,ASA", "8,months,2", "8,,2"));
  assert.match(s.cards()[0], /Age → age, Age Units → age unit, ASA → asa/);
  assert.match(s.cards()[1], /3 months to <3 years/);
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  assert.deepEqual(logOf(data).map((c) => [owed(c), caseProblems(asGiven(c)).includes("Patient age band")]), [[INFANT, false], ["owed", true]]);
});

test("S-605 close test: the only column of a place, an operation or a technique is another than the case's own: the field is empty and owed", async (t) => {
  for (const h of ["Postop Location", "Post-op location", "Referring Hospital", "Referral Site", "Fracture Site", "Previous Hospital"]) {
    const { rows, columns } = read(table(h, "Elsewhere"));
    assert.deepEqual([rows[0].draft.site, rows[0].blank?.site, rows[0].lost, columns[2].as], ["", "", [], "ignored"], h);
    assert.equal(read(table(`${h},Site`, "Elsewhere,Main OR")).rows[0].draft.site, "Main OR", h);
  }
  for (const h of ["Previous Surgery", "Prior Procedure", "Past Surgery"]) {
    const only = `Date,${h}\n2026-12-01,CABG`;
    assert.deepEqual([read(only).rows[0].draft.procedure, read(only).rows[0].draft.kind === "procedure" && (read(only).rows[0].draft as Procedure).category], [undefined, undefined], h);
    assert.equal(read(`Date,${h},Procedure\n2026-12-01,CABG,TKA`).rows[0].draft.procedure, "TKA", h);
  }
  assert.deepEqual((read(table("Previous Anesthesia", "Spinal")).rows[0].draft as Procedure).anesthesia, []);
  // Its own words, or none that say another: read as before.
  for (const [h, site] of [["Hospital", "Main OR"], ["Home Hospital", "Main OR"], ["Service Location", "Main OR"]]) assert.equal(read(table(h, site)).rows[0].draft.site, site, h);
  for (const h of ["Postop Procedure", "Scheduled Procedure", "Surgery"]) assert.equal(read(`Date,${h}\n2026-12-01,CABG`).rows[0].draft.procedure, "CABG", h);
  assert.equal(read(table("Attending", "Dr. Okafor")).rows[0].draft.site, "Last site", "a list with no such column");
  const s = importer(await open(t, [row("G-22222", "2026-11-02", { site: "VA", attending: "Attending Z" })]));
  await s.read(table("Postop Location", "Floor 5"));
  assert.doesNotMatch(s.cards()[0], /Postop/, "not said to be read as the site");
  assert.match(s.cards()[1], /site to set/);
  assert.doesNotMatch(s.cards()[1], /Floor 5|VA/);
});

test("S-607 close test: a logged case edited so that it equals a row to add is named on that row, before Add asks", async (t) => {
  const start = [here("G-22222", "Lap chole"), here("G-33333", "Knee scope", { asa: 4 })];
  const data = await open(t, start);
  const s = importer(data);
  await s.read(list(line("Hernia repair"), line("Knee scope"), line("EGD")));
  assert.doesNotMatch(s.cards()[1], /log/);
  assert.match(s.cards()[2], /Similar case already in your log: Knee scope .*ASA 4/);
  s.question()!.onAnswer("Yes, all");
  await confirmLogged(data.caseRecords, start[0], { ...start[0], procedure: "Hernia repair" } as AcgmeCase);
  await confirmLogged(data.caseRecords, start[1], { ...start[1], asa: 2 } as AcgmeCase);
  const ASKS = "Add will ask you about it first\\.";
  assert.match(s.cards()[1], new RegExp(`Looks like a case already in your log: Hernia repair .*\\. ${ASKS}`));
  assert.match(s.cards()[2], new RegExp(`Looks like a case already in your log: Knee scope .*ASA 2.*\\. ${ASKS}`));
  assert.doesNotMatch(s.cards()[2], /discard this list/);
  assert.doesNotMatch(s.cards()[3], /log/);
  assert.deepEqual([s.go()!.title, s.question()!.answer], ["Add 3: all on ACGME", "Yes, all"], "only what is said follows the log");
  await s.go()!.action();
  assert.match(s.note(), /^Not added yet: Hernia repair and 1 more/);
  assert.deepEqual([logOf(data).length, data.filingStore.snapshot().data], [2, {}], "nothing added, nothing marked on ACGME");
  await data.acgmeCaseStore.update(() => []);
  assert.match(s.cards()[1], /no longer in your log/);
});

test("S-607: a case logged since that is only like a row is named on it too, and one that a failed try saved is not", async (t) => {
  const data = await open(t);
  const s = importer(data);
  await s.read(list(line("Hernia repair"), line("Knee scope")));
  s.question()!.onAnswer("No");
  await addRows(data.caseRecords, [here("G-44444", "Hernia repair", { asa: 4 })]);
  assert.match(s.cards()[1], /Similar case already in your log: Hernia repair .*ASA 4.*\. Add will ask you about it first\./);
  await data.acgmeCaseStore.update(() => []);
  assert.doesNotMatch(s.cards()[1], /log/, "gone again");
  const change = data.caseRecords.change;
  data.caseRecords.change = async (f) => {
    await change.call(data.caseRecords, f);
    throw new Error("disk full");
  };
  await assert.rejects(async () => s.go()!.action(), /disk full/);
  data.caseRecords.change = change;
  assert.equal(logOf(data).length, 2);
  assert.doesNotMatch(s.cards().join(), /already in your log/);
});

test("S-607: Already in your log and In your Trash follow a delete, a restore and an emptied Trash", async (t) => {
  const start = [here("G-22222", "TKA"), here("G-33333", "EGD")];
  const data = await open(t, start);
  const s = importer(data);
  await s.read(acgmeCasesCsv([...start, here("G-44444", "Knee scope")], true));
  s.question()!.onAnswer("Yes, all");
  assert.match(s.cards()[0], /^1 to add · 2 already in your log/);
  const { cases, trash } = moveToTrash(logOf(data), [], "G-22222", new Date());
  await data.trashStore.update(() => trash);
  await data.acgmeCaseStore.update(() => cases);
  assert.match(s.cards()[0], /^1 to add · 1 already in your log · 1 in your Trash/);
  assert.match(s.cards()[1], /^In your Trash: TKA/);
  assert.match(s.cards()[2], /^Already in your log: EGD/);
  await data.trashStore.update(() => []);
  assert.match(s.cards()[0], /^1 to add · 1 already in your log · 1 skipped/);
  assert.match(s.cards()[1], /^Skipped: TKA.*Its case is no longer in Gas\. To add it, discard this list and read it again\./);
  assert.equal(s.go()!.title, "Add 1: on ACGME · mark 1 already in Gas", "it is not added without a word, and the one marked is the EGD");
  await data.acgmeCaseStore.update(() => start);
  assert.match(s.cards()[1], /^Already in your log: TKA/);
  // A row to add whose case comes in by a restore, and goes to the Trash.
  await addRows(data.caseRecords, [here("G-44444", "Knee scope")]);
  assert.match(s.cards()[3], /This case is in your log now\. Add will ask you about it first\./);
  const moved = moveToTrash(logOf(data), [], "G-44444", new Date());
  await data.trashStore.update(() => moved.trash);
  await data.acgmeCaseStore.update(() => moved.cases);
  assert.match(s.cards()[3], /This case is in your Trash now\. Add will ask you about it first\./);
});

test("S-607 close test: the same answer about the dates tapped again changes nothing; another one reads the list again", async (t) => {
  const s = importer(await open(t, [here("G-22222", "TKA", { date: "2026-05-12", asa: 4 })]));
  await s.read("Date,Age,Procedure,Anesthesia,ASA,Attending\n5/12/2026,45,TKA,General,2,Attending B\n6/12/2026,45,EGD,General,2,Attending B");
  const choice = () => s.draw().find((n) => n.type === "Choice")!.props;
  choice().onChange("month");
  s.checks("Same case: leave it out")[0].onPress();
  s.question()!.onAnswer("No");
  const before = [s.cards(), s.go()!.title];
  choice().onChange("month");
  assert.deepEqual([[s.cards(), s.go()!.title], s.question()!.answer, choice().value], [before, "No", "month"]);
  choice().onChange("day");
  assert.deepEqual([s.question()!.answer, choice().value], ["", "day"]);
});
