/** M-10, M-11, M-13, M-14: colour coding, highlighted doses and the resident's own checklists. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SECTION_SETUP_TITLES } from "./helpers/setupTitles";
import { sectionStyle, SECTION_STYLES } from "../content/sectionStyle";
import { highlightParts } from "../utils/highlight";
import { checklistFor, curatedChecklists } from "../content/caseChecklists";
import { caseSetups } from "../content/caseSetups";
import {
  addItem,
  fromCaseChecklist,
  isMyChecklists,
  parseChecklistText,
  removeItem,
  resetTicks,
  toggleItem,
} from "../content/myChecklists";

const now = new Date("2026-12-07T12:00:00Z");

test("every setup section and checklist phase gets a colour, an icon and a tag", () => {
  const titles = new Set<string>(SECTION_SETUP_TITLES);
  for (const s of caseSetups)
    for (const p of checklistFor(s.id)!.phases) titles.add(p.phase);
  for (const t of titles) {
    const st = sectionStyle(t);
    assert.ok(st.tag && st.icon && st.tone, t);
  }
  assert.equal(sectionStyle("Room, monitors and drugs").kind, "room");
  assert.equal(sectionStyle("Induction and airway").kind, "anesthetic");
  assert.equal(sectionStyle("Neuraxial anesthesia").kind, "anesthetic");
  assert.equal(sectionStyle("Key concerns").kind, "watch");
  assert.equal(sectionStyle("Watch for").kind, "watch");
  assert.equal(sectionStyle("After the case").kind, "after");
  assert.equal(sectionStyle("Before you leave").kind, "after");
  assert.equal(sectionStyle("Before you go in").kind, "prepare");
  assert.equal(sectionStyle("Positioning").kind, "position");
  assert.equal(sectionStyle("Maintenance and emergence").kind, "intraop");
});

test("tags are distinct, so the meaning never rests on colour alone", () => {
  const tags = Object.values(SECTION_STYLES).map((s) => s.tag);
  assert.equal(new Set(tags).size, tags.length);
});

test("doses, rates and sizes are picked out; plain words and levels are not", () => {
  const strong = (t: string) =>
    highlightParts(t)
      .filter((p) => p.strong)
      .map((p) => p.text);
  assert.deepEqual(
    strong("bupivacaine 0.75% 11–12 mg with fentanyl 10–20 mcg"),
    ["0.75%", "11–12 mg", "10–20 mcg"],
  );
  assert.deepEqual(
    strong("oxytocin 0.3 units/min; phenylephrine 25–50 mcg/min"),
    ["0.3 units/min", "25–50 mcg/min"],
  );
  assert.deepEqual(
    strong("propofol 2–2.8 mg/kg; 16–18 gauge; 30 units in 500 mL"),
    ["2–2.8 mg/kg", "16–18 gauge", "30 units", "500 mL"],
  );
  assert.deepEqual(strong("a bilateral T4 level; ASA 3; C5 root"), []);
  const t = "hyperbaric bupivacaine 0.75% 11–12 mg";
  assert.equal(
    highlightParts(t)
      .map((p) => p.text)
      .join(""),
    t,
    "nothing lost or duplicated",
  );
});

test("copying a setup checklist keeps every item, unticked, and remembers where it came from", () => {
  const c = curatedChecklists[0];
  const l = fromCaseChecklist(c, "Cesarean section", "my-1", now);
  assert.equal(l.from, "setup-cesarean");
  assert.equal(
    l.phases.reduce((n, p) => n + p.items.length, 0),
    c.phases.reduce((n, p) => n + p.items.length, 0),
  );
  assert.ok(l.phases.every((p) => p.items.every((i) => !i.done)));
});

test("import: headings start sections; bullets, numbers and boxes are stripped", () => {
  const { list } = parseChecklistText(
    "Room:\n- Suction on\n2. Video laryngoscope\n[ ] Warmer\n\n## Drugs\n☐ Phenylephrine 100 mcg/mL\n",
    "Lap chole",
    "my-2",
    now,
  );
  assert.deepEqual(
    list.phases.map((p) => [p.phase, p.items.map((i) => i.text)]),
    [
      ["Room", ["Suction on", "Video laryngoscope", "Warmer"]],
      ["Drugs", ["Phenylephrine 100 mcg/mL"]],
    ],
  );
  assert.equal(
    parseChecklistText("Just one line", "", "my-3", now).list.phases[0].phase,
    "Checklist",
  );
});

test("import and added items are de-identified before they are kept (D-07)", () => {
  const { list, removed } = parseChecklistText(
    "Pt Maria Novak MRN 4482913\nCall 555-201-3344 before induction\nCheck DOB 03/14/1961",
    "For Mr. Fenn",
    "my-4",
    now,
  );
  const all = JSON.stringify(list);
  for (const leak of [
    "Maria",
    "Novak",
    "4482913",
    "555-201-3344",
    "03/14/1961",
    "Fenn",
  ])
    assert.ok(!all.includes(leak), leak);
  assert.ok(removed.length >= 5);
  const r = addItem(list, 0, "Ask Ms. Quill about her MRN 7731044", now);
  assert.ok(!JSON.stringify(r.list).includes("7731044"));
  assert.ok(!JSON.stringify(r.list).includes("Quill"));
});

test("tick, reset, add and remove keep the list valid", () => {
  const { list } = parseChecklistText(
    "Room:\nSuction\nWarmer",
    "T",
    "my-5",
    now,
  );
  let l = toggleItem(list, 0, 1, now);
  assert.equal(l.phases[0].items[1].done, true);
  l = resetTicks(l, now);
  assert.ok(l.phases[0].items.every((i) => !i.done));
  l = addItem(l, 0, "Bair Hugger", now).list;
  assert.equal(l.phases[0].items.length, 3);
  l = removeItem(l, 0, 0, now);
  assert.deepEqual(
    l.phases[0].items.map((i) => i.text),
    ["Warmer", "Bair Hugger"],
  );
  assert.ok(isMyChecklists([l]));
  assert.ok(
    !isMyChecklists([
      { ...l, phases: [{ phase: "x", items: [{ text: 1, done: false }] }] },
    ]),
  );
});

test("setup pages: Quick shows the checklist and tools; In-depth adds sources, differences and every section", () => {
  const page = readFileSync(
    join(__dirname, "..", "app", "library", "[id].tsx"),
    "utf8",
  );
  assert.match(page, /options=\{\["Quick", "In-depth"\]\}/);
  assert.match(page, /Calculators and tools for this case/);
  const view = readFileSync(
    join(__dirname, "..", "features", "CaseChecklist.tsx"),
    "utf8",
  );
  assert.match(view, /deep && list\.curated/);
  assert.match(view, /Where the sources differ/);
  // S-046a: packet 029 §1 names the Library setup page copy "Make it mine" (was "Copy to my checklists").
  assert.match(view, /title="Make it mine"/);
  // S-062: the favourite moved from a filled button to the header star; setup pages still save favourites.
  assert.doesNotMatch(view, /Favorite checklist/);
  assert.match(page, /<FavoriteIcon id=\{entry\.id\} \/>/);
  assert.match(page, /const entry = catalog\.find\(\(e\) => e\.id === id\);/);
});
