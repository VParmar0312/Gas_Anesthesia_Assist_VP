/** S-004 (spec 05 §5): the ranked tool row on the case page (content/caseTools.ts). Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { caseRiskScores } from "../content/caseRisk";
import { caseTools, rankedCaseTools, TOOL_ROW_MAX } from "../content/caseTools";
import { startFromText, type GasCase } from "../content/caseWorkspace";
import { catalog } from "../content/catalog";
import { toolDefinitions } from "../content/tools";

const now = new Date("2026-12-11T12:00:00Z");
const mk = (board: string, plan = ""): GasCase => {
  const c = startFromText(
    board,
    "2026-12-12",
    { yearInProgram: 1, site: "Main OR" },
    [],
    "case-1",
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
  c.planText = plan;
  return c;
};
const full =
  "67 yo F for lap chole, 98 kg, 160 cm. PMH: HTN, CAD s/p PCI, insulin-dependent DM, Cr 1.4. Snores. Nonsmoker. Hx PONV.";
const ids = (c: GasCase) => caseTools(c).row.map((t) => t.id);

test("S-004: the row holds at most four tools, the setup's own first, and counts the rest", () => {
  const c = mk("0730 Lap chole GA", full);
  const { row, more } = caseTools(c);
  assert.equal(TOOL_ROW_MAX, 4);
  assert.equal(row.length, 4);
  assert.equal(more, rankedCaseTools(c).length - 4);
  assert.ok(more >= 1);
  // Rank 1: the tools the matched setup lists in the catalog, in its order.
  const listed = (
    catalog.find((e) => e.id === "setup-lap-chole")!.related ?? []
  ).filter((r) => catalog.find((e) => e.id === r)?.kind === "tool");
  assert.deepEqual(
    row.slice(0, listed.length).map((t) => t.id),
    listed,
  );
  assert.ok(row.slice(0, listed.length).every((t) => t.reason === "setup"));
  assert.equal(
    new Set(rankedCaseTools(c).map((t) => t.id)).size,
    rankedCaseTools(c).length,
  );
});

test("S-004: a risk score is ranked only when the case states a factor it counts; the page's score section keeps the rest", () => {
  // A 31-year-old woman: STOP-Bang is answered only with No (age, sex); Apfel counts female sex.
  const c = mk("0730 Cesarean section spinal", "31 yo F, 80 kg.");
  assert.ok(caseRiskScores(c).some((s) => s.toolId === "stop-bang"));
  assert.ok(!rankedCaseTools(c).some((t) => t.id === "stop-bang"));
  assert.ok(rankedCaseTools(c).some((t) => t.id === "apfel"));
  // No plan text: no score beyond what the setup lists.
  assert.ok(
    rankedCaseTools(mk("0730 Lap chole GA")).every((t) => t.reason === "setup"),
  );
});

test("S-004: sizes and the local anesthetic maximum follow the case; a chip names a filled value or the missing one, never a result", () => {
  const child = caseTools(
    mk("0730 Tonsillectomy GA", "4 yo M, 17 kg, snores."),
  ).row;
  assert.deepEqual(
    child.map((t) => [t.id, t.reason, t.detail, t.pathname]),
    [["pediatric-setup", "sizing", "17 kg", "/(tabs)/today/pediatric-setup"]],
  );
  const knee = caseTools(
    mk("0730 Total knee arthroplasty spinal", "72 yo M, 85 kg. HTN."),
  ).row;
  const la = knee.find((t) => t.id === "local-max")!;
  assert.equal(la.reason, "block");
  assert.equal(la.detail, "85 kg");
  assert.equal(la.params.weight, "85");
  // Spinal with no weight: the chip asks for it.
  const noWeight = rankedCaseTools(
    mk("0730 Total knee arthroplasty spinal"),
  ).find((t) => t.id === "local-max")!;
  assert.equal(noWeight.needs, "weight");
  assert.equal(noWeight.detail, undefined);
  // General anesthesia alone does not bring the local anesthetic maximum.
  assert.ok(!ids(mk("0730 Lap chole GA", full)).includes("local-max"));
  // A score chip says how many answers are left or that all came from the plan, not a score.
  for (const t of rankedCaseTools(mk("0730 Lap chole GA", full)))
    assert.doesNotMatch(`${t.detail ?? ""}${t.needs ?? ""}`, /score|risk|%/i);
  const apfel = rankedCaseTools(mk("0730 Lap chole GA", full)).find(
    (t) => t.id === "apfel",
  )!;
  assert.equal(apfel.needs, "1 answer");
});

test("S-004: every tool a setup lists has a title to open and a chip name of at most 16 characters", () => {
  const listed = new Set(
    catalog
      .filter((e) => e.id.startsWith("setup-"))
      .flatMap((e) => e.related ?? [])
      .filter((r) => catalog.find((e) => e.id === r)?.kind === "tool"),
  );
  assert.ok(listed.size >= 15);
  for (const id of listed) {
    assert.ok(
      toolDefinitions.some((t) => t.id === id) ||
        catalog.some((e) => e.id === id),
      id,
    );
  }
  for (const board of [
    "0730 Lap chole GA",
    "0730 Cesarean section spinal",
    "0730 Total knee arthroplasty spinal",
  ])
    for (const t of rankedCaseTools(mk(board, full)))
      assert.ok(t.name.length <= 16, `${t.id}: ${t.name}`);
});

test("S-004: against the hand-listed expectations the row does not fall below what run 133 measured (77% and 81%; the targets are 80% and 90%)", () => {
  const fx = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures/tool-expectations.json"),
      "utf8",
    ),
  ) as { cases: { board: string; plan: string; expect: string[] }[] };
  let expected = 0,
    expectedShown = 0,
    shown = 0,
    shownExpected = 0;
  for (const k of fx.cases) {
    const row = ids(mk(k.board, k.plan));
    assert.ok(row.length <= TOOL_ROW_MAX);
    expected += k.expect.length;
    expectedShown += k.expect.filter((e) => row.includes(e)).length;
    shown += row.length;
    shownExpected += row.filter((r) => k.expect.includes(r)).length;
  }
  assert.equal(fx.cases.length, 8);
  console.log("Tool development", {
    expectedShown,
    expected,
    shownExpected,
    shown,
  });
  // Run 133: 17 of 22 expected tools shown, 17 of 21 shown tools expected. One labeller, no held-out set (S-030).
  assert.ok(
    expectedShown / expected >= 17 / 22,
    `${expectedShown}/${expected}`,
  );
  assert.ok(shownExpected / shown >= 17 / 21, `${shownExpected}/${shown}`);
});

test("S-004: the case page draws the row under the header, with All tools after the chips", () => {
  const body = fs.readFileSync(
    path.join(__dirname, "../features/case/CasePage.tsx"),
    "utf8",
  );
  assert.ok(body.indexOf("<CaseTools tools={view.tools} />") >= 0);
  assert.ok(
    body.indexOf("<CaseTools tools={view.tools} />") <
      body.indexOf("<CasePrep"),
  );
  const row = fs.readFileSync(
    path.join(__dirname, "../features/CaseTools.tsx"),
    "utf8",
  );
  assert.match(row, /const \{ row, more \} = tools/);
  assert.match(
    fs.readFileSync(
      path.join(__dirname, "../features/case/caseView.ts"),
      "utf8",
    ),
    /tools: caseTools\(c\)/,
  );
  assert.match(row, /All tools/);
  assert.match(row, /label=\{t\.title\}/);
});

test("S-004: report the untouched synthetic tool holdout separately from development", () => {
  const read = (suffix: string) =>
    JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "fixtures/tool-expectations" + suffix + ".json"),
        "utf8",
      ),
    ).cases as { board: string; plan: string; expect: string[] }[];
  const cases = read("-heldout");
  const training = read("");
  assert.equal(cases.length, 8);
  let hits = 0,
    expected = 0,
    shown = 0;
  for (const c of cases) {
    assert.ok(!training.some((t) => t.board === c.board || t.plan === c.plan));
    const row = ids(mk(c.board, c.plan));
    assert.ok(row.length <= TOOL_ROW_MAX);
    assert.equal(new Set(row).size, row.length);
    expected += c.expect.length;
    hits += c.expect.filter((id) => row.includes(id)).length;
    shown += row.length;
  }
  console.log("Tool holdout", { hits, expected, shown });
});
