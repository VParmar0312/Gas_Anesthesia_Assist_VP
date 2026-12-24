/**
 * S-627 to S-630: the last ends of a typed title. A surname before the age or a pregnancy's weeks goes in small letters and
 * after a word of the case; months of a pregnancy or since a birth are no age; the words of the operation stay; and more
 * ways to write a cesarean are read or asked. Each is driven through the readers, stores and screens a title goes through.
 * Synthetic titles and names only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBoardLine, planFromLines, type PlannedCase } from "../content/acgme/board";
import { readCaseList, similarCases } from "../content/acgme/caseImport";
import { startFromText } from "../content/caseWorkspace";
import { readCapture } from "../features/capture/readCapture";
import { noteToKeep } from "../services/captureNote";
import { launch, NOW } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen, textIn } from "./helpers/screen";

const TODAY = "2026-12-22";
const ctx = { today: TODAY, yearInProgram: 2 as const, site: "Main OR", attending: "Attending A" };
/** All that Gas keeps of a title: the board's label, the capture sheet's text and rows, its kept note, and the case's name. */
const kept = (title: string, staff: string[] = []) => {
  const read = readCapture(title, staff);
  const started = startFromText(title, TODAY, ctx, staff, "c1", NOW, () => undefined, (id) => id, () => []);
  return [
    parseBoardLine(title, staff)?.label ?? "",
    read.parsed.clean,
    ...read.rows.map((r) => r.label),
    noteToKeep({ into: "", text: title, saving: false }, staff),
    started?.case.draft.procedure ?? "",
  ].join(" | ");
};
const label = (title: string) => parseBoardLine(title, [])?.label ?? "";
const band = (title: string) => [parseBoardLine(title, [])?.ageBand, readCapture(title, []).parsed.fields.ageBand];

test("S-627: a surname before the age or the weeks goes, in small letters and after a word of the case", () => {
  for (const [title, name, words] of [
    ["c/s ormond 38w5d spinal", /ormond/i, "c/s"],
    ["c/s ormond 34F spinal", /ormond/i, "c/s"],
    ["38w5d Ormond C/S spinal", /ormond/i, "C/S"],
    ["MCDA twins Lindqvist 34F C/S CSE", /lindqvist/i, "MCDA twins"],
    ["Fetal distress Lombardi 34F C/S GETA", /lombardi/i, "Fetal distress"],
    ["Kidney stone Prescott 34F ureteroscopy spinal", /prescott/i, "Kidney stone"],
    ["tka ormond 71m spinal", /ormond/i, "tka"],
    ["tka johnson 71m spinal", /johnson/i, "tka"],
    ["perforated ulcer ormond 66m ex lap", /ormond/i, "perforated ulcer"],
    ["lap chole tikva ormond 44f geta", /ormond/i, "lap chole"],
    ["lap chole ormond asa 3 71m", /ormond/i, "lap chole"],
    ["0800 | lap chole | ormond | 52F | geta", /ormond/i, "lap chole"],
    ["SROM Ormond 38w", /ormond/i, "SROM"],
    ["IUFD Ormond 30w2d", /ormond/i, "IUFD"],
    ["TKA Burns 71M", /burns/i, "TKA"],
    ["CABG Short 66M", /short/i, "CABG"],
    ["TKA Slocum 71M", /slocum/i, "TKA"],
    ["DOE JANE 62F TLIF", /doe|jane/i, "TLIF"],
    ["Appendicitis Stone 19M lap appy", /stone/i, "lap appy"],
    ["Stone Appendicitis 19M lap appy", /stone/i, "lap appy"],
    ["Diverticulitis Sharp 58F sigmoid colectomy", /sharp/i, "sigmoid colectomy"],
    // One letter from an operation's name is a slip in a typed word, and here a patient.
    ["Lap appy Marchettu 19M", /marchettu/i, "Lap appy"],
    ["wisdom okafor 19F MAC", /wisdom|okafor/i, "MAC"],
  ] as const) {
    assert.doesNotMatch(kept(title), name, title);
    assert.ok(label(title).includes(words), `${title} -> ${label(title)}`);
  }
});

test("S-627, S-629: the words of the operation and of the diagnosis stay, on the board and in the note", () => {
  for (const [title, words] of [
    ["c/s breech 38w5d", "c/s breech 38w5d"],
    ["38w5d Previa C/S", "38w5d Previa C/S"],
    ["c/s twins 36w spinal", "twins"],
    ["Fetal distress 34F C/S GETA", "Fetal distress"],
    ["Kidney stone 34F ureteroscopy spinal", "Kidney stone"],
    ["Von Willebrand 34F C/S GETA", "Von Willebrand"],
    ["Von Willebrand's 34F", "Von Willebrand's"],
    ["ORIF Distal Radius 45F", "ORIF Distal Radius"],
    ["VATS Wedge 60M", "VATS Wedge"],
    ["EGD Banding 45F", "EGD Banding"],
    ["MIS TLIF 62F GETA", "MIS TLIF"],
    ["Cerclage McDonald 14w", "Cerclage McDonald 14w"],
    ["ankle fracture 38f orif", "ankle fracture"],
    ["femoral hernia incarcerated 77f geta", "femoral hernia incarcerated"],
    ["dequervains 45f mac", "dequervains"],
    ["uterus didelphys 34f hysteroscopy", "didelphys"],
  ])
    for (const text of [label(title), readCapture(title, []).parsed.clean]) assert.ok(text.includes(words), `${title} -> ${text}`);
});

test("S-627: a saved attending before the age is still the attending", () => {
  for (const title of ["tka ormond 71m spinal", "Kidney stone Ormond 34F ureteroscopy"]) {
    const line = parseBoardLine(title, ["Ormond"])!;
    assert.deepEqual([line.attending, line.findings], ["Ormond", []], title);
  }
});

test("S-628: months of a pregnancy or since a birth give no age band; a baby's own months do", () => {
  for (const title of [
    "3 mo PP lap chole",
    "8 mo post C/S lap chole",
    "3 mo post cesarean umbilical hernia",
    "5 mo preg appy",
    "8 months EGA appy",
    "OB 8 mo fall ankle ORIF",
    "8 mo F pregnant ORIF spinal",
    "8 mo C/S GETA",
  ])
    assert.deepEqual(band(title), [undefined, undefined], title);
  for (const title of ["8 mo F hernia", "infant 8 mo", "8 mo hernia GETA born 30 wks gestation", "baby 7 mo hernia, mom pregnant", "8 mo M hernia"])
    assert.deepEqual(band(title), ["3 months to <3 years", "3 months to <3 years"], title);
});

test("S-630: more ways to write a cesarean are read or asked, and a neck, a consult or a past one is neither", () => {
  for (const title of [
    "OB CS",
    "C/S x2 prior, now repeat, CSE",
    "C/S pt w/ C5-6 disc, spinal",
    "C/S for non-reassuring tracing GETA",
    "C/S for cat 3 strip GETA",
  ])
    assert.equal(parseBoardLine(title, [])?.category, "Cesarean section", title);
  const mixed = parseBoardLine("C/S 32F spinal, donor 58F egg", [])!;
  assert.deepEqual([mixed.category, mixed.askCategory, mixed.ageBand], [undefined, true, undefined]);
  for (const title of [
    "C/S x2",
    "C/S x2 prior, repeat lap chole",
    "C/S pt for bronch",
    "C/S pt w/ neck pain ACDF GETA",
    "C/S fusion C4-6 GETA",
    "liver transplant 58F, donor 32F",
  ]) {
    const line = parseBoardLine(title, []);
    assert.deepEqual([line?.category, line?.askCategory], [undefined, undefined], title);
  }
});

test("S-627 review: a surname after a diagnosis goes before an age too, and the diagnosis stays", () => {
  for (const [title, name, words] of [
    ["DOWN SYNDROME WALKER 14F T&A GETA", /walker/i, "DOWN SYNDROME"],
    ["DOWN SYNDROME YOUNG 14F", /young/i, "DOWN SYNDROME"],
    ["CEREBRAL PALSY LEE 9F HIP OSTEOTOMY GETA", /lee/i, "CEREBRAL PALSY"],
    ["SICKLE CELL DISEASE WASHINGTON 24F LAP CHOLE GETA", /washington/i, "SICKLE CELL DISEASE"],
    ["LYNCH SYNDROME BURNS 44F TAH GETA", /burns/i, "LYNCH SYNDROME"],
    ["CEREBRAL PALSY ROD 9F HIP GETA", /rod/i, "CEREBRAL PALSY"],
    ["VON WILLEBRAND WALKER 34F D&C", /walker/i, "VON WILLEBRAND"],
    ["SICKLE TRAIT LEIDEN 34F LAP CHOLE", /leiden/i, "SICKLE TRAIT"],
    ["down syndrome walker 14f t&a geta", /walker/i, "down syndrome"],
    ["Down Syndrome Walker 14F T&A GETA", /walker/i, "Down Syndrome"],
  ] as const) {
    assert.doesNotMatch(kept(title), name, title);
    assert.ok(label(title).includes(words), `${title} -> ${label(title)}`);
  }
  // A word of the case after a diagnosis is no name.
  for (const title of ["DOWN SYNDROME TONSILLECTOMY 14F", "CEREBRAL PALSY HIP 9F GETA", "sickle cell disease splenectomy 9f"])
    assert.match(label(title), /(?:TONSILLECTOMY|HIP|splenectomy)/, title);
});

test("S-627 review: a surname that is also a device, a body part, an eponym or a diagnosis goes in Title case", () => {
  for (const title of [
    "TKA Parkinson 71M spinal",
    "Hip fracture Paget 88F IMN spinal",
    "TKA Pott 71M spinal",
    "Lap chole Cheek 45F GETA",
    "Lap chole Brace 45F GETA",
    "Lap chole Nail 45F GETA",
    "TKA Rod 71M spinal",
    "TKA Cord 71M spinal",
    "TKA Akin 71M spinal",
    "TKA Mumford 71M spinal",
    "Lap chole Lichtenstein 45F GETA",
    "Lap chole Anna Leiden 34F GETA",
    "Pat Leiden 34F lap chole GETA",
  ])
    assert.doesNotMatch(kept(title), /parkinson|paget|pott|cheek|brace|nail|rod|cord|akin|mumford|lichtenstein|leiden/i, title);
  for (const [title, words] of [
    ["Factor V Leiden 34F C/S spinal", "Factor V Leiden"],
    ["Factor 5 Leiden 34F D&C", "Factor 5 Leiden"],
    ["FACTOR V LEIDEN 34F D&C", "FACTOR V LEIDEN"],
    ["Femoral Nail 71M GETA", "Femoral Nail"],
    ["Tibial Nail 34M GETA", "Tibial Nail"],
    ["Heel Cord 6M GETA", "Heel Cord"],
    ["Dental Crown 5F GETA", "Dental Crown"],
    ["Tethered Cord 4F GETA", "Tethered Cord"],
    ["Perc Trach 62M GETA", "Perc Trach"],
  ])
    for (const text of [label(title), readCapture(title, []).parsed.clean]) assert.ok(text.includes(words), `${title} -> ${text}`);
});

test("S-628 review: months said to be of the pregnancy give no band whatever else the line holds; a baby's do", () => {
  for (const title of [
    "7 mo gestation premature labor C/S spinal",
    "7 mo gestation premature rupture of membranes cerclage",
    "8 mo gestation NICU aware C/S GETA",
    "8 months gestation, birth plan C/S spinal",
    "mom pregnant 8 mo lap appy GETA",
    "mom gravid 7 mo appy GETA",
    "Mom G3P2 7 mo appy GETA",
    "Mom pregnant 7 mo, ORIF ankle spinal",
    "Born 3/4/95, 8 mo gestation, lap appy GETA",
    "[DATE] 8 mo gestation lap appy GETA",
  ])
    assert.deepEqual(band(title), [undefined, undefined], title);
  for (const title of [
    "7 mo CDH repair since birth on vent GETA",
    "10 mo BPD from birth, hernia GETA",
    "8 mo premature infant hernia GETA",
    "5 mo pyeloplasty fetal hydronephrosis GETA",
    "4 mo PP tubes and adenoids GETA",
    "5 mo hernia, mom pregnant",
  ])
    assert.deepEqual(band(title), ["3 months to <3 years", "3 months to <3 years"], title);
});

test("S-630 review: a patient after her cesarean is no cesarean; one with a word of the birth still is", () => {
  for (const title of [
    "C/S pt w/ retained placenta D&C spinal",
    "C/S pt w/ wound infection washout spinal",
    "C/S pt with wound infection washout spinal",
    "C/S pt w/ fever, I&D spinal",
    "C/S patient w/ hematoma, epidural",
    "C/S pt w/ PDPH epidural blood patch",
  ]) {
    const line = parseBoardLine(title, []);
    assert.deepEqual([line?.category, line?.askCategory], [undefined, undefined], title);
    assert.equal(readCapture(title, []).parsed.fields.category, undefined, title);
  }
  for (const title of ["C/S pt w/ breech spinal", "C/S pt w/ asthma spinal", "C/S pt with fever, chorio, spinal", "C/S pt w/ bleeding previa GETA"])
    assert.equal(parseBoardLine(title, [])?.category, "Cesarean section", title);
});

test("S-627, S-629 review: a list imported by an older Gas and imported again asks about each case whose words now read otherwise", () => {
  // Each operation as the reader before S-627 stored it, and as the list has it.
  const was = [
    ["ORIF 45F GETA", "ORIF Distal Radius 45F GETA"],
    ["VATS 60M", "VATS Wedge 60M"],
    ["34F D&C", "Von Willebrand 34F D&C"],
    ["tka ormond 71m spinal", "tka ormond 71m spinal"],
    ["62F GETA", "MIS TLIF 62F GETA"],
    ["c/s ormond 38w5d spinal", "c/s ormond 38w5d spinal"],
  ];
  const list = (titles: string[]) => `Date,Procedure,Age,ASA\n${titles.map((x, i) => `2026-12-0${i + 1},${x},45,2`).join("\n")}`;
  const log = readCaseList(list(was.map(([, x]) => x)), [], ctx).rows.map((r, i) => ({ ...r.draft, caseId: `G-2222${i + 2}`, procedure: was[i][0] }));
  const asked = (titles: string[]) => {
    const { rows } = readCaseList(list(titles), log, ctx);
    const like = similarCases(rows, log);
    return rows.map((r) => r.skip ?? like.get(r)?.is);
  };
  assert.deepEqual(asked(was.map(([, x]) => x)), log.map((c) => c.caseId));
  // Another age, or an operation that does not hold the words of the first in their order, is another case.
  assert.deepEqual(
    asked(["ORIF Distal Radius 46F GETA", "Bronch 60M", "GETA D&C 34F", "tha ormond 71m spinal", "MIS TLIF 63F GETA", "c/s ormond 39w5d spinal"]),
    was.map(() => undefined),
  );
});

test("S-628, S-630: tonight's board shows the title with no name and asks the band and the category it could not read", async (t) => {
  await launch(new Disk());
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const plan = (title: string, id: string): PlannedCase => {
    const [p] = planFromLines([parseBoardLine(title, [])!], TODAY, ctx);
    return { ...p, draft: { ...p.draft, caseId: id } };
  };
  const cases = [
    plan("8 mo post C/S lap chole", "G-22224"),
    plan("C/S 32F spinal, donor 58F egg", "G-22225"),
    plan("tka ormond 71m spinal", "G-22226"),
  ];
  await data.boardStore.update(() => cases);
  assert.doesNotMatch(JSON.stringify(data.boardStore.snapshot().data), /ormond/i);
  const board = screen("app/board.tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({ manage: "1" }), useRouter: () => ({ push: () => {} }), Redirect: "Redirect" },
    "services/useServiceDay": { useServiceDay: () => ({ today: TODAY, date: TODAY, choice: { options: ["Today", "Tomorrow"], value: "Today" }, retain: () => {}, reset: () => {} }) },
    "features/log/useKnownNames": { useKnownNames: () => ({ attendings: [], sites: [] }) },
  });
  const tree = board.draw();
  const text = textIn(tree.filter((n) => n.type === "Txt"));
  assert.match(text, /tka spinal/);
  assert.doesNotMatch(text, /ormond/i);
  const bands = tree.filter((n) => n.type === "Choice" && n.props.label === "Age band");
  assert.equal(bands.length, 2);
  assert.ok(bands.every((n) => !n.props.value));
  assert.equal(tree.filter((n) => n.type === "Choice" && n.props.label === "Procedure category").length, 1);
});
