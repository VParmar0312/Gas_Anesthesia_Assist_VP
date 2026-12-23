/**
 * S-436 (D-121): the starter templates with the ASA class and age band a resident would answer, for the tests that need
 * a complete case to work with. The starters themselves hold neither (tests/starters-ask-s436.test.ts). Synthetic.
 */
import { starterTemplates, type Template } from "../../content/acgme/quickLog";

const answers: Record<string, { asa?: number; ageBand?: string }> = {
  "peds-ga": { asa: 1, ageBand: "3 to <12 years" },
  "cardiac-cpb": { asa: 4 },
};

export const answeredStarters: Template[] = starterTemplates.map((t) => {
  const body = { ...t.body, ...answers[t.id] } as Template["body"];
  delete body.reconcile;
  return { ...t, body };
});
