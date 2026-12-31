// U4.6 (S-090): calculators show their result as the resident types, except where a confirm step gates it; a result
// opened from a case goes into that case's notes only. Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { textOf } from "./helpers/source";
import { calculateTool, toolDefinitions } from "../content/tools";
import {
  inputsComplete,
  isLive,
  liveOutcome,
  liveResults,
  toolNoteLine,
  toolSourceLine,
  splitResult,
  significantDigits,
  heroParts,
  heroPieces,
  heroFits,
  optionLabelCap,
  CHIP_INSET,
  trayValueCap,
  fieldUnit,
  messageWithUnit,
  HERO_MAX_DIGITS,
  HERO_TOOLS,
  ANSWER_ROW,
  heroShape,
  LONG_RESULT,
  TRAY_SHARE,
  trayMaxHeight,
  fitsOneLine,
  textWidthEstimate,
  type ToolRow,
  FIT_MIN_SCALE,
  FIT_ROOM_SHARE,
  capUnder,
  trayFitCap,
  trayRowShare,
  TRAY_MORE_LINE,
  fieldTitle,
  gasToolLines,
  keepRatios,
  keepUnits,
  shownFieldUnit,
  trayTopSize,
  wordFitCap,
} from "../content/toolLive";
import {
  addDoseToNotes,
  addLineToCase,
  addLineToNotes,
  caseForPage,
  currentCase,
  doseNoteLine,
  lineKeptAsIs,
  lineOnNotes,
  MAX_NOTES,
  setCaseNotes,
} from "../content/caseNow";
import { shortCite } from "../content/citeLabel";
import { CASE_TOOL_ORDER } from "../content/caseSizing";
import {
  addLibraryRef,
  newCase,
  onCase,
  type GasCase,
} from "../content/caseWorkspace";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { deidentify } from "../utils/deidentify";
import { drugReferences } from "../content/drugs";

const read = (...p: string[]) => textOf(join(...p));
const tool = (id: string) => toolDefinitions.find((t) => t.id === id)!;
const now = new Date("2027-01-10T12:00:00Z");
const draft = draftFromTemplate(
  starterTemplates.find((t) => t.id === "gi-mac")!,
  {
    today: "2027-01-10",
    yearInProgram: 2,
    site: "Synthetic General",
    attending: "Dr Test",
  },
);
const synthetic = (id: string): GasCase =>
  newCase(id, draft, "name", "synthetic", now);
const four = {
  female: "Yes",
  history: "Yes",
  nonsmoker: "Yes",
  opioids: "Yes",
};

test("U4.6: a confirm tool is not live, and calculateTool still refuses it unconfirmed", () => {
  const lido = tool("lidocaine");
  assert.ok(lido.confirm, "lidocaine keeps its confirm step");
  assert.equal(isLive(lido), false);
  const filled = Object.fromEntries(
    lido.fields.map((f) => [f.id, String((f.min + f.max) / 2)]),
  );
  for (const c of lido.choices ?? []) filled[c.id] = c.values[0];
  assert.throws(
    () => calculateTool(lido, filled, false),
    /Confirm applicability/,
  );
  assert.ok(
    calculateTool(lido, filled, true).length,
    "the same inputs calculate once confirmed",
  );
  assert.equal(
    liveResults(lido, filled),
    null,
    "never live, even with every input filled",
  );
  // Every tool without a confirm is live; the only confirm tool today is lidocaine.
  assert.deepEqual(
    toolDefinitions.filter((t) => !isLive(t)).map((t) => t.id),
    ["lidocaine"],
  );
});

test("U4.6: the confirm gates stay: ToolPanel keeps Check and Calculate for a confirm tool; the dantrolene helper keeps both", () => {
  const panel = read("features", "ToolPanel.tsx").replace(/\s+/g, " ");
  assert.match(
    panel,
    /\{tool\.confirm && \( <Check label=\{tool\.confirm\} checked=\{confirmed\}/,
  );
  assert.match(
    panel,
    /\{tool\.confirm && \( <Button title="Calculate" onPress=\{\(\) => \{ try \{ setResults\(calculateTool\(tool, values, confirmed\)\);/,
  );
  assert.match(panel, /setConfirmed\(!confirmed\); setResults\(\[\]\);/);
  assert.match(
    panel,
    /setResults\(\[\]\); setError\(""\); setConfirmed\(false\);/,
    "a change still clears the tick",
  );
  assert.match(
    panel,
    /isLive\(tool\) \? liveOutcome\(tool, values\) : null/,
    "live only where isLive says",
  );
  const crisis = read(
    "app",
    "(tabs)",
    "or",
    "crisis",
    "[protocolId].tsx",
  ).replace(/\s+/g, " ");
  assert.match(
    crisis,
    // U4.5 (S-089) set the helper's tick flat inside its step; the tick and its state are unchanged.
    /<Check label="I confirmed measured weight and the available formulation\." (?:flat )?checked=\{confirmed\}/,
  );
  assert.match(crisis, /<Button title="Calculate 2\.5 mg\/kg initial bolus"/);
  assert.match(
    crisis,
    /if \(!confirmed \|\| !form\) throw Error\("Confirm weight and formulation first\."\);/,
  );
});

test("U4.6: Apfel's result is there with four answers and not with three", () => {
  const apfel = tool("apfel");
  assert.ok(isLive(apfel));
  const r = liveResults(apfel, four);
  assert.ok(r);
  assert.deepEqual(
    r,
    calculateTool(apfel, four, false),
    "the same rows Calculate gave",
  );
  const three = { female: "Yes", history: "No", nonsmoker: "Yes" };
  assert.equal(liveResults(apfel, three), null);
  const o = liveOutcome(apfel, three);
  assert.equal(o.complete, false, "partial input is not an error");
  assert.equal(inputsComplete(apfel, four), true);
});

test("U4.6: a numeric tool is complete only with every required field, and out of range is an error then", () => {
  const body = tool("body");
  assert.equal(liveOutcome(body, { weight: "70" }).complete, false);
  const bad = liveOutcome(body, { weight: "7", height: "170", sex: "male" });
  assert.equal(bad.complete, true);
  assert.equal(bad.results, null);
  assert.ok(bad.error.length > 0);
  assert.ok(liveResults(body, { weight: "70", height: "170", sex: "male" }));
});

test("U4.6 (D-86): one source line per result", () => {
  assert.equal(toolSourceLine(tool("apfel")).split("Source:").length, 2);
  assert.match(toolSourceLine(tool("apfel")), /^Source: \S/);
  assert.equal(
    toolSourceLine(tool("percent")),
    "Source: arithmetic (formula on this page)",
  );
});

test("U4.6: the note line names the tool, the inputs, the result and the source, and survives the de-identifier", () => {
  const apfel = tool("apfel");
  const line = toolNoteLine(apfel, four, liveResults(apfel, four)!);
  assert.match(
    line,
    /^Apfel PONV risk \(Gas tool\): Female sex: Yes, History of PONV or motion sickness: Yes, Nonsmoker: Yes, Postoperative opioids expected: Yes; Factors present 4 of 4; PONV risk about 80% \(high\); Prophylaxis .+; Source: .+$/,
  );
  assert.equal(
    deidentify(line, []).clean,
    line,
    "nothing in the line reads as an identifier",
  );
  const body = tool("body");
  const v = { weight: "70", height: "170", sex: "male" };
  const bl = toolNoteLine(body, v, liveResults(body, v)!);
  assert.match(bl, /Confirmed measured weight 70 kg, Measured height 170 cm/);
  assert.equal(deidentify(bl, []).clean, bl);
});

test("U4.6: Add result to notes adds one line to the named case and changes nothing else", () => {
  const apfel = tool("apfel");
  const line = toolNoteLine(apfel, four, liveResults(apfel, four)!);
  const a = synthetic("case-a"),
    b = synthetic("case-b"),
    c = { ...synthetic("case-c"), notes: "Synthetic note." };
  const all = [a, b, c];
  const later = new Date("2027-01-10T13:00:00Z");
  const r = addLineToCase(all, "case-c", line, later);
  assert.equal(r.added, true);
  assert.deepEqual(r.cases[0], a);
  assert.deepEqual(r.cases[1], b);
  assert.equal(
    r.cases[2].notes,
    `Synthetic note.\n${line}`,
    "one line appended",
  );
  assert.equal(r.cases[2].updatedAt, later.toISOString());
  assert.deepEqual(
    { ...r.cases[2], notes: c.notes, updatedAt: c.updatedAt },
    c,
    "only notes and updatedAt change",
  );
  assert.ok(lineOnNotes(r.cases[2], line));
  // Once only; a missing case changes nothing; never past the cap.
  const again = addLineToCase(r.cases, "case-c", line, later);
  assert.equal(again.added, false);
  assert.equal(again.reason, "already");
  assert.deepEqual(again.cases, r.cases);
  const gone = addLineToCase(all, "case-x", line, later);
  assert.equal(gone.reason, "missing");
  assert.deepEqual(gone.cases, all);
  const full = { ...synthetic("case-f"), notes: "x".repeat(MAX_NOTES - 5) };
  assert.equal(addLineToCase([full], "case-f", line, later).reason, "full");
});

test("U4.6: the case passes its id to its tools, and the result action shows only with a case", () => {
  assert.match(
    read("features", "case", "CasePage.tsx"),
    /<CaseTools tools=\{view\.tools\} caseId=\{c\.id\} \/>/,
  );
  assert.match(read("features", "CaseSections.tsx"), /useToolOpener\(c\.id\)/);
  const notes = read("features", "case", "DoseToNotes.tsx");
  assert.match(
    notes,
    /if \(!caseId\) return null;\s+return \(\s+<Private fallback=\{null\}>\s+<ResultButton/,
  );
  assert.match(notes, /addLineToCase\(all, c\.id, line, new Date\(\), staff\)/);
  const route = read("app", "tool", "[id].tsx");
  assert.match(route, /<ToolPanel[\s\S]*\bpin\b[\s\S]*caseId=/);
});

test("U4.6: Done on the number pad is iOS only; the web draws no accessory", () => {
  const done = read("features", "KeyboardDone.tsx");
  assert.match(done, /if \(Platform\.OS !== "ios"\) return null;/);
  assert.match(done, /onPress=\{\(\) => Keyboard\.dismiss\(\)\}/);
  // S-526: each number field ties a bar of its own (tests/keyboard-done-s526.test.ts draws them).
  assert.match(read("components", "ui", "Field.tsx"), /Platform\.OS === "ios" && keyboard !== "default" \? `done-\$\{id\}` : undefined/);
  // D-14: the formula is shown, not folded.
  const panel = read("features", "ToolPanel.tsx");
  assert.doesNotMatch(panel, /<Accordion title="Formula & assumptions">/);
  assert.match(panel, /<Txt>\{tool\.formula\}<\/Txt>/);
});

test("U4.6 review: the pinned tray holds the hero, one short row and the source, capped at 40% of the window; a long row is never in it", () => {
  const panel = read("features", "ToolPanel.tsx");
  const tray = panel.slice(
    panel.indexOf("<ScreenFooter>"),
    panel.indexOf("</ScreenFooter>"),
  );
  assert.ok(tray.length > 0, "the page pins a tray");
  // The tray: hero, the pinned rows, source line, status, inside a scroll capped at 40% of the window's height.
  assert.match(
    tray,
    /<ScrollView\s+style=\{\{ maxHeight: trayMaxHeight\(height, keyboard\), flexGrow: 0 \}\}/,
  );
  assert.match(panel, /const keyboardHeight = useKeyboardHeight\(\);\s+const keyboard = Platform\.OS === "web" \? 0 : keyboardHeight;/);
  // 40% of the window, less the keyboard while it is up (iPhone SE: 667 pt window, 216 pt keypad + 44 pt Done bar).
  assert.equal(TRAY_SHARE, 0.4);
  assert.equal(trayMaxHeight(667), 267);
  assert.equal(trayMaxHeight(667, 260), 163);
  assert.equal(trayMaxHeight(100, 300), 0);
  assert.match(
    tray,
    /\{top\}\s*\{\/\*[^*]*\*\/\}\s*\{pinned\.map\(trayRow\)\}\s*\{pinsResult \? sourceLine : null\}\s*\{status\}/,
  );
  assert.doesNotMatch(tray, /\{rest\}|\{notes\}/);
  // Rule 14: the only scroll in the panel is the tray's; the rows outside it are never behind one.
  assert.equal((panel.match(/<ScrollView/g) ?? []).length, 1);
  assert.equal((panel.match(/maxHeight/g) ?? []).length, 1);
  assert.match(
    panel,
    /const \{ hero, lead, pinned, inline \} = splitResult\(\s+rows,\s+toolId,\s+pin \? fontScale : 1,\s+fitRoom,\s+fontScale,\s+\);/,
  );
  // Apfel's prophylaxis row is long (it carries doses), so it is shown in full under the inputs, not pinned.
  const rows = liveResults(tool("apfel"), four);
  assert.ok(rows);
  const apfel = splitResult(rows, "apfel");
  assert.equal(apfel.hero, rows[0]);
  assert.ok(apfel.hero!.value.length <= LONG_RESULT, "the score is the short hero");
  assert.ok(apfel.inline.some((r) => r.label === "Prophylaxis" && r.value.length > LONG_RESULT));
  assert.ok(apfel.pinned.every((r) => r.value.length <= LONG_RESULT));
});

test("U4.6 fix (typography): body's first row has six significant digits, so it is pinned as a plain row, not the hero", () => {
  const rows = liveResults(tool("body"), { weight: "70", height: "170", sex: "male" });
  assert.ok(rows && rows.length === 6);
  // calculateTool's string is unchanged ("24.2215 kg/m²"); only where it sits changes.
  assert.equal(rows[0].value, "24.2215 kg/m²");
  assert.equal(significantDigits(rows[0].value), 6);
  const normal = splitResult(rows, "body", 1);
  assert.equal(normal.hero, null, "six-digit noise is never the title1 hero");
  assert.deepEqual(
    normal.pinned.map((r) => r.label),
    ["Body mass index", "Ideal body weight (Devine)"],
    "the first row in the hero's place, then one other short row",
  );
  assert.equal(normal.inline.length, 4);
  // Nothing is lost or repeated, and the inline rows keep their order.
  assert.deepEqual(
    [...normal.pinned, ...normal.inline].map((r) => r.label),
    rows.map((r) => r.label),
  );
  // XXXL (1.353) is below AX1: still two pinned rows. AX1 (1.786) and AX5 (3.571): the first, then every other short
  // row (U4.6 fix 7: the tray scrolls with a visible edge, so no row leaves it).
  assert.equal(splitResult(rows, "body", 1.353).pinned.length, 2);
  for (const scale of [1.786, 3.571]) {
    const ax = splitResult(rows, "body", scale);
    assert.equal(ax.hero, null);
    assert.deepEqual(ax.pinned.map((r) => r.label), rows.map((r) => r.label));
    assert.equal(ax.inline.length, 0);
  }
  // A result with no short first row pins no hero and no first row.
  const plan = splitResult([{ label: "Plan", value: "x".repeat(41) }], "apfel");
  assert.equal(plan.hero, null);
  assert.deepEqual(plan.pinned, []);
});

test("U4.6 fix (typography): a hero has at most four significant digits; a short score is still the hero", () => {
  assert.equal(HERO_MAX_DIGITS, 4);
  for (const [value, digits] of [
    ["24.2215 kg/m²", 6],
    ["0.0266667 mcg/kg/min", 6],
    ["1.86667 mcg/min", 6],
    ["65.937 kg", 5],
    ["4 of 4", 1],
    ["2400 mL", 2],
    ["about 80% (high)", 1],
    ["221 ms (at or below 450)", 3],
    ["3769 miles", 4],
  ] as const)
    assert.equal(significantDigits(value), digits, value);
  // A listed tool (dilution), so only the digits decide here.
  const one = (value: string) =>
    splitResult([{ label: "A", value }, { label: "B", value: "1 mL" }], "dilution");
  assert.equal(one("4 of 4").hero?.value, "4 of 4");
  assert.equal(one("3769 miles").hero?.value, "3769 miles");
  assert.equal(one("1.86667 mcg/min").hero, null);
  assert.deepEqual(one("1.86667 mcg/min").pinned.map((r) => r.label), ["A", "B"]);
  // Apfel's score is still the hero, at every size.
  const apfel = liveResults(tool("apfel"), four)!;
  for (const scale of [1, 3.571]) assert.equal(splitResult(apfel, "apfel", scale).hero, apfel[0]);
});

test("U4.6 review: the first short row is the hero at title1, tabular; only it is a live region", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(
    read("content", "toolLive.ts"),
    /const at = ANSWER_ROW\[toolId\] \?\? 0;\s+const answer =\s+rows\[at\] && rows\[at\]\.value\.length <= LONG_RESULT \? rows\[at\] : null;\s+const hero =\s+answer &&\s+at === 0 &&\s+HERO_TOOLS\.includes\(toolId\) &&\s+heroShape\(answer\.value\) &&\s+significantDigits\(answer\.value\) <= HERO_MAX_DIGITS &&\s+(?:\/\/[^\n]*\s+)*\(heroRoom <= 0 \|\| heroFits\(answer\.value, heroRoom, heroScale\)\)\s+\? answer\s+: null;/,
  );
  // One live region at a time: the hero's, or (only when there is no hero) the lead's (the short answer row) in its
  // place; splitResult gives the lead, and a lead is never the hero.
  assert.equal((panel.match(/accessibilityLiveRegion=/g) ?? []).length, 1);
  assert.equal((panel.match(/accessibilityLiveRegion: "polite"/g) ?? []).length, 1);
  assert.match(read("content", "toolLive.ts"), /const lead = answer && !hero \? answer : null;/);
  assert.match(panel, /\{\.\.\.\(r === lead \? leadLive : \{\}\)\}/);
  assert.match(
    panel,
    /accessibilityLiveRegion="polite"\s+style=\{\{\s+color: t\.text,\s+fontSize: typeScale\.title1\.size,\s+lineHeight: typeScale\.title1\.line,\s+fontWeight: "700",\s+fontVariant: \["tabular-nums"\],/,
  );
});

// U4.6 review (D-07): the notes' de-identifier reads a long decimal ("0.0266667") as an ID number. A line it would change
// is never written: the notes would hold "0.[ID]" in place of the dose, and the once-only check would never match.
// Synthetic inputs a resident would type, for every tool a case opens (CASE_TOOL_ORDER and the adult tube).
const caseInputs: Record<string, Record<string, string>> = {
  body: { sex: "female", weight: "68", height: "165" },
  "local-max": { product: "Ropivacaine, peripheral nerve block", weight: "72", percent: "0.5" },
  "block-plan": {
    a: "Lidocaine, plain",
    b: "Bupivacaine, plain",
    weight: "80",
    pa: "1",
    ma: "10",
    pb: "0.25",
    mb: "20",
  },
  "lung-protective": { sex: "male", height: "178", mlkg: "6", plateau: "24", peep: "8", vt: "450" },
  ebv: { line: "Adult woman · 65 mL/kg", weight: "62" },
  "peds-fluids": { weight: "14", hours: "6" },
  drip: {
    drug: "Norepinephrine",
    mix: "Standard mix",
    direction: "mL/h → dose",
    weight: "70",
    amount: "7",
  },
  infusion: {
    direction: "mL/h → dose",
    unit: "mcg/kg/min",
    concUnit: "mcg/mL",
    weight: "70",
    amount: "13",
    concentration: "16",
  },
  "fresh-gas": { agent: "Sevoflurane", fgf: "2", hours: "2.5", weight: "75" },
  "mac-age": { mac: "2", ref: "40", age: "67" },
  crcl: { sex: "female", age: "71", weight: "58", cr: "1.3" },
  "adult-ett": { sex: "Female" },
};

test("U4.6 review (D-07): Add result to notes stores the line as shown or nothing; a redacted number is never written", () => {
  const ids = [...CASE_TOOL_ORDER, "adult-ett"].filter((id) => isLive(tool(id)));
  assert.deepEqual(
    ids.filter((id) => !caseInputs[id]),
    [],
    "every live tool a case opens has synthetic inputs here",
  );
  const later = new Date("2027-01-10T13:00:00Z");
  let refused = 0;
  for (const id of ids) {
    const t = tool(id);
    const rows = liveResults(t, caseInputs[id]);
    assert.ok(rows, `${id}: the synthetic inputs give a result`);
    const line = toolNoteLine(t, caseInputs[id], rows);
    const c = { ...synthetic(`case-${id}`), notes: "Synthetic note." };
    const r = addLineToCase([c], c.id, line, later);
    if (r.added) {
      assert.equal(r.cases[0].notes, `Synthetic note.\n${line}`, `${id}: stored as shown`);
      assert.ok(lineOnNotes(r.cases[0], line), `${id}: the once-only check sees it`);
      assert.equal(addLineToCase(r.cases, c.id, line, later).reason, "already");
    } else {
      assert.equal(r.reason, "altered", `${id}: refused only because the de-identifier would change it`);
      assert.equal(lineKeptAsIs(line), false);
      assert.deepEqual(r.cases, [c], `${id}: nothing written`);
      refused++;
    }
  }
  assert.ok(refused >= 2, "the drip and infusion repros are among the refused");

  // The two repros: a dose in mcg/kg/min with a long decimal. Three taps write nothing and never report "added".
  const drip = tool("drip");
  const dl = toolNoteLine(drip, caseInputs.drip, liveResults(drip, caseInputs.drip)!);
  assert.match(dl, /Dose delivered 0\.0266667 mcg\/kg\/min/);
  const inf = tool("infusion");
  const il = toolNoteLine(inf, caseInputs.infusion, liveResults(inf, caseInputs.infusion)!);
  assert.match(il, /Converted value 0\.0495238/);
  for (const line of [dl, il]) {
    assert.notEqual(deidentify(line, []).clean, line, "the de-identifier would redact this line");
    let cases = [synthetic("case-r")];
    const before = cases;
    for (let i = 0; i < 3; i++) {
      const r = addLineToCase(cases, "case-r", line, later);
      assert.equal(r.added, false);
      assert.equal(r.reason, "altered");
      cases = r.cases;
    }
    assert.deepEqual(cases, before, "no copies, no [ID] in the notes");
    assert.ok(!(cases[0].notes ?? "").includes("[ID]"));
  }
  // A clean line can still be changed by the text it joins ("Patient:" ending the notes reads the tool's name as a
  // name): the notes are kept as they were, not given a changed line.
  const body = tool("body");
  const bl = toolNoteLine(body, caseInputs.body, liveResults(body, caseInputs.body)!);
  assert.ok(lineKeptAsIs(bl));
  const joined = { ...synthetic("case-j"), notes: "Synthetic note. Patient:" };
  const j = addLineToCase([joined], "case-j", bl, later);
  assert.equal(j.added, false);
  assert.equal(j.reason, "altered");
  assert.deepEqual(j.cases, [joined]);
  // The button is not offered for such a line, and a refused tap says so.
  const notes = read("features", "case", "DoseToNotes.tsx");
  assert.match(notes, /if \(line && !lineKeptAsIs\(line\)\)\s+return \(\s+<Txt muted>/);
  // U4.6 fix (states, copy): in the button's place, what is safe and what to do; no de-identifier internals.
  assert.match(
    notes,
    /<Txt muted>\s+Not added automatically: type the result into the case notes yourself\.\s+<\/Txt>/,
  );
  assert.doesNotMatch(notes, /ID number\.|Not offered for this result/);
  assert.match(notes, /reason === "altered"/);
});

test("S-193 (D-07): adding a line never rewrites earlier notes; a kept staff name stays byte for byte on both paths", () => {
  // Synthetic attending, kept by the notes field because the case names them (CasePage `staff`).
  const name = "Dr Kestrel Vantwood";
  const kept = `Plan agreed with ${name}.`;
  const c: GasCase = {
    ...newCase("case-k", { ...draft, attending: name }, "name", "synthetic", now),
    notes: kept,
  };
  const staff = [name];
  // Unkept, the de-identifier would take the name out, so the pins below mean something.
  assert.notEqual(deidentify(kept, []).clean, kept, "the name reads as a name");
  assert.equal(deidentify(kept, staff).clean, kept);
  const later = new Date("2027-01-10T13:00:00Z");
  const apfel = tool("apfel");
  const result = toolNoteLine(apfel, four, liveResults(apfel, four)!);
  const drug = drugReferences[0];
  const paths: [string, string, (k: string[]) => { case: GasCase; added: boolean; reason?: string }][] = [
    ["Add result to notes", result, (k) => {
      const r = addLineToCase([c], c.id, result, later, k);
      return { case: r.cases[0], added: r.added, reason: r.reason };
    }],
    ["Dose to case notes", doseNoteLine(drug), (k) => addDoseToNotes(c, drug, later, k)],
    ["Values to case notes", result, (k) => addLineToNotes(c, result, later, k)],
  ];
  for (const [path, line, add] of paths) {
    // With the case's staff kept, as the notes field keeps them: exactly one line appended, every earlier character
    // unchanged.
    const r = add(staff);
    assert.equal(r.added, true, path);
    assert.equal(r.case.notes, `${kept}\n${line}`, `${path}: kept name intact, one line appended`);
    // A name kept earlier that this call does not keep: nothing written, the notes as they were, "altered".
    const n = add([]);
    assert.equal(n.added, false, path);
    assert.equal(n.reason, "altered", path);
    assert.equal(n.case.notes, kept, `${path}: earlier notes untouched`);
  }
  // The UI passes the same staff names the case page's notes field keeps, and refuses with the plain message.
  const ui = read("features", "case", "DoseToNotes.tsx").replace(/\s+/g, " ");
  assert.match(ui, /\[\.\.\.staffNames\(logged, x\.draft\), \.\.\.caseStaff\(all, prefs\)\]/);
  assert.match(ui, /addLineToCase\(all, c\.id, line, new Date\(\), staff\)/);
  assert.match(ui, /Not added: the notes could not take this line unchanged\. Type it in the notes yourself\./);
  // Both paths keep the one byte-for-byte check.
  assert.match(
    read("content", "caseNow.ts"),
    /if \(deidentifyNotes\(next, keepNames\)\.clean\.trim\(\) !== next\) return \{ case: c, added: false, reason: "altered" \};/,
  );
});

test("U4.6 review (accessibility): at AX1 and up, while a field has focus, the tray keeps every row with its label", () => {
  const panel = read("features", "ToolPanel.tsx");
  // Focus is tracked on every field and cleared when it is left; the tray hears of it.
  assert.match(panel, /onFocus=\{\(\) => setFocusedId\(f\.id\)\}\s+onBlur=\{\(\) => \{\s+setEditing\(null\);\s+setFocusedId\(null\);/);
  assert.match(panel, /const focused = focusedId !== null;/);
  assert.match(panel, /typing=\{focused\}/);
  // Compact only on the page, only with focus, only at accessibility sizes (the same AX1 splitResult uses).
  assert.match(panel, /const compact = pin && typing && fontScale >= AX1;/);
  // With a hero: its label is drawn whatever the state (no compact branch around it) and is in its accessibility label.
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; re-aimed so it still guards after the sweep: the line must not come back as a size or as a role.
  assert.doesNotMatch(panel, /\{compact \? null : \(\s+<Txt muted (?:role="\w+"|size=\{15\})>\s+\{hero\.label\}/);
  assert.match(
    panel,
    // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
    /<View \{\.\.\.hidden\}>\s+\{axTray \? \(\s+trayLabel\(hero\.label\)\s+\) : \(\s+<Txt muted role="body">\s+\{hero\.label\}\s+<\/Txt>\s+\)\}\s+<\/View>/,
  );
  // U4.6 fix 8: a tray label is the label role, or capped under the answer's size when that is smaller.
  assert.match(
    panel,
    // C1.3 (T-C1.3), table procedure: the Text was `<Text \{\.\.\.valueCapProps\(labelCap\)\} style=...`. The capped label is
    // also read through the iOS Large Content Viewer (components/ui/Txt.tsx largeContent); the cap and the style are as they were.
    /labelCap !== undefined && labelCap < LABEL_CAP \? \(\s+<Text \{\.\.\.valueCapProps\(labelCap\)\} \{\.\.\.largeContent\(text\)\} style=\{\{ \.\.\.labelStyle, color: t\.muted \}\}>\s+\{text\}\s+<\/Text>\s+\) : \(\s+<Txt muted role="label">\s+\{text\}\s+<\/Txt>\s+\);/,
  );
  assert.match(panel, /accessibilityLabel=\{`\$\{hero\.label\}: \$\{hero\.value\}`\}/);
  assert.doesNotMatch(panel, /heroParts\(hero\.value\)\.slice/, "the value is never cut down to a bare number");
  // A row's label is never dropped (the old compact tray drew a row's value alone).
  assert.doesNotMatch(panel, /inTray && compact/);
  // U4.6 fix 7: keyboard up or not, the tray draws every pinned row with its label and the source line; it scrolls.
  assert.doesNotMatch(panel, /whenDone|compact && !hero|pinsResult && !compact/);
  assert.match(panel, /\{pinned\.map\(trayRow\)\}\s*\{pinsResult \? sourceLine : null\}/);
  // local-max (no hero) and a listed tool (hero) at AX5.
  const lm = liveResults(tool("local-max"), { product: "Lidocaine, plain", weight: "100", percent: "1" })!;
  assert.equal(splitResult(lm, "local-max", 3.571).hero, null);
  const ap = liveResults(tool("apfel"), four)!;
  assert.equal(splitResult(ap, "apfel", 3.571).hero?.label, "Factors present");
  // The 40% cap is unchanged.
  assert.match(panel, /maxHeight: trayMaxHeight\(height, keyboard\)/);
  assert.match(read("components", "ui", "Field.tsx"), /onFocus=\{\(\) => \{\s+setFocused\(true\);\s+onFocus\?\.\(\);/);
});

test("U4.6 review (safety): only a HERO_TOOLS tool has a hero; the list, each with its first row's label", () => {
  // Synthetic inputs for every listed tool; the first row's label is the tool's answer (a reviewer reads this list).
  const inputs: Record<string, Record<string, string>> = {
    percent: { percent: "1" },
    units: {},
    infusion: caseInputs.infusion,
    drip: caseInputs.drip,
    "dose-volume": {},
    dilution: {},
    blood: { ebv: "5000", initial: "40", target: "30" },
    fluid: { weight: "70" },
    shunt: {},
    "dead-space": {},
    "cerebral-perfusion": {},
    "coronary-perfusion": {},
    ebv: caseInputs.ebv,
    "corrected-sodium": {},
    "corrected-calcium": { ca: "5.3", albumin: "3.9", ref: "4" },
    "mac-age": caseInputs["mac-age"],
    "stop-bang": {},
    rcri: {},
    apfel: four,
    dasi: {},
    ariscat: {},
    periscope: {},
    aldrete: {},
    pads: {},
    "fire-risk": {},
    "gastric-antrum": {},
    "mtp-tally": { rbc: "4", plasma: "4" },
    crcl: caseInputs.crcl,
  };
  // A tool with no inputs given here: each choice its first answer, each field a fifth of its range.
  const fill = (id: string) => {
    const t = tool(id);
    if (Object.keys(inputs[id]).length) return inputs[id];
    const v: Record<string, string> = {};
    for (const c of t.choices ?? []) v[c.id] = c.initial || c.values[0];
    for (const f of t.fields)
      if (!f.optional) v[f.id] = String(Math.round((f.min + (f.max - f.min) * 0.2) * 10) / 10);
    return v;
  };
  const listed = HERO_TOOLS.map((id) => [id, liveResults(tool(id), fill(id))?.[0]?.label ?? "(no result)"]);
  assert.deepEqual(listed, [
    ["percent", "Concentration"],
    ["units", "Converted measurement"],
    ["infusion", "Converted value"],
    ["drip", "Dose delivered"],
    ["dose-volume", "Volume"],
    ["dilution", "Stock solution volume"],
    ["blood", "Model estimate"],
    ["fluid", "Educational formula result"],
    ["shunt", "Shunt fraction (Qs/Qt)"],
    ["dead-space", "Dead space fraction (VD/VT)"],
    ["cerebral-perfusion", "Cerebral perfusion pressure"],
    ["coronary-perfusion", "Coronary perfusion pressure"],
    ["ebv", "Estimated blood volume"],
    ["corrected-sodium", "Corrected sodium"],
    ["corrected-calcium", "Corrected total calcium (k 0.8 to 1.0)"],
    ["mac-age", "Age-adjusted MAC"],
    ["stop-bang", "Score"],
    ["rcri", "Factors present"],
    ["apfel", "Factors present"],
    ["dasi", "DASI score"],
    ["ariscat", "Points"],
    ["periscope", "Points"],
    ["aldrete", "Score"],
    ["pads", "Score"],
    ["fire-risk", "Score"],
    ["gastric-antrum", "Antral cross-sectional area"],
    ["mtp-tally", "Plasma : RBC"],
    ["crcl", "Creatinine clearance"],
  ]);
  // Every listed id is a tool, listed once; a dose ceiling and a multi-step conversion are never listed.
  assert.equal(new Set(HERO_TOOLS).size, HERO_TOOLS.length);
  for (const id of HERO_TOOLS) assert.ok(tool(id), id);
  for (const id of ["local-max", "lidocaine", "opioid-convert", "teg-liver", "block-plan", "body", "qtc"])
    assert.ok(!HERO_TOOLS.includes(id), `${id} has no hero`);
  // An unlisted tool gets no hero even for a plain short first row; the same rows under a listed id do.
  const plain = [{ label: "A", value: "12 mL" }];
  assert.equal(splitResult(plain, "body").hero, null);
  assert.deepEqual(splitResult(plain, "body").pinned, plain, "pinned with its label in the hero's place");
  assert.equal(splitResult(plain, "dilution").hero, plain[0]);
});

test("U4.6 review (safety): local-max and opioid-convert show no hero; their first row is a step, not the answer", () => {
  // Lidocaine plain, 100 kg, 1%: "By weight" (450 mg) comes first, but the maximum is the absolute cap (300 mg).
  const lm = liveResults(tool("local-max"), { product: "Lidocaine, plain", weight: "100", percent: "1" })!;
  assert.deepEqual(lm.slice(0, 3).map((r) => [r.label, r.value]), [
    ["By weight (mg/kg × kg)", "450 mg"],
    ["Absolute cap", "300 mg"],
    ["Lower of the two (absolute cap)", "300 mg"],
  ]);
  for (const scale of [1, 1.786, 3.571]) {
    const s = splitResult(lm, "local-max", scale);
    assert.equal(s.hero, null, `local-max at ${scale}`);
    assert.equal(s.pinned[0], lm[2], "the answer row leads the tray as a labelled row");
  }
  // Morphine IV 30 mg to hydromorphone IV, 25% reduction: the first row is the oral morphine equivalent.
  const oc = liveResults(tool("opioid-convert"), {
    from: "Morphine IV",
    to: "Hydromorphone IV",
    dose: "30",
    reduction: "25",
  })!;
  assert.deepEqual([oc[0].label, oc[0].value], ["Oral morphine equivalent", "90 mg"]);
  assert.equal(oc[3].label, "Hydromorphone IV after 25% reduction");
  for (const scale of [1, 3.571]) assert.equal(splitResult(oc, "opioid-convert", scale).hero, null);
});

test("U4.6 fix (hierarchy): the tray leads with the answer row: local-max's lower of the two, opioid-convert's dose after the reduction", () => {
  // S-429: the airway assessment's answer is how often intubation is difficult, the row after the score.
  assert.deepEqual(ANSWER_ROW, { "local-max": 2, "opioid-convert": 3, "block-plan": 0, "airway-assessment": 1 });
  for (const id of Object.keys(ANSWER_ROW)) assert.ok(!HERO_TOOLS.includes(id), `${id}: an answer-row tool has no hero`);
  // Lidocaine plain, 100 kg, 1%: the maximum is the absolute cap, 300 mg; "By weight" (450 mg) is the higher figure.
  const lm = liveResults(tool("local-max"), { product: "Lidocaine, plain", weight: "100", percent: "1" })!;
  const normal = splitResult(lm, "local-max", 1);
  assert.deepEqual(
    [normal.pinned[0].label, normal.pinned[0].value],
    ["Lower of the two (absolute cap)", "300 mg"],
    "the tray's first row is the maximum, with its label",
  );
  assert.equal(normal.lead, lm[2]);
  // The one other pinned row is the first short row after the answer (the volume of that maximum), never "By weight".
  assert.deepEqual(normal.pinned.map((r) => r.label), ["Lower of the two (absolute cap)", "Volume at this concentration"]);
  // The rows' order and values are calculateTool's: nothing lost or repeated, the inline rows in their order.
  assert.deepEqual(normal.inline.map((r) => r.label), ["By weight (mg/kg × kg)", "Absolute cap"]);
  // AX1 and AX5 (U4.6 fix 7): the answer first, then every other short row (the one after the answer, then the steps
  // in their order), so the tray holds them all and scrolls; nothing is left under the inputs.
  for (const scale of [1.786, 3.571]) {
    const ax = splitResult(lm, "local-max", scale);
    assert.deepEqual(
      ax.pinned.map((r) => [r.label, r.value]),
      [
        ["Lower of the two (absolute cap)", "300 mg"],
        ["Volume at this concentration", "30 mL"],
        ["By weight (mg/kg × kg)", "450 mg"],
        ["Absolute cap", "300 mg"],
      ],
      `${scale}`,
    );
    assert.deepEqual(ax.inline, []);
  }
  // Morphine IV 30 mg to hydromorphone IV, 25% reduction: the dose after the reduction leads; the reference sentence
  // after it is long, so it is never pinned. Below AX1 one other short row is pinned; at AX1 and up every one.
  const oc = liveResults(tool("opioid-convert"), { from: "Morphine IV", to: "Hydromorphone IV", dose: "30", reduction: "25" })!;
  const ocNormal = splitResult(oc, "opioid-convert", 1);
  assert.deepEqual(ocNormal.pinned.map((r) => r.label), ["Hydromorphone IV after 25% reduction", "Oral morphine equivalent"]);
  assert.deepEqual(ocNormal.inline.map((r) => r.label), [
    "IV morphine equivalent",
    "Hydromorphone IV, calculated equianalgesic",
    "Reference",
  ]);
  const ocAx = splitResult(oc, "opioid-convert", 3.571);
  assert.deepEqual(ocAx.pinned.map((r) => r.label), [
    "Hydromorphone IV after 25% reduction",
    "Oral morphine equivalent",
    "IV morphine equivalent",
    "Hydromorphone IV, calculated equianalgesic",
  ]);
  assert.deepEqual(ocAx.inline.map((r) => r.label), ["Reference"]);
  // A listed answer row that is long pins nothing, so a step is never pinned in its place.
  const longAnswer = [lm[0], lm[1], { label: lm[2].label, value: "x".repeat(41) }, lm[3]];
  assert.deepEqual(splitResult(longAnswer, "local-max").pinned, []);
  // The panel takes the lead from splitResult, not from the first row.
  const panel = read("features", "ToolPanel.tsx");
  assert.doesNotMatch(panel, /rows\[0\]\.value\.length <= LONG_RESULT \? rows\[0\]/);
  assert.match(panel, /\{\.\.\.\(r === lead \? leadLive : \{\}\)\}/);
});

test("U4.6 fix (typography): a short row's unit is weight 400 in the muted colour; a range or a ratio keeps one weight", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(
    panel,
    /const shortValue = \(value: string\) => \{\s+\/\/ [^\n]*\n\s+if \(!heroShape\(value\)\) return keepUnits\(value\);\s+const \[before, number, unit, after\] = heroParts\(value\);/,
  );
  assert.match(panel, /\{unit \? \(\s+<Text style=\{\{ \.\.\.rowLighter, color: t\.muted \}\}>\s+\{unit\.replace\(\/\^ \/, NO_BREAK_SPACE\)\}\s+<\/Text>\s+\) : null\}/);
  assert.match(panel, /const rowLighter: TextStyle = \{ fontWeight: "400" \};/);
  // S-207: the value itself, with only a ratio's spaces made no-break in the tray at accessibility sizes.
  assert.match(panel, /const shown = inTray && axTray \? keepRatios\(r\.value\) : r\.value;/);
  assert.match(panel, /\{shortValue\(shown\)\}/);
  assert.doesNotMatch(panel, />\s+\{r\.value\}\s+<\/Text>\s+<\/View>\s+\);\s+const longRow/, "the short row no longer draws its value in one weight");
  // The pieces: the number at 600, the unit lighter; the string is calculateTool's, unchanged.
  for (const [value, parts] of [
    ["300 mg", ["", "300", " mg", ""]],
    ["24.2215 kg/m²", ["", "24.2215", " kg/m²", ""]],
    ["65.937 kg", ["", "65.937", " kg", ""]],
  ] as const) {
    assert.ok(heroShape(value), value);
    assert.deepEqual(heroParts(value), parts, value);
  }
  for (const value of ["5.38 to 5.4 mg/dL", "1 : 1 (at or above 1 : 2)"]) assert.ok(!heroShape(value), `${value}: one weight`);
});

test("U4.6 fix (accessibility): a tray row's label takes the capped label role at accessibility sizes, so its value stays in the tray", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /const axTray = pin && fontScale >= AX1;/);
  assert.match(
    panel,
    // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
    /\{inTray && axTray \? \(\s+trayLabel\(r\.label\)\s+\) : \(\s+<Txt muted role="body">\s+\{r\.label\}\s+<\/Txt>\s+\)\}/,
  );
});

test("U4.6 fix (native feel): the web bar title is fitted in one place, S-195's WEB_BAR_FIT; Screen does not override it", () => {
  // S-195 (components/ui/MotionStack.tsx) lets the web title shrink and keeps the star and Crisis at their own width.
  // Per-screen options replace screenOptions key by key, so a second pair of container styles set by Screen would
  // silently undo S-195's minWidth: 0. The U4.6 copy (WEB_BAR_TITLE_BOUNDS) was dropped when S-195 landed.
  const kit = read("components", "ui", "index.tsx");
  assert.doesNotMatch(kit, /headerTitleContainerStyle|headerRightContainerStyle|WEB_BAR_TITLE_BOUNDS/);
  assert.match(read("components", "ui", "MotionStack.tsx"), /\.\.\.\(Platform\.OS === "web" \? WEB_BAR_FIT : null\),/);
});

test("U4.6 fix (accessibility): a choice chip is never wider than its row and its title wraps", () => {
  assert.match(read("components", "ui", "Choice.tsx"), /expanded=\{expanded\?\.\(option\)\}\s+wrap\s+textMaxScale=\{cap\}\s+onPress=\{\(\) => onChange\(option\)\}\s+\/>/);
  const button = read("components", "ui", "Button.tsx");
  assert.match(button, /wrap && \{ maxWidth: "100%" \},/);
  assert.doesNotMatch(button, /numberOfLines/, "no line cap on a button title");
  // The AX5 check fails on a chip wider than its row (scripts/dynamic-type-check.js --chips).
  const script = read("..", "scripts", "dynamic-type-check.js");
  assert.match(script, /const chips = args\.includes\("--chips"\);/);
  assert.match(script, /el\.scrollWidth > el\.clientWidth \+ 1 \|\| r\.right > row\.right \+ 1 \|\| row\.width < rowEl\.scrollWidth - 1/);
});

test("U4.6 review (safety): a hero is one number, an optional unit and an optional parenthetical", () => {
  for (const v of ["4 of 4", "58.2 of 58.2", "36", "264 mL/h", "24.2 kg/m²", "221 ms (at or below 450)", "1.2 % atm", "-3 mmHg", "80%"])
    assert.ok(heroShape(v), v);
  for (const v of [
    "5.38 to 5.4 mg/dL",
    "1 : 1 (at or above 1 : 2)",
    "Table 7.12-3 lists: FFP 2 units",
    "about 80% (high)",
    "About 21 cm",
    "4.5–6 mg",
    "374 mL and 498 mL",
    "2529.28 mL (316.16 mL/h) more",
  ])
    assert.ok(!heroShape(v), v);
  // Corrected calcium: on the list (its first row is the answer) but a range, so a labelled plain row.
  const ca = liveResults(tool("corrected-calcium"), { ca: "5.3", albumin: "3.9", ref: "4" })!;
  assert.equal(ca[0].value, "5.38 to 5.4 mg/dL");
  // Massive transfusion tally: on the list but a ratio.
  const mtp = liveResults(tool("mtp-tally"), { rbc: "4", plasma: "4" })!;
  assert.equal(mtp[0].value, "1 : 1 (at or above 1 : 2)");
  // TEG in liver transplant: the first row is one finding of several, in words.
  const teg = liveResults(tool("teg-liver"), { r: "24", ma: "40", alpha: "50", f: "200" })!;
  assert.equal(teg[0].value, "Table 7.12-3 lists: FFP 2 units");
  for (const [id, rows] of [["corrected-calcium", ca], ["mtp-tally", mtp], ["teg-liver", teg]] as const)
    for (const scale of [1, 3.571]) {
      const s = splitResult(rows, id, scale);
      assert.equal(s.hero, null, `${id} at ${scale}`);
      assert.equal(s.pinned[0], rows[0], `${id}: a labelled plain row in the hero's place`);
    }
});

test("U4.6 review: result rows are keyed by their place, so block-plan's repeated labels never collide", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.equal((panel.match(/key=\{rows\.indexOf\(r\)\}/g) ?? []).length, 2);
  assert.doesNotMatch(panel, /key=\{r\.label\}/);
  const bp = liveResults(tool("block-plan"), caseInputs["block-plan"]);
  assert.ok(bp);
});

test("U4.6 fix (typography, accessibility): the hero's number and its unit share a line only when they fit; the rest may wrap", () => {
  const panel = read("features", "ToolPanel.tsx");
  // iOS: one line shrinking to 60%, web: no wrap, each only when fitsOneLine says the value fits (see the AX5 test).
  assert.match(
    panel,
    /const IOS_ONE_LINE_FIT = \{\s+numberOfLines: 1,\s+adjustsFontSizeToFit: true,\s+minimumFontScale: FIT_MIN_SCALE,\s+\} as const;/,
  );
  assert.equal(FIT_MIN_SCALE, 0.6);
  assert.match(panel, /const WEB_NO_WRAP = \{ whiteSpace: "nowrap" \} as unknown as TextStyle;/);
  // One decision for both: the web export lays a value out as iOS does.
  assert.match(panel, /const one = fitsOneLine\(pieces, room\);/);
  assert.equal((panel.match(/fitsOneLine\(/g) ?? []).length, 1);
  assert.match(panel, /if \(Platform\.OS === "ios"\) return \{ props: one \? IOS_ONE_LINE_FIT : \{\}, style: \{\} \};/);
  assert.match(panel, /if \(Platform\.OS === "web"\) return \{ props: \{\}, style: one \? WEB_NO_WRAP : \{\} \};/);
  // The line cap is set nowhere else in the panel: no unconditional one-line value.
  assert.equal((panel.match(/numberOfLines/g) ?? []).length, 1);
  assert.equal((panel.match(/\? IOS_ONE_LINE_FIT :/g) ?? []).length, 1);
  assert.equal((panel.match(/\? WEB_NO_WRAP :/g) ?? []).length, 1);
  assert.equal((panel.match(/whiteSpace/g) ?? []).length, 1);
  // The hero's pieces at their drawn sizes (title3 words and unit, title1 number, times fontScale), in the measured room.
  assert.match(
    panel,
    /const heroFit = oneLineFit\(hero \? heroPieces\(hero\.value, fontScale\) : \[\], room\);/,
  );
  assert.deepEqual(heroPieces("0.08 mcg/kg/min", 2), [
    { text: "", size: 40 },
    { text: "0.08", size: 56 },
    { text: " mcg/kg/min", size: 40 },
  ]);
  assert.deepEqual(heroPieces("about 80% (high)", 1)[0], { text: "", size: 20 }, "words set off by a space are not glued");
  assert.match(panel, /\{\.\.\.heroFit\.props\}\s+accessibilityLiveRegion="polite"/);
  assert.match(panel, /fontVariant: \["tabular-nums"\],\s+flexShrink: 1,\s+\.\.\.heroFit\.style,/);
  // The unit is inside the number's Text, after the number; the other words are their own piece.
  assert.match(
    panel,
    /\{number\}\s+\{\/\*[^*]*\*\/\}\s+\{unit \? <Text style=\{lighter\}>\{unit\}<\/Text> : null\}\s+<\/Text>/,
  );
  // A pinned row's value: the same rule at body size.
  assert.match(
    panel,
    /const fit = oneLineFit\(\s+\[\{ text: r\.value, size: typeScale\.body\.size \* drawn \}\],\s+room,\s+\);/,
  );
  assert.match(panel, /\{\.\.\.\(inTray \? fit\.props : \{\}\)\}/);
  assert.match(panel, /\.\.\.\(inTray \? \{ flexShrink: 1, \.\.\.fit\.style \} : \{\}\)/);
  // The room is measured where the lines are drawn: the tray, and the case sheet's card.
  assert.match(panel, /contentContainerStyle=\{\{ gap: 4 \}\}\s+onLayout=\{measure\}/);
  assert.match(panel, /<View style=\{\{ gap: 8 \}\} onLayout=\{measure\}>/);
  // The number is read whole with its words and unit (one accessibility label), and the pieces in a wrapping row.
  assert.match(panel, /accessibilityLabel=\{`\$\{hero\.label\}: \$\{hero\.value\}`\}/);
  assert.match(panel, /flexDirection: "row",\s+flexWrap: "wrap",\s+alignItems: "baseline",/);
  // The split: the unit is the word right after the number; nothing of the value is lost.
  for (const [value, parts] of [
    ["221 ms (at or below 450)", ["", "221", " ms", " (at or below 450)"]],
    ["264 mL/h", ["", "264", " mL/h", ""]],
    ["about 80% (high)", ["about ", "80%", " (high)", ""]],
    ["4 of 4", ["", "4", " of", " 4"]],
  ] as const) {
    assert.deepEqual(heroParts(value), parts, value);
    assert.equal(heroParts(value).join(""), value);
  }
});

test("U4.6 fix (iOS fit, review): at AX5 on an SE a value that would be cut at 60% wraps instead; a short one keeps its line", () => {
  // iOS cuts a one-line Text with an ellipsis once it has shrunk to minimumFontScale and still does not fit. Raw Text
  // with no maxFontSizeMultiplier is drawn at its size times fontScale: AX5 is 3.571 (body 17 pt -> 60.7 pt, title1
  // 28 -> 100 pt, title3 20 -> 71.4 pt). An SE's tray has 335 pt of room (375 less 20 pt each side).
  const AX5 = 3.571;
  const room = 375 - 2 * 20;
  const body = 17 * AX5;
  const row = (value: string, scale = AX5) => [{ text: value, size: 17 * scale }];
  const hero = (n: string, unit: string, scale = AX5) => [
    { text: n, size: 28 * scale },
    { text: unit, size: 20 * scale },
  ];
  // The exact values the review named, from the tools themselves (synthetic inputs).
  const teg = liveResults(tool("teg-liver"), { r: "24", ma: "40", alpha: "50", f: "200" })!;
  const mtp = liveResults(tool("mtp-tally"), { rbc: "4", plasma: "4" })!;
  const drip = liveResults(tool("drip"), caseInputs.drip)!;
  const lead = (rows: ToolRow[], id: string) => splitResult(rows, id, AX5).pinned[0].value;
  assert.equal(lead(teg, "teg-liver"), "Table 7.12-3 lists: FFP 2 units");
  assert.equal(lead(mtp, "mtp-tally"), "1 : 1 (at or above 1 : 2)");
  assert.equal(lead(drip, "drip"), "0.0266667 mcg/kg/min");
  for (const v of ["Table 7.12-3 lists: FFP 2 units", "1 : 1 (at or above 1 : 2)", "0.0266667 mcg/kg/min"]) {
    // Pinned at AX5, and too wide for one line even at 60%: it gets no line cap and wraps whole.
    assert.equal(fitsOneLine(row(v), room), false, `${v}: wraps at AX5 on an SE`);
    // The estimate is never narrower than the review's measure (teg-liver's lead about 850 pt at AX5 body size).
    if (v.startsWith("Table")) assert.ok(textWidthEstimate(v, body) >= 850, "the estimate errs wide");
    // At the default size it fits whole, so nothing changes there.
    assert.equal(fitsOneLine(row(v, 1), room, 1), true, `${v}: one line at the default size`);
    assert.equal(fitsOneLine(row(v, 1), room), true);
  }
  // An infusion or drip dose in mcg/kg/min at title1 with a title3 unit needs about 0.58 on an SE: it does not fit one
  // line, so (U4.6 fix 7) it is not drawn as the hero at all; it is the labelled body-size lead (see the AX5 repro test).
  assert.equal(fitsOneLine(hero("0.08", " mcg/kg/min"), room), false);
  assert.equal(heroFits("0.08 mcg/kg/min", room, AX5), false);
  assert.equal(fitsOneLine(hero("0.08", " mcg/kg/min", 1), room, 1), true);
  // The same at AX5 on a Pro Max (390 pt of room): about 0.66 measured, but the margin sends it to wrap, never to a cut.
  assert.equal(fitsOneLine(hero("0.08", " mcg/kg/min"), 430 - 2 * 20), false);
  // A short hero and a short row keep number and unit on one line at AX5 (the iOS shrink covers them).
  assert.equal(fitsOneLine(hero("4030", " mL"), room), true);
  assert.equal(fitsOneLine(row("300 mg"), room), true);
  // The margin: by the estimate a value that fits uses at most 85% of the line at 60%.
  assert.equal(FIT_ROOM_SHARE, 0.85);
  // Not yet measured (room 0): never one line.
  assert.equal(fitsOneLine(row("4"), 0), false);
});

test("U4.6 fix (accessibility): at AX1 and up the tray goes back to its top when its content or compact state changes", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /const axTray = pin && fontScale >= AX1;/);
  assert.match(panel, /const held = \[compact, error, partial, \.\.\.rows\.map\(\(r\) => r\.value\)\]\.join\("\\n"\);/);
  assert.match(
    panel,
    /useEffect\(\(\) => \{\s+if \(axTray\) tray\.current\?\.scrollTo\(\{ y: 0, animated: false \}\);\s+\}, \[held, axTray\]\);/,
  );
  assert.match(panel, /bounces=\{false\}\s+ref=\{tray\}\s+onContentSizeChange=\{toTop\}\s+onScroll=/);
});

test("U4.6 fix (copy): an out-of-range message names its unit; calculateTool's message is unchanged", () => {
  const body = tool("body");
  const values = { weight: "300", height: "170", sex: "male" };
  const out = liveOutcome(body, values);
  assert.equal(out.results, null);
  assert.equal(out.error, "Confirmed measured weight: enter 30–250.", "the tool's own message is as it was");
  assert.equal(messageWithUnit(body, values, out.error), "Confirmed measured weight: enter 30–250 kg.");
  assert.equal(
    messageWithUnit(body, { ...values, weight: "70", height: "100" }, "Measured height: enter 152.4–220."),
    "Measured height: enter 152.4–220 cm.",
  );
  // Any other message, and a field with no unit, are left as they are.
  for (const m of ["Confirmed measured weight: enter a number with the displayed unit.", "Outside this adult tool’s supported weight/BMI domain (30–250 kg; BMI 14–60)."])
    assert.equal(messageWithUnit(body, values, m), m);
  // The unit follows the inputs where the field's unit does (fieldUnit).
  const units = tool("units");
  const f = units.fields[0];
  const v = { ...Object.fromEntries((units.choices ?? []).map((c) => [c.id, c.values[0]])) };
  const m = `${f.label}: enter 1–2.`;
  assert.equal(messageWithUnit(units, v, m), `${f.label}: enter 1–2 ${fieldUnit(units, f, v)}.`);
  // The panel shows every message through it: live, while typing, and a confirm tool's Calculate.
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /const withUnit = \(m: string\) => \(m \? messageWithUnit\(tool, values, m\) : m\);/);
  assert.match(panel, /const message = withUnit\(\s+live \? \(live\.results \|\| !live\.complete \|\| editing \? "" : live\.error\) : error,\s+\);/);
  assert.match(panel, /\? withUnit\(live\.error\)/);
});

test("U4.6 review (copy): a range message and a note line add only a real unit, never a direction word or a placeholder", () => {
  const inf = tool("infusion");
  const v = { weight: "70", amount: "20000", concentration: "16", direction: "Dose → mL/h", unit: "mcg/kg/min", concUnit: "mcg/mL" };
  const out = liveOutcome(inf, v);
  assert.equal(out.results, null);
  assert.equal(out.error, "Dose or rate (select direction first): enter 0.000001–10000.", "the tool's own message is as it was");
  assert.equal(fieldUnit(inf, inf.fields[1], v), "Dose", "the field still shows the direction word");
  // S-211: the range names the dose unit chosen (the label's rule, shownFieldUnit), never the word 'Dose'.
  assert.equal(
    messageWithUnit(inf, v, out.error),
    "Dose or rate (select direction first): enter 0.000001–10000 mcg/kg/min.",
    "the chosen dose unit after the range, no 'Dose'",
  );
  const conc = { ...v, amount: "5", concentration: "200000" };
  const cm = liveOutcome(inf, conc).error;
  assert.equal(cm, "Final concentration: enter 0.000001–100000.");
  assert.equal(
    messageWithUnit(inf, conc, cm),
    "Final concentration: enter 0.000001–100000 mcg/mL.",
    "the chosen concentration unit after the range, no 'see concentration unit'",
  );
  // With no direction picked: no 'see direction'.
  const none = { weight: "70", amount: "20000", concentration: "16" };
  assert.equal(messageWithUnit(inf, none, "Dose or rate (select direction first): enter 0.000001–10000."), "Dose or rate (select direction first): enter 0.000001–10000.");
  // The other direction's word is a unit and is kept.
  assert.equal(
    messageWithUnit(inf, { ...v, direction: "mL/h → dose" }, out.error),
    "Dose or rate (select direction first): enter 0.000001–10000 mL/h.",
  );
  // ° and % follow the number directly; a longer unit after a space.
  const teg = tool("teg-liver");
  const alpha = teg.fields.find((f) => f.unit === "°")!;
  assert.equal(messageWithUnit(teg, {}, `${alpha.label}: enter 0–90.`), `${alpha.label}: enter 0–90°.`);
  const units = tool("units");
  assert.equal(messageWithUnit(units, {}, "Measured value: enter 0.00001–100000."), "Measured value: enter 0.00001–100000.");
  // The note line follows the same rule (S-211): each number carries the unit chosen for it.
  const ok = { ...v, amount: "0.05" };
  const line = toolNoteLine(inf, ok, liveResults(inf, ok)!);
  assert.match(line, /Dose unit: mcg\/kg\/min, Concentration unit: mcg\/mL, .*Dose or rate \(select direction first\) 0\.05 mcg\/kg\/min, Final concentration 16 mcg\/mL;/);
  assert.doesNotMatch(line, /0\.05 Dose|see concentration unit|see direction/);
});

test("U4.6 review (copy): the From-the-case caution names the step a tool has: the result when live, Calculate when gated", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /const beforeUse = live \? "before you use the result" : "before you calculate";/);
  assert.match(panel, /\. Check against the chart \$\{beforeUse\}\.`\}/);
  assert.match(panel, /\. Check each against the chart and answer the rest \$\{beforeUse\}\.`\}/);
  assert.doesNotMatch(panel, /chart (and answer the rest )?before you calculate\.`/, "no fixed Calculate wording");
  // live is set only for tools with no confirm step; lidocaine is gated and keeps Calculate.
  assert.match(panel, /\(\) => \(tool && isLive\(tool\) \? liveOutcome\(tool, values\) : null\)/);
  assert.equal(isLive(tool("lidocaine")), false);
  assert.equal(isLive(tool("local-max")), true);
});

// U4.6 fix 7: the review's exact repros. Synthetic inputs a resident would type.
const infusionDose = {
  direction: "mL/h → dose",
  unit: "mcg/kg/min",
  concUnit: "mcg/mL",
  weight: "70",
  amount: "21",
  concentration: "16",
};
const dripDose = {
  drug: "Norepinephrine",
  mix: "Standard mix",
  direction: "mL/h → dose",
  weight: "80",
  amount: "6",
};
// The tray's room (the footer less 20 pt each side) on an SE (375 pt) and a Pro Max (430 pt); AX5 is 3.571.
const SE_ROOM = 375 - 40;
const PROMAX_ROOM = 430 - 40;

test("U4.6 fix 7 (never a number without its unit): at AX5 an infusion or drip dose that cannot keep its unit on its line is the labelled lead, not the hero", () => {
  const inf = liveResults(tool("infusion"), infusionDose)!;
  const drip = liveResults(tool("drip"), dripDose)!;
  // calculateTool's own strings: 21 mL/h × 16 mcg/mL / 60 / 70 kg and the norepinephrine v1 mix at 80 kg, 6 mL/h.
  assert.equal(inf[0].value, "0.08 mcg/kg/min");
  assert.equal(drip[0].value, "0.02 mcg/kg/min");
  for (const [id, rows] of [["infusion", inf], ["drip", drip]] as const) {
    // At the default size each is the title1 hero.
    assert.equal(splitResult(rows, id, 1, SE_ROOM, 1).hero, rows[0], `${id}: the hero at the default size`);
    for (const room of [SE_ROOM, PROMAX_ROOM]) {
      // On the page (the tray) and in the case sheet (drawn at fontScale, the split taken at 1).
      for (const trayScale of [3.571, 1]) {
        const s = splitResult(rows, id, trayScale, room, 3.571);
        assert.equal(s.hero, null, `${id} at AX5, ${room} pt: not drawn at title1`);
        assert.equal(s.lead, rows[0], `${id}: the labelled body-size lead in its place`);
        assert.equal(s.pinned[0], rows[0]);
        assert.ok(!s.inline.includes(rows[0]));
      }
    }
  }
  // The panel measures the room and passes it with the drawn font scale; before the tray is laid out the window less
  // its 20 pt sides stands in, so the first frame is never a hero that does not fit.
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /const fitRoom = room \|\| Math\.max\(0, width - 40\);/);
  assert.match(panel, /splitResult\(\s+rows,\s+toolId,\s+pin \? fontScale : 1,\s+fitRoom,\s+fontScale,\s+\)/);
  // As the lead in the tray its number and unit are capped to one line (trayValueCap), so the unit is never below the
  // tray's edge with the keyboard up (163 pt on an SE): about x1.88 (32 pt) on an SE, x2.19 on a Pro Max.
  for (const room of [SE_ROOM, PROMAX_ROOM]) {
    const cap = trayValueCap("0.08 mcg/kg/min", room, 3.571)!;
    assert.ok(cap >= 1 && cap < 3.571, `${room}: capped`);
    assert.ok(textWidthEstimate("0.08 mcg/kg/min", 17 * cap) <= room * FIT_ROOM_SHARE, `${room}: one line at x${cap}`);
    assert.ok(fitsOneLine([{ text: "0.08 mcg/kg/min", size: 17 * cap }], room), "so the row is drawn on one line");
    // One line of the label (label role, 34 pt at its x2 cap) and one of the value fit the keyboard-up tray.
    assert.ok(34 + 4 + 25 * cap <= trayMaxHeight(667, 260));
    assert.equal(trayValueCap("0.08 mcg/kg/min", room, 1), undefined, "no cap at the default size");
  }
  // A range keeps its unit too; words first, a ratio and an unmeasured room take no cap; a value that fits none.
  assert.ok(trayValueCap("0.01–0.5 mcg/kg/min", SE_ROOM, 3.571)! < 3.571);
  for (const v of ["about 80% (high)", "1 : 1 (at or above 1 : 2)", "Table 7.12-3 lists: FFP 2 units", "300 mg"])
    assert.equal(trayValueCap(v, SE_ROOM, 3.571), undefined, v);
  assert.equal(trayValueCap("0.08 mcg/kg/min", 0, 3.571), undefined);
  assert.match(panel, /const valueCap = inTray && axTray \? trayValueCap\(r\.value, room, fontScale\) : undefined;/);
  assert.match(panel, /inTray && axTray && r !== lead\s+\? under\(typeScale\.body\.size, valueCap \?\? fontScale\)\s+: valueCap;/);
  assert.match(panel, /\{\.\.\.\(cap \? valueCapProps\(cap\) : \{\}\)\}/);
  assert.match(panel, /\? \{ maxFontSizeMultiplier: cap, dataSet: \{ fscap: String\(cap\) \} \}\s+: \{ maxFontSizeMultiplier: cap \};/);
  // A short hero keeps its place at AX5 (number and unit fit at 60%): EBV's 4030 mL and Apfel's score.
  const ebv = liveResults(tool("ebv"), { line: "Adult woman · 65 mL/kg", weight: "62" })!;
  assert.equal(splitResult(ebv, "ebv", 3.571, SE_ROOM, 3.571).hero, ebv[0]);
  const ap = liveResults(tool("apfel"), four)!;
  assert.equal(splitResult(ap, "apfel", 3.571, SE_ROOM, 3.571).hero, ap[0]);
});

test("U4.6 fix 7 (accessibility): at AX5 every short result row of local-max and ebv is in the tray, which scrolls with a visible edge", () => {
  const lm = liveResults(tool("local-max"), { product: "Lidocaine, plain", weight: "100", percent: "1" })!;
  const ebv = liveResults(tool("ebv"), { line: "Adult woman · 65 mL/kg", weight: "62" })!;
  for (const [id, rows] of [["local-max", lm], ["ebv", ebv]] as const)
    for (const room of [SE_ROOM, PROMAX_ROOM]) {
      const s = splitResult(rows, id, 3.571, room, 3.571);
      const inTray = [...(s.hero ? [s.hero] : []), ...s.pinned];
      assert.deepEqual(
        [...inTray].sort((a, b) => rows.indexOf(a) - rows.indexOf(b)),
        rows,
        `${id}: every row is in the tray at AX5`,
      );
      assert.deepEqual(s.inline, [], `${id}: no row is left under the inputs`);
    }
  // The named rows the review saw dropped.
  assert.ok(splitResult(lm, "local-max", 3.571).pinned.some((r) => r.label === "Volume at this concentration" && r.value === "30 mL"));
  assert.ok(splitResult(ebv, "ebv", 3.571).pinned.some((r) => r.label === "Coefficient used"));
  const panel = read("features", "ToolPanel.tsx");
  // Every pinned row and the whole source line are drawn in the tray, keyboard up or not.
  // S-207: the rows sit in one measured block; only the space kept for the "More below" line follows them in the scroll.
  assert.match(panel, /\{pinned\.map\(trayRow\)\}\s*\{pinsResult \? sourceLine : null\}\s*\{status\}\s*<\/View>\s*\{\/\* S-207[^{}]*\*\/\}\s*\{moreLine \? <View style=\{\{ height: TRAY_MORE_LINE - 4 \}\} \/> : null\}\s*<\/ScrollView>/);
  // The visible edge: a fade over the tray's bottom while more is below; iOS also flashes its scroll bar.
  assert.match(panel, /const overflow = content > box \+ 1;/);
  assert.match(panel, /const moreBelow = overflow && scrolled \+ box < content - 1;/);
  // S-207: at accessibility sizes a line at the tray's foot says it instead of the fade.
  assert.match(panel, /\{moreBelow && !axTray \? <TrayEdge color=\{t\.surface\} \/> : null\}\s+\{moreBelow && moreLine \? <TrayMoreLine \/> : null\}/);
  assert.match(panel, /if \(overflow && Platform\.OS === "ios"\) tray\.current\?\.flashScrollIndicators\(\);/);
  assert.match(panel, /onScroll=\{\(e\) => setScrolled\(e\.nativeEvent\.contentOffset\.y\)\}/);
  assert.match(panel, /testID="tray-more"\s+pointerEvents="none"/);
});

test("U4.6 fix 7 (states): the tray's prompt takes the label role's cap at accessibility sizes", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(
    panel,
    /\{partial \? \(\s+axTray \? \(\s+<Txt muted role="label">\s+\{partial\}\s+<\/Txt>\s+\) : \(\s+<Txt muted>\{partial\}<\/Txt>\s+\)\s+\) : null\}/,
  );
  // The label role's cap is x2 (constants/theme.ts roleCaps): the prompt at 12 pt x 2 fits two lines on an SE.
  const prompt = "Enter each value; the result shows here.";
  assert.ok(textWidthEstimate(prompt, 12 * 2) <= 2 * SE_ROOM, "two lines at most by the wide estimate");
  assert.ok(textWidthEstimate(prompt, 16 * 3.571) > 2 * SE_ROOM, "uncapped body text at AX5 needed more than two");
});

test("U4.6 fix 7 (typography): an option label grows only while its longest word fits the chip, so it wraps between words", () => {
  const product = tool("local-max").choices!.find((c) => c.id === "product")!.values;
  const longest = product
    .flatMap((o) => o.split(/\s+/))
    .reduce((a, b) => (textWidthEstimate(b, 16) > textWidthEstimate(a, 16) ? b : a));
  assert.equal(longest, "Chloroprocaine,");
  for (const [row, size] of [[SE_ROOM, 16], [PROMAX_ROOM, 16], [SE_ROOM, 17]] as const) {
    const cap = optionLabelCap(product, row, size)!;
    // At the cap the longest word fits inside the chip (the row less its padding and border); uncapped AX5 does not.
    assert.ok(textWidthEstimate(longest, size * cap) <= row - CHIP_INSET, `${row} pt: fits at x${cap}`);
    assert.ok(textWidthEstimate(longest, size * 3.571) > row - CHIP_INSET, `${row} pt: AX5 would split the word`);
    assert.ok(cap >= 1 && cap < 3.571);
  }
  assert.equal(CHIP_INSET, 2 * 16 + 2 * 2);
  assert.equal(optionLabelCap(product, 0), undefined, "no cap before the row is measured");
  assert.equal(optionLabelCap(["A"], 335), 1 * Math.floor((335 - CHIP_INSET) / textWidthEstimate("A", 16) * 100) / 100);
  // The panel passes the cap; Choice measures its row; Button writes the cap for iOS and for the web emulation.
  assert.match(read("features", "ToolPanel.tsx"), /labelCap=\{\(row, size\) => optionLabelCap\(c\.values, row, size\)\}/);
  const choice = read("components", "ui", "Choice.tsx");
  assert.match(choice, /onLayout=\{labelCap \|\| titleCap \|\| large \? \(e\) => setRow\(e\.nativeEvent\.layout\.width\) : undefined\}/);
  assert.match(choice, /glove \? typeScale\.body\.size : typeScale\.callout\.size/);
  const button = read("components", "ui", "Button.tsx");
  assert.match(button, /maxFontSizeMultiplier: textMaxScale,\s+\.\.\.\(Platform\.OS === "web" \? \{ dataSet: \{ fscap: String\(textMaxScale\) \} \} : null\),/);
  assert.match(button, /\{\.\.\.wordCap\}/);
  // Left-aligned when a label has more than one word, so a wrapped label's lines break between words at one edge.
  assert.match(button, /textAlign: wrap && \/\\s\/\.test\(title\) \? "left" : "center",/);
});

test("U4.6 fix 7 (hierarchy, copy, native feel): Add result to notes is the sheet's focal action; Reset is a text button; Sources is a disclosure row", () => {
  const notes = read("features", "case", "DoseToNotes.tsx");
  assert.match(notes, /title=\{`Add result to notes · \$\{name\}`\}/);
  assert.match(notes, /hint="Copies the inputs, the result and its source names into this case's notes\."\s+(?:\/\/[^\n]*\s+)?focal\s+\/>/);
  assert.match(notes, /<Button subtle focal=\{focal\} title=\{title\} hint=\{hint\} onPress=\{\(\) => void n\.add\(\)\} \/>/);
  assert.doesNotMatch(notes, /Result to case notes/);
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /title="Reset inputs"\s+plain\s+onPress/);
  // Opened from a case, Add to case names what it attaches; elsewhere it keeps its words (fix 9: and that case's id).
  assert.match(
    panel,
    /\{caseId \? \(\s+<AddToCase\s+entry=\{\{ id: tool\.id, title: tool\.title, kind: "tool" \}\}\s+caseId=\{caseId\}\s+title="Link this tool to case"\s+\/>\s+\) : \(\s+<AddToCase entry=\{\{ id: tool\.id, title: tool\.title, kind: "tool" \}\} \/>\s+\)\}/,
  );
  const add = read("features", "case", "AddToCase.tsx");
  assert.match(add, /title = "Add to case",/);
  assert.match(add, /title=\{`\$\{title\} · \$\{name\}`\}/);
  assert.match(panel, /<CitationPanel ids=\{tool\.sources\} row \/>/);
});

// U4.6 fix 8 (review of fix 7). Each test below fails on the fix 7 code: the helpers did not exist and the pinned lines
// were absent (checked by running this file against the fix 7 tree, wt/u4-6 at bd9fadb2).

test("U4.6 fix 8 (hierarchy): at AX5 no tray value, label or source line is drawn larger than the answer", () => {
  const AX5 = 3.571;
  const drip = liveResults(tool("drip"), { drug: "Norepinephrine", mix: "Standard mix", direction: "mL/h → dose", weight: "80", amount: "6" })!;
  const infusion = liveResults(tool("infusion"), { direction: "mL/h → dose", unit: "mcg/kg/min", concUnit: "mcg/mL", weight: "70", amount: "21", concentration: "16" })!;
  assert.equal(drip[0].value, "0.02 mcg/kg/min");
  assert.equal(infusion[0].value, "0.08 mcg/kg/min");
  for (const [rows, id] of [[drip, "drip"], [infusion, "infusion"]] as const)
    for (const room of [SE_ROOM, PROMAX_ROOM]) {
      const { hero, lead, pinned } = splitResult(rows, id, AX5, room, AX5);
      const answer = hero ?? lead!;
      const top = trayTopSize(answer.value, !!hero, room, AX5);
      assert.ok(top >= 17, `${id} ${room}: the answer is never drawn below the default size`);
      for (const r of pinned.filter((p) => p !== lead)) {
        const cap = capUnder(top, 17, trayValueCap(r.value, room, AX5) ?? AX5);
        assert.ok(17 * cap <= top + 0.01, `${id} ${room}: "${r.value}" at ${17 * cap} pt over the answer's ${top} pt`);
      }
      assert.ok(12 * capUnder(top, 12, 2) <= top + 0.01, "a label");
      assert.ok(13 * capUnder(top, 13, 2) <= top + 0.01, "the source line");
    }
  // The fix 7 tray drew the drip's Mix row at body x3.571 (60.7 pt) under a 30 pt answer; capUnder never goes below 1.
  const mixRoom = SE_ROOM;
  const top = trayTopSize("0.02 mcg/kg/min", false, mixRoom, AX5);
  assert.ok(17 * AX5 > top, "uncapped, the Mix row outranks the answer");
  assert.equal(capUnder(10, 17, AX5), 1, "never below the default size");
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /axTray && answer \? trayTopSize\(answer\.value, !!hero, room, fontScale\) : undefined;/);
  assert.match(panel, /const labelCap = under\(labelStyle\.fontSize \?\? 12, LABEL_CAP\);/);
  assert.match(panel, /valueCapProps\(under\(typeScale\.footnote\.size, SOURCE_CAP\) \?\? SOURCE_CAP\)/);
});

// S-207. Fails on the code before it: trayFitCap, trayRowShare and the line under the tray did not exist, and local-max's
// "By weight 450 mg" was drawn at the binding 300 mg's size.
test("S-207: at AX5 every tray row fits the tray whole, and in a tool with an answer the rest is at most 0.75 of it", () => {
  const AX5 = 3.571;
  const cases: [string, Record<string, string>][] = [
    ["local-max", { product: "Lidocaine, plain", weight: "100", percent: "1" }],
    ["ebv", { line: "Adult woman · 65 mL/kg", weight: "62" }],
    ["drip", { drug: "Norepinephrine", mix: "Standard mix", direction: "mL/h → dose", weight: "80", amount: "6" }],
    ["corrected-calcium", { ca: "8", albumin: "2.1", ref: "4" }],
    ["opioid-convert", { from: "Hydromorphone IV", to: "Oxycodone oral", dose: "50", reduction: "50" }],
  ];
  for (const [id, values] of cases)
    for (const room of [SE_ROOM, PROMAX_ROOM])
      for (const cap of [trayMaxHeight(667), trayMaxHeight(667, 260)]) {
        const { hero, lead, pinned } = splitResult(liveResults(tool(id), values)!, id, AX5, room, AX5);
        const answer = (hero ?? lead)!;
        const base = hero ? 28 : 17;
        const view = cap - TRAY_MORE_LINE;
        const drawn = base * trayFitCap(answer, !!hero, room, view, trayTopSize(answer.value, !!hero, room, AX5) / base);
        // A line of its label at the label role's x2 cap and a line of the value fit the view together.
        assert.ok((drawn / base) * (hero ? 34 : 25) + 34 <= view, `${id} ${room} ${cap}: the answer ${drawn} pt`);
        // The rows under it, at 0.75 of it, are never pushed below their own default size.
        assert.equal(trayRowShare(id), 0.75, id);
        assert.ok(0.75 * drawn >= 17, `${id} ${room} ${cap}: 0.75 of ${drawn} pt`);
        for (const r of pinned.filter((p) => p !== lead))
          assert.ok(17 * trayFitCap(r, false, room, view, capUnder(0.75 * drawn, 17, AX5)) <= 0.75 * drawn + 0.01, r.label);
      }
  // EBV's "Adult woman · 65 mL/kg" took 302 pt at x3.571 in an SE's 163 pt; both its lines now fit under its label.
  const coefficient = { label: "Coefficient used", value: "Adult woman · 65 mL/kg" };
  const fitted = trayFitCap(coefficient, false, SE_ROOM, 135, AX5);
  assert.ok(fitted > 1 && 34 + 2 * 25 * fitted <= 135, `x${fitted}`);
  assert.equal(trayFitCap(coefficient, false, SE_ROOM, 40, AX5), 1, "never below the default size");
  assert.equal(trayFitCap(coefficient, false, 0, 135, AX5), AX5, "no cap before the room is measured");
  // A ratio is one word to the estimate and on the screen: "1 : 2)" moves to the next line whole.
  assert.equal(keepUnits(keepRatios("1 : 1 (at or above 1 : 2)")), "1\u00a0:\u00a01 (at or above 1\u00a0:\u00a02)");
  assert.equal(keepRatios("1 : 1.5"), "1\u00a0:\u00a01.5");
  for (const v of ["4 mg in 250 mL = 16 mcg/mL", "Lists: 2 units"]) assert.equal(keepRatios(v), v);
  // The size estimate wraps the same words: at this width a ratio counted as three words would take one line more (x3.31).
  assert.equal(trayFitCap({ label: "Plasma : RBC", value: "1 : 2.5 (below 1 : 2)" }, false, 190, 316, AX5), 3.57);
  // A tool whose rows are equals ranks none of them under another.
  for (const id of ["body", "qtc", "teg-liver", "hemodynamics"]) assert.equal(trayRowShare(id), 1, id);
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /capUnder\(trayRowShare\(toolId\) \* answerCap \* answerBase, base, own\)/);
  // The line, only at accessibility sizes, is an opaque strip over the scroll's foot that takes no touch, so a drag that
  // starts on it scrolls the tray; as much space is kept under the last row, so every row scrolls clear of it. The rows
  // are measured without that space, so it never turns itself on or off.
  assert.match(panel, /const moreLine = axTray && rowsHeight > trayCap;/);
  assert.match(panel, /onLayout=\{\(e\) => setRowsHeight\(e\.nativeEvent\.layout\.height\)\}\s+>\s+\{top\}[\s\S]{0,300}\{status\}\s+<\/View>/);
  const start = panel.indexOf("function TrayMoreLine");
  const line = panel.slice(start, panel.indexOf("\n}\n", start));
  assert.match(line, /<View\s+pointerEvents="none"/);
  assert.match(line, /position: "absolute",\s+left: 0,\s+right: 0,\s+bottom: 0,\s+height: TRAY_MORE_LINE,/);
  assert.match(line, /backgroundColor: t\.surface,/);
  // It scrolls freely: no resting places.
  assert.doesNotMatch(panel, /snapTo|pagingEnabled/);
});

test("U4.6 fix 8 (never a number without its unit): a short value keeps each number with its unit word", () => {
  assert.equal(keepUnits("4 mg in 250 mL = 16 mcg/mL"), "4\u00a0mg in 250\u00a0mL = 16\u00a0mcg/mL");
  assert.equal(keepUnits("0.01–0.5 mcg/kg/min"), "0.01–0.5\u00a0mcg/kg/min");
  assert.equal(keepUnits("1 : 1 (at or above 1 : 2)"), "1 : 1 (at or above 1 : 2)", "a ratio is left as it is");
  for (const v of ["4 mg in 250 mL = 16 mcg/mL", "Adult woman · 65 mL/kg", "about 80% (high)"])
    assert.equal(keepUnits(v).replace(/\u00a0/g, " "), v, "display only: the characters are the value's");
});

test("U4.6 fix 8 (typography): field and choice labels wrap only between words; tray rows stack at AX sizes", () => {
  // "Concentration (% w/v)" at AX5 split inside "Concentration" on an SE in fix 7.
  const size = 16;
  for (const width of [SE_ROOM, PROMAX_ROOM]) {
    const cap = wordFitCap(["Concentration (% w/v)"], width, size)!;
    assert.ok(textWidthEstimate("Concentration", size * cap) <= width, `${width}: fits at x${cap}`);
    assert.ok(textWidthEstimate("Concentration", size * 3.571) > width, `${width}: AX5 would split the word`);
  }
  assert.equal(wordFitCap(["A"], 0, 16), undefined, "no cap before the field is measured");
  assert.equal(optionLabelCap(["Chloroprocaine"], 335), wordFitCap(["Chloroprocaine"], 335, 16, CHIP_INSET));
  const field = read("components", "ui", "Field.tsx");
  assert.match(field, /const cap = labelCap\?\.\(width \|\| Math\.max\(0, windowWidth - 40\), LABEL_SIZE\);/);
  assert.match(field, /\{\.\.\.\(cap \? labelCapProps\(cap\) : null\)\}/);
  const choice = read("components", "ui", "Choice.tsx");
  assert.match(choice, /const own = titleCap\?\.\(row \|\| Math\.max\(0, width - 40\), TITLE_SIZE\);/);
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /labelCap=\{\(width, size\) => wordFitCap\(\[title\], width, size\)\}/);
  assert.match(panel, /titleCap=\{\(row, size\) => wordFitCap\(\[c\.label\], row, size\)\}/);
  assert.match(panel, /const stackRows = fontScale >= AX1;/);
  assert.match(panel, /stackRows\s+\? \{ flexDirection: "column" \}/);
});

test("U4.6 fix 8 (copy): a field label names the unit chosen, with one parenthetical and no placeholder", () => {
  const inf = tool("infusion");
  const [weight, amount, conc] = inf.fields;
  const v = { direction: "mL/h → dose", unit: "mcg/kg/min", concUnit: "mcg/mL" };
  assert.equal(fieldTitle(weight.label, shownFieldUnit(inf, weight, v)), "Weight (used only for per-kg units), kg");
  assert.equal(fieldTitle(amount.label, shownFieldUnit(inf, amount, v)), "Dose or rate (select direction first), mL/h");
  assert.equal(fieldTitle(amount.label, shownFieldUnit(inf, amount, { ...v, direction: "Dose → mL/h" })), "Dose or rate (select direction first), mcg/kg/min");
  assert.equal(fieldTitle(conc.label, shownFieldUnit(inf, conc, v)), "Final concentration (mcg/mL)");
  // Nothing chosen yet: no placeholder in the label.
  assert.equal(fieldTitle(amount.label, shownFieldUnit(inf, amount, {})), "Dose or rate (select direction first)");
  assert.equal(fieldTitle(conc.label, shownFieldUnit(inf, conc, {})), "Final concentration");
  const drip = tool("drip");
  assert.equal(fieldTitle(drip.fields[1].label, shownFieldUnit(drip, drip.fields[1], { drug: "Norepinephrine", direction: "Dose → mL/h" })), "Dose or pump rate (select direction first), mcg/kg/min");
  // Every calculator field: the content label first and unchanged, one parenthetical, no placeholder words.
  for (const t of toolDefinitions)
    for (const f of t.fields) {
      const title = fieldTitle(f.label, shownFieldUnit(t, f, {}));
      assert.ok(title.startsWith(f.label), `${t.id}: ${title}`);
      assert.doesNotMatch(title, /\)\s*\(/, `${t.id}: ${title}`);
      const unit = shownFieldUnit(t, f, {});
      assert.doesNotMatch(unit, /^(see|selected|dose)\b/i, `${t.id}: ${title}`);
    }
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /const unit = shownFieldUnit\(tool, f, values\);\s+const title = fieldTitle\(f\.label, unit\);/);
  assert.match(panel, /unit=\{unit \|\| undefined\}\s+title=\{title\}/);
  // The content strings are untouched: the field's label and unit in tools.ts are the v1 ones.
  assert.equal(amount.label, "Dose or rate (select direction first)");
  assert.equal(amount.unit, "see direction");
});

test("U4.6 fix 8 (accessibility): the field being typed in is kept between the bar and the tray; the web reads the keyboard", () => {
  const panel = read("features", "ToolPanel.tsx");
  assert.match(panel, /if \(!pin \|\| !focusedId\) return;\s+clearTimeout\(letGo\.current\);\s+reveal\(inputs\.current\[focusedId\] \?\? null\);\s+return \(\) => reveal\(null\);/);
  assert.match(panel, /inputRef=\{\(node\) => \{\s+inputs\.current\[f\.id\] = node;\s+\}\}/);
  // S-530: the field keeps the input itself too, for Next (tests/progress-ends-s542.test.ts).
  assert.match(read("components", "ui", "Field.tsx"), /useImperativeHandle\(inputRef, \(\) => input\.current!\);[\s\S]*ref=\{input\}/);
  const kit = read("components", "ui", "index.tsx");
  // The band: under the bar, above the footer; re-run when the keyboard, the scroll view or the footer changes.
  assert.match(kit, /const top = Math\.max\(sy, headerHeight\) \+ REVEAL_MARGIN;\s+const bottom = sy \+ sh - REVEAL_MARGIN;/);
  assert.match(kit, /useEffect\(\(\) => revealSoon\(\), \[keyboard, revealSoon\]\);/);
  assert.match(kit, /onLayout=\{revealSoon\}/);
  assert.equal((kit.match(/onLayout=\{revealSoon\}/g) ?? []).length, 2, "the scroll view and the footer");
  assert.match(kit, /paddingBottom: Platform\.OS === "web" \? keyboard : 0/);
  const kb = read("features", "KeyboardDone.tsx");
  assert.match(kb, /Keyboard\.addListener\("keyboardWillShow"/);
  assert.match(kb, /setH\(vv\.scale === 1 && covered > 120 \? Math\.round\(covered\) : 0\);/);
  // The stacked caution callout's words take the notice's width (they ran past its fill at AX5 on a Pro Max).
  const appear = read("components", "ui", "Appear.tsx");
  assert.match(appear, /<View style=\{stacked \? \{ gap: 8, alignSelf: "stretch" \} : \{ \.\.\.rowFill, gap: 8 \}\}>\{text\}<\/View>/);
});

// U4.6 fix 9 (review of fix 8). Fails on the fix 8 code: caseForPage did not exist, AddToCaseButton took
// currentCase(...).current and ToolPanel passed no caseId to AddToCase.
test("U4.6 fix 9 (right case): a tool opened from a case links to that case, not to the current one", () => {
  // Two synthetic unlogged cases today; B is first in Today's order, so B is the current case (W-17, S-241), though A
  // was touched last.
  const a = { ...synthetic("case-a"), updatedAt: "2027-01-10T11:00:00.000Z" };
  const b = { ...synthetic("case-b"), updatedAt: "2027-01-10T08:00:00.000Z" };
  const all = [b, a];
  const today = "2027-01-10";
  assert.equal(currentCase(all, today).current?.id, "case-b");
  // Opened from A: both case actions act on A; a case that is gone gives none (no fallback to B).
  assert.equal(caseForPage(all, today, "case-a")?.id, "case-a");
  assert.equal(caseForPage(all, today, "case-x"), undefined);
  // Opened from no case: the current case, as before.
  assert.equal(caseForPage(all, today)?.id, "case-b");
  // The link lands on A only, the way AddToCaseButton writes it.
  const apfel = tool("apfel");
  const c = caseForPage(all, today, "case-a")!;
  const after = all.map((x) =>
    x.id === c.id ? addLibraryRef(x, { id: apfel.id, title: apfel.title, kind: "tool" }, now).case : x,
  );
  assert.ok(onCase(after[1], apfel.id), "linked to the case the tool came from");
  assert.ok(!onCase(after[0], apfel.id), "the current case is untouched");
  assert.deepEqual(after[0], b);
  // The components take the case this way: ToolPanel passes its caseId; both buttons pick through caseForPage.
  const add = read("features", "case", "AddToCase.tsx");
  assert.match(add, /const c = caseForPage\(cases, today, caseId\);/);
  const button = add.slice(add.indexOf("function AddToCaseButton"));
  assert.doesNotMatch(button.slice(0, button.indexOf("\n}\n")), /currentCase\(/);
  assert.match(add, /<AddToCaseButton entry=\{entry\} title=\{title\} caseId=\{caseId\} \/>/);
  const notes = read("features", "case", "DoseToNotes.tsx");
  assert.match(notes, /const c = caseForPage\(cases, today, caseId\);/);
  const panel = read("features", "ToolPanel.tsx");
  assert.match(
    panel,
    /<AddToCase\s+entry=\{\{ id: tool\.id, title: tool\.title, kind: "tool" \}\}\s+caseId=\{caseId\}\s+title="Link this tool to case"\s+\/>/,
  );
});

test("S-211: the infusion note line and its range messages carry the unit chosen for every number", () => {
  const inf = tool("infusion");
  const [direction, unit, concUnit] = inf.choices!;
  let lines = 0;
  for (const d of direction.values)
    for (const u of unit.values)
      for (const cu of concUnit.values) {
        const v = { direction: d, unit: u, concUnit: cu, weight: "70", amount: "5", concentration: "16" };
        const line = toolNoteLine(inf, v, liveResults(inf, v)!);
        const inputs = line.slice(0, line.indexOf(";"));
        // The amount is a dose in the chosen unit (Dose → mL/h) or a rate in mL/h (mL/h → dose).
        const amountUnit = d === "mL/h → dose" ? "mL/h" : u;
        assert.ok(
          inputs.endsWith(`Dose or rate (select direction first) 5 ${amountUnit}, Final concentration 16 ${cu}`),
          `${d}, ${u}, ${cu}: ${inputs}`,
        );
        assert.doesNotMatch(inputs, /\d[,;]|\d$/, `${d}, ${u}, ${cu}: no input number without its unit`);
        assert.equal(shownFieldUnit(inf, inf.fields[1], v), amountUnit, "the same rule as the field's label");
        const big = { ...v, amount: "20000" };
        assert.equal(
          messageWithUnit(inf, big, liveOutcome(inf, big).error),
          `Dose or rate (select direction first): enter 0.000001–10000 ${amountUnit}.`,
        );
        const thick = { ...v, concentration: "200000" };
        assert.equal(
          messageWithUnit(inf, thick, liveOutcome(inf, thick).error),
          `Final concentration: enter 0.000001–100000 ${cu}.`,
        );
        lines++;
      }
  assert.equal(lines, 20);
});

test("S-212: a result line from Gas's own tool goes into the notes byte for byte; typed names are still refused", () => {
  const later = new Date("2027-01-10T13:00:00Z");
  const pads = tool("pads");
  const four: [string, Record<string, string>][] = [
    ["crcl", { sex: "female", age: "71", weight: "58", cr: "1.3" }],
    ["adult-ett", { sex: "Female" }],
    ["pads", Object.fromEntries(pads.choices!.map((c) => [c.id, c.values[0]]))],
    // Two blocks: three reach past MAX_NOTES ("full"), which is not this row.
    ["block-compare", { a: "Interscalene", b: "Supraclavicular" }],
  ];
  const lines: Record<string, string> = {};
  for (const [id, v] of four) {
    const t = tool(id);
    const line = toolNoteLine(t, v, liveResults(t, v)!);
    lines[id] = line;
    assert.notEqual(deidentify(line, []).clean, line, `${id}: the de-identifier alone reads Gas's own text as a name`);
    assert.deepEqual(gasToolLines(line), [[0, line.length]], `${id}: read as Gas's own line`);
    assert.ok(lineKeptAsIs(line), `${id}: the button is offered`);
    const c = { ...synthetic(`case-${id}`), notes: "Synthetic note." };
    const r = addLineToCase([c], c.id, line, later);
    assert.equal(r.added, true, `${id}: ${r.reason}`);
    assert.equal(r.cases[0].notes, `Synthetic note.\n${line}`, `${id}: stored byte for byte`);
  }
  // Typed text is still read: a name typed in place of a choice, a name in a field value, a changed result.
  const ett = lines["adult-ett"];
  const typed = ett.replace("Patient: Female", "Patient: Kestrel Moon");
  assert.notEqual(typed, ett);
  const crcl = tool("crcl");
  const cv = { sex: "female", age: "71", weight: "58", cr: "1.3" };
  const named = toolNoteLine(crcl, { ...cv, weight: "Pt Kestrel Moon" }, liveResults(crcl, cv)!);
  const edited = lines.crcl.replace(/Creatinine clearance [\d.]+/, "Creatinine clearance 40");
  assert.notEqual(edited, lines.crcl);
  for (const line of [typed, named, edited]) {
    assert.deepEqual(gasToolLines(line), [], line);
    assert.equal(lineKeptAsIs(line), false, line);
    const c = { ...synthetic("case-typed"), notes: "Synthetic note." };
    const r = addLineToCase([c], c.id, line, later);
    assert.equal(r.reason, "altered");
    assert.deepEqual(r.cases, [c]);
  }
  // A name across the join with the notes before it starts outside the line: still refused (S-193).
  const joined = { ...synthetic("case-j"), notes: "Synthetic note. Patient:" };
  const j = addLineToCase([joined], "case-j", lines["adult-ett"], later);
  assert.equal(j.reason, "altered");
  assert.deepEqual(j.cases, [joined]);
  // One span per Gas line, at its place in the notes, whatever is around it.
  const notes = `Typed first line.\n${lines.crcl}\nTyped last line.`;
  const at = notes.indexOf(lines.crcl);
  assert.deepEqual(gasToolLines(notes), [[at, at + lines.crcl.length]]);
  assert.deepEqual(gasToolLines(`${lines.crcl} more typed`), [], "text typed onto the end of the line");
});

/** A tool's source names as Gas wrote them up to S-676: at most three, then "+N". Written out here, so no change in the app moves them. */
const oldNames = (t: { sources: string[] }) => {
  const names = [...new Set(t.sources.map(shortCite))];
  return names.length > 3 ? `${names.slice(0, 3).join(" · ")} +${names.length - 3}` : names.join(" · ");
};

test("S-676: a tool's line names every source, no book twice; a note saved with the old line is still Gas's own", () => {
  const later = new Date("2027-01-10T13:00:00Z");
  for (const t of toolDefinitions.filter((x) => x.sources.length)) {
    const names = toolSourceLine(t).replace(/^Source: /, "").split(" · ");
    const books = names.map((n) => n.replace(/ ch [\d, ]+$/, ""));
    assert.equal(new Set(books).size, books.length, `${t.id}: ${names}`);
    assert.doesNotMatch(names.at(-1)!, /\+\d+$/, t.id);
    for (const cite of t.sources.map(shortCite)) {
      const [, book, chapter] = /^(.+) ch (\d+)$/.exec(cite) ?? [];
      assert.ok(names.includes(cite) || (book && names.some((n) => n.startsWith(`${book} ch `) && n.slice(book.length + 4).split(", ").includes(chapter))), `${t.id}: ${cite}`);
    }
  }
  const inputs: Record<string, Record<string, string>> = {
    body: { sex: "female", weight: "68", height: "165" },
    hemodynamics: { sbp: "120", dbp: "70", cvp: "8", co: "5", bsa: "1.9", mpap: "18", pawp: "12" },
  };
  for (const [id, v] of Object.entries(inputs)) {
    const t = tool(id), rows = liveResults(t, v)!;
    const line = toolNoteLine(t, v, rows);
    const old = line.slice(0, line.lastIndexOf("Source: ")) + `Source: ${oldNames(t)}`;
    assert.notEqual(old, line, id);
    assert.ok(line.endsWith(toolSourceLine(t)), id);
    for (const text of [old, line]) {
      assert.deepEqual(gasToolLines(`${text}\nTyped.`), [[0, text.length]], text);
      const kept = setCaseNotes(synthetic(`case-${id}`), `Synthetic note.\n${text}`, [], later);
      assert.deepEqual([kept.case.notes, kept.removed], [`Synthetic note.\n${text}`, []], id);
      const r = addLineToNotes(kept.case, line, later);
      assert.deepEqual([r.added, r.reason, lineOnNotes(kept.case, line)], [false, "already", true], `${id}: the same result is not added twice`);
    }
    // Another result is another line, and a word typed into an old line makes it the resident's.
    const more = { ...v, [t.fields[0].id]: "130" };
    const other = toolNoteLine(t, more, liveResults(t, more)!);
    assert.equal(lineOnNotes({ ...synthetic("case-o"), notes: old }, other), false, id);
    assert.deepEqual(gasToolLines(old.replace("Source: ", "Source: Kestrel · ")), [], id);
  }
});

test("S-213: a suggested tool opened on a case page writes to and links that case", () => {
  const suggestions = read("features", "case", "CaseSuggestions.tsx");
  assert.match(suggestions, /<ToolPanel[\s\S]*?caseId=\{c\.id\}/);
  // The sheet's Link button names the case on screen, not the current one: ToolPanel hands caseId to AddToCase,
  // which picks through caseForPage.
  const a = { ...synthetic("case-on-screen"), updatedAt: "2027-01-10T11:00:00Z" };
  const b = { ...synthetic("case-current"), updatedAt: "2027-01-10T08:00:00Z" };
  assert.equal(caseForPage([b, a], "2027-01-10", a.id)?.id, a.id);
  assert.notEqual(caseForPage([b, a], "2027-01-10")?.id, a.id, "without caseId the current case is another one");
});
