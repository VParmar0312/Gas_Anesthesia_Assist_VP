/**
 * S-326: the airway, lines and monitoring read from a typed note are on the log sheet, so nothing the Log button files
 * is logged unseen. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromPlanned, suggestedFields } from "../content/caseWorkspace";
import { parsePlanText } from "../content/acgme/parsePlan";
import { plannedForLog } from "../content/acgme/planToCase";
import { confirmRows } from "../content/logFlow";
import { logSheetRows } from "../features/log/wrapUpValues";

const typed = (text: string) =>
  fromPlanned(
    plannedForLog(
      parsePlanText(text, []),
      {},
      { today: "2026-12-21", yearInProgram: 2, site: "Main OR", attending: "Attending B" },
      "2026-12-21",
      new Set(),
    ),
    new Date("2026-12-21T20:00:00Z"),
  );

test("S-326: a typed a-line, airway and monitor are on the log sheet, after its rows and with no Suggested mark", () => {
  const c = typed("whipple 68M asa 3 GETA, thoracic epidural, a-line, TEE");
  assert.deepEqual(suggestedFields(c), []);
  const rows = logSheetRows(c);
  const confirm = confirmRows(c);
  assert.deepEqual(rows.slice(0, confirm.length), confirm);
  const extras = rows.slice(confirm.length);
  assert.ok(extras.some((r) => r.label === "Lines" && r.value === "Arterial line"));
  // Each value the case would be filed with is on the sheet, in its own row.
  const d = c.draft;
  assert.ok(d.kind === "procedure");
  for (const [label, values] of [
    ["Airway", d.airwayTechniques],
    ["Lines", d.vascularAccess],
    ["Monitoring", d.monitoring],
  ] as const)
    assert.equal(rows.find((r) => r.label === label)?.value, values.length ? values.join(", ") : undefined);
  assert.ok(extras.every((r) => !r.suggested && !("field" in r)), "display only, never marked suggested");
  assert.equal(new Set(rows.map((r) => r.label)).size, rows.length, "row keys are labels: none repeats");
});

test("S-326: a note without them adds no row, and a line the note rules out is not shown", () => {
  for (const text of ["lap chole 45F asa 2 GA", "lap chole 45F asa 2 GA, no a-line"]) {
    const c = typed(text);
    assert.equal(logSheetRows(c).some((r) => r.label === "Lines"), false, text);
  }
});
