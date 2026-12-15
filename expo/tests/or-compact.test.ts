import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// S-056: on the OR tab without a case, crisis chips and Start a case come first, the room tools follow, and the full
// crisis list (a repeat of the chips) sits in one fold with its source notice unchanged (D-12).
const src = readFileSync(join(__dirname, "..", "app", "(tabs)", "or", "index.tsx"), "utf8");
const empty = src.slice(src.indexOf('title="In the OR"'));

test("OR without a case: chips, Start a case, tools, then the crisis list folded", () => {
  const order = ["<CrisisChips", 'title="Start a case', "{tools}", "<Accordion title={`All crisis protocols", "crisisEntries.map((entry)"];
  const at = order.map((s) => empty.indexOf(s));
  at.forEach((i, n) => assert.ok(i > 0, `missing ${order[n]}`));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test("the crisis source notice keeps its words inside the fold", () => {
  const fold = empty.slice(empty.indexOf("<Accordion"), empty.indexOf("</Accordion>"));
  assert.match(fold.replace(/\s+/g, " "), /These summaries are checked against their sources\. They do not replace the full algorithms, your training or the emergency team\./);
});

test("every crisis protocol stays one tap from the top as a chip", () => {
  assert.ok(empty.indexOf("<CrisisChips") < empty.indexOf("<Button"));
  assert.match(src, /crisisEntries\.map\(\(e\) => \(\s*<Button/);
});

// S-041: with a case, the OR tab opens on the crisis chips, then the case's tools and what is left; the stage choice and
// the before-logging questions follow the checklist there (still on the tab, nothing removed). The case page keeps them
// at the top. Run 134 at 375x667 on the seeded Lap chole case: 21 controls and 36 words above the fold before, 18 and 34
// after (budget 10 and 30, report-only, D-61).
const casePage = readFileSync(join(__dirname, "..", "features", "case", "CasePage.tsx"), "utf8");
const withCase = src.slice(src.indexOf("if (current)"), src.indexOf('title="In the OR"'));

test("S-041: the populated OR tab puts the crisis chips first and opens the case in its OR place", () => {
  assert.ok(withCase.indexOf("<CrisisChips") > 0);
  assert.ok(withCase.indexOf("<CrisisChips") < withCase.indexOf("<CasePage"));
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
