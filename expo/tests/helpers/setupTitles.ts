/** The setup section titles shown on a setup page (content/caseSetups.ts SETUP_SECTIONS), for tests. */
import { SETUP_SECTIONS } from "../../content/caseSetups";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";
export const SECTION_SETUP_TITLES: string[] = SETUP_SECTIONS.map(([, t]) => t);
