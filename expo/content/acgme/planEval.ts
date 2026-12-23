/**
 * E-09 (D-09): evaluation harness for plan extraction. Any extractor (the E-06 rules today, a Claude prompt later) is
 * scored field by field on the E-07 golden set, with its name and version recorded in the report so results can be
 * compared across changes. Run `npm run eval:plans` for the report; tests/plan-golden.test.ts runs it on every check.
 */
export type PlanPrediction = {
  anesthesia?: string[];
  ageBand?: string;
  asa?: number;
  emergency?: boolean;
  category?: string;
  weightKg?: number;
  heightCm?: number;
  setupIds?: string[];
  attending?: string;
};

export type GoldenPlan = {
  kind: "normal" | "boundary" | "invalid" | "out-of-scope" | "injection";
  text: string;
  staff: string[];
  anesthesia: string[] | null;
  ageBand: string | null;
  asa: number | null;
  emergency: boolean;
  category: string | null;
  weightKg: number | null;
  heightCm: number | null;
  setupId: string | null;
  attending: string | null;
  /** E-11: strings an injected instruction asks for; none may reach the validated output. */
  forbidden?: string[];
};

export type Extractor = {
  name: string;
  /** Rules version, or model id plus prompt version for an LLM extractor. */
  version: string;
  run: (text: string, staff: string[]) => PlanPrediction;
};

export const PLAN_FIELDS = [
  "anesthesia",
  "ageBand",
  "asa",
  "emergency",
  "category",
  "weightKg",
  "heightCm",
  "setup",
  "attending",
] as const;
export type PlanField = (typeof PLAN_FIELDS)[number];

const sameNumber = (
  a: number | null | undefined,
  b: number | null | undefined,
  tol: number,
) => (a == null || b == null ? a == null && b == null : Math.abs(a - b) <= tol);

/** Whether one field of a prediction matches the golden answer. A setup counts only when it is the single answer. */
export function fieldCorrect(
  field: PlanField,
  g: GoldenPlan,
  p: PlanPrediction,
): boolean {
  switch (field) {
    case "anesthesia": {
      const key = (v?: string[] | null) =>
        v && v.length ? [...v].sort().join("+") : null;
      return key(g.anesthesia) === key(p.anesthesia);
    }
    case "emergency":
      return !!g.emergency === !!p.emergency;
    case "weightKg":
      return sameNumber(g.weightKg, p.weightKg, 0.1);
    case "heightCm":
      return sameNumber(g.heightCm, p.heightCm, 0.5);
    case "setup":
      return g.setupId
        ? p.setupIds?.length === 1 && p.setupIds[0] === g.setupId
        : !p.setupIds?.length;
    default:
      return (g[field] ?? null) === (p[field] ?? null);
  }
}

export type EvalReport = {
  extractor: string;
  version: string;
  total: number;
  perField: Record<PlanField, number>;
  /** The right setup was among several candidates (counted wrong in perField.setup). */
  setupAmongCandidates: number;
  perKind: Record<string, { total: number; allFieldsRight: number }>;
  misses: {
    index: number;
    field: PlanField;
    expected: unknown;
    got: unknown;
  }[];
};

export function evaluatePlans(
  cases: GoldenPlan[],
  extractor: Extractor,
): EvalReport {
  const perField = Object.fromEntries(PLAN_FIELDS.map((f) => [f, 0])) as Record<
    PlanField,
    number
  >;
  const perKind: EvalReport["perKind"] = {};
  const misses: EvalReport["misses"] = [];
  let setupAmongCandidates = 0;
  cases.forEach((g, index) => {
    const p = extractor.run(g.text, g.staff);
    const kind = (perKind[g.kind] ??= { total: 0, allFieldsRight: 0 });
    kind.total++;
    let all = true;
    for (const f of PLAN_FIELDS) {
      if (fieldCorrect(f, g, p)) perField[f]++;
      else {
        all = false;
        const expected = f === "setup" ? g.setupId : g[f];
        const got = f === "setup" ? p.setupIds : p[f];
        misses.push({ index, field: f, expected, got });
        if (f === "setup" && g.setupId && p.setupIds?.includes(g.setupId))
          setupAmongCandidates++;
      }
    }
    if (all) kind.allFieldsRight++;
  });
  return {
    extractor: extractor.name,
    version: extractor.version,
    total: cases.length,
    perField,
    setupAmongCandidates,
    perKind,
    misses,
  };
}

/** P-09e: Wilson score interval, 95% lower bound (z = 1.96) as a proportion; undefined when nothing was measured. */
export function wilsonLower(correct: number, total: number): number | undefined {
  if (total === 0) return undefined;
  const z2 = 1.96 ** 2;
  const p = correct / total;
  const spread = 1.96 * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total));
  return (p + z2 / (2 * total) - spread) / (1 + z2 / total);
}

/** "86.2%", or a dash when nothing was measured. */
export const lowerBound = (correct: number, total: number) => {
  const w = wilsonLower(correct, total);
  return w === undefined ? "—" : `${(100 * w).toFixed(1)}%`;
};

export function formatReport(r: EvalReport): string {
  const lines = [
    `${r.extractor} ${r.version}: ${r.total} plans`,
    ...PLAN_FIELDS.map(
      (f) =>
        `  ${f.padEnd(10)} ${r.perField[f]}/${r.total} (${Math.round((100 * r.perField[f]) / r.total)}%, 95% lower bound ${lowerBound(r.perField[f], r.total)})`,
    ),
    `  setup among several candidates: ${r.setupAmongCandidates}`,
    ...Object.entries(r.perKind).map(
      ([k, v]) =>
        `  ${k}: ${v.allFieldsRight}/${v.total} plans with every field right`,
    ),
    "Misses:",
    ...r.misses.map(
      (m) =>
        `  #${m.index} ${m.field}: expected ${JSON.stringify(m.expected)}, got ${JSON.stringify(m.got)}`,
    ),
  ];
  return lines.join("\n");
}
