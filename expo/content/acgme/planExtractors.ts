/** E-09: the extractors the harness can score. The E-06 on-device rules are the baseline every later one must beat. */
import { Extractor } from "./planEval";
import { parsePlanText } from "./parsePlan";

export const RULES_VERSION = "rules-2026-12-05b";

export const rulesExtractor: Extractor = {
  name: "E-06 on-device rules",
  version: RULES_VERSION,
  run: (text, staff) => {
    const p = parsePlanText(text, staff);
    return {
      ...p.fields,
      weightKg: p.plan.weightKg,
      heightCm: p.plan.heightCm,
      setupIds: p.plan.procedure?.setupIds,
      attending: p.plan.attending,
    };
  },
};
