import { useMemo } from "react";
import { cardId, people } from "../../content/attendingCard";
import { knownValues, staffNames } from "../../content/acgme/quickLog";
import { caseStaff } from "../../content/caseWorkspace";
import { acgmeCaseStore, acgmeSpellingStore, attendingPrefsStore, useStore, workspaceStore } from "../../services/data";

/** F-09 (U7.3): the attendings Gas knows on this phone, those with a list first, and the one an address stands for. */
export function usePeople() {
  const { data: prefs, loaded, error } = useStore(attendingPrefsStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const { data: log } = useStore(acgmeCaseStore);
  const { data: cases } = useStore(workspaceStore);
  return useMemo(() => {
    const own = prefs.map((p) => p.name);
    const every = [...own, ...knownValues(log, "attending", pairs, 50), ...caseStaff(cases, prefs), ...staffNames(log)];
    return {
      prefs,
      pairs,
      cases,
      /** The lists were read: only then does an empty one say so. */
      loaded: loaded && !error,
      /** Gas has its answer, also when that is that they could not be read (StoreHealth says it). */
      answered: loaded,
      people: people(every, pairs),
      find: (id: string) => every.find((n) => cardId(n) === id)?.trim(),
    };
  }, [prefs, pairs, log, cases, loaded, error]);
}
