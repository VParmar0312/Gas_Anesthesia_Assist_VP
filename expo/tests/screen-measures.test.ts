// s5-a (U5.1, U5.2): the largest-text and reach measures' rules (scripts/screen-measures.js), and what they made change.
// The measuring itself needs a browser: scripts/surface-budget.js --ax5 and scripts/review-pack.js --reach.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { checkedDrugs } from "../content/drugChecks";
import { drugReferences } from "../content/drugs";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { readyToFile } from "../content/acgme/batch";
import { curatedChecklists } from "../content/caseChecklists";
import { doseLineRuns, highlightParts, keepTogether, openDoses, openRoute, openTooLong, spokenIfOpened } from "../utils/highlight";

type Control = { name: string; role: string; footer: boolean; whole: boolean; filled: boolean; disabled: boolean; top: number; bottom: number; centre: number };
type Word = { word: string; width: number; y: number };
type Read = { route: string; size: string; error?: string; screen: null | { fold: number; tabTop: number; column: number; firstContent: number; controls: Control[]; broken: Word[] } };
type M = {
  LONG_WORD: string;
  longWordSeed: (seed: Record<string, string>) => Record<string, string>;
  AX5: number;
  AX5_SCREENS: string[];
  AX5_SIZES: Record<string, { w: number; h: number }>;
  REACH_SIZES: Record<string, { w: number; h: number }>;
  ENFORCED_AX5: Set<string>;
  DOSES_AX5: Set<string>;
  ACTIONS: Record<string, { main?: RegExp; why?: string }>;
  inBottomThird: (centre: number, tabTop: number) => boolean;
  primaryOf: (route: string, controls: Control[]) => Control | null;
  ax5Rows: (r: Read[]) => { route: string; fail: string[]; tooWide?: number; below?: Word[] }[];
  ax5Table: (r: unknown) => string;
  reachRows: (r: Read[]) => { reached?: boolean; ok: boolean; why?: string; action?: string }[];
  reachTable: (r: unknown) => string;
  refusedSaveRow: (r: { size: string; read?: Refused; error?: string }) => { route: string; fail: string[] };
};
type Refused = { reason: string; inForm: boolean; top: number; formHeight: number; tabTop: number; reasonTop: number; reasonBottom: number; saveTop: number; saveBottom: number; saveOnTop: boolean };
const m = createRequire(__filename)("../../scripts/screen-measures.js") as M;
const flat = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8").replace(/\s+/g, " ");

const control = (name: string, over: Partial<Control> = {}): Control => ({ name, role: "button", footer: false, whole: true, filled: false, disabled: false, top: 100, bottom: 148, centre: 124, ...over });
const read = (route: string, controls: Control[], broken: Word[] = []): Read => ({ route, size: "se", screen: { fold: 595, tabTop: 595, column: 335, firstContent: 100, controls, broken } });

test("s5-a: --ax5 measures its twelve screens at iPhone SE and Pro Max; five of them need an action above the fold", () => {
  assert.deepEqual(m.AX5_SIZES, { se: { w: 375, h: 667 }, promax: { w: 440, h: 956 } });
  assert.equal(m.AX5, 3.571);
  for (const r of ["/today", "/plan", "/log", "/library", "/case/{id}"]) assert.ok(m.ENFORCED_AX5.has(r) && m.AX5_SCREENS.includes(r), r);
  for (const r of ["/or", "/or/tools", "/library/drug-1", "/library/rx-esmolol", "/library/setup-asd-repair", "/library/rx-gabapentin", "/appstore/crisis/bronchospasm-severe", "/tool/apfel"]) assert.ok(m.AX5_SCREENS.includes(r), r);
});

test("s5-a: --ax5 fails a missing or cut main action, a word broken in view and a dose unit broken anywhere", () => {
  const fail = (r: Read) => m.ax5Rows([r])[0].fail;
  const log = control("Log a case", { filled: true });
  assert.deepEqual(fail(read("/log", [log])), []);
  assert.equal(fail(read("/log", [{ ...log, whole: false }])).length, 1, "a cut action");
  assert.equal(fail(read("/log", [control("More: board")])).length, 1, "another control does not stand in for it");
  assert.equal(fail({ route: "/log", size: "se", screen: null, error: "timeout" }).length, 1, "a screen not measured is not passed");
  assert.deepEqual(fail(read("/tool/apfel", [control("Female sex: Yes", { whole: false })])), [], "not one of the five");
  assert.deepEqual(fail(read("/log", [log], [{ word: "Crisis", width: 145, y: 202 }])), ["broken in view: Crisis"]);
  for (const unit of ["mcg/", "kg", "min;"]) assert.deepEqual(fail(read("/library/drug-1", [], [{ word: unit, width: 60, y: 4000 }])), [`dose units broken: ${unit}`]);
  // The app opens a unit with a zero-width space before each piece it may break at; a piece cut after one still fails.
  for (const unit of ["\u200Bmcg/", "\u200Bkg/", "\u200Bmin", "\u2060mg"])
    assert.deepEqual(fail(read("/library/drug-1", [], [{ word: unit, width: 60, y: 4000 }])), [`dose units broken: ${unit.slice(1)}`]);
  assert.deepEqual(fail(read("/library/drug-1", [], [{ word: "(ng/", width: 60, y: 4000 }])), ["dose units broken: (ng/"]);
  // The three pages measured for their doses only (long words wrap there at this size). Their dose units still fail.
  assert.deepEqual([...m.DOSES_AX5], ["/library/rx-esmolol", "/library/rx-gabapentin", "/appstore/crisis/bronchospasm-severe"]);
  assert.deepEqual(fail(read("/library/rx-esmolol", [], [{ word: "Antihypertensive", width: 480, y: 130 }, { word: "min", width: 90, y: 5000 }])), ["dose units broken: min"]);
  const [below] = m.ax5Rows([read("/library", [control("Search names, aliases or topics")], [{ word: "Anticoagulation", width: 443, y: 2296 }, { word: "Room", width: 90, y: 2400 }])]);
  assert.deepEqual([below.fail, below.below?.length, below.tooWide], [[], 2, 1], "other words further down are counted, not failed");
  assert.match(m.ax5Table(m.ax5Rows([read("/log", [])])), /1 of 1 enforced have no main action whole/);
});

test("s5-a: the bottom third is measured above the tab bar; a pinned filled button is the primary before any other", () => {
  assert.deepEqual([514, 515, 772, 773].map((y) => m.inBottomThird(y, 772)), [false, true, true, false]);
  const inPage = control("Save the plan", { filled: true }), pinned = control("Case done · log it", { filled: true, footer: true });
  assert.equal(m.primaryOf("/case/{id}", [control("Crisis"), inPage, pinned])?.name, pinned.name);
  assert.equal(m.primaryOf("/plan", [control("Crisis"), control("Start a case")])?.name, "Start a case", "no filled button: the named action");
  assert.equal(m.primaryOf("/log", [control("More: board")]), null);
});

test("s5-a: a primary out of reach fails unless its screen says why in one line; Log and the detailed form have no excuse", () => {
  const [log, plan, gone] = m.reachRows([
    read("/log", [control("Log a case", { filled: true, centre: 230 })]),
    read("/plan", [control("Start a case", { centre: 204 })]),
    { route: "/plan", size: "se", screen: null },
  ]);
  assert.deepEqual([log.reached, log.ok], [false, false]);
  assert.deepEqual([plan.reached, plan.ok, !!plan.why], [false, true, true]);
  assert.equal(gone.ok, false);
  for (const route of ["/log", "/log/new-case", "/case/{id}", "/or"]) assert.equal(m.ACTIONS[route].why, undefined, route);
  // Every route the pack shoots is named, so a new one cannot pass by being forgotten.
  const pack = readFileSync(join(__dirname, "../../scripts/review-pack.js"), "utf8");
  const routes = pack.slice(pack.indexOf("const ROUTES = ["), pack.indexOf("const BIG_TEXT")).match(/"\/[^"]*"/g)!.map((r) => r.slice(1, -1));
  assert.ok(routes.length >= 37);
  for (const r of routes) assert.ok(m.ACTIONS[r], r);
});

test("s5-a (B-11): Log a case and the detailed form's Save sit in the pinned footer", () => {
  // S-393: LogFooter pins the last action's message, with its Undo, above the button.
  assert.match(flat("app", "(tabs)", "log", "index.tsx"), /<LogFooter> <Button title="Log a case" hint="[^"]+" onPress=[^<]*\/> <\/LogFooter>/);
  assert.match(flat("features", "log", "QuickLog.tsx"), /<ScreenFooter> \{pinned\} \{children\} <\/ScreenFooter>/);
  assert.match(flat("app", "(tabs)", "log", "new-case.tsx"), /<ScreenFooter> <AsyncButton title="Save case" onError=/);
});

test("s5-a (U5.2): a refused save shows its reason in the form, not in the pinned footer, and --ax5 measures it", () => {
  const form = flat("app", "(tabs)", "log", "new-case.tsx");
  assert.match(form, /\{refused\.reason \? <Refused key=\{refused\.tries\} reason=\{refused\.reason\} \/> : null\}[^<]*<ScreenFooter>/);
  assert.match(form, /onError=\{\(reason\) => setRefused\(\(r\) => \(\{ reason, tries: r\.tries \+ 1 \}\)\)\}/);
  assert.match(flat("features", "Refused.tsx"), /reveal\(box\.current\);/, "Save is pinned, so the reason is scrolled into view");
  const kit = flat("components", "ui", "Appear.tsx");
  assert.match(kit, /const fail = onError \?\? setError;/);
  assert.equal(kit.match(/setError\(/g), null, "with onError the button draws no notice of its own");
  // The numbers measured at AX5 on an iPhone SE: before the fix (confirmed, empty age; then not confirmed), and after.
  const old = { reason: "Age in months", inForm: false, top: 64, formHeight: 0, tabTop: 604, reasonTop: 73, reasonBottom: 680, saveTop: 688, saveBottom: 781, saveOnTop: false };
  assert.equal(m.refusedSaveRow({ size: "se", read: old }).fail.length, 3);
  const unconfirmed = { ...old, formHeight: 52, reasonTop: 125, reasonBottom: 486, saveTop: 494, saveBottom: 587, saveOnTop: true };
  assert.equal(m.refusedSaveRow({ size: "se", read: unconfirmed }).fail.length, 2);
  const now = { ...unconfirmed, inForm: true, formHeight: 421, reasonTop: 72, reasonBottom: 679 };
  assert.deepEqual(m.refusedSaveRow({ size: "se", read: now }).fail, []);
  assert.equal(m.refusedSaveRow({ size: "se", read: { ...now, reasonTop: 500 } }).fail.length, 1, "below the fold");
  assert.deepEqual(m.refusedSaveRow({ size: "se", error: "timeout" }).fail, ["not measured"]);
});

test("s5-a (S-013): from AX1 the OR tab's Crisis chip has its row to itself, and a drug page's tools stack", () => {
  assert.match(flat("app", "(tabs)", "or", "index.tsx"), /<View style=\{crisisFirst\(fontScale\) \? \{ width: "100%" \} : \{ flexGrow: 1, flexBasis: 140 \}\}>\{children\}/);
  assert.match(flat("features", "Discovery.tsx"), /export function RelatedRow\(\{ entry \}: \{ entry: Entry \}\) \{ const \{ fontScale \} = useWindowDimensions\(\); return <EntryRow entry=\{entry\} lines=\{stackedRow\(fontScale\) \? TITLE_LINES : undefined\} \/>;/);
  for (const [n, ...file] of [[1, "features", "DrugDetail.tsx"], [1, "app", "library", "[id].tsx"], [2, "features", "case", "CaseReading.tsx"], [1, "app", "my-checklists", "index.tsx"]] as [number, ...string[]][])
    assert.equal(flat(...file).split("<RelatedRow key={e.id} entry={e} />").length - 1, n, file.join("/"));
});

test("s5-a (S-013): from AX1 a case card draws no rail beside its title, so a long one-word title keeps the card's width", () => {
  const card = flat("components", "flow", "CaseCard.tsx");
  assert.match(card, /\{countUnder \? null : \( <Rail done=\{done\} total=\{total\} /);
  assert.match(card, /padding: hero \? 16 : 12, \/\/ [^{]*\.\.\.\(countUnder \? \{ paddingHorizontal: 8 \} : null\),/);
});

test("s5-a: --ax5 reads Log with a long one-word title first in Ready to file; the seed the budgets use is unchanged", () => {
  const key = "gas:acgme-cases:v1";
  const saved: AcgmeCase = {
    caseId: "G-7K3Q2", date: "2026-12-10", yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR", attending: "Attending A",
    procedure: "Labor epidural", kind: "procedure", asa: 2, emergency: false, anesthesia: ["Epidural"], lifeThreatening: "None",
    difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [],
  };
  const seed = { [key]: JSON.stringify({ version: 1, data: [saved] }), other: "x" };
  const before = JSON.stringify(seed);
  const cases = JSON.parse(m.longWordSeed(seed)[key]).data as AcgmeCase[];
  assert.equal(JSON.stringify(seed), before);
  const ready = readyToFile(cases, {}, new Map(), "2026-12-21");
  assert.deepEqual(ready.map((c) => c.procedure), [m.LONG_WORD, "Labor epidural"]);
  assert.equal(new Set(ready.map((c) => c.caseId)).size, 2);
  assert.match(m.LONG_WORD, /^\w{13,}$/, "one word, at least as long as Tonsillectomy");
  const pack = readFileSync(join(__dirname, "../../scripts/review-pack.js"), "utf8");
  assert.equal(pack.split("longWordSeed(").length - 1, 1, "only the --ax5 read");
  assert.match(pack, /if \(ax5Only\) ax5 = [^;]*m\.longWordSeed\(seed\)/);
});

test("s5-a: a dose too long for a line opens before its unit and at its slashes, never inside a word of it; a dose that fits is untouched", () => {
  const se = { line: 375 - 140, numberSize: 17 };
  // The propofol label's sedation dose at AX5 read "25–75 mc" / "g/kg/min".
  assert.deepEqual(openTooLong("25\u2060–\u206075", "\u00A0mcg/kg/min", { ...se, scale: 3.571 }), { value: "25\u2060–\u206075", unit: "\u00A0\u200Bmcg/\u200Bkg/\u200Bmin" });
  // On a Pro Max too: the unit alone is wider than the line, and read "mcg/kg/mi" / "n". One that fits keeps its slashes.
  const max = { line: 440 - 140, numberSize: 16, scale: 3.571 };
  assert.equal(openTooLong("25\u2060–\u2060100", "\u00A0mcg/kg/min", max).unit, "\u00A0\u200Bmcg/\u200Bkg/\u200Bmin");
  assert.equal(openTooLong("0.5\u2060–\u20601", "\u00A0mcg/kg/h", max).unit, "\u00A0\u200Bmcg/kg/h");
  // A percent sign stays on its number: the range opens at its dash, never "2.5–8.5" / "%".
  assert.deepEqual(openTooLong("2.5\u2060–\u20608.5", "%", { ...se, scale: 3.571 }), { value: "2.5\u2060–\u2060\u200B8.5", unit: "%" });
  // Two amounts written as one open at the slash between them, and only when the pair is too long.
  const pair = (text: string, scale: number) => keepTogether(highlightParts(text), { line: 375 - 140, numberSize: 16, scale }).map((p) => p.text).join("");
  assert.equal(pair("1 g/250 mL", 3.571), "1\u00A0g/\u200B250\u00A0mL");
  assert.equal(pair("1 g/250 mL", 1.353), "1\u00A0g/250\u00A0mL");
  // A "Gas follows" title is drawn the same way, and spoken as written.
  const title = "Gas follows: 200 mcg/kg/min for rate, 300 for pressure";
  const room = { ...se, unitSize: 17, scale: 3.571 };
  assert.equal(openDoses(title, room), "Gas follows: 200\u00A0\u200Bmcg/\u200Bkg/\u200Bmin for rate, 300 for pressure");
  assert.equal(spokenIfOpened(title, room), title);
  assert.equal(openDoses(title, { ...room, scale: 1.353 }), title);
  assert.equal(spokenIfOpened("Give 5 mg", room), undefined, "nothing opened, nothing changed");
  assert.match(flat("features", "DrugDetail.tsx"), /<NoteTitle text=\{t\.title\} \/>/);
  assert.match(flat("features", "CaseChecklist.tsx"), /const accessibilityLabel = line \?\? spokenIfOpened\(/);
  assert.match(flat("features", "DoseLine.tsx"), /if \(opened\) return \( <View accessible accessibilityLabel=\{opened\}> \{line\} <\/View> \);/);
  // A chip's route leaves the number only when the three together are too long ("300 mg P" / "O" on an iPhone SE).
  const chip = { ...se, numberSize: 22 };
  assert.equal(openRoute("300", "mg", "PO", { ...chip, scale: 3.571 }, false), "\u200BPO");
  assert.equal(openRoute("300", "mg", "PO", { ...chip, scale: 1.353 }, false), "PO");
  assert.equal(openRoute("5", "mg", "IV", { line: 300, numberSize: 16, scale: 1.8 }, false), "IV");
  assert.match(flat("components/flow", "NumberChip.tsx"), /openRoute\(amount, givenUnit \?\? "", givenRoute \?\? "", room,/);
  // The v1.0.0 crisis steps go through the same rule; their words are the file's own.
  assert.match(flat("app/appstore/crisis", "[protocolId].tsx"), /\{keepTogether\(highlightParts\(step\.detail\), room\)\.map\(/);
  assert.deepEqual(openTooLong("5", "\u00A0mg", { ...se, scale: 3.571 }), { value: "5", unit: "\u00A0mg" });
  assert.equal(openTooLong("1000\u2060–\u20602000", "\u00A0mg", { ...se, scale: 3.571 }).value, "1000\u2060–\u2060\u200B2000", "a number too long alone opens after its dash");
  assert.equal(openTooLong("Supine", "", { ...se, scale: 9 }).unit, "", "no unit, nothing to open");
  // Every dose in the app: unchanged at the standard sizes (up to 1.353) on an iPhone SE; only zero-width characters are added at AX5.
  const texts = [
    ...checkedDrugs.flatMap((d) => [d.dose, d.pediatricDose ?? "", d.maxDose ?? "", d.notes]),
    ...drugReferences.flatMap((d) => [d.dose, d.warning, d.learn]),
    ...Object.values(curatedChecklists).flatMap((l) => l.phases.flatMap((p) => p.items.map((i) => i.text))),
  ];
  assert.ok(texts.length > 500);
  let opened = 0;
  let held = 0;
  for (const text of texts) {
    assert.deepEqual(doseLineRuns(text, { ...se, numberSize: 22, scale: 1.353 }), doseLineRuns(text), text);
    assert.deepEqual(keepTogether(highlightParts(text), { ...se, scale: 1.353 }), keepTogether(highlightParts(text)), text);
    const big = keepTogether(highlightParts(text), { ...se, scale: m.AX5 }).map((p) => p.text).join("");
    if (big.includes("\u200B")) opened++;
    // A break is only ever before a unit, after a slash or after a dash: never inside "mcg", "kg", "min" or a number.
    assert.doesNotMatch(big, /[^\u00A0/\u2060]\u200B/, text);
    // S-340: a ratio or range in the running text is held at AX5 too, with word joiners; nothing else is added.
    const joined = keepTogether(highlightParts(text)).map((p) => p.text).join("");
    assert.equal(big.replace(/[\u200B\u2060]/g, ""), joined.replace(/\u2060/g, ""), text);
    if (big.replace(/\u200B/g, "") !== joined) held++;
  }
  assert.ok(opened > 0 && held > 0);
});
