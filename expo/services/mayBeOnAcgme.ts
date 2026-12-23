import { mayBeOffered } from "../content/acgme/filingStatus";
import { filingStore, maybeSent } from "./data";

/**
 * S-534 (D-13): the case with this label may be on ACGME: sent, held until its list is checked, there by the resident's
 * word, or not known. Only the resident's own answers change its log entry.
 */
export const mayBeOnAcgme = (caseId: string): boolean =>
  maybeSent(caseId) || !mayBeOffered(filingStore.snapshot().data[caseId]);
