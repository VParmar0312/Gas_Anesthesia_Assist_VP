import { caseSetupBodies, type CaseSetupBody } from "./caseSetupBodies";
import { caseSetupIndex, type CaseSetupSummary } from "./caseSetupIndex";
/**
 * Phase M: case setup reference (M-01 template). One record per procedure, every section filled, summarized in original
 * words from Jaffe 6e (Anesthesiologist's Manual of Surgical Procedures) with the section cited. Each setup becomes a
 * Library procedure page; candidate blocks link to H-33 (block selection by surgery).
 *
 * B-40: the data lives in two files, `caseSetupIndex.ts` (titles, aliases, summary, sources; loaded at start-up) and
 * `caseSetupBodies.ts` (the section text). This module joins them. App code that only needs titles or aliases imports
 * the index; setup pages and generated checklists reach the bodies through `setupById` in `setupEntries.ts`, so this
 * module, and the 1.8 MB of section text, is evaluated only when a setup is first opened.
 */
export interface CaseSetup extends CaseSetupSummary, CaseSetupBody {}

export { SETUP_SECTIONS } from "./caseSetupIndex";
export { setupEntries } from "./setupEntries";

export const caseSetups: CaseSetup[] = caseSetupIndex.map((s) => {
  const body = caseSetupBodies[s.id];
  if (!body)
    throw new Error(`case setup ${s.id} has no body in caseSetupBodies.ts`);
  return { ...s, ...body };
});
