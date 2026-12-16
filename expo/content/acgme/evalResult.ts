/**
 * P-09b (ADR-006 G2, G3): a machine-readable record of one evaluation run, so two extractor or prompt versions can be
 * compared by a script instead of by reading ledger prose. A record holds counts and miss positions only: never the
 * plan text, the expected answer or the extractor's answer (those can quote a plan), so a record can be committed.
 *
 * Records live in ops/evals/results/, one file per fixture and extractor version (`resultFileName`).
 * `npm run eval:compare -- <base.json> <new.json>` fails on any drop (`compareResults`).
 */
import type { EvalReport, PlanField } from "./planEval";
import { PLAN_FIELDS } from "./planEval";

export const EVAL_RESULT_SCHEMA = 1;

export type EvalResult = {
  schema: typeof EVAL_RESULT_SCHEMA;
  /** Fixture file name, e.g. plan-golden.json. */
  fixture: string;
  /** sha256 of the fixture file's bytes, so results are compared only on the same labels. */
  fixtureSha256: string;
  extractor: string;
  /** Rules version, or model, effort and prompt version for the case builder. */
  version: string;
  /** False when the run stopped before its last plan (eval:ai, S-034e); such a record is never a baseline. */
  complete: boolean;
  total: number;
  perField: Record<PlanField, number>;
  setupAmongCandidates: number;
  perKind: Record<string, { total: number; allFieldsRight: number }>;
  /** Index in the fixture and field name only. */
  misses: { index: number; field: PlanField }[];
};

export function toEvalResult(
  report: EvalReport,
  fixture: string,
  fixtureSha256: string,
  complete = true,
): EvalResult {
  return {
    schema: EVAL_RESULT_SCHEMA,
    fixture,
    fixtureSha256,
    extractor: report.extractor,
    version: report.version,
    complete,
    total: report.total,
    perField: Object.fromEntries(
      PLAN_FIELDS.map((f) => [f, report.perField[f]]),
    ) as Record<PlanField, number>,
    setupAmongCandidates: report.setupAmongCandidates,
    perKind: Object.fromEntries(
      Object.entries(report.perKind)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [
          k,
          { total: v.total, allFieldsRight: v.allFieldsRight },
        ]),
    ),
    misses: report.misses.map((m) => ({ index: m.index, field: m.field })),
  };
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** e.g. plan-golden.rules-2026-12-16a.json; a case-builder run: plan-golden.claude-haiku-5-5-low-case-build-….json */
export function resultFileName(r: Pick<EvalResult, "fixture" | "version">) {
  return `${r.fixture.replace(/\.json$/, "")}.${slug(r.version)}.json`;
}

export type Comparison = {
  /** Why the two records cannot be compared (different labels, size, an incomplete run). Empty when comparable. */
  problems: string[];
  /** A field or kind count that went down. */
  drops: string[];
  /** A plan field that was right in the base and is wrong now (fails unless countsOnly). */
  newMisses: string[];
  fixedMisses: string[];
  gains: string[];
  ok: boolean;
};

/**
 * Compares a new record with a base. Fails on any count drop, and (unless countsOnly) on any plan field that was right
 * and is now wrong even when the count holds, because one plan fixed and another broken is still a regression for the
 * second. countsOnly is for comparing two different extractors on one set (rules against the case builder).
 */
export function compareResults(
  base: EvalResult,
  next: EvalResult,
  { countsOnly = false }: { countsOnly?: boolean } = {},
): Comparison {
  const problems: string[] = [];
  if (base.schema !== EVAL_RESULT_SCHEMA || next.schema !== EVAL_RESULT_SCHEMA)
    problems.push(
      `schema ${base.schema} vs ${next.schema}; this script reads ${EVAL_RESULT_SCHEMA}`,
    );
  if (base.fixture !== next.fixture)
    problems.push(`different fixtures: ${base.fixture} vs ${next.fixture}`);
  if (base.fixtureSha256 !== next.fixtureSha256)
    problems.push(
      `the fixture's labels changed (sha256 ${base.fixtureSha256.slice(0, 12)} vs ${next.fixtureSha256.slice(0, 12)})`,
    );
  if (base.total !== next.total)
    problems.push(`different plan counts: ${base.total} vs ${next.total}`);
  if (!base.complete)
    problems.push(`the base run ${base.version} is incomplete`);
  if (!next.complete)
    problems.push(`the new run ${next.version} is incomplete`);

  const drops: string[] = [];
  const gains: string[] = [];
  for (const f of PLAN_FIELDS) {
    const a = base.perField[f];
    const b = next.perField[f];
    if (b < a) drops.push(`${f} ${a} -> ${b}`);
    else if (b > a) gains.push(`${f} ${a} -> ${b}`);
  }
  for (const k of Object.keys(base.perKind).sort()) {
    const a = base.perKind[k].allFieldsRight;
    const b = next.perKind[k]?.allFieldsRight ?? 0;
    if (b < a) drops.push(`${k} plans with every field right ${a} -> ${b}`);
    else if (b > a)
      gains.push(`${k} plans with every field right ${a} -> ${b}`);
  }

  const key = (m: { index: number; field: string }) => `#${m.index} ${m.field}`;
  const before = new Set(base.misses.map(key));
  const after = new Set(next.misses.map(key));
  const newMisses = [...after].filter((m) => !before.has(m));
  const fixedMisses = [...before].filter((m) => !after.has(m));

  const ok =
    problems.length === 0 &&
    drops.length === 0 &&
    (countsOnly || newMisses.length === 0);
  return { problems, drops, newMisses, fixedMisses, gains, ok };
}

export function formatComparison(
  base: EvalResult,
  next: EvalResult,
  c: Comparison,
  countsOnly = false,
): string {
  const lines = [
    `${base.fixture}: ${base.extractor} ${base.version} -> ${next.extractor} ${next.version}`,
  ];
  for (const p of c.problems) lines.push(`  NOT COMPARABLE: ${p}`);
  // Counts from different labels or sizes mean nothing side by side.
  if (c.problems.length) return [...lines, "  FAIL"].join("\n");
  for (const d of c.drops) lines.push(`  DROP: ${d}`);
  for (const m of c.newMisses)
    lines.push(`  ${countsOnly ? "new miss (counts only)" : "NEW MISS"}: ${m}`);
  for (const g of c.gains) lines.push(`  gain: ${g}`);
  for (const m of c.fixedMisses) lines.push(`  fixed: ${m}`);
  lines.push(c.ok ? "  OK: no drop" : "  FAIL");
  return lines.join("\n");
}
