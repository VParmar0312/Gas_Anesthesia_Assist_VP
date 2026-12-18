import React, { useState } from "react";
import { AsyncButton, Notice } from "../../components/ui";
import { logGroups } from "../../content/caseNow";
import { owed, type GasCase } from "../../content/caseWorkspace";
import { logView } from "../../content/onboarding";
import {
  acgmeCaseStore,
  usePreference,
  useStore,
  workspaceStore,
} from "../../services/data";
import { feel } from "../../services/haptics";
import { saveToLog } from "../../services/workspaceLog";
import { useLocalDay } from "../../services/useServiceDay";
import { useCountLine, withCount } from "./useCountLine";

/**
 * W-22. Older preparations get their own explicit action, even when today's group is empty.
 */
export function LogTodayButton({ min = 1 }: { min?: number }) {
  const { data: cases } = useStore(workspaceStore);
  // U1.4 (S-074): the role only; this button sits on Today, which no longer re-renders on every preference write.
  const prefs = { role: usePreference("role") };
  const countLine = useCountLine();
  const [said, setSaid] = useState("");
  const groups = logGroups(cases, useLocalDay());
  const batch = (rows: GasCase[], label: string) => {
    const incomplete = rows.filter((c) => owed(c).length).length;
    return (
      <AsyncButton
        title={incomplete ? `${label} · Finish later for ${incomplete}` : label}
        action={async () => {
          const result = await saveToLog(
            workspaceStore,
            acgmeCaseStore,
            rows.map((c) => c.id),
            new Date(),
            incomplete ? "finish-later" : "ready",
          );
          feel("caseSaved");
          // S-007: the counts this save moved, as on the Quick Log (Gas's own log until ACGME reads them back).
          setSaid(
            withCount(
              `Added ${result.logged} to your case log.` +
                (logView(prefs.role).acgme && result.owed.length
                  ? ` ${result.owed.length} still need details. See To finish on Today.`
                  : ""),
              logView(prefs.role).acgme
                ? countLine(result.before, result.log)
                : null,
            ),
          );
        }}
      />
    );
  };
  return (
    <>
      {said ? <Notice appear>{said}</Notice> : null}
      {groups.today.length >= min
        ? batch(
            groups.today,
            `Log all of today's cases (${groups.today.length})`,
          )
        : null}
      {groups.earlier.length
        ? batch(groups.earlier, `Log earlier cases (${groups.earlier.length})`)
        : null}
    </>
  );
}
