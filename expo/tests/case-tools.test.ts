/** S-004 (spec 05 §5): the ranked tool row on the case page (content/caseTools.ts). Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileText, whereIs } from "./helpers/source";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { caseRiskScores } from "../content/caseRisk";
import {
  caseTools,
  procedureFallbackTools,
  rankedCaseTools,
  TOOL_ROW_MAX,
} from "../content/caseTools";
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
  // S-030a: lap chole no longer lists block-by-surgery, so this case ranks exactly four; a case that ranks more
  // counts the rest.
  const over = mk("0730 Lap appendectomy GA", full);
  assert.equal(caseTools(over).row.length, 4);
  assert.equal(caseTools(over).more, rankedCaseTools(over).length - 4);
  assert.ok(caseTools(over).more >= 1);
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
  // S-030: 20 of 22 and 20 of 24 after the setup-family fallback, the plan-text block and the hepatic resection
  // transfusion listing (tuned on these 8). Precision still misses 90%.
  assert.ok(
    expectedShown / expected >= 20 / 22,
    `${expectedShown}/${expected}`,
  );
  assert.ok(shownExpected / shown >= 20 / 24, `${shownExpected}/${shown}`);
});

test("S-004: the case page draws the row under the header, with All tools after the chips", () => {
  const body = fileText(whereIs("<CaseTools tools={view.tools} caseId={c.id} />", "case")[0]);
  assert.ok(body.indexOf("<CaseTools tools={view.tools} caseId={c.id} />") >= 0);
  assert.ok(
    body.indexOf("<CaseTools tools={view.tools} caseId={c.id} />") <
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

test("S-030: the twelve fresh held-out cases (labelled before the S-030 change) and the twenty together are reported and do not fall below what S-030 measured", () => {
  const read = (suffix: string) =>
    JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "fixtures/tool-expectations" + suffix + ".json"),
        "utf8",
      ),
    ).cases as { board: string; plan: string; expect: string[] }[];
  const fresh = read("-heldout-2");
  const older = read("-heldout");
  const training = read("");
  assert.equal(fresh.length, 12);
  const score = (cases: typeof fresh) => {
    let hits = 0,
      expected = 0,
      shown = 0;
    for (const c of cases) {
      const row = ids(mk(c.board, c.plan));
      assert.ok(row.length <= TOOL_ROW_MAX);
      assert.equal(new Set(row).size, row.length);
      expected += c.expect.length;
      hits += c.expect.filter((id) => row.includes(id)).length;
      shown += row.length;
    }
    return { hits, expected, shown };
  };
  for (const c of fresh)
    assert.ok(
      ![...training, ...older].some(
        (t) => t.board === c.board || t.plan === c.plan,
      ),
      c.board,
    );
  const f = score(fresh);
  const all = score([...older, ...fresh]);
  console.log("Tool holdout, fresh 12", f, "all 20", all);
  // Scored once after the S-030 change: 32 of 35 expected shown, 32 of 39 shown expected (before, 28/35 and 28/35).
  // Run 140 (STOP-Bang joins the row only on a sleep-apnea finding, ROW_FACTORS): 31/35 and 31/34. The one lost hit
  // is "0900 Bronchoscopy GA, 70 yo M, COPD, smoker", labelled STOP-Bang on age and sex alone, the trigger the rule
  // removes; precision on this set 82% -> 91%. All 20: 47/51 and 47/60 -> 47/51 and 47/53.
  assert.ok(f.hits / f.expected >= 31 / 35, `${f.hits}/${f.expected}`);
  assert.ok(f.hits / f.shown >= 31 / 34, `${f.hits}/${f.shown}`);
  assert.ok(all.hits / all.expected >= 47 / 51);
  assert.ok(all.hits / all.shown >= 47 / 53);
});

test("S-030: a board line that matched no setup takes the tools most setups of that name list, and only then", () => {
  const crani = mk("0730 Craniotomy GA");
  assert.deepEqual(crani.setupIds, []);
  assert.deepEqual(procedureFallbackTools(crani), ["cerebral-perfusion"]);
  const chip = rankedCaseTools(crani).find(
    (t) => t.id === "cerebral-perfusion",
  );
  assert.equal(chip?.reason, "procedure");
  // Every tool the fallback brings is listed by more than half of the setups whose titles name the procedure.
  const family = catalog.filter(
    (e) => e.id.startsWith("setup-") && /\bcraniotomy\b/i.test(e.title),
  );
  const listing = family.filter((e) =>
    (e.related ?? []).includes("cerebral-perfusion"),
  ).length;
  assert.ok(listing * 2 > family.length, `${listing}/${family.length}`);
  // A matched setup keeps its own list; a phrase no setup title carries brings nothing.
  assert.deepEqual(procedureFallbackTools(mk("0730 Lap chole GA")), []);
  assert.deepEqual(procedureFallbackTools(mk("0730 Zzzzzz procedure GA")), []);
});

test("S-030: a block or neuraxial technique named only in the plan brings the local anesthetic maximum; a negated one or a neuromuscular block does not", () => {
  const has = (board: string, plan: string) =>
    rankedCaseTools(mk(board, plan)).some((t) => t.id === "local-max");
  assert.ok(
    has(
      "0730 Shoulder arthroscopy GA",
      "45 yo M, 100 kg. Interscalene block preop.",
    ),
  );
  assert.ok(
    has(
      "0730 Colectomy GA",
      "60 yo M, 80 kg. Thoracic epidural for analgesia.",
    ),
  );
  assert.ok(!has("0730 Shoulder arthroscopy GA", "45 yo M, 100 kg. No block."));
  assert.ok(
    !has(
      "0730 Lap chole GA",
      "50 yo M, 80 kg. Rocuronium for neuromuscular block.",
    ),
  );
  assert.ok(!has("0730 Lap chole GA", ""));
  // The plan form's notes count as plan text.
  const c = mk("0730 Shoulder arthroscopy GA");
  c.planForm = {
    chips: {},
    notes: { pain: "Interscalene block in holding." },
    updatedAt: now.toISOString(),
  };
  assert.ok(rankedCaseTools(c).some((t) => t.id === "local-max"));
});

test("S-030: the open hepatic resection setup lists the transfusion tool (Jaffe 6e section 7.5: red cells ahead)", () => {
  const listed = (
    catalog.find((e) => e.id === "setup-hepatic-resection")!.related ?? []
  ).filter((r) => catalog.find((e) => e.id === r)?.kind === "tool");
  assert.deepEqual(listed, ["transfusion"]);
  assert.ok(
    catalog
      .find((e) => e.id === "setup-hepatic-resection")!
      .sources.includes("jaffe6-7.5"),
  );
  assert.equal(
    ids(mk("0730 Liver resection GA", "60 yo F, 70 kg. Hgb 9.1."))[0],
    "transfusion",
  );
});

test("S-030 (run 140): the third held-out set (24 cases, labelled before the change, acd9d96) meets both targets", () => {
  const read = (suffix: string) =>
    JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "fixtures/tool-expectations" + suffix + ".json"),
        "utf8",
      ),
    ).cases as { board: string; plan: string; expect: string[] }[];
  const third = read("-heldout-3");
  const earlier = [...read(""), ...read("-heldout"), ...read("-heldout-2")];
  assert.equal(third.length, 24);
  let hits = 0,
    expected = 0,
    shown = 0;
  for (const c of third) {
    assert.ok(
      !earlier.some((t) => t.board === c.board || t.plan === c.plan),
      c.board,
    );
    const row = ids(mk(c.board, c.plan));
    assert.ok(row.length <= TOOL_ROW_MAX);
    expected += c.expect.length;
    hits += c.expect.filter((id) => row.includes(id)).length;
    shown += row.length;
  }
  console.log("Tool holdout, third 24", { hits, expected, shown });
  // Before the run 140 rule: 54 of 64 expected shown (84%), 54 of 70 shown expected (77%). After: 56/64 (88%) and
  // 56/62 (90.3%). Targets 80% and 90%.
  // S-030a (setup lists reviewed against their Jaffe 6e sections): 56/64 (88%) and 56/60 (93.3%). The cesarean
  // setup is left as it was (GAS2-S030-1), so the floors stand.
  assert.ok(
    hits / expected >= 0.8 && hits / expected >= 56 / 64,
    `${hits}/${expected}`,
  );
  assert.ok(hits / shown >= 0.9 && hits / shown >= 56 / 62, `${hits}/${shown}`);
});

test("S-030 (run 140): STOP-Bang joins the row on a sleep-apnea finding, not on age or sex alone; the score stays on the page", () => {
  const plain = mk(
    "0730 Laparoscopic inguinal hernia repair GA",
    "72 yo M, 80 kg.",
  );
  assert.ok(!ids(plain).includes("stop-bang"));
  // The full score is still offered in the case's risk section with the age and sex items filled.
  assert.ok(caseRiskScores(plain).some((r) => r.toolId === "stop-bang"));
  for (const cue of ["Snores.", "HTN.", "160 cm, 100 kg."])
    assert.ok(
      ids(
        mk(
          "0730 Laparoscopic inguinal hernia repair GA",
          `72 yo M, 80 kg. ${cue}`.replace(
            "80 kg. 160 cm, 100 kg.",
            "160 cm, 100 kg.",
          ),
        ),
      ).includes("stop-bang"),
      cue,
    );
});

const related = (id: string) =>
  (catalog.find((e) => e.id === id)!.related ?? []).filter(
    (r) => catalog.find((e) => e.id === r)?.kind === "tool",
  );

test("S-030a: setup tool lists follow their Jaffe 6e sections", () => {
  // Jaffe 6e 7.7: lap chole and lap inguinal hernia name local wound infiltration and no nerve block.
  assert.ok(!related("setup-lap-chole").includes("block-by-surgery"));
  assert.ok(!related("setup-lap-inguinal-hernia").includes("block-by-surgery"));
  // Jaffe 6e 7.7: lap appendectomy and lap bowel resection say to consider nerve blocks, TAP or epidural: kept.
  for (const id of ["setup-lap-appendectomy", "setup-lap-bowel-resection"])
    assert.ok(related(id).includes("block-by-surgery"), id);
  // Jaffe 6e 7.11: the only infusion for thyroidectomy is esmolol for thyroid storm, which the drip builder lacks.
  assert.ok(!related("setup-thyroidectomy").includes("drip"));
  // Cesarean (Jaffe 6e 8.3: test dose, extension, spinal; no labor pump) is left as it was: swapping labor-epidural
  // for neuraxial-dose would lower a held-out recall floor whose label follows labor-epidural. Owner question GAS2-S030-1.
  // Jaffe 6e 7.7: bariatric tidal volume is set by ideal body weight, which the lung-protective tool computes: kept.
  assert.ok(related("setup-lap-bariatric").includes("lung-protective"));
});

test("S-030a: a child's case does not show the adult risk scores a setup lists", () => {
  assert.ok(related("setup-lap-appendectomy").includes("apfel"));
  const child = rankedCaseTools(
    mk("0730 Lap appendectomy GA", "9 yo M, 30 kg."),
  );
  for (const id of ["apfel", "stop-bang", "rcri"])
    assert.ok(!child.some((t) => t.id === id), id);
  assert.ok(child.some((t) => t.id === "pediatric-setup"));
  assert.ok(
    rankedCaseTools(mk("0730 Lap appendectomy GA", "30 yo M, 70 kg.")).some(
      (t) => t.id === "apfel",
    ),
  );
});

test("S-030b: morbid obesity in the plan answers the STOP-Bang BMI item; known OSA alone does not bring the screen", () => {
  const bmi = (plan: string) =>
    caseRiskScores(mk("0730 Laparoscopic hernia repair GA", plan)).find(
      (s) => s.toolId === "stop-bang",
    )?.answers.bmi?.value;
  // Barash 9e ch 45, Table 45-1: morbid obesity (class III) is a BMI of 40 or more.
  assert.equal(bmi("55 yo F. Morbidly obese."), "Yes");
  assert.equal(bmi("55 yo F. Morbid obesity, on metformin."), "Yes");
  assert.equal(bmi("55 yo F. Super obese."), "Yes");
  assert.ok(
    ids(
      mk("0730 Laparoscopic hernia repair GA", "55 yo F. Morbidly obese."),
    ).includes("stop-bang"),
  );
  // Under 40 is not under 35: a negated or doubted mention answers nothing. A stated BMI or weight and height win.
  assert.equal(bmi("55 yo F. Not morbidly obese."), undefined);
  assert.equal(bmi("55 yo F. Possible morbid obesity."), undefined);
  assert.equal(bmi("55 yo F. Morbidly obese, BMI 33."), "No");
  // Review F4 (run 141): a past history does not describe today's BMI.
  assert.equal(bmi("55 yo F. h/o morbid obesity, s/p sleeve gastrectomy."), undefined);
  assert.equal(bmi("55 yo F. History of morbid obesity."), undefined);
  assert.equal(bmi("55 yo F. Previously morbidly obese."), undefined);
  // STOP-Bang screens for undiagnosed OSA (Chung 2008: patients without diagnosed OSA; Chung 2012: unrecognized
  // OSA). Known OSA alone leaves it out of the row; the score stays in the risk section when age or sex fill it.
  assert.ok(
    !ids(
      mk("0730 Laparoscopic hernia repair GA", "55 yo F. OSA on CPAP."),
    ).includes("stop-bang"),
  );
});

// S-004 (spec 05 §5): "A chip shows its result when all required inputs are known", from the tool's own tested
// calculate (D-14). Synthetic plans only.
test("S-004: a chip shows the tool's result only when the case supplies every input", async () => {
  const { chipResult, rankedCaseTools } = await import("../content/caseTools");
  const tool = (board: string, plan: string, id: string) =>
    rankedCaseTools(mk(board, plan)).find((t) => t.id === id);

  // Weight, height and sex stated: body size shows its first result, the BMI, rounded for the chip.
  const full = tool("0730 TKA spinal", "68 yo M, 98 kg, 175 cm, ASA 3", "body")!;
  assert.equal(full.detail, "BMI 32 kg/m²");
  assert.equal(full.result, true);
  assert.equal(full.params.sex, "male", "the stated sex is passed in (spec 05 §5: sex if stated)");

  // No sex stated: the body-size tool still needs its sex coefficient, so the chip shows the weight, not a result.
  const noSex = tool("0730 TKA spinal", "68 yo, 98 kg, 175 cm, ASA 3", "body")!;
  assert.equal(noSex.result, undefined);
  assert.equal(noSex.detail, "98 kg");

  // A risk score the case cannot finish shows what it lacks, never a partial score.
  const stop = tool("0730 TKA spinal", "68 yo M, 98 kg, 175 cm, snores, HTN", "stop-bang")!;
  assert.match(stop.needs ?? "", /answers?$/);
  assert.equal(stop.result, undefined);

  // The rules of the helper itself: a tool that asks for a confirmation, or misses a choice, gives no result.
  const body = toolDefinitions.find((t) => t.id === "body")!;
  assert.equal(chipResult(body, { weight: "98", height: "175", sex: "male" }), "BMI 32 kg/m²");
  assert.equal(chipResult(body, { weight: "98", height: "175" }), undefined);
  assert.equal(chipResult({ ...body, confirm: "Confirm the weight" }, { weight: "98", height: "175", sex: "male" }), undefined);
});

test("S-004: a chip opens its tool with the extras the case states (body size gets the sex)", async () => {
  const { rankedCaseTools } = await import("../content/caseTools");
  const c = mk("0730 Lap chole GA", "45 F, 70 kg, 160 cm");
  const all = rankedCaseTools(c);
  const body = all.find((t) => t.id === "body");
  assert.equal(body?.params.sex, "female");
});

test("S-004 rank 5: tools the case builder suggests join the row marked Suggested, rules first", async () => {
  const { rankedCaseTools } = await import("../content/caseTools");
  const c = mk("0730 Lap chole GA", "45 F, 70 kg, 160 cm");
  const ruled = rankedCaseTools(c).map((t) => t.id);
  c.suggestedTools = [
    { toolId: "ariscat", why: "upper abdominal incision" },
    { toolId: "not-a-gas-tool", why: "invented" },
    { toolId: ruled[0], why: "already offered" },
  ];
  const row = rankedCaseTools(c);
  const ariscat = row.find((t) => t.id === "ariscat");
  assert.ok(ariscat, JSON.stringify(row.map((t) => t.id)));
  assert.equal(ariscat.suggested, true);
  assert.equal(ariscat.reason, "suggested");
  assert.ok(row.findIndex((t) => t.id === "ariscat") >= ruled.length, "after every rule-ranked tool");
  assert.ok(!row.some((t) => t.id === "not-a-gas-tool"), "only Gas's own tool ids");
  assert.notEqual(row.find((t) => t.id === ruled[0])?.suggested, true, "a rule-ranked tool keeps no Suggested mark");
});

test("S-004 review: chip results keep small values and a stated weight out of range is not 'add weight'", async () => {
  const { chipResult, rankedCaseTools } = await import("../content/caseTools");
  // A result under 1 keeps its digits (the tool page shows the same value); 1 and over round to one place.
  const fake = {
    ...toolDefinitions.find((t) => t.id === "body")!,
    fields: [],
    choices: [],
    calculate: () => [{ label: "Dose", value: "0.04 mg and 27.3437 kg/m²" }],
  };
  assert.equal(chipResult(fake, {}), "0.04 mg and 27.3 kg/m²");
  // A child of 14 kg: the adult body-size tool's weight field starts at 30 kg, so the case's weight does not fill it,
  // and the chip must not say the weight is missing.
  const c = mk("0730 Tonsillectomy GA", "3 yo M, 14 kg, 95 cm");
  c.suggestedTools = [{ toolId: "body", why: "test" }];
  const body = rankedCaseTools(c).find((t) => t.id === "body");
  assert.ok(body, "the suggested body-size tool is in the row");
  assert.equal(body.needs, undefined);
  assert.equal(body.suggested, true);
});

test("S-224: the other-weight rule is defined once, in content/weightBasis.ts, and caseTools imports it", () => {
  const root = path.join(__dirname, "..");
  const files = ["app", "components", "content", "features", "services", "utils"].flatMap((d) =>
    (fs.readdirSync(path.join(root, d), { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => path.join(d, f)),
  );
  assert.ok(files.length > 200, String(files.length));
  // By its name, or by the pattern under another name.
  const defines = files.filter((f) => /\b(?:const|let|var) OTHER_WEIGHT\b|lean\|ideal\|predicted\|adjusted/.test(fs.readFileSync(path.join(root, f), "utf8")));
  assert.deepEqual(defines, [path.join("content", "weightBasis.ts")]);
  assert.match(fileText("content/caseTools.ts"), /import \{ OTHER_WEIGHT \} from "\.\/weightBasis";/);
});
