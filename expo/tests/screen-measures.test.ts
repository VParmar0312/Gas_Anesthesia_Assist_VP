// s5-a (U5.1, U5.2): the largest-text and reach measures' rules (scripts/screen-measures.js), and what they made change.
// The measuring itself needs a browser: scripts/surface-budget.js --ax5 and scripts/review-pack.js --reach.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { AX1 } from "../constants/theme";
import { checkedDrugs } from "../content/drugChecks";
import { drugReferences } from "../content/drugs";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { readyToFile } from "../content/acgme/batch";
import { curatedChecklists } from "../content/caseChecklists";
import "./helpers/assertGuard.cjs";
import { charEm, DIGIT_EM, doseLineRuns, drawnWidth, highlightParts, keepTogether, MARK_EM, openDoses, openRoute, openTooLong, spokenIfOpened } from "../utils/highlight";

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
  // C3.3 (T-C3.3), table procedure: was `width: 140`. The control beside it ends 12 pt further in (S-888, 14), and at 430 wide it
  // dropped under the chip with both settings named; scripts/motion-check.js reads the row there.
  const or = flat("app", "(tabs)", "or", "index.tsx");
  assert.match(or, /<View style=\{crisisFirst\(fontScale\) \? \{ width: "100%" \} : \{ flexGrow: 1, width: CHIP_BASE \}\}>\{children\}/);
  assert.match(or, /const CHIP_BASE = 128;/);
  assert.match(flat("features", "Discovery.tsx"), /export function RelatedRow\(\{ entry \}: \{ entry: Entry \}\) \{ const \{ fontScale \} = useWindowDimensions\(\); return <EntryRow entry=\{entry\} lines=\{stackedRow\(fontScale\) \? TITLE_LINES : undefined\} \/>;/);
  for (const [n, ...file] of [[1, "features", "DrugDetail.tsx"], [1, "app", "library", "[id].tsx"], [2, "features", "case", "CaseReading.tsx"], [1, "app", "my-checklists", "index.tsx"]] as [number, ...string[]][])
    assert.equal(flat(...file).split("<RelatedRow key={e.id} entry={e} />").length - 1, n, file.join("/"));
});

test("s5-a (S-013): from AX1 a case card draws no rail beside its title, so a long one-word title keeps the card's width", () => {
  const card = flat("components", "flow", "CaseCard.tsx");
  assert.match(card, /\{countUnder \? null : \( <Rail done=\{done\} total=\{total\} /);
  // C2.P (papercuts-c2r 17), table procedure: was 8 at every such size; it is 8 only where a word would not fit between 16s.
  assert.match(card, /paddingVertical: hero \? 16 : 12, \/\/ [^{]*paddingHorizontal: side,/);
  assert.match(card, /const side = countUnder \? \(wideSides \? 16 : 8\) : hero \? 16 : 12;/);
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

// ---------- C1.3 (S-830): the line-break estimate takes measured digit and mark widths ----------

test("S-830: the digit widths are spike S6's table, the largest size per face and weight, with Bold Text off and on", () => {
  const spec = readFileSync(join(__dirname, "fixtures/digit-widths-s6.md"), "utf8");
  const row = (face: string, weight: string) => {
    const m = new RegExp(`^\\| ${face} digit em, ${weight}[^|]*\\| ([\\d. /]+) \\| ([\\d. /]+) \\|$`, "m").exec(spec);
    assert.ok(m, `${face} ${weight}`);
    return [m[1], m[2]].map((cell) => Math.max(...cell.split(" / ").map(Number)));
  };
  for (const [face, name] of [["system", "System"], ["rounded", "Rounded"]] as const)
    for (const weight of ["400", "600", "700"] as const) assert.deepEqual([...DIGIT_EM[face][weight]], row(name, weight), `${face} ${weight}`);
  assert.deepEqual(DIGIT_EM.system["600"], [0.643, 0.681]);
  assert.deepEqual(DIGIT_EM.rounded["700"], [0.669, 0.711]);
  // The marks, as S6 writes them (700 at 17 pt).
  assert.match(spec, /rounded `\.` `,` `:` 0\.300 \(0\.3\), `\/` 0\.404 \(0\.3\), en dash 0\.522 \(0\.62\),/);
  assert.match(spec, /System: `\.` `,` `:` 0\.322, `\/` 0\.309, en dash\s+0\.602, hyphen 0\.459, `%` 1\.010,/);
  assert.match(spec, /With Bold Text the system `%` reaches 1\.121 em and the en dash\s+0\.646 em/);
  assert.deepEqual(MARK_EM.system, { point: 0.322, slash: 0.309, dash: 0.602, percent: 1.01 });
  assert.deepEqual(MARK_EM.rounded, { point: 0.3, slash: 0.404, dash: 0.522, percent: 0.906 });
  assert.deepEqual(MARK_EM.bold, { dash: 0.646, percent: 1.121 });
});

test("S-830: a digit is as wide as it was measured for its face, weight and Bold Text, and never under the earlier 0.62 em", () => {
  // The numeral role (system, 600) is the default: 0.643, not 0.62.
  assert.equal(charEm("7"), 0.643);
  assert.equal(charEm("7", { weight: "700" }), 0.658);
  assert.equal(charEm("7", { weight: "600", boldText: true }), 0.681);
  assert.equal(charEm("7", { face: "rounded", weight: "700", boldText: true }), 0.711);
  // A regular digit measured 0.616: the estimate keeps the earlier 0.62, so no token that opened now stays held.
  assert.equal(charEm("7", { weight: "400" }), 0.62);
  assert.equal(charEm("7", { weight: "400", boldText: true }), 0.643);
  for (const face of ["system", "rounded"] as const)
    for (const weight of ["400", "600", "700"] as const)
      for (const boldText of [false, true]) {
        const draw = { face, weight, boldText };
        assert.ok(charEm("0", draw) >= 0.62 && charEm("–", draw) >= 0.62 && charEm("-", draw) >= 0.62, JSON.stringify(draw));
        assert.ok(charEm("/", draw) >= 0.3 && charEm(".", draw) >= 0.3 && charEm("%", draw) >= 0.9, JSON.stringify(draw));
        // Regular text keeps the earlier marks: S6 measured them at 700 only.
        if (weight === "400") assert.deepEqual(["/", ".", ":", "%", "–"].map((c) => charEm(c, draw)), [0.3, 0.3, 0.3, 0.9, 0.62], JSON.stringify(draw));
        // Letters and spaces are as they were: S6 measured digits and marks only.
        assert.deepEqual(["m", "g", " ", "l", "A"].map((c) => charEm(c, draw)), [0.9, 0.57, 0.3, 0.3, 0.62]);
      }
  // Marks: the system slash and point are a little over the earlier 0.3, the rounded slash a third over it.
  assert.deepEqual([charEm("/"), charEm(":"), charEm("%")], [0.309, 0.322, 1.01]);
  assert.equal(charEm("/", { face: "rounded" }), 0.404);
  assert.equal(charEm("%", { boldText: true }), 1.121);
  assert.equal(charEm("–", { boldText: true }), 0.646);
  // S6's example: "1:200,000" at 17 pt, 600 measured 87.662 pt against the earlier estimate's 83.98 (4.2% under).
  // The estimate is now 87.46 pt: 0.2 pt (0.2%) under that one sample, because S6 gives the marks at 700 only.
  const earlier = (7 * 0.62 + 2 * 0.3) * 17;
  assert.equal(Number(earlier.toFixed(2)), 83.98);
  assert.equal(Number(drawnWidth("1:200,000", 17, 1).toFixed(2)), 87.46);
  assert.ok(87.662 / drawnWidth("1:200,000", 17, 1) < 1.003);
  // Zero-width marks still add nothing.
  assert.equal(drawnWidth("2\u2060–\u20603\u200B", 17, 1), drawnWidth("2–3", 17, 1));
});

test("S-830: a ratio in a bold or semibold plain line is measured in the line's weight, not as regular text", () => {
  // "1:200,000" at 16 pt and the largest text: 282.3 pt as regular text, 300.0 pt at 700. A 291 pt line holds the
  // first and not the second, so the ratio opens after its colon only when the room says the text is bold.
  const scale = 3.571;
  const room = { line: 291, numberSize: 16, unitSize: 16, scale };
  assert.ok(drawnWidth("1:200,000", 16, scale, { weight: "400" }) < 291 && drawnWidth("1:200,000", 16, scale, { weight: "700" }) > 291);
  const held = "epinephrine 1\u2060:\u2060200,000";
  const opened = "epinephrine 1\u2060:\u2060\u200B200,000";
  assert.equal(openDoses("epinephrine 1:200,000", room), held);
  assert.equal(openDoses("epinephrine 1:200,000", { ...room, textWeight: "400" }), held);
  assert.equal(openDoses("epinephrine 1:200,000", { ...room, numberWeight: "700" }), held, "the number's weight alone does not make running text bold");
  assert.equal(openDoses("epinephrine 1:200,000", { ...room, textWeight: "700" }), opened);
  // S6's own sample, through the app's path: a card title (17 pt, 600) with "1:200,000" takes the 87.46 pt estimate,
  // not the regular 83.98: a line between the two holds it as regular text and opens it as a title.
  const title = { line: 86, numberSize: 17, unitSize: 17, scale: AX1 };
  const at = (weight: "400" | "600") => drawnWidth("1:200,000", 17, AX1, { weight });
  const between = (at("400") + at("600")) / 2;
  assert.equal(openDoses("1:200,000", { ...title, line: between }), "1\u2060:\u2060200,000");
  assert.equal(openDoses("1:200,000", { ...title, line: between, textWeight: "600" }), "1\u2060:\u2060\u200B200,000");
  // The two sites whose running text is not regular say so: a plain line (its own weight) and a drug page's note title.
  const txt = readFileSync(join(__dirname, "../components/ui/Txt.tsx"), "utf8");
  assert.ok(txt.includes("const [room, onLayout] = useMeasuredRoom(still ? page : { ...page, textWeight: weight }, still);"));
  const drug = readFileSync(join(__dirname, "../features/DrugDetail.tsx"), "utf8");
  assert.ok(drug.includes('const [room, onLayout] = useMeasuredRoom({ ...useDoseRoom(fontSize, fontSize), textWeight: "600" });'));
  assert.ok(readFileSync(join(__dirname, "../utils/highlight.ts"), "utf8").includes('const textDraw = (room: DoseRoom): Draw => (room.earlier ? { earlier: true } : { weight: room.textWeight ?? "400", boldText: room.boldText });'));
});

test("S-830: a dose that fitted by the earlier estimate and not by the measured one now opens; the room carries weight and Bold Text", () => {
  // "1000 mcg/kg/min" at the largest text: 4 digits at 22 pt. Find a line between the two estimates.
  const scale = 3.571;
  const unit = "\u00A0mcg/kg/min";
  const measured = drawnWidth("1000", 22, scale, { weight: "700" }) + drawnWidth(unit, 16, scale, { weight: "400" });
  const earlier = (4 * 0.62 * 22 + (0.3 + 0.9 + 0.57 * 2 + 0.3 + 0.57 * 2 + 0.3 + 0.9 + 0.3 + 0.57) * 16) * scale;
  assert.ok(measured > earlier + 5, `${measured} against ${earlier}`);
  const line = (measured + earlier) / 2;
  const opened = (room: object) => openTooLong("1000", unit, { line, numberSize: 22, scale, ...room }).unit.includes("\u200B");
  assert.equal(opened({ numberWeight: "700" }), true, "the hero's weight: too long for the line");
  // Bold Text widens it further: a line the 600 digit fits is too short with Bold Text on.
  const at600 = drawnWidth("1000", 22, scale) + drawnWidth(unit, 16, scale, { weight: "400" });
  assert.equal(openTooLong("1000", unit, { line: at600 + 1, numberSize: 22, scale }).unit.includes("\u200B"), false);
  assert.equal(openTooLong("1000", unit, { line: at600 + 1, numberSize: 22, scale, boldText: true }).unit.includes("\u200B"), true);
  // The kit's room: the numeral role's 600 unless told, the hero's 700 on a drug page, a plain line's own weight, and
  // the phone's Bold Text setting (iOS only, one listener).
  const txt = readFileSync(join(__dirname, "../components/ui/Txt.tsx"), "utf8");
  assert.ok(txt.includes('export function useDoseRoom(numberSize: number, unitSize = 16, numberWeight: DigitWeight = "600"): DoseRoom {'));
  assert.ok(txt.includes("const room: DoseRoom = { line: usePageWidth() - 140, numberSize, unitSize, scale: fontScale, numberWeight, boldText };"));
  // On a crisis screen the room is marked `earlier`: none of these widths is used there (tests/type-rhythm.test.ts).
  assert.ok(txt.includes("return earlier ? { ...room, earlier } : room;"));
  assert.ok(txt.includes("useDoseRoom(size, size, still ? undefined : weight)") && txt.includes('const weight = bold ? heavy : "400";'));
  assert.ok(readFileSync(join(__dirname, "../features/DoseLine.tsx"), "utf8").includes('.fontSize, 16, noHero ? "600" : "700")'));
  const bold = readFileSync(join(__dirname, "../components/ui/useBoldText.ts"), "utf8");
  assert.match(bold, /if \(started \|\| Platform\.OS !== "ios"\) return;/);
  assert.match(bold, /addEventListener\?\.\("boldTextChanged", set\)/);
  // No dose room names the rounded face: every dose line is drawn in the system face (spike S6, condition 2).
  for (const f of ["components/ui/Txt.tsx", "features/DoseLine.tsx", "features/CaseChecklist.tsx", "components/flow/NumberChip.tsx", "features/DrugDetail.tsx"]) {
    const src = readFileSync(join(__dirname, "..", f), "utf8");
    assert.doesNotMatch(src, /face: "rounded"/, f);
    // Txt.tsx reads the face for a numeral role only (RoleTxt); no dose component reads it at all.
    if (f !== "components/ui/Txt.tsx") assert.doesNotMatch(src, /useNumeralFace/, f);
  }
});
