import React, { useMemo } from "react";
import { AsyncButton, Button } from "../../components/ui";
import { checklistFor } from "../../content/caseChecklists";
import { addChecklist, knownFacts, type GasCase } from "../../content/caseWorkspace";
import { nearProcedure, type NearProcedure } from "../../content/nearProcedure";
import { preferencesStore, usePreference } from "../../services/data";
import { counted } from "../../utils/counted";

/** S-386, S-680: the likely procedure for a name one letter off, until the resident says it is not that one. */
export function useNearProcedure(name: string, ageBand?: string): NearProcedure | undefined {
  const declined = usePreference("notMeant");
  return useMemo(() => (name ? nearProcedure(name, ageBand, declined) : undefined), [name, ageBand, declined]);
}

/** How many put-away words are kept, the newest first. */
const KEPT = 50;

/** The offer and the way to put it away, which holds for that spelling on every case. */
export function NearOffer({ found, then, action }: { found: NearProcedure; then?: string; action: () => Promise<void> }) {
  return (
    <>
      <AsyncButton subtle title={`Did you mean ${found.meant}?${then ? ` ${then}` : ""}`} action={action} />
      <Button
        plain
        title="No, keep it as typed"
        label={`No, not ${found.meant}. Keep it as typed`}
        onPress={() =>
          void preferencesStore.update((p) => ({
            ...p,
            notMeant: [...new Set([...found.typed, ...(p.notMeant ?? [])])].slice(0, KEPT),
          }))
        }
      />
    </>
  );
}

/** S-386: a case whose name matched no setup by one letter: the likely procedure, and its checklist on a tap. */
export function DidYouMean({
  c,
  save,
  setNote,
}: {
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
  setNote: (s: string) => void;
}) {
  const none = !c.setupIds.length && !c.loggedAt && !c.filedAt;
  const { ageBand } = knownFacts(c.draft, c.asks);
  const found = useNearProcedure(none ? (c.draft.procedure ?? "") : "", ageBand || undefined);
  if (!found) return null;
  return (
    <NearOffer
      found={found}
      then="Add its checklist"
      action={async () => {
        let n = 0;
        await save((x) => {
          n = 0;
          for (const { setupId, title } of found.setups) {
            const list = checklistFor(setupId);
            if (!list) continue;
            const r = addChecklist(x, list, title, new Date(), found.label);
            n += r.added;
            x = r.case;
          }
          return x;
        });
        setNote(`Added ${counted(n, "item")} from ${found.setups.map((s) => s.title).join(" and ")}.`);
      }}
    />
  );
}
