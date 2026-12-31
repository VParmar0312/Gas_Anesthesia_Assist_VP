/**
 * S-565 to S-569: a pasted list is read as it was written: whose name a column has, a site that Gas may not keep, a date that
 * can be two days, and a logged case that a row may be after a correction. Real screen over real stores. Synthetic data only.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { classifyHeader, likeCases, readCaseList, similarCases } from "../content/acgme/caseImport";
import { type AcgmeCase, caseProblems } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import { type DateOrder, listDays } from "../content/acgme/listDays";
import { countedCases, progressLog } from "../content/cases";
import * as logListsModel from "../features/log/logListsModel";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, press, screen, textIn } from "./helpers/screen";
import { yardsticks } from "./helpers/speed";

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
  const part = (type: string) => draw().find((n) => n.type === type)?.props;
  return {
    draw,
    question: () => part("OnAcgmeQuestion"),
    checks: (label: string) => draw().filter((n) => n.type === "Check" && n.props.label === label).map((n) => n.props),
    go: () => draw().find((n) => n.type === "AsyncButton" && /^(Add|Mark) \d/.test(n.props.title))?.props,
    cards: () => draw().filter((n) => n.type === "Card").map(textIn),
    all: () => draw().map(textIn).join("\n"),
    read: async (text: string) => {
      if (draw().some((n) => n.props.title === "Discard")) await press(draw(), "Discard");
      draw().find((n) => n.type === "Field")!.props.onChange(text);
      await press(draw(), "Read the list");
    },
  };
}
const logOf = (data: Data) => data.acgmeCaseStore.snapshot().data as Procedure[];
const readyOf = (data: Data) =>
  readyToFile(logOf(data), data.filingStore.snapshot().data, requiredReviews(data.workspaceStore.snapshot().data), DAY).map((c) => c.caseId);
const ctx = { yearInProgram: 2 as const, site: "Last site", attending: "Last attending", today: DAY };
const read = (text: string, log: AcgmeCase[] = [], order?: DateOrder) => readCaseList(text, log, ctx, undefined, [], undefined, [], order);
const here = (caseId: string, procedure: string | undefined, more: object = {}) =>
  row(caseId, "2026-12-01", { procedure, attending: "Attending B", ...more } as Partial<AcgmeCase>);
const HEAD = "Date,Age,Procedure,Anesthesia,ASA,Site,Attending";
const line = (procedure: string, asa = 2, attending = "Attending B") => `2026-12-01,45,${procedure},General,${asa},Main OR,${attending}`;
const list = (...lines: string[]) => [HEAD, ...lines].join("\n");

test("S-565 close test: a column headed Anesthesiologist is the attending; Anesthesia, Anesthesia type and Technique are the technique", () => {
  for (const h of ["Anesthesiologist", "Attending anesthesiologist", "Attending Anaesthesiologist", "Supervising anesthesiologist", "Anesthesia attending", "Staff", "Supervisor", "Supervising physician", "Case attending", "Attending name", "AttendingName", "Attending of record", "Consultant anaesthetist"]) {
    assert.equal(classifyHeader(h), "attending", h);
    const [r] = read(`Date,${h},Technique,Procedure\n2026-12-01,Dr Okafor,Spinal,TKA`).rows;
    assert.deepEqual([r.draft.attending, (r.draft as Procedure).anesthesia, r.draft.procedure], ["Dr Okafor", ["Spinal"], "TKA"], h);
  }
  for (const h of ["Anesthesia", "Anesthesia type", "Type of anesthesia", "Technique", "Anesthetic", "Type"]) {
    const [r] = read(`Date,Procedure,${h}\n2026-12-01,TKA,Spinal`).rows;
    assert.deepEqual([(r.draft as Procedure).anesthesia, r.draft.attending], [["Spinal"], "Last attending"], h);
  }
});

test("S-565: a header that is about the case, the anesthetic or another person takes no field's place", () => {
  for (const [h, as] of [
    ["Attending surgeon", "ignored"], ["Surgery attending", "ignored"], ["Anesthesia resident", "ignored"], ["Nurse anesthetist", "ignored"], ["CRNA", "ignored"], ["Attending ID", "ignored"],
    ["Anesthesia start", "ignored"], ["Anesthesia time", "ignored"], ["Airway technique", "ignored"], ["Surgical site", "ignored"], ["Block site", "ignored"],
    ["Procedure code", "ignored"], ["Case logged", "ignored"], ["Logged in ACGME", "ignored"], ["ACGME ID", "ignored"], ["Admission date", "ignored"], ["Date entered", "ignored"], ["End date", "ignored"],
    ["Case type", "category"], ["ACGME category", "category"], ["Case location", "site"], ["Surgery date", "date"], ["Procedure name", "procedure"], ["Hospital name", "site"], ["Site of service", "site"],
    // As before: these are read, and a patient's own are dropped.
    ["Case notes", "procedure"], ["Location", "site"], ["Year in program", "year"], ["Patient name", "dropped"], ["Medical record", "dropped"], ["Attending phone", "dropped"], ["Patient attending name", "dropped"],
  ] as const) assert.equal(classifyHeader(h), as, h);
  const [r] = read("Admission date,Surgery date,Attending,Anesthesiologist,Anesthesia start,Technique,Surgical site,Hospital,Age (months),Year\n2026-11-28,2026-12-01,Dr Surgeon,Dr Okafor,07:30,Spinal,Left knee,Main OR,6,2026").rows;
  assert.deepEqual(
    [r.draft.date, r.draft.attending, (r.draft as Procedure).anesthesia, r.draft.site, r.draft.ageBand, r.draft.yearInProgram],
    ["2026-12-01", "Dr Okafor", ["Spinal"], "Main OR", "3 months to <3 years", 2],
  );
  assert.equal(read("Date,Year\n2026-12-01,2023").rows[0].draft.yearInProgram, 2, "a calendar year is no year in program");
  assert.match(read("Date,Age (weeks)\n2026-12-01,6").rows[0].draft.reconcile!.join(), /confirm age band/);
});

/** A list of one row; headers and cells are parted by "|" here. */
const oneRow = (head: string, cells: string) => [head, cells].map((l) => l.split("|").join(",")).join("\n");

test("S-565: a column of notes about the attending is not read, and nothing written in it is stored", async (t) => {
  const NOTE = "Mrs Jane Testname MRN 1234567 difficult airway";
  for (const h of ["Anesthesiologist Notes", "Anesthesiologist's Notes", "Attending Notes", "Attending notes (free text)", "Attending Comments", "Faculty Comments", "Attending Feedback", "Attending Evaluation", "Faculty Evaluation", "Attending Remarks", "Attending Signature", "Supervisor Signature", "Anesthesiologist Assessment", "Discussed with attending", "Attending Instructions", "Attending free text", "Attending Summary", "Anesthesiologist details", "Attending present"]) {
    assert.equal(classifyHeader(h), "ignored", h);
    for (const [text, attending] of [
      [oneRow(`Date|Procedure|Attending|${h}`, `2026-12-01|TKA|Dr. Sleep|${NOTE}`), "Dr. Sleep"],
      [oneRow(`Date|Procedure|${h}|Attending`, `2026-12-01|TKA|${NOTE}|Dr. Sleep`), "Dr. Sleep"],
      [oneRow(`Date|Procedure|${h}`, `2026-12-01|TKA|${NOTE}`), "Last attending"],
    ]) {
      const { rows } = read(text);
      assert.equal(rows[0].draft.attending, attending, text);
      assert.doesNotMatch(JSON.stringify(rows), /Testname|1234567|difficult airway/, text);
    }
  }
  const disk = new Disk();
  const data = await open(t, [row("G-22222", "2026-11-02", { site: "VA", attending: "Attending Z" })], disk);
  const s = importer(data);
  await s.read(oneRow("Date|Procedure|Attending|Anesthesiologist Notes", `2026-12-01|TKA|Dr. Sleep|${NOTE}`));
  s.question()!.onAnswer("No");
  await s.go()!.action();
  assert.equal(logOf(data).at(-1)!.attending, "Dr. Sleep");
  assert.doesNotMatch(JSON.stringify([disk.manifest, [...disk.files], logOf(data)]), /Testname|1234567|difficult airway/);
});

test("S-565: of several columns with a person, the attending's own is read, whatever the order", () => {
  for (const [other, value] of [
    ["Anesthesia Staff", "Jane Crna"], ["Supervised", "Yes"], ["Anesthesiologist Present", "Yes"], ["Relief Anesthesiologist", "Dr. Relief"], ["Second Anesthesiologist", "Dr. Relief"],
    ["Staff", "Nurse A"], ["OR Staff", "Nurse A"], ["Scrub Staff", "Nurse A"], ["Attending Surgeon", "Dr. Cut"], ["Surgeon/Attending", "Dr. Cut"], ["Attending (Surgery)", "Dr. Cut"], ["CRNA", "Jane Crna"],
  ])
    for (const own of ["Attending", "Anesthesia Attending", "Anesthesiologist", "Attending Provider", "Attending/CRNA"])
      for (const text of [oneRow(`Date|Procedure|${own}|${other}`, `2026-12-01|TKA|Dr. Sleep|${value}`), oneRow(`Date|Procedure|${other}|${own}`, `2026-12-01|TKA|${value}|Dr. Sleep`)])
        assert.equal(read(text).rows[0].draft.attending, "Dr. Sleep", text);
  // Of two attendings the anesthesiologist, not the surgeon.
  for (const own of ["Anesthesiologist", "Anesthesia Attending", "ANESTHESIA_ATTENDING", "Attending Anesthesiologist", "Anesthesia Faculty", "Supervising Anaesthetist", "Staff Anesthesiologist"])
    assert.equal(read(oneRow(`Date|Procedure|Attending|${own}`, "2026-12-01|TKA|Dr. Cut|Dr. Sleep")).rows[0].draft.attending, "Dr. Sleep", own);
});

test("S-565: an attending the list has is read under each of these headers, or is empty and owed; the last case's never stands for it", async (t) => {
  for (const h of ["Attending Provider", "Anesthesia Attending Provider", "Attending/CRNA", "CRNA/Attending", "Attending / Resident", "Attending & Resident", "Attending and CRNA", "Attending, Resident", "Attending (or CRNA)", "Staff Provider", "Supervising Provider", "Attending Anesthetist", "Attending Anaesthetist", "Supervising Anaesthetist", "Supervising Anesthetist", "Consultant Anaesthetist", "Supervised by", "Attending(s)", "Attending #1", "Staff/Attending"]) {
    assert.equal(classifyHeader(h), "attending", h);
    assert.equal(read(`Date,Procedure,"${h}"\n2026-12-01,TKA,Dr. Sleep`).rows[0].draft.attending, "Dr. Sleep", h);
  }
  for (const h of ["Supervising CRNA", "Supervising Nurse Anesthetist", "Staff Anesthetist", "Nursing Staff", "Attending Resident", "Attending ID", "Attending Start/Stop"]) assert.equal(classifyHeader(h), "ignored", h);
  // The column that is read is empty and another one is not: whose name that is, Gas cannot tell.
  for (const text of [oneRow("Date|Procedure|Attending|Anesthesiologist", "2026-12-01|TKA|Dr. Sleep|"), oneRow("Date|Procedure|Staff|Attending", "2026-12-01|TKA|Nurse A|"), oneRow("Date|Procedure|Attending/Surgeon", "2026-12-01|TKA|Dr. Cut")]) {
    const [r] = read(text).rows;
    assert.deepEqual([r.draft.attending, r.lost], ["", []], text);
  }
  assert.equal(read(oneRow("Date|Procedure|Attending|Anesthesiologist", "2026-12-01|TKA||")).rows[0].draft.attending, "Last attending", "none in the list");
  for (const [text, stored] of [
    [oneRow("Date|Procedure|Attending Provider", "2026-12-01|TKA|Dr. Sleep"), "Dr. Sleep"],
    [oneRow("Date|Procedure|Attending/CRNA", "2026-12-01|TKA|Dr. Sleep"), "Dr. Sleep"],
    [oneRow("Date|Procedure|Attending|Anesthesiologist", "2026-12-01|TKA|Dr. Sleep|"), ""],
  ]) {
    const data = await open(t, [row("G-22222", "2026-11-02", { site: "VA", attending: "Attending Z" })]);
    const s = importer(data);
    await s.read(text);
    assert.match(s.cards()[1], stored ? /Dr\. Sleep/ : /attending to set/, text);
    assert.doesNotMatch(s.cards()[1], /Attending Z|not kept/, text);
    s.question()!.onAnswer("No");
    await s.go()!.action();
    assert.equal(logOf(data).at(-1)!.attending, stored, text);
  }
});

test("S-565: a header that names the operation or the technique beside a code, a role or the airway is still read", async (t) => {
  for (const h of ["Procedure (CPT)", "Procedure/CPT", "Procedure & CPT Code", "CPT/Procedure", "Procedures Completed", "Procedure Completed", "Completed Procedure", "Completed Procedures", "Procedure/Role", "Procedure/Time", "Procedure(s) Performed", "Procedure #1", "Case/Procedure"]) {
    assert.equal(classifyHeader(h), "procedure", h);
    assert.equal(read(oneRow(`Date|${h}|Attending`, "2026-12-01|Lap chole (47562)|Dr. Sleep")).rows[0].draft.procedure, "Lap chole (47562)", h);
  }
  for (const h of ["Technique/Airway", "Anesthesia Technique/Airway", "Anesthesia & Lines", "Anesthesia (type)", "Anesthesia Type/Level"])
    assert.deepEqual((read(oneRow(`Date|Procedure|${h}`, "2026-12-01|TKA|Spinal")).rows[0].draft as Procedure).anesthesia, ["Spinal"], h);
  for (const h of ["Procedure code", "Procedure time", "Procedure Start/Stop", "Surgery/Procedure Time", "Procedure Code/Time", "Procedure count", "Case number", "Case #", "Case # 1", "Case completed", "Anesthesia Start/End", "Anesthesia Start Time", "Anesthesia/Surgery Time", "Surgery (start time)", "Airway Technique", "Procedure level"])
    assert.equal(classifyHeader(h), "ignored", h);
  for (const text of [oneRow("Date|Procedure (CPT)|Attending", "2026-12-01|Lap chole (47562)|Dr. Sleep"), oneRow("Date|Procedures Completed|Attending", "2026-12-01|Lap chole (47562)|Dr. Sleep")]) {
    const data = await open(t);
    const s = importer(data);
    await s.read(text);
    assert.match(s.cards()[1], /^Lap chole \(47562\)/);
    s.question()!.onAnswer("No");
    await s.go()!.action();
    assert.equal(logOf(data)[0].procedure, "Lap chole (47562)");
  }
});

test("S-565: of two dates, two techniques or two places the case's own is read, and an age in the unit its header names", () => {
  for (const other of ["Scheduled Date", "Planned Date", "Request Date", "Preop Date", "H&P Date", "Date of Injury", "Update Date", "Verified Date", "Log Date", "Scheduled Surgery Date"])
    for (const own of ["Actual Date", "Actual Surgery Date", "Surgery Date", "Date of service", "DOS", "Case Date", "actual_date", "SurgeryDate"])
      for (const text of [oneRow(`${other}|${own}|Procedure`, "12/13/2026|12/14/2026|TKA"), oneRow(`${own}|${other}|Procedure`, "12/14/2026|12/13/2026|TKA")])
        assert.equal(read(text).rows[0].draft.date, "2026-12-14", text);
  assert.equal(read(oneRow("Date|DOS|Procedure", "12/13/2026||TKA")).rows[0].draft.date, "2026-12-13", "a plain date stays the date");
  assert.equal(read(oneRow("Date|Age at DOS", "12/13/2026|72")).rows[0].draft.ageBand, "≥65 years");
  assert.equal(read(oneRow("Scheduled Date|Procedure", "12/13/2026|TKA")).rows[0].draft.date, "2026-12-13", "the only one");
  for (const other of ["Anesthesia Comments", "Anesthesia Notes", "Anesthesia Events", "Anesthesia Complications", "Planned Anesthesia", "Anesthesia Plan"])
    for (const own of ["Anesthesia Type", "Anesthesia", "Technique"])
      assert.deepEqual((read(oneRow(`Date|${other}|${own}`, "2026-12-01|spinal attempted|General")).rows[0].draft as Procedure).anesthesia, ["General"], `${other}, ${own}`);
  for (const h of ["Site/Role", "Hospital & Level", "Hospital/Location"]) assert.equal(classifyHeader(h), "site", h);
  for (const h of ["Site/Side", "Body Site", "Anatomical Site", "Anatomic Location", "Injury Location", "Pain Location", "Tumor Location"]) {
    assert.equal(classifyHeader(h), "ignored", h);
    assert.equal(read(oneRow(`Date|Procedure|${h}|Site`, "2026-12-01|TKA|Left|Main OR")).rows[0].draft.site, "Main OR", h);
  }
  for (const [h, age, band] of [
    ["Age (mths)", 8, "3 months to <3 years"], ["Age (m)", 8, "3 months to <3 years"], ["Age (mos)", 8, "3 months to <3 years"], ["Age months", 8, "3 months to <3 years"], ["Age on day of surgery (months)", 8, "3 months to <3 years"],
    ["Age on day of surgery", 72, "≥65 years"], ["Age (y)", 72, "≥65 years"], ["Age (M/F)", 72, "≥65 years"], ["Age in years", 72, "≥65 years"],
  ] as const) assert.equal(read(oneRow(`Date|${h}`, `2026-12-01|${age}`)).rows[0].draft.ageBand, band, h);
  for (const h of ["Age (days)", "Age (d)", "Age (w)", "Age in days", "Age (weeks)", "Age (years/months)"])
    assert.match(read(oneRow(`Date|${h}`, "2026-12-01|8")).rows[0].draft.reconcile!.join(), /confirm age band/, h);
});

test("S-566 close test: a hospital's name the list gave is empty and owed in both kinds of list, never [PLACE] and never the last site; the card says so", async (t) => {
  const plain = list(line("TKA").replace("Main OR", "Memorial Hospital"), line("Lap chole"), line("EGD").replace("Main OR", ""));
  const own = acgmeCasesCsv([here("G-44444", "TKA", { site: "Memorial Hospital" }), here("G-55555", "Lap chole", { site: "[PLACE]", attending: "[NAME]" })], true);
  for (const text of [plain, own]) {
    const data = await open(t, [row("G-22222", "2026-11-02", { site: "VA", attending: "Attending Z" })]);
    const s = importer(data);
    await s.read(text);
    const [tka, chole] = s.cards().slice(1);
    assert.match(tka, /site to set.*The list’s site was not kept: Gas takes out what could identify a patient, place names too\. Set it when you finish the case\./);
    assert.match(chole, text === own ? /attending to set · site to set.*The list’s site and attending were not kept: .* Set them when/ : /Main OR/);
    s.question()!.onAnswer("Yes, all");
    await s.go()!.action();
    const added = logOf(data).slice(1);
    assert.deepEqual(added.map((c) => c.site), text === own ? ["", ""] : ["", "Main OR", ""]);
    assert.ok(caseProblems(added[0]).includes("Site"), "owed");
    const { counted } = countedCases([], progressLog(logOf(data), data.workspaceStore.snapshot(), data.filingStore.snapshot()));
    assert.ok(!counted.some((c) => c.caseId === added[0].caseId), "and adds 0");
    assert.doesNotMatch(JSON.stringify([added, s.all()]), /Memorial|\[(PLACE|NAME)\]/);
  }
  // With No a site the list left empty is the last case's, as before; one it gave never is.
  assert.deepEqual(read(plain).rows.map((r) => [r.draft.site, r.lost]), [["", ["site"]], ["Main OR", []], ["Last site", []]]);
});

test("S-566: a site the resident has typed in Gas is kept as the list writes it; part of a cleaned one is not", () => {
  const text = list(line("TKA").replace("Main OR", "Memorial Hospital"), line("Lap chole").replace("Main OR", "Memorial Hospital Main OR"));
  const typed = [row("G-22222", "2026-11-02", { site: "memorial hospital" })];
  assert.deepEqual(read(text, typed).rows.map((r) => [r.draft.site, r.lost, r.findings.length]), [["Memorial Hospital", [], 0], ["", ["site"], 1]]);
  assert.deepEqual(read(text, typed.map((c) => ({ ...c, sample: true }) as AcgmeCase)).rows.map((r) => r.draft.site), ["", ""], "not the welcome sample's");
  const pair = { field: "site", gas: "Main", acgme: "Memorial Hospital" } as const;
  assert.equal(readCaseList(text, [], ctx, undefined, [], undefined, [pair]).rows[0].draft.site, "Memorial Hospital", "a spelling the resident took");
  // A mark that an older version of Gas stored as a site is not handed on.
  assert.equal(readCaseList("Date,Procedure\n2026-12-01,TKA", [], { ...ctx, site: "[PLACE]" }).rows[0].draft.site, "");
});

test("S-566: no mark passes as an operation, in either list, also after the last cleaning when the case is added", async (t) => {
  const own = acgmeCasesCsv([here("G-44444", "[NAME]"), here("G-55555", "TKA for [NAME]"), here("G-66666", "[PLACE], Lap chole")], true);
  assert.deepEqual(read(own).rows.map((r) => r.draft.procedure), [undefined, "TKA", "Lap chole"]);
  assert.deepEqual(read(list(line("[NAME]"), line("TKA for Mara Quillen"), line("Mrs Jane Testname"))).rows.map((r) => r.draft.procedure), [undefined, "TKA", undefined]);
  const data = await open(t);
  const s = importer(data);
  await s.read(list(line("62F Jane Example TKA"), line("[NAME] Mrs Jane Testname"), line("Seen at Memorial Hospital")));
  s.question()!.onAnswer("No");
  await s.go()!.action();
  assert.equal(logOf(data).length, 3);
  assert.doesNotMatch(JSON.stringify(logOf(data)), /\[[A-Z>\d]+\]|Jane|Testname|Memorial/);
});

const days = (...cells: string[]) => listDays(cells, 2026).days.map((d) => d.join(" or "));
test("S-568 close test: each date that means one day is read", () => {
  for (const cell of ["2026-12-01", "2026-12-1", "2026/12/01", "20261201", "Dec 1, 2026", "Dec 1 2026", "Dec. 1st, 2026", "December 1, 2026", "1 Dec 2026", "1st of December 2026", "1-Dec-26", "01-Dec-2026", "01DEC2026", "2026-Dec-01", "Tue, Dec 1, 2026", "Tuesday 1 December 2026", "Tue 12/1/2026", "26-12-01", "2026-12-01 07:30", "2026-12-01T07:30:00", "2026-12-01T19:30:00-05:00", "2026-12-01T00:00:00.000Z", "Dec 1, 2026 7:30 AM", "Dec 1 2026 0730", "1 Dec 2026 at 3pm"])
    assert.deepEqual(days(cell), ["2026-12-01"], cell);
  // One row of the column shows which part is the month, before it or after it, with or without a time.
  assert.deepEqual(days("12/1/26", "12/15/26"), ["2026-12-01", "2026-12-15"]);
  assert.deepEqual(days("5/12/2026", "13/12/2026 07:30"), ["2026-12-05", "2026-12-13"]);
  assert.deepEqual(days("24/11/25", "05/11/25"), ["2025-11-24", "2025-11-05"]);
  assert.deepEqual(days("12/12/2026"), ["2026-12-12"], "either way it is one day");
  for (const cell of ["", "Dec 1", "12/1", "2/30/2026", "2026-13-01", "1 Dec 1930", "3/4/62", "46357", "Wed 12/1/2026", "12/1/2026 - 12/2/2026", "TBD", "Jane Testname 12/1/2026"])
    assert.deepEqual(days(cell), [""], cell);
});

test("S-568: a date that can be two days is never read as one: not alone, not beside clear ones, not in a list with both orders", () => {
  assert.deepEqual(days("5/12/2026"), ["2026-05-12 or 2026-12-05"]);
  assert.deepEqual(days("5/12/2026", "2026-12-09"), ["2026-05-12 or 2026-12-05", "2026-12-09"]);
  assert.deepEqual(days("13/12/2026", "12/25/2026", "1/2/2026"), ["2026-12-13", "2026-12-25", "2026-01-02 or 2026-02-01"]);
  assert.equal(listDays(["13/12/2026", "12/25/2026", "1/2/2026"], 2026).question, undefined, "no one answer fits that list");
  assert.deepEqual(days("26/12/25"), ["2025-12-26 or 2026-12-25"]);
  assert.deepEqual(days("2026-12-01T03:30:00Z"), ["2026-11-30 or 2026-12-01"], "the evening before in the United States");
  // Every day of two years, in five ways: read as itself, or as a pair that holds it.
  for (let i = 0; i < 730; i++) {
    const d = new Date(Date.UTC(2025, 0, 1 + i));
    const [y, m, n] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
    const day = d.toISOString().slice(0, 10);
    for (const cell of [`${m}/${n}/${y}`, `${n}/${m}/${y}`, `${m}/${n}/${y % 100}`, `${n}.${m}.${y % 100}`, `${String(y % 100)}-${String(m).padStart(2, "0")}-${String(n).padStart(2, "0")}`]) {
      const [got] = listDays([cell], 2026).days;
      assert.ok(got.includes(day), `${cell} for ${day}: ${got}`);
    }
  }
});

test("S-568: one question for the whole list, before anything else; the answer reads every date, can be changed, and the text is let go", async (t) => {
  const disk = new Disk();
  const data = await open(t, [], disk);
  const s = importer(data);
  const text = "Date,Patient name,Procedure,Age,ASA,Anesthesia,Site,Attending\n5/12/2026,Zzyzx Placeholder,TKA,70,2,Spinal,Main OR,Attending B\n6/12/2026,Zzyzx Placeholder,EGD,50,2,MAC,Main OR,Attending B\n2026-12-09,Zzyzx Placeholder,Lap chole,40,2,General,Main OR,Attending B";
  await s.read(text);
  assert.match(s.cards()[0], /^1 to add · 2 with an unclear date/);
  assert.match(s.cards()[1], /^Unclear date: line 2.*It can be Tue 12 May or Sat 5 Dec\. Answer the question above\./);
  assert.deepEqual([s.question(), s.go()], [undefined, undefined], "nothing can be added before the answer");
  assert.match(s.all(), /Answer the question about the dates to go on\./);
  const choice = () => s.draw().find((n) => n.type === "Choice")!.props;
  assert.deepEqual(
    [choice().label, choice().options.map(choice().display), choice().value],
    ["Is 5/12/2026 12 May 2026 or 5 Dec 2026?", ["12 May 2026", "5 Dec 2026"], ""],
  );
  choice().onChange("month");
  assert.match(s.cards()[1], /^TKA.*Tue 12 May/);
  choice().onChange("day");
  assert.deepEqual([choice().value, s.cards().slice(1).map((c) => /[A-Z][a-z]{2} \d+ Dec/.exec(c)?.[0])], ["day", ["Sat 5 Dec", "Sun 6 Dec", "Wed 9 Dec"]]);
  s.question()!.onAnswer("No");
  await s.go()!.action();
  assert.deepEqual(logOf(data).map((c) => c.date), ["2026-12-05", "2026-12-06", "2026-12-09"]);
  assert.doesNotMatch(JSON.stringify([disk.manifest, [...disk.files]]), /Zzyzx|Placeholder/);
  // The same list again: the cases are here under the days the resident gave.
  await s.read(text);
  choice().onChange("day");
  assert.match(s.cards()[0], /^0 to add · 3 skipped/);
  // A list that shows its order asks nothing.
  await s.read(text.replace("6/12/2026", "16/12/2026"));
  assert.ok(!s.draw().some((n) => n.type === "Choice"));
  assert.match(s.cards()[1], /Sat 5 Dec/);
});

test("S-568: Gas's own list saved again by a spreadsheet is asked about in the same way, and not when every case is here", () => {
  const cases = [here("G-44444", "TKA", { date: "2026-12-05" }), here("G-55555", "EGD", { date: "2026-12-06" })];
  const text = acgmeCasesCsv(cases, true).replace("2026-12-05", "12/5/2026").replace("2026-12-06", "12/6/26");
  assert.deepEqual(read(text).rows.map((r) => r.skip), ["two days", "two days"]);
  assert.equal(read(text).question?.written, "12/5/2026");
  assert.deepEqual(read(text, [], "month").rows.map((r) => [r.skip, r.draft.date]), [[undefined, "2026-12-05"], [undefined, "2026-12-06"]]);
  assert.deepEqual([read(text, cases).rows.map((r) => r.skip), read(text, cases).question], [["in log", "in log"], undefined]);
});

test("S-568: a row hidden by a stray quote is still found by a date in words or with a short year", () => {
  for (const [date, inside] of [["12/8/26", "12/8/26"], ["8 Dec 2026", "8 Dec 2026"], ['"Dec 8, 2026"', "Dec 8, 2026"]]) {
    const { rows } = read(`Date,Procedure,Notes,Site\n${date},Knee scope,"ok\n${inside},Lap chole\nx",Main OR\n12/20/26,EGD,,Main OR`);
    assert.deepEqual(rows.map((r) => [r.line, r.skip]), [[2, "not read"], [3, "not read"], [4, "not read"], [5, undefined]], date);
  }
});

test("S-567 close test: a hernia repair corrected from ASA 2 to 3 is named on the list's ASA 2 row before a tap, and is not marked on the other row's word", async (t) => {
  const data = await open(t, [here("G-PAT22", "Hernia repair", { asa: 3 })]);
  const s = importer(data);
  await s.read(list(line("Hernia repair", 2), line("Hernia repair", 3)));
  assert.match(s.cards()[1], /^Hernia repair.*ASA 2.*Similar case already in your log: Hernia repair · Tue 1 Dec · .*ASA 3.*\. Line 3 looks like it too\./);
  s.question()!.onAnswer("Some");
  s.checks("On ACGME")[1].onPress();
  assert.equal(s.go()!.title, "Add 1: not on ACGME", "line 3 may be a new patient, and the case here line 2");
  assert.match(s.cards()[2], /Stays as it is: another line of the list may be this case\./);
  s.checks("On ACGME")[0].onPress();
  assert.equal(s.go()!.title, "Add 1: on ACGME · mark 1 already in Gas", "both are there, so whichever it is, it is");
  // Said to be the case: line 3 says so and takes no word for it; as another patient it is added.
  s.checks("Same case: leave it out")[0].onPress();
  assert.match(s.cards()[2], /Line 2 is left out as the same case too\./);
  assert.equal(s.checks("On ACGME").length, 1);
  s.checks("Another patient: add it")[0].onPress();
  s.checks("On ACGME").find((c) => c.spoken.includes("Line 2"))!.onPress();
  assert.equal(s.go()!.title, "Add 1: not on ACGME · mark 1 already in Gas");
  await s.go()!.action();
  assert.deepEqual([logOf(data).map((c) => c.asa), readyOf(data)], [[3, 3], []]);
});

test("S-567: a row equal to one case that may be another, corrected since, names both and marks neither", async (t) => {
  // Patient 1 was ASA 2 in the list and is ASA 3 in Gas; patient 2, ASA 2, is not in the list.
  const data = await open(t, [here("G-PAT22", "Hernia repair", { asa: 3 }), here("G-PAT33", "Hernia repair")]);
  const s = importer(data);
  await s.read(list(line("Hernia repair", 2)));
  assert.match(s.cards()[1], /Looks like a case already in your log: .*ASA 2.*It could also be a case already in your log: Hernia repair .*ASA 3/);
  assert.match(s.cards()[1], /Stays as it is: could be more than one case in your log\./);
  assert.deepEqual([s.question(), s.go()], [undefined, undefined]);
  // With a row for each, one answer for both marks both; one switched on alone marks none.
  await s.read(list(line("Hernia repair", 2), line("Hernia repair", 3)));
  assert.doesNotMatch(s.all(), /could also be/);
  s.question()!.onAnswer("Some");
  s.checks("On ACGME")[0].onPress();
  assert.equal(s.go(), undefined);
  s.question()!.onAnswer("Yes, all");
  await s.go()!.action();
  assert.deepEqual(readyOf(data), []);
});

test("S-569: with no procedure column a case with one detail changed in Gas is named; one that is only of the same day, age, category and technique is not", () => {
  const text = "Date,Age,Anesthesia,ASA,Site,Attending\n2026-12-01,45,General,2,Main OR,Attending B";
  const named = (log: AcgmeCase[], from = text) => {
    const { rows } = read(from, log);
    return similarCases(rows, log).get(rows[0])?.is;
  };
  for (const more of [{ ageBand: "≥65 years" }, { category: "Vaginal delivery" }, { anesthesia: ["MAC / sedation"] }, { asa: 3 }, { asa: 3, attending: "Attending C" }])
    assert.equal(named([here("G-22222", undefined, more)]), "G-22222", JSON.stringify(more));
  assert.equal(named([here("G-22222", undefined, { asa: 3, attending: "Attending C", site: "VA" })]), undefined);
  assert.equal(named([here("G-22222", "TKA", { asa: 3, attending: "Attending C", site: "VA" })]), undefined);
  assert.equal(named([here("G-22222", undefined, { ageBand: "≥65 years", anesthesia: ["Spinal"], asa: 3 })]), undefined);
  // Of the same operation it is named whatever else was corrected.
  assert.equal(named([here("G-22222", "TKA", { ageBand: "≥65 years", asa: 4, attending: "Attending C", site: "VA" })], list(line("TKA"))), "G-22222");
});

test("S-565 to S-569: 500 rows of one day and operation against 500 cases take well under a second", () => {
  const log = Array.from({ length: 500 }, (_, i) => here(`G-${String(i).padStart(5, "2")}`, "Labor epidural", { asa: 1 + (i % 4), attending: `Attending ${i % 7}` }));
  const text = list(...Array.from({ length: 500 }, (_, i) => line("Labor epidural", 1 + (i % 3), `Attending ${i % 5}`).replace("2026-12-01", "12/1/26")), line("TKA").replace("2026-12-01", "12/30/26"));
  // Processor time, not the clock: the other test files share this machine. The best of three.
  const took = [1, 2, 3].map(() => {
    const start = process.cpuUsage();
    const { rows } = read(text, log);
    similarCases(rows, log, [], likeCases(rows, log));
    assert.equal(rows[0].draft.date, "2026-12-01");
    const { user, system } = process.cpuUsage(start);
    return (user + system) / 1000;
  });
  assert.ok(Math.min(...took) < 1000, `${took.map(Math.round).join(", ")} ms`);
  // S-826: and on a machine of any speed. 0.3 to 0.5 yardsticks when this was written, about 4 before.
  const all = yardsticks(() => { const { rows } = read(text, log); similarCases(rows, log, [], likeCases(rows, log)); }, 1);
  assert.ok(all < 1, `${all.toFixed(2)} yardsticks`);
});

test("S-565, second read: only a header with nothing but the attending's name in it is read; any other word leaves the attending owed", async (t) => {
  const NOTE = "Mrs Jane Testname MRN 1234567 difficult airway";
  for (const h of ["Anesthesiologist Preferences", "Attending Preferences", "Attending Pearls", "Attending (pearls)", "Learning points from attending", "Anesthesiologist Report", "Attending Pager", "PACU Anesthesiologist", "ICU Attending", "Anesthesiologist 2", "Attending Department"]) {
    assert.equal(classifyHeader(h), "ignored", h);
    for (const own of ["Attending", "Staff", "Faculty", "Attending Physician", "Anesthesiologist", "Teaching Attending", "Staffed by"])
      for (const text of [oneRow(`Date|Procedure|${own}|${h}`, `2026-12-01|TKA|Dr. Sleep|${NOTE}`), oneRow(`Date|Procedure|${h}|${own}`, `2026-12-01|TKA|${NOTE}|Dr. Sleep`)]) {
        const { rows } = read(text);
        assert.equal(rows[0].draft.attending, "Dr. Sleep", text);
        assert.doesNotMatch(JSON.stringify(rows), /Testname|1234567/, text);
      }
  }
  // The list has a name for the attending under a word Gas does not read, or in a column dropped unread: owed, not the last case's.
  for (const h of ["Anaesthetist", "Anesthesia Provider", "MDA", "Preceptor", "Attending Last Name", "Supervising Faculty Member", "Attending of the day"])
    assert.equal(read(oneRow(`Date|Procedure|${h}`, "2026-12-01|TKA|Dr. Sleep")).rows[0].draft.attending, "", h);
  const disk = new Disk();
  const data = await open(t, [row("G-22222", "2026-11-02", { site: "VA", attending: "Attending Z" })], disk);
  const s = importer(data);
  await s.read(oneRow("Date|Procedure|Attending|Anesthesiologist Preferences", `2026-12-01|TKA|Dr. Sleep|${NOTE}`));
  s.question()!.onAnswer("No");
  await s.go()!.action();
  assert.equal(logOf(data).at(-1)!.attending, "Dr. Sleep");
  assert.doesNotMatch(JSON.stringify([disk.manifest, [...disk.files], logOf(data)]), /Testname|1234567/);
});

test("S-565, second read: another surgery's date, operation, technique or place never goes before the case's own", () => {
  const both = (a: string, b: string, x: string, y: string) => [oneRow(`${a}|${b}`, `${x}|${y}`), oneRow(`${b}|${a}`, `${y}|${x}`)];
  for (const own of ["Date", "Date/Time", "Date (MM/DD/YYYY)", "OR Date", "Start Date", "Anesthesia Date", "Date Performed", "Surgery Date"])
    for (const other of ["Last Surgery Date", "Previous Surgery Date", "Prior Procedure Date", "Next Surgery Date", "Original Surgery Date", "Cancelled Case Date", "Actual Delivery Date", "Scheduled Date"])
      for (const text of both(own, other, "2026-12-14", "2025-03-03")) assert.equal(read(text).rows[0].draft.date, "2026-12-14", text);
  assert.equal(read("Last Surgery Date\n2026-12-01").rows[0].draft.date, "2026-12-01", "the only one");
  const field = (text: string) => read(text.replace(/^(.*)\n/, "Date,$1\n2026-12-01,")).rows[0].draft as Procedure;
  for (const other of ["Case Year", "Previous Surgery", "Scheduled Procedure", "Case Comments", "Procedure Performed By"])
    for (const text of both("Procedure", other, "TKA", "3")) assert.equal(field(text).procedure, "TKA", text);
  for (const other of ["Block Type", "Previous Anesthesia", "Secondary Anesthesia Type", "Anesthesia History"])
    for (const text of both("Anesthesia Type", other, "General", "Spinal")) assert.deepEqual(field(text).anesthesia, ["General"], text);
  for (const other of ["Fracture Site", "Referring Hospital", "Postop Location", "Epidural Site"])
    for (const own of ["Hospital", "Service Location"]) for (const text of both(own, other, "Main OR", "Left")) assert.equal(field(text).site, "Main OR", text);
  assert.deepEqual([classifyHeader("Case Year"), field("Case Year\n3").yearInProgram], ["year", 3]);
});

test("S-567, second read: with the named similar case deleted the next one is named, and a changed one is said in whole sentences", async (t) => {
  const data = await open(t, [here("G-44444", "TKA", { asa: 3 }), here("G-55555", "TKA", { asa: 4, attending: "Attending X" })]);
  const s = importer(data);
  await s.read(list(line("TKA", 2)));
  assert.match(s.cards()[1], /Similar case already in your log: .*ASA 3/);
  await data.acgmeCaseStore.update((log) => log.slice(1));
  assert.match(s.cards()[1], /Similar case already in your log: .*ASA 4/);
  await s.read(list(line("TKA", 2), line("TKA", 4, "Attending X")));
  assert.match(s.cards()[1], /Line 3 looks like it too\./);
  await data.acgmeCaseStore.update((log) => log.map((c) => ({ ...c, note: "x" })));
  assert.match(s.cards()[1], /read it again\.$/);
});
