import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// S-056: on the OR tab without a case, the Crisis chip and Start a case come first, the room tools follow, and the full
// crisis list (the same list the chip opens) sits in one fold with its source notice unchanged (D-12).
// S-041 (D-74, owner run 139): one Crisis chip that opens the crisis list replaces the seven protocol chips.
const src = readFileSync(join(__dirname, "..", "app", "(tabs)", "or", "index.tsx"), "utf8");
const empty = src.slice(src.indexOf('title="In the OR"'));

test("OR without a case: Crisis chip, Start a case, tools, then the crisis list folded", () => {
  const order = ["<CrisisChip />", 'title="Start a case', "{tools}", "<Accordion title={`All crisis protocols", "crisisEntries.map((entry)"];
  const at = order.map((s) => empty.indexOf(s));
  at.forEach((i, n) => assert.ok(i > 0, `missing ${order[n]}`));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test("the crisis source notice keeps its words inside the fold", () => {
  const fold = empty.slice(empty.indexOf("<Accordion"), empty.indexOf("</Accordion>"));
  assert.match(fold.replace(/\s+/g, " "), /These summaries are checked against their sources\. They do not replace the full algorithms, your training or the emergency team\./);
});

test("S-041 (D-74): one Crisis chip is the first control on the tab; no chip per protocol", () => {
  assert.ok(empty.indexOf("<CrisisChip />") > 0);
  assert.ok(empty.indexOf("<CrisisChip />") < empty.indexOf("<Button"));
  assert.equal(src.split("<CrisisChip />").length - 1, 2, "one chip in each view (with and without a case)");
  assert.doesNotMatch(src, /crisisEntries\.map\(\(e\) => \(\s*<Button/);
  assert.doesNotMatch(src, /CrisisChips/);
});

// S-041: with a case, the OR tab opens on the Crisis chip, then the case's tools and what is left; the stage choice and
// the before-logging questions follow the checklist there (still on the tab, nothing removed). The case page keeps them
// at the top. Run 134 at 375x667 on the seeded Lap chole case: 21 controls and 36 words above the fold before, 18 and 34
// after (budget 10 and 30, report-only, D-61).
const casePage = readFileSync(join(__dirname, "..", "features", "case", "CasePage.tsx"), "utf8");
const withCase = src.slice(src.indexOf("if (current)"), src.indexOf('title="In the OR"'));

test("S-041: the populated OR tab puts the Crisis chip first and opens the case in its OR place", () => {
  assert.ok(withCase.indexOf("<CrisisChip />") > 0);
  assert.ok(withCase.indexOf("<CrisisChip />") < withCase.indexOf("<CasePage"));
  assert.match(withCase, /<CasePage\s+initialStage="room"\s+place="or"/);
});

test("S-041: in the OR place the stage choice and before-logging questions follow the checklist; elsewhere they lead", () => {
  const body = casePage.slice(casePage.indexOf("export function CasePage"));
  const sections = body.indexOf("<CaseSections");
  const top = body.indexOf('{place === "or" ? null : stageRow}');
  const asksTop = body.indexOf('{place === "or" ? null : <BoardAsks c={c} />}');
  const after = body.slice(sections, body.indexOf("</>", sections));
  assert.ok(top > 0 && top < sections, "stage row at the top of the case page");
  assert.ok(asksTop > 0 && asksTop < sections, "before-logging questions at the top of the case page");
  assert.match(after, /place === "or" \? \(\s*<>\s*<BoardAsks c=\{c\} \/>\s*\{stageRow\}/);
  // All three stage choices stay in the row, so In room, Prep and Log are still on the OR tab.
  const rowAt = body.indexOf("const stageRow");
  const row = body.slice(rowAt, body.indexOf("return (", rowAt));
  for (const t of ['title="Prep"', 'title="In room"', 'title="Log"']) assert.ok(row.includes(t), t);
});

test("review (run 139): the stage row's Log button is spoken starting with its visible word (WCAG 2.5.3)", () => {
  const src = readFileSync(join(__dirname, "..", "features", "case", "CasePage.tsx"), "utf8");
  const row = src.slice(src.indexOf("const stageRow"), src.indexOf("return (", src.indexOf("const stageRow")));
  const log = row.slice(row.indexOf('title="Log"'));
  const label = log.slice(log.indexOf("label={"), log.indexOf("selected="));
  const spoken = [...label.matchAll(/\? "([^"]+)"|: "([^"]+)"/g)].map((m) => m[1] ?? m[2]);
  assert.ok(spoken.length >= 3, spoken.join(" | "));
  for (const t of spoken) assert.ok(t.startsWith("Log"), t);
});
