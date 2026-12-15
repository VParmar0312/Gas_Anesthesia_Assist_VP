/** E-23. Only version identifiers belong on the case. Never retain the response,
 * staff, provider messages, token usage or a duplicate of the plan here. */
import { RULES_VERSION } from "../acgme/planExtractors";

export type BuildSource = { model?: string; prompt?: string };
export type BuildRecord = BuildSource & { at: string; rules: string };

const modelPattern = /^claude-(haiku|sonnet|opus)-\d{1,2}(-\d{1,2})?(-\d{8})?$/;
const promptPattern = /^case-build-\d{4}-\d{2}-\d{2}[a-z]?$/;
const rulesPattern = /^rules-\d{4}-\d{2}-\d{2}[a-z]?$/;
export function buildSource(model: unknown, version: unknown): BuildSource {
  return {
    ...(typeof model === "string" && modelPattern.test(model) ? { model } : {}),
    ...(typeof version === "string" && promptPattern.test(version)
      ? { prompt: version }
      : {}),
  };
}

export function buildRecord(
  source: BuildSource | undefined,
  now: Date,
): BuildRecord {
  return {
    at: now.toISOString(),
    rules: RULES_VERSION,
    ...buildSource(source?.model, source?.prompt),
  };
}

export function isBuildRecord(value: unknown): value is BuildRecord {
  const r = value as BuildRecord;
  return (
    !!r &&
    typeof r.at === "string" &&
    Number.isFinite(Date.parse(r.at)) &&
    typeof r.rules === "string" &&
    rulesPattern.test(r.rules) &&
    (r.model === undefined ||
      (typeof r.model === "string" && modelPattern.test(r.model))) &&
    (r.prompt === undefined ||
      (typeof r.prompt === "string" && promptPattern.test(r.prompt)))
  );
}

// Frozen measurement, checked against plan-golden.json. Never assign it to a model response.
export const measuredRules = {
  version: "rules-2026-12-15d",
  date: "Dec 15, 2026",
  total: 52,
  perField: {
    anesthesia: 49,
    ageBand: 52,
    asa: 52,
    emergency: 52,
    category: 52,
    weightKg: 52,
    heightCm: 52,
    setup: 52,
    attending: 52,
  },
} as const;
