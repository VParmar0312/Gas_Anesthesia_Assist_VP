/**
 * E-33h (D-09): scores the first-detail path of Start a case (W-03: the board parser, then the setup matcher) on
 * tests/fixtures/first-detail-golden.json, and, given answers that `npm run eval:ai -- --fixture
 * first-detail-golden.json --save <file>` kept, the same path with the case builder filling only the fields the rules
 * left blank or still ask about (as applyCaseBuild does). No network call here.
 *
 *   npm run eval:first-detail                       board rules only
 *   npm run eval:first-detail -- --replay <file>    also rules + case builder, from saved answers
 */
import fs from "node:fs";
import path from "node:path";
import { parseBoardLine, planFromLines } from "../content/acgme/board";
import { parsePlanText } from "../content/acgme/parsePlan";
import { evaluatePlans, formatReport, type GoldenPlan, type PlanPrediction } from "../content/acgme/planEval";
import {
  buildPrediction,
  mergeWithRules,
  readResponse,
  setupCandidates,
  validateCaseBuild,
} from "../content/ai/caseBuild";
import { checklistsForLabel } from "../content/boardChecklists";

const fixture = "first-detail-golden.json";
const cases: GoldenPlan[] = JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "tests", "fixtures", fixture), "utf8"),
).cases;
const i = process.argv.indexOf("--replay");
const replayPath = i > 0 ? process.argv[i + 1] : "";

/** What Start a case puts on the draft from one line; a field it asks about (ASA, age band) counts as not known. */
export function boardPrediction(text: string, staff: string[]): PlanPrediction {
  const line = parseBoardLine(text, staff);
  if (!line) return {};
  const [planned] = planFromLines([line], "2026-12-12", { yearInProgram: 1, site: "Main OR" });
  const d = planned.draft as unknown as Record<string, unknown>;
  const asks = new Set(planned.unconfirmed ?? []);
  const anesthesia = (d.anesthesia as string[] | undefined) ?? [];
  const setupIds = checklistsForLabel(line.label, 2, line.ageBand).map((k) => k.setupId);
  return {
    anesthesia: anesthesia.length ? anesthesia : undefined,
    ageBand: asks.has("ageBand") ? undefined : (d.ageBand as string),
    asa: asks.has("asa") ? undefined : (d.asa as number),
    emergency: d.emergency as boolean,
    category: (d.category as string) || undefined,
    setupIds: setupIds.length ? setupIds : undefined,
    attending: (d.attending as string) || undefined,
  };
}

const board = new Map(cases.map((g) => [g.text, boardPrediction(g.text, g.staff)]));
console.log(
  formatReport(evaluatePlans(cases, { name: "Start a case (board rules)", version: "W-03", run: (t) => board.get(t)! })),
);

if (replayPath) {
  const saved = JSON.parse(fs.readFileSync(replayPath, "utf8"));
  if (saved.fixture !== fixture) throw Error(`${replayPath} holds answers for ${saved.fixture}`);
  const merged = new Map<string, PlanPrediction>();
  const filled: string[] = [];
  cases.forEach((g, n) => {
    const b = board.get(g.text)!;
    const body = saved.answers[String(n)];
    if (!body) return;
    const p = parsePlanText(g.text, g.staff);
    const read = readResponse({ stop_reason: body.stop_reason, content: [{ type: "text", text: body.text ?? "" }] });
    if (!read.ok) return;
    const v = validateCaseBuild(read.raw, p.clean, g.staff, setupCandidates(p.clean, p));
    const ai = buildPrediction(mergeWithRules(p, v.build));
    // Fill blanks only: a value the rules set is kept; the model's value is used where the rules have none.
    const m: PlanPrediction = { ...b };
    for (const k of ["anesthesia", "ageBand", "asa", "category", "setupIds", "attending"] as const) {
      if (m[k] === undefined && ai[k] !== undefined) {
        (m as Record<string, unknown>)[k] = ai[k];
        filled.push(`#${n} ${k}`);
      }
    }
    if (!m.emergency && ai.emergency) {
      m.emergency = true;
      filled.push(`#${n} emergency`);
    }
    merged.set(g.text, m);
  });
  const scored = cases.filter((g) => merged.has(g.text));
  console.log("");
  console.log(
    formatReport(
      evaluatePlans(scored, {
        name: "Start a case (board rules + case builder, blanks only)",
        version: `${saved.model} ${saved.effort} (replay)`,
        run: (t) => merged.get(t)!,
      }),
    ),
  );
  console.log(`\nFields the case builder filled: ${filled.length} (${filled.join(", ")})`);
}
