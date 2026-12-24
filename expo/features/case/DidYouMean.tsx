import React, { useMemo } from "react";
import { AsyncButton } from "../../components/ui";
import { checklistFor } from "../../content/caseChecklists";
import { addChecklist, knownFacts, type GasCase } from "../../content/caseWorkspace";
import { nearProcedure } from "../../content/nearProcedure";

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
  const name = none ? (c.draft.procedure ?? "") : "";
  const { ageBand } = knownFacts(c.draft, c.asks);
  const found = useMemo(() => (name ? nearProcedure(name, ageBand || undefined) : undefined), [name, ageBand]);
  if (!found) return null;
  return (
    <AsyncButton
      subtle
      title={`Did you mean ${found.meant}? Add its checklist`}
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
        setNote(`Added ${n} items from ${found.setups.map((s) => s.title).join(" and ")}.`);
      }}
    />
  );
}
