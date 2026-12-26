/**
 * S-721, S-718 to S-720, S-716, S-717, S-722, S-372, S-712, S-713 (24 Dec 2026): the reversal pairs and the source each is
 * read from, numbers kept whole and beside their units, titles kept inside their cards, and a drug's name leading to it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { screen, textIn, textSize } from "./helpers/screen";
import * as data from "../services/data";
import { catalog } from "../content/catalog";
import { curatedChecklists } from "../content/caseChecklists";
import { caseSetups } from "../content/caseSetups";
import { crises } from "../content/crises";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { drugReferences } from "../content/drugs";
import { fillFromPlanText } from "../content/planFormFill";
import { sources } from "../content/sources";
import { drugPagesFor, toolSearch } from "../content/toolGroups";
import { calculateTool, toolDefinitions } from "../content/tools";
import * as drugPages from "../features/drugPage";
import { keepPlain, numberCap, openSpaces, type DoseRoom } from "../utils/highlight";

const AX5 = 3.571;

/** A module of the kit: `more`, and every other component by its name. */
const kit = (more: object) =>
  new Proxy(more, { get: (o, k) => (k in o ? (o as any)[k] : typeof k === "string" && /^[A-Z]/.test(k) ? k : () => undefined) });
const colour: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? colour : undefined) });
/** What the pages take from the kit at this page width: its real sizes and caps, no colours. */
const atWidth = (width: number) => {
  const usePageWidth = () => width;
  const useDoseRoom = (numberSize: number, unitSize = 16) => ({ line: width - 140, numberSize, unitSize, scale: textSize.scale });
  return {
    "components/ui": kit({ useTheme: () => colour, usePageWidth, useDoseRoom, drawnUnit: openSpaces }),
    "components/ui/usePageWidth": { usePageWidth },
    "components/ui/Row": kit({ ACCESSIBILITY_SCALE: 1.35 }),
    "components/ui/clinical": kit({ gridStacked: (scale: number) => scale > 1.4 }),
    "components/ui/Txt": kit({
      capAt: (scale?: number) => (scale === undefined ? {} : { maxFontSizeMultiplier: scale }),
      useRoleProps: () => ({}),
      useRoleStyle: () => ({}),
    }),
    "components/ui/legacyPalette": { useLegacyStyles: () => ({ Colors: colour, styles: colour }) },
    "features/V1Frame": { V1Title: "V1Title", V1Text: "Text", useTitleOnScroll: () => ({}) },
    "features/AppLock": { useLock: () => ({ locked: false }) },
  };
};
/** A line as the phone may break it: at a plain space, or at the mark that opens one. */
const pieces = (drawn: string) => drawn.split(/ |\u200B/);

/** Jaffe 6e (2020): neostigmine with its partner, in mg/kg. The pages are those of the 3469-page e-book file, not printed ones. */
const JAFFE_PAIRS: Record<string, [section: string, filePage: string, neostigmine: string, partner: string]> = {
  "setup-ovarian-cancer-staging": ["8.1", "file p 1551", "0.07", "glycopyrrolate 0.01"],
  // The second-look text gives no pair of its own; the staging text of the same section does.
  "setup-ovarian-second-look": ["8.1", "file p 1551", "0.07", "glycopyrrolate 0.01"],
  "setup-uterine-cancer-staging": ["8.1", "file p 1607", "0.07", "glycopyrrolate 0.01"],
  "setup-radical-hysterectomy": ["8.1", "file p 1615", "0.07", "glycopyrrolate 0.01"],
  "setup-cesarean": ["8.3", "file p 1703", "0.05", "glycopyrrolate 0.01"],
  "setup-deep-neck-abscess": ["12.3", "file p 2421", "0.07", "atropine 0.02"],
  "setup-branchial-cleft-cyst": ["12.3", "file p 2421", "0.07", "atropine 0.02"],
  "setup-pediatric-neck-mass": ["12.5", "file p 2541", "0.07", "glycopyrrolate 0.01"],
  "setup-esophageal-foreign-body": ["12.5", "file p 2547", "0.07", "glycopyrrolate 0.01"],
  "setup-pediatric-achalasia": ["12.5", "file p 2552", "0.07", "glycopyrrolate 0.01"],
  "setup-pyloromyotomy": ["12.5", "file p 2609", "0.07", "glycopyrrolate 0.01"],
  "setup-pediatric-abdominal-tumor": ["12.5", "file p 2616", "0.07", "glycopyrrolate 0.01"],
  "setup-kasai": ["12.5", "file p 2630", "0.07", "glycopyrrolate 0.01"],
  "setup-hirschsprung-pullthrough": ["12.5", "file p 2646", "0.07", "glycopyrrolate 0.01"],
  "setup-anorectoplasty": ["12.5", "file p 2651", "0.07", "glycopyrrolate 0.01"],
  "setup-pediatric-hernia": ["12.5", "file p 2657", "0.07", "glycopyrrolate 0.01"],
  "setup-sacrococcygeal-teratoma": ["12.5", "file p 2665", "0.07", "glycopyrrolate 0.01"],
  "setup-pediatric-laparoscopy": ["12.5", "file p 2669", "0.07", "glycopyrrolate 0.01"],
  "setup-orchiopexy": ["12.6", "file p 2730", "0.07", "atropine 0.02"],
};
const PAIR = /neostigmine (0\.\d+) mg\/kg( \(5 mg at most\))? (?:with|and) ((?:glycopyrrolate|atropine)(?: 0\.\d+)?)/g;

test("S-721: every neostigmine dose on a set-up page is a pair its own source gives, and the source's record names it", () => {
  const found = caseSetups.flatMap((s) => [...JSON.stringify(s).matchAll(PAIR)].map((m) => ({ s, neo: m[1], most: m[2], partner: m[3] })));
  assert.deepEqual(found.map((f) => f.s.id).sort(), Object.keys(JAFFE_PAIRS).sort());
  for (const { s, neo, most, partner } of found) {
    const [section, , ...pair] = JAFFE_PAIRS[s.id];
    assert.deepEqual([neo, partner], pair, s.id);
    // S-792: on the adult pages the label's maximum stands beside the dose, with the label among the sources.
    const adult = /^8/.test(section);
    assert.equal(!!most, adult, s.id);
    assert.deepEqual(s.sources, [`jaffe6-${section}`, ...(adult ? ["label-bloxiverz"] : [])], s.id);
    const { scope } = sources[`jaffe6-${section}`];
    assert.ok(scope.includes(`neostigmine ${neo} mg/kg`) && scope.includes(`${partner} mg/kg`), `${s.id}: ${scope}`);
  }
  // No neostigmine dose is written in a shape the list above misses.
  for (const s of caseSetups) assert.equal(JSON.stringify(s).match(/neostigmine 0/g)?.length ?? 0, s.id in JAFFE_PAIRS ? 1 : 0, s.id);
  const listed = curatedChecklists.flatMap((c) => c.phases.flatMap((p) => p.items)).filter((i) => /neostigmine 0/.test(i.text));
  assert.deepEqual(listed.map((i) => i.text.match(/neostigmine.*?mg\/kg.*?mg\/kg/)![0]), ["neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg"]);
  assert.match(JSON.stringify(listed[0].sources), /12\.5/);
});

test("S-717: no tool's label, choice, scope or result says v1", () => {
  for (const tool of toolDefinitions)
    for (const words of [tool.scope, ...tool.fields.map((f) => f.label), ...(tool.choices ?? []).flatMap((c) => [c.label, ...c.values])])
      assert.doesNotMatch(words, /\bv1\b/i, `${tool.id}: ${words}`);
  const drip = toolDefinitions.find((d) => d.id === "drip")!;
  const start = Object.fromEntries([...drip.choices!.map((c) => [c.id, c.values[0]]), ...drip.fields.map((f) => [f.id, "1"])]);
  const result = calculateTool(drip, { ...start, weight: "70" }, true);
  assert.doesNotMatch(JSON.stringify(result), /\bv1\b/i);
});

test("S-722: glycopyrrolate alone in a sentence, or as glyco, goes on the plan form", () => {
  assert.deepEqual(fillFromPlanText("Premedicate with glycopyrrolate 0.2 mg.").chips, { induction: ["Glycopyrrolate"] });
  assert.deepEqual(fillFromPlanText("Glyco 0.2 mg first.").chips, { induction: ["Glycopyrrolate"] });
  assert.deepEqual(fillFromPlanText("Reverse with neostigmine and glyco.").chips, { emergence: ["Neostigmine", "Glycopyrrolate"] });
  assert.deepEqual(fillFromPlanText("No glyco.").chips, {});
});

test("S-722: glycopyrrolate in a sentence of its own beside neostigmine's is the reversal's, not induction's", () => {
  for (const plan of [
    "Reverse with neostigmine 3 mg. Glycopyrrolate 0.6 mg.",
    "Reversal: neostigmine 3 mg; glyco 0.6 mg.",
    "Neostigmine 3 mg. Glyco 0.6 mg.",
    "Reverse at end; neostigmine 0.05 mg/kg; glycopyrrolate 0.01 mg/kg",
    "Emergence\nNeostigmine 3 mg\nGlycopyrrolate 0.6 mg",
    "Glyco 0.6 mg. Neostigmine 3 mg.",
    "Emergence\nGlycopyrrolate 0.6 mg\nNeostigmine 3 mg",
  ]) {
    const { emergence = [], ...rest } = fillFromPlanText(plan).chips;
    assert.deepEqual([[...emergence].sort(), rest], [["Glycopyrrolate", "Neostigmine"], {}], plan);
  }
  for (const plan of [
    "Glyco 0.2 mg. Reverse with neostigmine 3 mg.",
    "Glyco 0.2 mg. Prop, roc, sevo. Reverse with neostigmine.",
    "Premedicate with glyco 0.2 mg. Neostigmine 3 mg at the end.",
    "Reverse with neostigmine. Premed: glyco 0.2 mg.",
    "Glyco 0.2 mg. No neostigmine, sugammadex.",
  ]) {
    const { induction, emergence } = fillFromPlanText(plan).chips;
    assert.ok(induction?.includes("Glycopyrrolate") && !emergence?.includes("Glycopyrrolate"), plan);
  }
});

test("S-719: a drug's name typed in the Tools search leads to its page", () => {
  for (const e of catalog.filter((x) => x.kind === "drug")) {
    const rows = drugPagesFor(e.title, toolSearch(e.title).length > 0);
    assert.equal(rows[0]?.id, e.id, e.title);
  }
  assert.equal(toolSearch("Robinul").length, 0);
  assert.deepEqual(drugPagesFor("Robinul", false).map((e) => e.title), ["Glycopyrrolate"]);
  // A word that finds a tool and names no drug brings no drug page.
  for (const word of ["drip", "MAC", "opioid", "antiemetic", "emergency"]) assert.deepEqual(drugPagesFor(word, true), [], word);
});

test("S-719: the Tools screen draws the drug's row, beside a tool or alone, and still says when nothing matches", () => {
  const page = screen("app/(tabs)/or/tools.tsx", data, atWidth(375));
  const typed = (query: string) => {
    page.draw("default", {}).find((n) => n.type === "SearchField")!.props.onChange(query);
    return page.draw("default", {});
  };
  const panels = (query: string) => typed(query).filter((n) => n.type === "Panel").map((n) => n.props.title);
  assert.deepEqual(panels("glycopyrrolate"), ["1 drug page"]);
  assert.match(textIn(typed("glycopyrrolate").filter((n) => n.type === "Txt")), /^Glycopyrrolate/);
  assert.deepEqual(panels("norepinephrine"), ["1 tool", "1 drug page"]);
  assert.deepEqual(panels("zzzz"), []);
  assert.ok(typed("zzzz").some((n) => n.props.title === "No matching tools"));
});

/** The v1 crisis page's step lines as an iPhone draws them. */
function crisisLines(id: string, scale: number, width = 375) {
  return atSize(scale, () => {
    const tree = screen("app/appstore/crisis/[protocolId].tsx", data, {
      ...atWidth(width),
      "expo-router": kit({ useLocalSearchParams: () => ({ protocolId: id }) }),
      "features/V1CrisisEvent": kit({ useV1CrisisTicks: () => ({ failure: {}, forgetFailures() {}, ticked: [], row: {}, toggle() {}, resume() {} }) }),
    }).draw("default", {});
    return tree.filter((n) => n.type === "Text").map((n) => textIn(n));
  });
}
const asWritten = (drawn: string) => drawn.replace(/[\u200B\u2060]/g, "").replace(/\u00A0/g, " ");

test("S-718: no crisis step parts a number from its unit at the default text, and its words are as written", () => {
  const parts = /\d (?:mg|mcg|g|mL|L|min|minutes|hours|puffs|units|compressions|cmH2O)\b/;
  for (const p of crisisProtocols) {
    const lines = crisisLines(p.id, 1);
    for (const step of p.steps) {
      const drawn = lines.find((l) => asWritten(l) === step.action);
      assert.ok(drawn, `${p.id}: ${step.action}`);
      assert.doesNotMatch(drawn, parts, p.id);
    }
    // At the largest text too, the words are as written.
    const large = crisisLines(p.id, AX5).map(asWritten);
    for (const step of p.steps) assert.ok(large.includes(step.action), `${p.id}: ${step.action}`);
  }
});

test("S-718: the 2.0 crisis pages hold a number to its unit too, where both fit the line", () => {
  const drawn = (text: string, width: number, scale = 1) =>
    atSize(scale, () => textIn(screen("features/CaseChecklist.tsx", data, atWidth(width)).draw("Highlighted", { text, tone: "slate", size: 17, numeral: true })[0]));
  for (const c of crises)
    for (const a of c.actions) {
      const line = drawn(a.detail, 375);
      assert.equal(asWritten(line), a.detail);
      assert.doesNotMatch(line, /\d (?:mg|mcg|g|mL|L|min|minutes|hours|units|compressions)\b/, `${c.id}: ${line}`);
      assert.equal(asWritten(drawn(a.detail, 320, AX5)), a.detail);
    }
});

test("S-718: a number and unit too long for one line part between them, so the unit is never cut inside itself", () => {
  const cpr = (width: number, scale: number) => crisisLines("cardiac-arrest-or", scale, width).find((l) => asWritten(l).startsWith("CPR:"))!;
  assert.match(cpr(375, 1), /120\u00A0compressions/);
  assert.match(cpr(320, 1), /120 compressions/);
  assert.match(cpr(320, 1.353), /120 compressions/);
  assert.match(cpr(375, 1.353), /120 compressions/);
  assert.match(cpr(393, 1.353), /120 compressions/);
  // Where the unit alone is too long, it opens after its slash: "min" was cut on the narrowest iPhone at this size.
  assert.match(cpr(320, 1.235), /120 compressions\/\u200Bmin/);
  assert.doesNotMatch(cpr(320, 1), /\u200B/);
  // Short ones are held at every standard size.
  assert.equal(keepPlain("4–6 puffs", { line: 180, numberSize: 17, unitSize: 16, scale: 1.353 }), "4\u2060–\u20606\u00A0puffs");
  assert.equal(keepPlain("from 6 y–12 y"), "from 6\u00A0y–12\u00A0y");
});

test("S-720: where a chip may break before its unit or route, the space takes no room at the line's end", () => {
  const drawn = openSpaces("mg\u00A0\u200BIV");
  assert.equal(drawn, "mg IV");
  assert.deepEqual(pieces(drawn), ["mg", "IV"]);
  assert.equal(openSpaces("mg\u00A0IV"), "mg\u00A0IV", "held where nothing opened it");
  assert.equal(openSpaces("\u00A0\u200Bmcg/kg"), "\u00A0\u200Bmcg/kg", "a number still takes its unit along");
});

test("S-372, S-712: a number wider than its line sets the text size it fits at; a shorter one changes nothing", () => {
  const room = (line: number, scale = AX5): DoseRoom => ({ line, numberSize: 17, unitSize: 17, scale });
  const cap = numberCap("Heparin 1,000,000 units", room(180))!;
  assert.ok(cap > 1 && cap < AX5, String(cap));
  assert.equal(numberCap("Heparin 1,000,000 units", { ...room(180), scale: cap }), undefined, "it fits at that size");
  assert.ok(numberCap("epinephrine 1:200,000", room(180)));
  assert.equal(numberCap("Heparin 5,000 units", room(180)), undefined);
  assert.equal(numberCap("Heparin 1,000,000 units", room(180, 1.353)), undefined, "the standard sizes are never capped");
  assert.equal(numberCap("No number", room(180)), undefined);
});

type Tree = ReturnType<ReturnType<typeof screen>["draw"]>;
/** The Text that draws these words. */
const line = (tree: Tree, words: string) => tree.find((n) => n.type === "Text" && textIn(n) === words)!;
const atSize = <T,>(scale: number, draw: () => T): T => {
  textSize.scale = scale;
  try {
    return draw();
  } finally {
    textSize.scale = 1;
  }
};

const HELD = [["1", "mcg/kg"], ["1–2", "mg/h"], ["1.5", "mL/kg"]];
const OPENED = [["0.2–1", "mg"], ["2.5–5", "mg"]];
test("S-720: at the largest text a drug page's chip opens only when its number and unit are too long for the page's own line", () => {
  const chip = (value: string, unit: string, route: string) =>
    atSize(AX5, () => textIn(screen("components/flow/NumberChip.tsx", data, atWidth(375)).draw("NumberChip", { value, unit, route })[0]));
  // Held to its number: the line has room for both. Before, each could end a line at its number.
  // C1.3 (S-830), table procedure: this list also held ["0.2–1", "mg"] and ["2.5–5", "mg"], and the line after it read
  // assert.match(chip("0.2–1", "mg", "IV"), /mg IV$/). With the digit width measured on a phone (0.643 em at 600, not
  // the assumed 0.62) each of those two is estimated wider than an iPhone SE's line at the largest text, so it opens
  // before its unit, as every dose too long for its line does; the three that fit are still held.
  for (const [value, unit] of HELD)
    assert.ok(chip(value, unit, "IV").replace(/\u2060/g, "").startsWith(`${value}\u00A0${unit}`), `${value} ${unit}`);
  for (const [value, unit] of OPENED)
    assert.ok(chip(value, unit, "IV").replace(/\u2060/g, "").startsWith(`${value}\u00A0\u200B${unit}`), `${value} ${unit}`);
  assert.match(chip("1", "mcg/kg", "IV"), /mcg\/kg IV$/);
  assert.match(chip("0.6–1.2", "mg/kg", "IV"), /\u00A0\u200Bmg/, "too long for one line: it opens before its unit");
});

test("S-716: at the largest text a drug page's section title stops at the size its longest word fits, its glyph above it", () => {
  const drug = drugReferences.find((d) => d.name === "Glycopyrrolate")!;
  const page = (scale: number) => atSize(scale, () => screen("features/DrugDetail.tsx", data, { ...atWidth(375), "features/drugPage": drugPages }).draw("default", { drug }));
  const cap = (tree: Tree, title: string) => line(tree, title).props.maxFontSizeMultiplier;
  const large = page(AX5);
  assert.ok(cap(large, "Contraindications") > 1 && cap(large, "Contraindications") < AX5, String(cap(large, "Contraindications")));
  assert.ok(cap(large, "Mechanism") > cap(large, "Contraindications"), "a shorter word grows further");
  const row = (tree: Tree, title: string) =>
    tree.filter((n) => n.type === "View" && textIn(n) === title && n.props.style?.flexDirection).at(-1)!.props.style.flexDirection;
  assert.equal(row(large, "Mechanism"), "column");
  const usual = page(1);
  assert.equal(cap(usual, "Contraindications"), undefined);
  assert.equal(row(usual, "Mechanism"), "row");
});

test("S-713: the airway page's plan card title stops at the size its longest word fits, at 320 and 375", () => {
  const cap = (width: number) =>
    atSize(AX5, () => line(screen("app/appstore/airway.tsx", data, atWidth(width)).draw("default"), "Standard Preparation")).props.maxFontSizeMultiplier;
  assert.ok(cap(320) > 1 && cap(320) < cap(375) && cap(375) < AX5, `${cap(320)} ${cap(375)}`);
});
