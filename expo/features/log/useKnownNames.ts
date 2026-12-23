import { useMemo } from "react";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { knownValues } from "../../content/acgme/quickLog";
import { acgmeSpellingStore, useStore } from "../../services/data";

/** The attendings and sites a picker offers, most recent first; a name paired with ACGME's shows once (S-359). */
export function useKnownNames(log: AcgmeCase[], limit?: number) {
  const { data: pairs } = useStore(acgmeSpellingStore);
  return useMemo(
    () => ({ attendings: knownValues(log, "attending", pairs, limit), sites: knownValues(log, "site", pairs, limit) }),
    [log, pairs, limit],
  );
}
