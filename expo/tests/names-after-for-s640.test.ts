/**
 * S-640: a first name and a surname after "for", "on", "of", "re" or "about" leave a note with no age beside them. S-631: so
 * does a patient with the surname of a saved attending. Every person here is invented.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { parseBoardLine } from "../content/acgme/board";
import { parsePlanText } from "../content/acgme/parsePlan";
import { cleanPrivateFields } from "../content/acgme/quickLog";
import { toInboxItems } from "../content/acgme/siriInbox";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { newCase } from "../content/caseWorkspace";
import { readCapture } from "../features/capture/readCapture";
import { deidentify, findIdentifiers } from "../utils/deidentify";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen } from "./helpers/screen";
import { cpuMs } from "./helpers/speed";

const STAFF = ["Lee", "Kim", "Marsh", "Ada Okafor"];
const clean = (text: string) => deidentify(text, STAFF).clean;

test("S-640: a first name and a surname after for, on, of, re or about go, in any letters and either order", () => {
  for (const [text, want] of [
    ["TKA for Maria Gomez", "TKA for [NAME]"],
    ["TKA for John Smith", "TKA for [NAME]"],
    ["TKA for Jane Whitlock", "TKA for [NAME]"],
    ["tka for maria gomez", "tka for [NAME]"],
    ["TKA FOR MARIA GOMEZ", "TKA FOR [NAME]"],
    ["tka for gomez, maria", "tka for [NAME]"],
    ["TKA FOR GOMEZ, MARIA GETA", "TKA FOR [NAME] GETA"],
    ["hernia on Jane Burns GETA", "hernia on [NAME] GETA"],
    ["labs of thomas james back", "labs of [NAME] back"],
    ["re: Maria Gomez wants spinal", "re: [NAME] wants spinal"],
    ["spoke about Ana de la Cruz with team", "spoke about [NAME] with team"],
    ["TKA for Robert J. Kessler, spinal", "TKA for [NAME], spinal"],
    ["TKA for María José Muñoz", "TKA for [NAME]"],
    ["TKA for jane young geta", "TKA for [NAME] geta"],
    ["TKA for Maria Gomez EVAR", "TKA for [NAME] EVAR"],
    ["call about Maria Gomez", "call about [NAME]"],
    ["TKA for Bruce Lee", "TKA for [NAME]"],
    ["TKA for Henry Ford", "TKA for [NAME]"],
    ["FOR MARIA GOMEZ, DO NOT WAKE", "FOR [NAME], DO NOT WAKE"],
    ["TKA for Maria Gomez, RN Kim in room", "TKA for [NAME], RN Kim in room"],
    ["FOR MARIA GOMEZ, DO TO FOLLOW", "FOR [NAME], DO TO FOLLOW"],
    ["TKA for Austin Moore", "TKA for [NAME]"],
    ["for Austin Moore hemicolectomy", "for [NAME] hemicolectomy"],
    ["block for Lance Adams", "block for [NAME]"],
  ]) {
    assert.equal(clean(text), want);
    assert.equal(clean(want), want, "read again, nothing more goes");
  }
});

test("S-640: staff, eponyms, hospitals and words that only look like a first name stay after those words", () => {
  for (const text of [
    "cover for Maria Gomez", "relief for Maria Gomez at 3", "on call for Maria Gomez", "call for Marsh", "swap for Maria Gomez",
    "break for Maria Gomez", "lunch for Maria Gomez", "paged for Maria Gomez", "cover for: Maria Gomez",
    "bed for Maria Gomez, CRNA", "bed for Maria Gomez RN", "bed for Maria Gomez, D.O.", "TKA for Dr. Marsh", "room for Ada Okafor",
    "bed for Maria Gomez, MD PhD", "bed for Maria Gomez, PA-C to close", "bed for Maria Gomez, PA to close", "bed for Maria Gomez, DO to start", "bed for Maria Gomez, DO at 5",
    "bed for Maria Gomez, APRN",
    "block for Austin Flint murmur", "consent for Ivor Lewis", "prep for Jackson table", "stain for Rose Bengal", "about Frank Starling",
    "stent for May Thurner", "for Pierre Robin sequence", "for Marcus Gunn pupil", "for Austin Moore hemi", "transfer for Henry Ford", "bed for Albert Einstein",
    "ask re Austin Moore hemiarthroplasty cement", "ASK RE AUSTIN MOORE HEMIARTHROPLASTY CEMENT", "for austin moore prosthesis", "consent for Bernard Soulier platelets",
    "about Mason Allen repair", "for Lance Adams myoclonus", "for Roy Camille plate", "for Marie-Strumpell spine", "for Hans Rudolph mask", "transfer for Ann Arbor",
    "clear for OR", "consent for maria to sign", "BLOCK FOR MARIA TO FOLLOW", "for maria early tomorrow", "for Will Call", "on Max Flow",
  ])
    assert.equal(clean(text), text);
});

test("S-640: no setup's name loses a word after one of them, in any letters", () => {
  for (const s of caseSetupIndex)
    for (const name of [s.title, ...s.aliases])
      for (const text of [`for ${name}`, `FOR ${name.toUpperCase()}`, `for ${name.toLowerCase()}`]) assert.doesNotMatch(clean(text), /\[NAME\]/, text);
});

test("S-631: \"LEE, GRAHAM PATCH\" is the saved attending and an operation, for every name a setup has", () => {
  for (const s of caseSetupIndex)
    for (const name of [s.title, ...s.aliases]) assert.equal(parseBoardLine(`LEE, ${name.toUpperCase()} | GETA`, ["Lee"])?.attending, "Lee", name);
});

test("S-640: the blind set, written before the rule: 50 of 53 names go whole, 3 before; no word is newly lost", () => {
  const set = JSON.parse(readFileSync(join(__dirname, "fixtures", "names-after-for-s640-heldout.json"), "utf8")) as { staff: string[]; lines: { text: string; names: string[] }[] };
  const kept: string[] = [];
  const lost: string[] = [];
  for (const { text, names } of set.lines) {
    const found = findIdentifiers(text, set.staff);
    const spans = names.map((n) => [text.indexOf(n), text.indexOf(n) + n.length]);
    const words = [...text.matchAll(/\p{L}[\p{L}'’-]*/gu)].filter((m) => !/^(?:patient|pt)$/i.test(m[0]));
    const isName = (at: number) => spans.some(([a, b]) => at >= a && at < b);
    const gone = (at: number) => found.some((f) => f.start <= at && at < f.end);
    if (words.some((m) => isName(m.index) && !gone(m.index))) kept.push(text);
    lost.push(...words.filter((m) => !isName(m.index) && gone(m.index)).map((m) => m[0]));
  }
  assert.deepEqual([set.lines.length, set.lines.filter((l) => l.names.length).length], [169, 53]);
  // No word before the name; "whitlow" is a disease; a saved surname after another person's first names stays.
  assert.deepEqual(kept, ["Bauer, Stephen: AVF revision", "EGD on Nancy Whitlow, prop gtt", "ankle block for Deborah Lynn Marsh"]);
  // As before the rule; "NIM" went too until S-427.
  assert.deepEqual(lost, ["Mercy", "Hospital"]);
});

test("S-631: a saved attending's name after \"patient\" or \"Mrs.\" is the patient's, and after \"Dr.\" the attending's", () => {
  for (const [text, want] of [
    ["patient Lee for TKA", "[NAME] for TKA"],
    ["Pt: Lee, spinal", "[NAME], spinal"],
    ["patient LEE for TKA", "patient [NAME] for TKA"],
    ["Mrs. Okafor wants GETA", "[NAME] wants GETA"],
    ["seen with Dr. Lee", "seen with Dr. Lee"],
    ["seen with Lee", "seen with Lee"],
    ["patient seen, Lee to start", "patient seen, Lee to start"],
    ["Ms. Lee, RN to help", "Ms. Lee, RN to help"],
    ["next patient: Lee for TKA", "next [NAME] for TKA"],
    ["Plan discussed with patient: Lee agrees", "Plan discussed with patient: Lee agrees"],
    ["Discussed with patient - Lee to block", "Discussed with patient - Lee to block"],
    ["talked to patient. Ada Okafor will place epidural", "talked to patient. Ada Okafor will place epidural"],
    ["seen with patient - Lee for TKA", "seen with [NAME] for TKA"],
    ["Mr. Marsh, Art | TKA", "[NAME] | TKA"],
    ["pt name: Marsh, Tom | TKA", "pt [NAME] | TKA"],
  ])
    assert.equal(clean(text), want);
});

test("S-631: a whole name with a saved surname in it is another person's: out of the label, and no attending", () => {
  for (const [line, label] of [
    ["LEE, BRUCE | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["LEE,BRUCE | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["lee, bruce | lap chole | geta", "lap chole geta"],
    ["LEE BRUCE | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["Bruce Lee | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["LEE, MARK | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["LEE, QUILLON | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["OR 3 0730 LEE, BRUCE LAP CHOLE GETA", "LAP CHOLE GETA"],
    ["OR 2 0730 Bruce Lee | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["0730 | Bruce Lee | LAP CHOLE | GETA", "LAP CHOLE GETA"],
    ["lap chole GETA for lee bruce", "lap chole GETA"],
    ["marsh, tom | whipple | geta", "whipple geta"],
    ["marsh, mark | c section | geta", "c section geta"],
    ["pat marsh | thyroidectomy | lma", "thyroidectomy lma"],
    ["turp geta marsh, sam", "turp geta"],
    ["Patient Lee, Bruce for TKA", "for TKA"],
    ["name: Lee, Bruce TKA", "TKA"],
  ]) {
    const board = parseBoardLine(line, STAFF);
    assert.deepEqual([board?.label, board?.attending, parsePlanText(line, STAFF).plan.attending], [label, undefined, undefined], line);
    const read = readCapture(line, STAFF);
    assert.deepEqual([read.rows[0]?.label, read.parsed.plan.attending], [label, undefined], line);
    assert.doesNotMatch(read.parsed.clean, /lee|bruce|mark|quillon|marsh|\b(?:tom|pat|sam)\b/i);
  }
  assert.equal(parseBoardLine("Mr. Lee, Bruce", STAFF), null, "a name alone is no case");
  assert.equal(parseBoardLine("MARSH, LEWIS, GRACE | TKA", STAFF)?.label, "TKA");
  for (const [line, name] of [
    ["MARSH, LEWIS, GRACE | TKA", "Marsh"],
    ["TKA for Bruce Lee, MD", "Lee"],
    ["LEE, BRUCE MD | TKA", "Lee"],
    ["LEE | LAP CHOLE | GETA", "Lee"],
    ["Marsh, GI | EGD", "Marsh"],
    ["lee, spinal, TKA", "Lee"],
    ["marsh, tka", "Marsh"],
    ["marsh, in-patient", "Marsh"],
  ])
    assert.deepEqual([parseBoardLine(line, STAFF)?.attending, parsePlanText(line, STAFF).plan.attending], [name, name], line);
  // S-670: both are saved, or Kim Lee is the patient: asked, where Lee was taken.
  assert.deepEqual([parseBoardLine("TKA, Lee, Kim, spinal", STAFF)?.attending, parsePlanText("TKA, Lee, Kim, spinal", STAFF).plan.attending], ["", undefined]);
});

test("S-631: with the patient and the attending of one surname on the line, the patient goes and the attending stays", () => {
  for (const [line, label] of [
    ["Helen Marsh | CABG | GETA | Dr. Marsh", "CABG GETA"],
    ["MARSH, BRUCE | TKA | GETA | MARSH", "TKA GETA"],
    ["PATIENT MARSH FOR WHIPPLE, ATTENDING MARSH", "PATIENT FOR WHIPPLE, ATTENDING"],
    ["MR. MARSH TKA MAC WITH MARSH", "MR. TKA MAC"],
    ["mr. marsh tka, attending marsh", "mr. tka, attending"],
    ["PATIENT MARSH | TKA | GETA | MARSH", "PATIENT TKA GETA"],
  ]) {
    const read = readCapture(line, STAFF);
    assert.deepEqual([read.rows[0]?.label, read.rows[0]?.attending, read.parsed.plan.attending], [label, "Marsh", "Marsh"], line);
    assert.deepEqual([parseBoardLine(line, STAFF)?.attending, read.parsed.clean.match(/marsh/gi)?.length], ["Marsh", 1], line);
    assert.doesNotMatch(read.parsed.clean, /helen|bruce/i);
  }
});

test("S-631: a saved attending typed \"LAST, FIRST\" in the last column of a line that told its patient stays the attending; the first name goes", () => {
  for (const [line, label] of [
    ["0730 | SMITH, JOHN | 63M | TKA | GETA | MARSH, HELEN", "TKA GETA"],
    ["0730 | Smith, John | 63M | TKA | GETA | Marsh, Helen", "TKA GETA"],
    ["OR 3 0730 SMITH, JOHN 63M TKA GETA MARSH, HELEN", "TKA GETA"],
    ["0730 | TKA | 63F | spinal | Marsh, Helen", "TKA spinal"],
    ["MARSH, BRUCE | 63M | TKA | GETA | MARSH, HELEN", "TKA GETA"],
    ["LEE, SUSAN | 45F | TKA | GETA | MARSH, HELEN", "TKA GETA"],
  ]) {
    assert.deepEqual([parseBoardLine(line, STAFF)?.label, parseBoardLine(line, STAFF)?.attending], [label, "Marsh"], line);
    // In Title case the capture sheet takes a whole "Last, First" out before the readers see it, as before S-631.
    if (line.includes("Marsh")) continue;
    const read = readCapture(line, STAFF);
    assert.deepEqual([read.rows[0]?.label, read.rows[0]?.attending, read.parsed.plan.attending], [label, "Marsh", "Marsh"], line);
    assert.doesNotMatch(read.parsed.clean, /helen|john|susan|bruce/i, line);
  }
  for (const [line, name] of [
    ["TKA 63F LEE, ROBERT", undefined],
    ["CABG 67M LEE, ROBERT GETA Marsh", "Marsh"],
    ["TKA 63F Marsh GETA LEE, ROBERT", "Marsh"],
    ["TKA 63F GETA for Lee, Robert", undefined],
    ["TKA 63F GETA patient Lee, Robert", undefined],
  ] as const) {
    const read = readCapture(line, STAFF);
    assert.deepEqual([parseBoardLine(line, STAFF)?.attending, read.rows[0]?.attending], [name, name], line);
    assert.doesNotMatch(`${read.parsed.clean} ${read.rows[0]?.label}`, /lee|robert/i, line);
  }
});

test("S-631: a long line of rooms and times is read at once", () => {
  const took = cpuMs(() => parsePlanText(`${"OR 2 ".repeat(40)}${"0730 | ".repeat(40)}Lee Lee Lee x`, STAFF));
  assert.ok(took < 1000, `${took} ms`);
});

test("S-640, S-631: a logged case and a spoken one keep neither name", () => {
  const { case: kept, findings } = cleanPrivateFields({ ...row("1"), procedure: "TKA for Maria Gomez", note: "patient Lee for TKA, seen with Dr. Lee" }, STAFF);
  assert.deepEqual([kept.procedure, kept.note, findings.length], ["TKA for [NAME]", "[NAME] for TKA, seen with Dr. Lee", 2]);
  const at = { capturedAt: "2026-12-23T12:00:00Z", capturedOn: "2026-12-23" };
  const items = toInboxItems([{ id: "a", text: "spinal for maria gomez with Dr. Lee", ...at }, { id: "b", text: "patient Lee for TKA", ...at }], new Set(), STAFF);
  assert.deepEqual(items.map((i) => [i.clean, i.removed]), [["spinal for [NAME] with Dr. Lee", "1 name"], ["[NAME] for TKA", "1 name"]]);
});

async function app(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}

test("S-640: the new-case form says a name was found and saves the Procedure field without it", async (t) => {
  const data = await app(t);
  const form = screen("app/(tabs)/log/new-case.tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}), useNavigation: () => ({ setOptions: () => {} }) },
  });
  const draw = () => form.draw();
  const field = (label: RegExp) => draw().find((n) => n.type === "Field" && label.test(n.props.label))!.props;
  field(/^Age at procedure/).onChange("600");
  draw().find((n) => n.type === "Choice" && /^ASA/.test(n.props.label))!.props.onChange("2");
  field(/^Procedure category/).onChange("TKA for Maria Gomez");
  field(/learning note/).onChange("block for Austin Flint murmur");
  draw().find((n) => n.type === "Check" && /verified/.test(n.props.label))!.props.onPress();
  await press(draw(), "Save case");
  const [saved] = data.caseStore.snapshot().data;
  assert.deepEqual([saved.procedure, saved.note], ["TKA for [NAME]", "block for Austin Flint murmur"]);
});

test("S-631: the case page's note is kept without a patient who has the attending's surname", async (t) => {
  const data = await app(t);
  await data.workspaceStore.update(() => [newCase("1", row("G-7K3Q1"), "name", "synthetic", new Date(2026, 11, 22, 12))]);
  const c = () => data.workspaceStore.snapshot().data[0];
  const notes = screen("features/case/CaseNotes.tsx", data, {
    "features/case/notesToSave": createRequire(__filename)("../features/case/notesToSave"),
    "features/case/saveCase": { markRoom: async () => {}, saveCase: (id: string, f: (x: object) => object) => data.workspaceStore.update((all) => all.map((x) => (x.id === id ? (f(x) as typeof x) : x))) },
  });
  const draw = () => notes.draw("CaseNotes", { c: c(), staff: STAFF });
  draw().find((n) => n.type === "Field")!.props.onChange("patient Lee wants spinal, tell Dr. Lee. Labs re Maria Gomez");
  await press(draw(), "Save notes");
  assert.equal(c().notes, "[NAME] wants spinal, tell Dr. Lee. Labs re [NAME]");
});

test("S-670: a patient last on the line, with a saved attending's surname, is not the attending, and the surname goes", () => {
  for (const [line, attending, note] of [
    // This attending has a cell already.
    ["0730 | TKA | 63M | GETA | Dr. Lee | LEE, ROBERT", "Lee", "0730 | TKA | 63M | GETA | Dr. Lee | [NAME]"],
    ["63M | TKA | GETA | LEE | LEE, ROBERT", "Lee", "63M | TKA | GETA | LEE | [NAME]"],
    // Another attending is named by title, though not saved.
    ["63M | TKA | GETA | attending: Patel | LEE, ROBERT", "Patel", "63M | TKA | GETA | attending: Patel | [NAME]"],
    // The cell says who it is, or stands beside a record number or a birth date.
    ["OR 3 | 63M | TKA | GETA | surgeon: LEE, ROBERT", undefined, "OR 3 | 63M | TKA | GETA | surgeon: [NAME]"],
    ["OR 3 | 63M | TKA | GETA | CRNA LEE, ROBERT", undefined, "OR 3 | 63M | TKA | GETA | CRNA [NAME]"],
    ["63M | TKA | GETA | Patient | LEE, ROBERT", undefined, "63M | TKA | GETA | Patient | [NAME]"],
    ["63M TKA GETA mother LEE, SUSAN", undefined, "63M TKA GETA mother [NAME]"],
    ["63M | TKA | MRN 1234567 | LEE, ROBERT", undefined, "63M | TKA | [ID] | [NAME]"],
    // The attending's own column still.
    ["0730 | SMITH, JOHN | 63M | TKA | GETA | MARSH, HELEN", "Marsh", "0730 | [NAME] | 63M | TKA | GETA | MARSH, [NAME]"],
  ] as const) {
    const read = parseBoardLine(line, STAFF)!;
    assert.equal(read.attending ?? undefined, attending, line);
    assert.doesNotMatch(read.label, /lee|robert|susan|helen/i, line);
    assert.equal(readCapture(line, STAFF).parsed.clean, note, line);
  }
});
