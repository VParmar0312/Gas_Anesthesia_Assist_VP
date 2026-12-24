/**
 * S-350: the crisis steps draw their doses as drug pages do. Style only: the drawn parts of every step, of all 7 + 13
 * protocols, read back as the step's own text.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { crises } from "../content/crises";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { highlightParts, keepTogether, type DoseRoom } from "../utils/highlight";

const flat = (...path: string[]) => readFileSync(join(__dirname, "..", ...path), "utf8").replace(/\s+/g, " ");
/** The marks that only hold or open a line, taken out. */
const asWritten = (drawn: string) => drawn.replace(/[\u200B\u2060]/g, "").replace(/\u00A0/g, " ");
const doses = (protocol: string, step: string) =>
  keepTogether(highlightParts(crises.find((c) => c.id === protocol)!.actions.find((a) => a.id === step)!.detail))
    .filter((p) => p.strong)
    .map((p) => [asWritten(p.value!), asWritten(p.unit!).trim()]);

test("S-350: every crisis step's drawn parts join back to its text, at every width and text size", () => {
  assert.equal(crises.length, 7);
  assert.equal(crisisProtocols.length, 13);
  const details = [
    ...crises.flatMap((c) => c.actions.map((a) => ({ text: a.detail, size: 17 }))),
    ...crisisProtocols.flatMap((p) => p.steps.flatMap((s) => (s.detail ? [{ text: s.detail, size: 13 }] : []))),
  ];
  assert.equal(details.length, 133);
  for (const { text, size } of details) {
    const rooms: (DoseRoom | undefined)[] = [undefined];
    for (const width of [320, 375, 440])
      for (const scale of [1, 1.353, 3.571]) rooms.push({ line: width - 140, numberSize: size, unitSize: size, scale, column: size === 13 ? width - 112 - 30 * Math.min(scale, 1.8) : undefined });
    for (const room of rooms) {
      // As the pages draw them: a marked part is its number then its unit.
      const drawn = keepTogether(highlightParts(text), room).map((p) => (p.strong ? `${p.value}${p.unit}` : p.text)).join("");
      assert.equal(asWritten(drawn), text);
    }
  }
});

test("S-350: the doses marked in MH 3, LAST 3 to 5 and anaphylaxis 2 and 3", () => {
  assert.deepEqual(doses("mh", "3"), [["2.5", "mg/kg"]]);
  assert.deepEqual(doses("last", "3"), [
    ["70", "kg"], ["100", "mL"], ["2–3", "minutes"], ["250", "mL"], ["15–20", "minutes"],
    ["70", "kg"], ["1.5", "mL/kg"], ["2–3", "minutes"], ["0.25", "mL/kg/min"], ["70", "kg"],
  ]);
  assert.deepEqual(doses("last", "4"), [["15", "minutes"], ["12", "mL/kg"]]);
  assert.deepEqual(doses("last", "5"), [["1", "mcg/kg"]]);
  assert.deepEqual(doses("anaphylaxis", "2"), [
    ["12", "years"], ["50", "mcg"], ["12", "years"], ["1", "mcg/kg"], ["10", "mcg/kg"], ["500", "mcg"],
  ]);
  assert.deepEqual(doses("anaphylaxis", "3"), [["500–1,000", "mL"], ["20", "mL/kg"]]);
});

test("S-350: a v1 step's dose too long for the words' column keeps its plain space; one that fits is held", () => {
  // Beside the number box the column is the page (S-247: the window less its side insets) less 112 pt and the box (30 pt, grown with the text).
  const drawn = (text: string, width: number, scale: number) =>
    keepTogether(highlightParts(text), { line: width - 140, numberSize: 13, unitSize: 13, scale, column: width - 112 - 30 * scale })
      .map((p) => p.text).join("").replace(/\u2060/g, "");
  const step = crisisProtocols.find((p) => p.id === "bronchospasm-severe")!.steps.find((s) => s.order === 6)!.detail!;
  // It read "0.02–0.1 mcg/kg/mi" / "n if persistent" on the smallest iPhone at the largest standard text size.
  assert.match(drawn(step, 320, 1.353), /0\.1–1\u00A0mcg\/kg IV\. Start infusion 0\.02–0\.1 mcg\/kg\/min if/);
  assert.match(drawn(step, 320, 1), /0\.02–0\.1\u00A0mcg\/kg\/min if/);
  assert.match(drawn(step, 375, 1.353), /0\.02–0\.1\u00A0mcg\/kg\/min if/);
  // The stop after a dose counts: no line can part it from the unit.
  assert.match(drawn("Give 0.1–0.5 mcg/kg/min. Then", 320, 1.353), /0\.5 mcg/);
  assert.match(drawn("Give 0.1–0.5 mcg/kg/mL now", 320, 1.353), /0\.5\u00A0mcg/);
  const v1 = flat("app/appstore/crisis", "[protocolId].tsx");
  assert.ok(v1.includes("column: usePageWidth() - STEP_SIDES - box }"));
  assert.ok(v1.includes("const STEP_SIDES = 112;"));
});

test("S-350: both crisis pages draw the number in the numeral weight and figures; v1 adds no size and no colour", () => {
  assert.ok(flat("app/(tabs)/or/crisis", "[protocolId].tsx").includes('<Highlighted text={a.detail} tone="slate" size={17} numeral />'));
  const v1 = flat("app/appstore/crisis", "[protocolId].tsx");
  assert.ok(v1.includes("<Text key={i}><Text style={styles.stepDose}>{p.value}</Text>{drawnUnit(p.unit ?? \"\", p.value, room)}</Text> : p.text"));
  assert.ok(v1.includes("stepDose: { fontWeight: textRoles.numeral.fontWeight, fontVariant: textRoles.numeral.fontVariant, },"));
});
