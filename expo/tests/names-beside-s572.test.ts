/**
 * S-572: a name beside a record number, phone, e-mail or birth date is taken out with it, and a surname with the initial
 * before it. S-573: the preference field takes the cursor once its sheet is up. Every person and number here is invented.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { setupWordsFile } from "../scripts/caseBuildShared";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { newCase } from "../content/caseWorkspace";
import { deidentify, findIdentifiers } from "../utils/deidentify";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen, textIn } from "./helpers/screen";

const clean = (text: string, keep: string[] = []) => deidentify(text, keep).clean;
const fixture = JSON.parse(readFileSync(join(__dirname, "fixtures", "names-beside-s572.json"), "utf8")) as {
  snippets: { text: string; identifiers: { start: number; end: number }[]; expectedByRules: boolean }[];
  noPerson: string[];
};

test("S-572: the name goes with the number beside it, on either side and in any order of its parts", () => {
  for (const [text, want] of [
    ["MRN 1234567 John Smith TKA", "[ID] [NAME] TKA"],
    ["John Smith MRN 1234567", "[NAME] [ID]"],
    ["MRN: 1234567 SMITH, JOHN", "[ID] [NAME]"],
    ["1234567 J. Smith TKA", "[ID] [NAME] TKA"],
    ["DOB 3/4/1960 John Smith", "[DATE] [NAME]"],
    ["John Smith DOB 3/4/1960", "[NAME] [DATE]"],
    ["555-123-4567 John Smith", "[CONTACT] [NAME]"],
    ["j.smith@example.com John Smith", "[CONTACT] [NAME]"],
    ["John Smith cell 555-123-4567", "[NAME] cell [CONTACT]"],
    ["MRN 1234567\nJosé Muñoz\nTKA", "[ID]\n[NAME]\nTKA"],
    ["MRN 1234567 de la Cruz, Ana TKA", "[ID] [NAME] TKA"],
    ["MRN 1234567 J. K. Smith-Jones Jr., spinal", "[ID] [NAME], spinal"],
    ["Tourniquet time called out. MRN 1234567 J. Smith", "Tourniquet time called out. [ID] [NAME]"],
    // The number was read as grams, and its last four digits stayed.
    ["SSN 642-66-4583 G. Smith", "[ID] [NAME]"],
  ])
    assert.equal(clean(text), want);
});

test("S-572: an initial after a title or \"pt\" takes the surname with it, and a space stays after the tag", () => {
  for (const [text, want] of [
    ["Mr. J. Smith", "Mr. [NAME]"],
    ["MR. J. SMITH TKA", "MR. [NAME] TKA"],
    ["Pt J. Smith", "Pt [NAME]"],
    ["Pt: J Smith", "Pt: [NAME]"],
    ["patient J. Smith wants spinal", "patient [NAME] wants spinal"],
    ["Mr. T. 80M", "Mr. [NAME] 80M"],
    ["Mr. J.K. wants GETA", "Mr. [NAME] wants GETA"],
    ["pt. J. Smith", "pt. [NAME]"],
    ["Mr. - J. Smith", "Mr. - [NAME]"],
    ["Mr. - J.", "Mr. - [NAME]"],
    ["Mr. J. DOB 3/4/1960", "Mr. [NAME] [DATE]"],
  ])
    assert.equal(clean(text), want);
});

test("S-572: words of the case, a desk or a device beside a number stay, and so does a kept staff name", () => {
  for (const text of [
    "MRN 1234567 R TKA",
    "1234567 Stone removal",
    "MRN 1234567 Weber-Ferguson approach",
    "Block room 555-123-4567",
    "555-123-4567 Long finger pinning",
    "Lot 12345678 Zimmer implant",
    "MRN 1234567 E. coli bacteremia",
    "MRN 1234567, General, LMA",
  ])
    assert.doesNotMatch(clean(text), /\[NAME\]/, text);
  for (const text of ["Pt E. coli bacteremia", "Pt T. Bili 3", "MS J. flare", "pt c section", "Pt A fib with RVR", "Pt R Long finger"]) assert.equal(clean(text), text);
  const keep = ["Ada Okafor"];
  assert.equal(clean("555-123-4567 Dr. Okafor", keep), "[CONTACT] Dr. Okafor");
  assert.equal(clean("Dr. A. Okafor 555-123-4567", keep), "Dr. A. Okafor [CONTACT]");
  assert.equal(clean("Dr. A. Okafor, DOB 3/4/1960", keep), "Dr. A. Okafor, [DATE]");
  assert.equal(clean("MRN 1234567 J. Okafor", keep), "[ID] [NAME]", "another person with that surname");
  assert.equal(clean("MRN 1234567 John Smith, Dr. Okafor", keep), "[ID] [NAME], Dr. Okafor");
});

test("S-572: a kept staff name stays however it was saved or typed, and another person with that surname goes", () => {
  for (const [saved, text] of [
    ["Okafor, Ada", "Text Okafor 555-123-4567 before induction"],
    ["Okafor, Ada", "Ada Okafor 555-123-4567"],
    ["Okafor, Ada, MD", "Okafor 555-123-4567"],
    ["Ada Okafor MD", "Okafor 555-123-4567"],
    ["Ada Okafor, MD", "Okafor 555-123-4567"],
    ["Ada Okafor, D.O.", "555-123-4567 A. Okafor"],
    ["Dr. Ada Okafor", "Okafor's cell 555-123-4567"],
    ["Ada M. Okafor", "Ada Okafor 555-123-4567"],
    ["Ada Okafor", "Ada M. Okafor 555-123-4567"],
    ["Ada Okafor", "OKAFOR ADA 555-123-4567"],
    ["Ada Okafor M.D.", "Okafor 555-123-4567"],
    ["Linh Do", "Linh Do 555-123-4567"],
    ["Joaquín Peñaloza", "Penaloza 555-123-4567"],
    ["Joaquin Penaloza", "Peñaloza 555-123-4567"],
    ["Paulette Smith-Rowe", "Smith Rowe 555-123-4567"],
    ["Okafor, Ada", "Thuy Ngo, Okafor 555-123-4567"],
  ])
    assert.equal(clean(text, [saved, "Thuy Ngo"]), text.replace("555-123-4567", "[CONTACT]"), saved);
  const two = ["Desmond Achterberg", "Ngo, Thuy", "Kim James", "Ann Thomas"];
  assert.equal(clean("Call Achterberg, Ngo 555-123-4567", two), "Call Achterberg, Ngo [CONTACT]");
  assert.equal(clean("Call D. Achterberg, Ngo 555-123-4567", two), "Call D. Achterberg, Ngo [CONTACT]");
  assert.equal(clean("MRN 1234567 James Thomas TKA", two), "[ID] [NAME] TKA", "a first name and a surname are one patient");
  for (const [saved, text, want] of [
    ["Okafor, Ada", "J. Okafor 555-123-4567", "[NAME] [CONTACT]"],
    ["Okafor, Ada", "Mr. J. Okafor", "Mr. [NAME]"],
    ["Okafor, Ada", "Pt A. Okafor", "Pt [NAME]"],
    ["Okafor, Ada", "MRN 1234567 Joan Okafor TKA", "[ID] [NAME] TKA"],
    ["Ada Maria Okafor", "MRN 1234567 Maria TKA", "[ID] [NAME] TKA"],
    ["Paulette Smith-Rowe", "MRN 1234567 Smith TKA", "[ID] [NAME] TKA"],
    ["Okafor, Ada", "MRN 1234567 John Smith Okafor", "[ID] [NAME] Okafor"],
  ])
    assert.equal(clean(text, [saved]), want, saved);
});

test("S-572: a disease or operation with an accent is not cut in two", () => {
  for (const word of ["Broström repair", "Kienböck disease", "Ménière disease", "Sjögren", "Brostro\u0308m repair", "c̄ epi"])
    assert.equal(clean(`MRN 1234567 ${word}`), `[ID] ${word}`);
});

test("S-572: an operation, sign or device named after someone stays, and a patient with that surname goes", () => {
  for (const what of [
    "Ross procedure", "Miller 2 easy", "Cook catheter exchange", "Jackson table", "Glenn shunt", "Graves disease", "Graves' disease",
    "Bell palsy", "Bell's palsy", "Turner syndrome", "Jones fracture", "Weber B ankle", "Weber C", "Austin Moore hemi", "Kelly clamp",
    "Swan floated to 48", "Fogarty catheter", "Lambert Eaton", "Pierre Robin sequence", "Smith & Nephew tower", "Alaris channel", "CADD pump", "On-Q ball", "Stealth station",
  ])
    for (const number of ["MRN 1234567", "555-123-4567"]) assert.equal(clean(`${number} ${what}`).replace(/^\[\w+\] /, ""), what);
  for (const [text, want] of [
    ["Ross TKA", "[NAME] TKA"],
    ["Ross repair of hernia", "[NAME] repair of hernia"],
    ["J. Ross procedure", "[NAME] procedure"],
    ["Kelly Ross procedure", "[NAME] procedure"],
    ["Ross procedure: TKA", "[NAME] procedure: TKA"],
    ["Weber C section", "[NAME] C section"],
    ["Weber C-section", "[NAME] C-section"],
    ["Miller 2 level ACDF", "[NAME] 2 level ACDF"],
    ["Miller 3 vessel CABG", "[NAME] 3 vessel CABG"],
    ["Cook catheter ablation", "[NAME] catheter ablation"],
    ["Smith shunt revision", "[NAME] shunt revision"],
    ["Smith fracture femur ORIF", "[NAME] fracture femur ORIF"],
    ["John Fogarty TKA", "[NAME] TKA"],
    ["Fogarty, D. TKA", "[NAME] TKA"],
  ])
    assert.equal(clean(`MRN 1234567 ${text}`), `[ID] ${want}`);
});

test("S-572: over the lines of the held-out set, what is taken out, what is lost, and where", () => {
  const kept: string[] = [];
  for (const { text, identifiers: [name], expectedByRules } of fixture.snippets) {
    const found = findIdentifiers(text);
    const out = (at: number) => found.some((f) => f.start <= at && at < f.end);
    const whole = [...text.slice(name.start, name.end)].every((c, i) => !/\p{L}/u.test(c) || out(name.start + i));
    if (!whole) kept.push(text);
    assert.equal(whole, expectedByRules, text);
    for (const f of found) assert.equal(text.slice(f.start, f.end), f.text);
    const once = clean(text);
    assert.equal(clean(once), once, "cleaned again, nothing more changes");
    assert.doesNotMatch(once, /\[NAME\]\p{L}{2}/u);
  }
  assert.deepEqual([fixture.snippets.length, kept.length], [200, 8]);
  const lost = fixture.noPerson.filter((text) => findIdentifiers(text).some((f) => f.type === "NAME"));
  // Trade names and rare words that no list holds.
  assert.deepEqual(lost, [
    "Spectralink 3176540 Intensivist on nights",
    "Chapel - (555) 528-4616",
    "Chapel DOB 3/10/1934",
  ]);
});

test("S-572: a span counts the letters as typed, also after a long run of spaces and accents", () => {
  const text = "Café note.\n\n\n\n\n\nMRN 1234567      José Muñoz TKA";
  const name = findIdentifiers(text).find((f) => f.type === "NAME")!;
  assert.deepEqual([name.text, text.slice(name.start, name.end)], ["José Muñoz", "José Muñoz"]);
});

test("S-572: no setup's name or other name changes, and the words read from them are current", () => {
  for (const s of caseSetupIndex) for (const text of [s.title, ...s.aliases]) assert.doesNotMatch(clean(text), /\[NAME\]/, text);
  assert.equal(readFileSync(join(__dirname, "../utils/setupWords.ts"), "utf8"), setupWordsFile(), "run npm run gen:case-build");
});

async function app(t: TestContext) {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
}

test("S-572: a preference kept for an attending holds no patient's name, and keeps the attending's own", async (t) => {
  const data = await app(t);
  delete require.cache[require.resolve("../services/attendingNotes")];
  const page = screen("services/attendingNotes.ts", data).module;
  await page.addPreference("Ada Okafor", "Tourniquet time called out. MRN 1234567 J. Smith");
  await page.addPreference("Ada Okafor", "Text Dr. Okafor 555-123-4567 before induction");
  assert.deepEqual(data.attendingPrefsStore.snapshot().data[0].items.toSorted(), [
    "Text Dr. Okafor [CONTACT] before induction",
    "Tourniquet time called out. [ID] [NAME]",
  ]);
});

test("S-572: the case page's note is kept without the name", async (t) => {
  const data = await app(t);
  await data.workspaceStore.update(() => [newCase("1", row("G-7K3Q1"), "name", "synthetic", new Date(2026, 11, 22, 12))]);
  const c = () => data.workspaceStore.snapshot().data[0];
  const notes = screen("features/case/CaseNotes.tsx", data, {
    "features/case/notesToSave": createRequire(__filename)("../features/case/notesToSave"),
    "features/case/saveCase": { markRoom: async () => {}, saveCase: (id: string, f: (x: object) => object) => data.workspaceStore.update((all) => all.map((x) => (x.id === id ? (f(x) as typeof x) : x))) },
  });
  const draw = () => notes.draw("CaseNotes", { c: c(), staff: ["Ada Okafor"] });
  draw().find((n) => n.type === "Field")!.props.onChange("John Smith MRN 1234567 wants spinal, tell Dr. Okafor");
  await press(draw(), "Save notes");
  assert.equal(c().notes, "[NAME] [ID] wants spinal, tell Dr. Okafor");
  assert.match(draw().map(textIn).join(" "), /Removed on this phone: 1 name, 1 record or ID number\./);
});

test("S-572: the new-case form says a name was found and saves the case without it", async (t) => {
  const data = await app(t);
  const form = screen("app/(tabs)/log/new-case.tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}), useNavigation: () => ({ setOptions: () => {} }) },
  });
  const draw = () => form.draw();
  const field = (label: RegExp) => draw().find((n) => n.type === "Field" && label.test(n.props.label))!.props;
  field(/^Age at procedure/).onChange("600");
  draw().find((n) => n.type === "Choice" && /^ASA/.test(n.props.label))!.props.onChange("2");
  field(/^Procedure category/).onChange("DOB 3/4/1960 John Smith TKA");
  field(/learning note/).onChange("Mr. J. Smith wanted spinal");
  assert.match(draw().map(textIn).join(" "), /Possible patient identifiers \(1 date, 2 names\) will be replaced/);
  draw().find((n) => n.type === "Check" && /verified/.test(n.props.label))!.props.onPress();
  await press(draw(), "Save case");
  const [saved] = data.caseStore.snapshot().data;
  assert.deepEqual([saved.procedure, saved.note], ["[DATE] [NAME] TKA", "Mr. [NAME] wanted spinal"]);
});

test("S-573: on a phone the field takes the cursor when its sheet is up, and again after the lock; on the web as it opens", async (t) => {
  const data = await app(t);
  const ask = (OS: string) => {
    const afterLog = { subscribe: () => () => {}, snapshot: () => ({ caseId: "1", attending: "Attending A", text: "", open: true }), leave: () => {}, change: () => {} };
    const s = screen("features/attending/AskAfterLog.tsx", data, {
      "services/afterLog": { afterLog },
      "expo-router": { useFocusEffect: () => {} },
      "react-native": { Platform: { OS }, useWindowDimensions: () => ({ fontScale: 1 }) },
    });
    const tree = s.draw("AskAfterLog", { caseId: "1" });
    return { sheet: tree.find((n) => n.type === "CaseEditorSheet")!.props, field: tree.find((n) => n.type === "Field")!.props };
  };
  const phone = ask("ios");
  let focused = 0;
  phone.field.inputRef.current = { focus: () => focused++ };
  assert.equal(phone.field.autoFocus, false);
  phone.sheet.onShown();
  phone.sheet.onShown();
  assert.equal(focused, 2);
  const web = ask("web");
  assert.deepEqual([web.field.autoFocus, web.sheet.onShown], [true, undefined]);

  // The sheet hands it to its Modal, which the lock cover takes away whole (GuardedModal), so nothing asks under it.
  const router = { usePreventRemove: () => {}, useRouter: () => ({ canGoBack: () => true }), useNavigation: () => ({}) };
  const sheet = screen("features/CaseEditorSheet.tsx", data, {
    "expo-router": router,
    "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) },
  });
  let shown = 0;
  const onShown = () => void shown++;
  const modal = (props: object) => sheet.draw("CaseEditorSheet", { title: "T", dirty: false, onCancel() {}, ...props }).find((n) => n.type === "GuardedModal")!.props;
  // T-C3.7a: the Modal tells the sheet's Crisis as well (crisis-press-c37a.test.ts), also in a sheet whose owner asks nothing.
  const up = modal({ onShown }).onShow;
  assert.equal(shown, 0, "not before it is up");
  up();
  up();
  assert.equal(shown, 2, "each time it is up, once");
  modal({}).onShow();
  assert.equal(shown, 2);
});

test("S-572: a rhythm, blood type, germ or test after \"pt\" is no initial and surname, with no number on the line", () => {
  for (const text of [
    "Pt V tach arrest, shocked x2", "patient V fib", "Pt O neg blood ready", "pt B pos", "Pt A Pos", "Pt E coli UTI", "Pt C dif", "Pt T bili 3",
    "Pt D dimer 900", "Pt M spike", "Pt B lynch suture placed", "Pt P mirabilis UTI",
  ])
    assert.equal(clean(text), text);
  for (const [text, want] of [
    ["Pt V Tachman TKA", "Pt [NAME] TKA"],
    ["Pt O Negron", "Pt [NAME]"],
    ["Pt B Lynch TKA", "Pt [NAME] TKA"],
    ["Pt A Posada", "Pt [NAME]"],
    ["Mr. V. Tach", "Mr. [NAME]"],
    ["Mr. E Coli TKA", "Mr. [NAME] TKA"],
    ["Mr. M Spike 62M TKA", "Mr. [NAME] 62M TKA"],
    ["name: M Spike", "name: [NAME]"],
    ["SEVERE MR, A FIB", "SEVERE MR, A FIB"],
  ])
    assert.equal(clean(text), want);
});

test("S-572: an operation that Gas has a setup for stays beside a number, and a patient with that surname goes", () => {
  for (const what of ["Ivor Lewis", "ivor lewis", "bidirectional Glenn", "pentalogy of Cantrell", "EC-IC bypass", "RV-PA conduit", "EZ-IO", "Brooke ileostomy", "Barnett pouch", "Ahmed valve", "Wise pattern reduction"]) {
    assert.equal(clean(`${what} MRN 1234567`), `${what} [ID]`);
    assert.equal(clean(`MRN 1234567 ${what}`), `[ID] ${what}`);
  }
  for (const [text, want] of [
    ["MRN 1234567 Lewis esophagectomy", "[ID] [NAME] esophagectomy"],
    ["MRN 1234567 Ahmed valve replacement", "[ID] [NAME] valve replacement"],
    ["MRN 1234567 Brooke ileostomy takedown", "[ID] [NAME] ileostomy takedown"],
    ["MRN 1234567 Glenn TKA", "[ID] [NAME] TKA"],
  ])
    assert.equal(clean(text), want);
});

test("S-572: a record number with no label goes before a date or a phone, and the name beside it", () => {
  for (const [text, want] of [
    ["Tellez 3344556 3/4/1960 TKA", "[NAME] [ID] [DATE] TKA"],
    ["3344556 1960-03-04 TKA", "[ID] [DATE] TKA"],
    ["Tellez 3344556 555-123-4567", "[NAME] [ID] [CONTACT]"],
    ["Tellez 3344551 (555) 123-4567 TKA", "[NAME] [ID] [CONTACT] TKA"],
    ["Tellez 3344551 555-123-4567", "[NAME] [ID] [CONTACT]"],
    ["cell 1-555-123-4567", "cell [CONTACT]"],
    ["MRN 1234567 3344556", "[ID] [ID]"],
    ["BP 3/4/1960 120 80 72", "BP [DATE] 120 80 72"],
  ])
    assert.equal(clean(text), want);
});
