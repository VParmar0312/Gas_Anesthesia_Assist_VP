/**
 * The second bug hunt's calculator rows (S-400 to S-422): a result says what is true, first, and uses what was typed.
 * Synthetic inputs only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement, useState } from "react";
import { VASOACTIVE_DRUGS } from "../content/appstore/calculators.v1";
import { catalog } from "../content/catalog";
import { anticoagulantTable } from "../content/anticoagulants";
import { bloodViewV1 } from "../content/calculatorViewsV1";
import { checkedDrugs } from "../content/drugChecks";
import {
  ANSWER_ROW,
  LONG_RESULT,
  RESULT_BELOW,
  gasToolLines,
  liveOutcome,
  liveResults,
  resultSpeaker,
  splitResult,
  spokenResult,
  toolNoteLine,
} from "../content/toolLive";
import { toolDefinitions } from "../content/tools";
import { searchReferenceAnticoagulants, searchReferenceDrugs } from "../services/referenceSearch";
import { searchEntries } from "../services/search";
import { bloodV1 } from "../utils/calculatorsV1";
import { pediatricV1 } from "../utils/pediatricV1";
import { parseEntry } from "../utils/stepper";
import { Disk } from "./helpers/iosStorage";
import { appStores, textIn } from "./helpers/screen";
import { fileText } from "./helpers/source";
import { underReact } from "./helpers/underReact";

const tool = (id: string) => toolDefinitions.find((t) => t.id === id)!;
const plan = tool("block-plan");
const over = { a: "Bupivacaine, plain", b: "Lidocaine, plain", weight: "70", pa: "0.5", ma: "22", pb: "1", mb: "21" };
const panel = fileText("features/ToolPanel.tsx");

test("S-400: the block planner pins the total first, and over 100% it says so in words, colour and an icon", () => {
  const rows = liveResults(plan, over)!;
  for (const scale of [1, 1.353, 3.571]) {
    const { hero, lead, pinned } = splitResult(rows, "block-plan", scale, 335, scale);
    assert.equal(hero, null, "a share of a dose maximum is never the hero");
    assert.equal(lead, pinned[0]);
    assert.deepEqual(
      pinned[0],
      { label: "Total, as a share of the maximum", value: "132.857 %: over maximum", over: true },
      `at ${scale}`,
    );
  }
  assert.ok(rows[0].value.length <= LONG_RESULT);
  assert.equal(ANSWER_ROW["block-plan"], 0, "each agent's own share is drawn smaller than the total at large text");
  // The agents' own figures are unchanged.
  assert.deepEqual(rows.slice(1).map((r) => r.value), ["110 mg of 175 mg (62.8571 %)", "210 mg of 300 mg (70 %)"]);
  assert.match(panel, /color: r\.over \? t\.warning : t\.text,/);
  assert.match(panel, /\{r\.over \? \([\s\S]{0,140}<CautionGlyph \/>\s+<\/View>\s+\{value\}/);
  // The note line carries the words, and the notes still read it as Gas's own line.
  const line = toolNoteLine(plan, over, rows);
  assert.match(line, /Total, as a share of the maximum 132\.857 %: over maximum; Bupivacaine, plain 110 mg of 175 mg/);
  assert.deepEqual(gasToolLines(line), [[0, line.length]]);
});

test("S-400: a total at or under the maximum carries no caution", () => {
  // Bupivacaine 0.5% 35 mL at 70 kg is 175 mg, the whole maximum; half of each agent's maximum is a full one too.
  for (const [v, value] of [
    [{ ...over, ma: "35", mb: "0" }, "100 %"],
    [{ ...over, ma: "17.5", mb: "15" }, "100 %"],
    [{ ...over, ma: "10", mb: "10" }, "61.9048 %"],
  ] as const)
    assert.deepEqual(liveResults(plan, v)![0], { label: "Total, as a share of the maximum", value });
  const first = liveResults(plan, { ...over, ma: "35", mb: "0.1" })![0];
  assert.equal(first.value, "100.333 %: over maximum");
});

test("S-406: at 0 mL the second agent needs no name and no concentration; above 0 it needs both", () => {
  const one = { a: "Bupivacaine, plain", weight: "70", pa: "0.5", ma: "20", mb: "0" };
  assert.deepEqual(liveOutcome(plan, one), {
    results: [
      { label: "Total, as a share of the maximum", value: "57.1429 %" },
      { label: "Bupivacaine, plain", value: "100 mg of 175 mg (57.1429 %)" },
    ],
    error: "",
    complete: true,
  });
  assert.deepEqual(liveResults(plan, { ...one, mb: "0.0" }), liveResults(plan, one));
  // Left empty, or above 0, the second agent is still asked for: never a result that leaves a dose out.
  for (const mb of ["", " ", "5"]) {
    const out = liveOutcome(plan, { ...one, mb });
    assert.equal(out.results, null, JSON.stringify(mb));
    assert.equal(out.complete, false, JSON.stringify(mb));
  }
  assert.equal(liveOutcome(plan, { ...one, mb: "5", b: "Lidocaine, plain" }).results, null, "no concentration");
  // The first agent is always needed.
  assert.equal(liveOutcome(plan, { ...one, a: "" }).results, null);
  const line = toolNoteLine(plan, one, liveResults(plan, one)!);
  assert.deepEqual(gasToolLines(line), [[0, line.length]]);
});

test("S-401: pediatric sizing uses the weight typed, and refuses an age that is not a whole number", () => {
  const screen = fileText("app/appstore/pediatric.tsx");
  assert.match(screen, /accessibilityLabel="Weight \(kg\)"[^>]*step=\{0\.5\} value=\{weight\}\s+onValueChange=\{setWeight\}/);
  assert.match(screen, /accessibilityLabel="Age \(yr\)"[^>]*step=\{1\} value=\{age\} whole\s+onValueChange=\{setAge\}/);
  assert.doesNotMatch(screen, /set(?:Age|Weight)\(/, "nothing is converted on its way in");
  assert.match(fileText("components/ui/AdaptiveSlider.tsx"), /parseEntry\(next, min, max, props\.whole\)/);
  const refused = { error: "Enter a whole number from 0 to 16." };
  for (const text of ["0.5", "0.4", "1.5", "0,5", "17", ""]) assert.deepEqual(parseEntry(text, 0, 16, true), refused, text);
  for (const text of ["0", "5", "16", "5.0", "5."]) assert.deepEqual(parseEntry(text, 0, 16, true), { value: Number(text) });
  // The report's weights, by the v1 formulas.
  const at = (kg: number) => {
    const d = pediatricV1(0, kg);
    return [d.epiACLS, d.rocuronium, `${d.fluidBolus10}–${d.fluidBolus20}`];
  };
  assert.deepEqual(at(1.2), ["0.012", "0.72", "12–24"]);
  assert.deepEqual(at(1), ["0.01", "0.6", "10–20"]);
  // v1 parity: at every value the sliders reach (minimum + n × step) the old rounding changed nothing.
  for (let n = 0; n <= 158; n++) assert.equal(Math.round((1 + n * 0.5) * 2) / 2, 1 + n * 0.5);
});

test("S-401: no typed value on a v1 screen is rounded on its way into the arithmetic or its heading", () => {
  for (const file of ["pediatric.tsx", "calculators.tsx", "crisis/[protocolId].tsx"]) {
    const sliders = fileText(`app/appstore/${file}`).match(/<Slider\b[\s\S]*?\/>/g) ?? [];
    assert.ok(sliders.length, file);
    for (const s of sliders) assert.match(s, /onValueChange=\{set\w+\}/, `${file}: ${s}`);
  }
  // The drip dose's heading: a typed 0.0125 is not shown as 0.013, and every slider step reads as before.
  assert.match(fileText("app/appstore/calculators.tsx"), /\{dripDose\.toFixed\(6\)\.replace\(\/\\\.\?0\+\$\/, ''\)\}/);
  const shown = (v: number, places: number) => v.toFixed(places).replace(/\.?0+$/, "");
  assert.equal(shown(0.0125, 6), "0.0125");
  for (const v of [0.1, 0.15000000000000002, 0.375, 5, 10, 0.025]) assert.equal(shown(v, 6), shown(v, 3));
});

test("S-402: the Blood tab ranks none of the three figures; the figures are unchanged", () => {
  const v1 = bloodV1(70, 40, "male", 28, 21);
  assert.equal(v1.abl, 1225);
  const { body } = bloodViewV1(v1.ebv, 28, 21)!;
  // Morgan & Mikhail's figure is the smaller here, so "smallest" was false.
  assert.match(body, /: 1029 mL here/);
  assert.match(body, /hematocrits: 1400 mL\. The figure above divides by the starting hematocrit\. Morgan & Mikhail add/);
  for (const start of [28, 33, 34, 45])
    assert.doesNotMatch(bloodViewV1(4900, start, 21)!.body, /smallest|lowest|most cautious/i, `${start}`);
});

test("S-404: Lovenox and UFH find the two anticoagulation pages that enoxaparin finds", () => {
  const ids = (q: string) => searchEntries(catalog, q).map((e) => e.id);
  assert.deepEqual(ids("enoxaparin"), ["gas-anticoag-table", "anticoag"]);
  for (const q of ["Lovenox", "lovenox", "LOVENOX", "Lovenax", "UFH", "ufh"])
    assert.deepEqual([...ids(q)].sort(), ["anticoag", "gas-anticoag-table"], q);
});

// S-880, table procedure: was two matches of the source, `if (value !== lastValue) { setLastValue(value); setError("");` and the
// field's `key` of its range. Nothing is set back one by one any more, so the rule is read off the field as React draws it.
test("S-405: the typed-value field drops its error when its value or its range changes from outside", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.preferencesStore.update((v) => ({ ...v, sliderEntry: "keypad" as const }));
  // The Drip tab: a chip gives the drug's own range and its first dose.
  const of = (name: string) => VASOACTIVE_DRUGS.find((d) => d.name === name)!;
  let give!: (drug: string) => void;
  const p = await underReact(t, "components/ui/AdaptiveSlider.tsx", data, (m) => function Drip() {
    const [{ drug, dose }, setDrip] = useState({ drug: of("Norepinephrine"), dose: of("Norepinephrine").defaultDose });
    give = (name) => setDrip({ drug: of(name), dose: of(name).defaultDose });
    return createElement(m.default, { minimumValue: drug.minDose, maximumValue: drug.maxDose, step: drug.step, value: dose, onValueChange: (v: number) => setDrip({ drug, dose: v }) });
  });
  const field = () => [p.part("TextInput").value, p.parts().filter((x) => x.type === "Text").map((x) => textIn(x.props.children)).filter((x) => /result/.test(x)).join()];
  const type = (text: string) => p.step("tap", () => p.part("TextInput").onChangeText(text));
  const refused = async (text: string, name: string, still: number) => {
    await type(text);
    assert.deepEqual(field(), [text, `Enter a number from ${of(name).minDose} to ${of(name).maxDose}. The result still uses ${still}.`]);
  };
  await refused("5", "Norepinephrine", of("Norepinephrine").defaultDose);
  await p.step("tap", () => give("Dobutamine"));
  assert.deepEqual(field(), ["5", ""], "another range and dose");
  await refused("500", "Dobutamine", 5);
  assert.equal(of("Nicardipine").defaultDose, 5);
  await p.step("tap", () => give("Nicardipine"));
  assert.deepEqual(field(), ["5", ""], "another range, the same dose");
  await type("7");
  await refused("700", "Nicardipine", 7);
  await p.step("tap", () => give("Nicardipine"));
  assert.deepEqual(field(), ["5", ""], "the same range, another dose");
  // The refusal goes at the next number that is taken, and the text typed for it stays.
  await refused("700", "Nicardipine", 5);
  await type("7.0");
  assert.deepEqual(field(), ["7.0", ""]);
  await p.close();
});

test("S-407: the older Drug reference finds a drug by its brand, and by a name one letter out, first", () => {
  const names = (q: string) => searchReferenceDrugs(checkedDrugs, q).map((d) => d.name);
  for (const [q, name] of [
    ["Diprivan", "Propofol"],
    ["dipri", "Propofol"],
    ["fentanil", "Fentanyl"],
    ["porpofol", "Propofol"],
    ["precedex", "Dexmedetomidine"],
    ["anectine", "Succinylcholine"],
    ["zofran", "Ondansetron"],
    ["roc", "Rocuronium"],
    ["Cardene", "Nicardipine"],
    ["Akovaz", "Ephedrine"],
  ])
    assert.equal(names(q)[0], name, q);
  assert.deepEqual(names("fentanil"), ["Fentanyl", "Sufentanil", "Remifentanil", "Alfentanil"]);
  assert.deepEqual(names("zzz"), []);
  assert.equal(names("  ").length, checkedDrugs.length);
  // Every drug v1's own match found is still found.
  for (const q of ["opioid", "gaba", "mh", "propofol", "iv", "a"]) {
    const v1 = checkedDrugs.filter((d) =>
      [d.name, d.category, d.notes, d.mechanism ?? ""].some((text) => text.toLowerCase().includes(q)),
    );
    const now = names(q);
    for (const d of v1) assert.ok(now.includes(d.name), `${q}: ${d.name}`);
    assert.equal(new Set(now).size, now.length, `${q}: each once`);
  }
  const rows = (q: string) => searchReferenceAnticoagulants(anticoagulantTable, q).map((a) => a.name);
  assert.deepEqual(rows("Lovenox"), anticoagulantTable.map((a) => a.name).filter((n) => n.startsWith("Enoxaparin")));
  assert.deepEqual(rows("UFH"), anticoagulantTable.map((a) => a.name).filter((n) => n.startsWith("Heparin")));
  assert.deepEqual(rows("propofol"), []);
  const screen = fileText("app/appstore/references.tsx");
  assert.match(screen, /searchReferenceDrugs\(allDrugs, search\)/);
  assert.match(screen, /searchReferenceAnticoagulants\(anticoagulants, search\)/);
});

test("S-408: a result with nothing short to pin leaves a line in the tray, not an empty strip", () => {
  const rows = liveResults(tool("teg-liver"), { r: "8", ma: "45", alpha: "35", f: "300" })!;
  assert.match(rows[0].value, /^No replacement threshold crossed/);
  assert.deepEqual(splitResult(rows, "teg-liver").pinned, []);
  assert.equal(RESULT_BELOW, "The result is below, under the inputs.");
  assert.match(panel, /const partial = waiting \|\| \(pin && rows\.length && !hero && !pinned\.length \? RESULT_BELOW : ""\);/);
  assert.match(panel, /<Txt muted>\{partial\}<\/Txt>/);
});

test("S-400 class: a finding is never pinned alone while a longer one stands below the inputs", () => {
  for (const id of ["teg-liver", "block-by-surgery"])
    for (const long of [0, 1]) {
      const rows = [{ label: "A", value: "short" }, { label: "B", value: "short too" }];
      rows[long].value = "x".repeat(41);
      assert.deepEqual(splitResult(rows, id), { hero: null, lead: null, pinned: [], inline: rows });
      assert.equal(spokenResult(rows, id), RESULT_BELOW);
    }
  assert.equal(splitResult([{ label: "A", value: "short" }], "teg-liver").pinned.length, 1);
});

const four = { female: "Yes", history: "Yes", nonsmoker: "Yes", opioids: "Yes" };

test("S-422: what is spoken is the answer with its label, not the factor count alone", () => {
  const says = (id: string, v: Record<string, string>) => spokenResult(liveResults(tool(id), v) ?? [], id);
  assert.equal(says("apfel", four), "Factors present: 4 of 4. PONV risk: about 80% (high)");
  assert.match(says("block-plan", over), /^Total, as a share of the maximum: 132\.857 %: over maximum\. /);
  assert.match(says("teg-liver", { r: "8", ma: "45", alpha: "35", f: "300" }), /^Table 7\.12-3: No replacement threshold crossed/);
  assert.equal(spokenResult([{ label: "A", value: "x".repeat(41) }, { label: "B", value: "y".repeat(41) }], "body"), RESULT_BELOW);
  assert.equal(says("apfel", { female: "Yes" }), "", "nothing before the last answer");
});

test("S-422: a result is spoken once after typing pauses, never on a key, and not again when it has not changed", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const said: string[] = [];
  const speaker = resultSpeaker((text) => said.push(text), 1000);
  // Three keys, each with its own result, 400 ms apart.
  for (const result of ["7 mL", "70 mL", "700 mL"]) {
    speaker.inputs(result);
    t.mock.timers.tick(400);
  }
  assert.deepEqual(said, []);
  t.mock.timers.tick(600);
  assert.deepEqual(said, ["700 mL"]);
  // A key that leaves the result as it was, and one corrected within the pause, say nothing.
  speaker.inputs("700 mL");
  speaker.inputs("70 mL");
  t.mock.timers.tick(400);
  speaker.inputs("700 mL");
  t.mock.timers.tick(5000);
  assert.deepEqual(said, ["700 mL"]);
  // Gone for a whole pause (Reset, or a new Calculate), it is spoken when it comes back.
  speaker.inputs("");
  t.mock.timers.tick(1000);
  speaker.inputs("700 mL");
  t.mock.timers.tick(1000);
  assert.deepEqual(said, ["700 mL", "700 mL"]);
  // Leaving the page before the pause ends says nothing.
  speaker.inputs("8 mL");
  speaker.stop();
  t.mock.timers.tick(5000);
  assert.equal(said.length, 2);
  // iOS only: elsewhere the live regions speak. The timer restarts on every input, not only on a new result.
  assert.match(
    panel,
    /if \(Platform\.OS !== "ios"\) return;\s+speaker\.inputs\(heard\);\s+return speaker\.stop;\s+\}, \[speaker, heard, values\]\);/,
  );
  assert.match(panel, /resultSpeaker\(\(text\) => AccessibilityInfo\.announceForAccessibility\(text\)\)/);
});
