/**
 * E-03 (D-09, ADR-002 §4): recall report for the de-identifier on the golden set (tests/fixtures/deid-golden.json).
 * An identifier counts as caught when one finding covers its whole span (the replacement tag then hides all of it).
 * A finding that touches no labelled identifier is a false positive (clinical words flagged; the resident can restore
 * them on the review screen, E-04, so recall comes first).
 */
import { findIdentifiers, IdentifierType } from "./deidentify";

export type GoldenIdentifier = {
  type: IdentifierType;
  /** Generator key: MRN, DOB, FULL, LAST, FIRST, … (lets GAS2-07 single out MRN and date of birth). */
  key: string;
  text: string;
  start: number;
  end: number;
};
export type DeidSnippet = {
  text: string;
  identifiers: GoldenIdentifier[];
  /** false: a pattern the rules are known not to cover yet; measured all the same. */
  expectedByRules: boolean;
};

export type DeidReport = {
  identifiers: number;
  caught: number;
  byType: Record<string, { total: number; caught: number }>;
  byKey: Record<string, { total: number; caught: number }>;
  /** Recall on the patterns the rules are meant to cover. */
  covered: { total: number; caught: number };
  falsePositives: { snippet: number; text: string }[];
  missed: { snippet: number; key: string; text: string }[];
};

export function evaluateDeid(
  snippets: DeidSnippet[],
  keepNames: string[],
): DeidReport {
  const r: DeidReport = {
    identifiers: 0,
    caught: 0,
    byType: {},
    byKey: {},
    covered: { total: 0, caught: 0 },
    falsePositives: [],
    missed: [],
  };
  snippets.forEach((s, i) => {
    const found = findIdentifiers(s.text, keepNames);
    for (const g of s.identifiers) {
      const hit = found.some((f) => f.start <= g.start && f.end >= g.end);
      r.identifiers++;
      for (const [map, k] of [
        [r.byType, g.type],
        [r.byKey, g.key],
      ] as const) {
        map[k] ??= { total: 0, caught: 0 };
        map[k].total++;
        if (hit) map[k].caught++;
      }
      if (s.expectedByRules) {
        r.covered.total++;
        if (hit) r.covered.caught++;
      }
      if (hit) r.caught++;
      else r.missed.push({ snippet: i, key: g.key, text: g.text });
    }
    for (const f of found)
      if (!s.identifiers.some((g) => f.start < g.end && f.end > g.start))
        r.falsePositives.push({ snippet: i, text: f.text });
  });
  return r;
}

const pct = (a: number, b: number) =>
  b ? `${((100 * a) / b).toFixed(1)}%` : "n/a";

export function formatDeidReport(r: DeidReport): string {
  return [
    `De-identification recall: ${r.caught}/${r.identifiers} (${pct(r.caught, r.identifiers)})`,
    `  on patterns the rules cover: ${r.covered.caught}/${r.covered.total} (${pct(r.covered.caught, r.covered.total)})`,
    ...Object.entries(r.byType).map(
      ([k, v]) =>
        `  ${k.padEnd(7)} ${v.caught}/${v.total} (${pct(v.caught, v.total)})`,
    ),
    "  by kind: " +
      Object.entries(r.byKey)
        .map(([k, v]) => `${k} ${v.caught}/${v.total}`)
        .join(", "),
    `False positives: ${r.falsePositives.length}`,
    ...r.falsePositives.map((f) => `  #${f.snippet} "${f.text}"`),
    `Missed: ${r.missed.length}`,
    ...r.missed.map((m) => `  #${m.snippet} ${m.key} "${m.text}"`),
  ].join("\n");
}
