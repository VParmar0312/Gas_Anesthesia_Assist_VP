import type { AcgmeCase } from "./caseModel";
import { fieldMaps, intendedValues } from "./fieldmap";
import { type FilingState, fingerprint, isRead } from "./filingStatus";

type States = Record<string, FilingState>;

// Store updates replace an edited row. Cache only its short form hash, never
// another copy of the form or the resident's private notes.
const hashes = new WeakMap<AcgmeCase, { version: number; value: string }>();

/** D-31c. Compare to the original read-back receipt using its own field map.
 * Derive on read so a restart between a log edit and any status write cannot
 * erase the baseline. Never promote an open case or submit a changed one. */
export function currentFilings(log: AcgmeCase[], receipts: States): States {
  let result = receipts;
  for (const c of log) {
    const receipt = receipts[c.caseId];
    if (!isRead(receipt)) continue;
    const map = fieldMaps[receipt.mapVersion];
    // Imports and legacy receipts may have no comparable fingerprint.
    const was = receipt.asFound ?? receipt.fingerprint;
    if (!map || !/^[0-9a-f]{8}$/.test(was)) continue;
    let hash = hashes.get(c);
    if (hash?.version !== map.version) {
      hash = {
        version: map.version,
        value: fingerprint(intendedValues(c, map)),
      };
      hashes.set(c, hash);
    }
    const status = hash.value === was ? "filed" : "changed";
    if (status === receipt.status) continue;
    if (result === receipts) result = { ...receipts };
    result[c.caseId] = { ...receipt, status };
  }
  return result;
}
