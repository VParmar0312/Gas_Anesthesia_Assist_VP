import React, { useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { AsyncButton, Button, Notice, Txt } from "../../components/ui";
import { logGroups } from "../../content/caseNow";
import { owed, type GasCase } from "../../content/caseWorkspace";
import { isNotMine } from "../../content/logFlow";
import { logView } from "../../content/onboarding";
import {
  caseRecords,
  filingStore,
  maybeSent,
  usePreference,
  useStore,
  workspaceStore,
} from "../../services/data";
import { feel } from "../../services/haptics";
import { saveToLog } from "../../services/workspaceLog";
import { useLocalDay } from "../../services/useServiceDay";
import { BatchTitles } from "./NotMine";
import { caseDeletes } from "../case/CaseHistory";
import { useKeptCases } from "../case/useKeptCases";
import { useCountLine, withCount } from "./useCountLine";
import { batchCheckHref, batchKeep, batchParts, batchSaid, batchSplit, batchTitle } from "./logBatch";

/**
 * W-22. Older preparations get their own explicit action, even when today's group is empty.
 * S-185 (D-51): the batch logs only the cases holding no value Gas suggested (logBatch.ts batchSplit), and asks that
 * again of each case as stored when it writes (`keep`), so a build that lands after this render is not logged unseen.
 * A case with a suggestion is left for a look: the title and the receipt count it ("Logged 3 · 1 to check."). When every
 * case in the group has one, the button logs nothing and opens where they are checked (batchCheckHref).
 * Fix pass (design review): Today keeps one filled button at most. The check-only button commits nothing and the
 * earlier group is the second batch, so both are the outlined (subtle) variant; the title counts only what the tap logs.
 * S-086 (critic, OR at 375 pt): the drawn title is one line (batchParts' head) and "Finish later for n" is a caption
 * under it, hidden from screen readers because the button's spoken name (`label`, the whole title, D-83) already says it.
 * S-244: the titles the tap logs are above the button, each with "Not my case".
 */
export function LogTodayButton({ min = 1 }: { min?: number }) {
  const router = useRouter();
  const { data: cases } = useStore(workspaceStore);
  // U1.4 (S-074): the role only; this button sits on Today, which no longer re-renders on every preference write.
  const prefs = { role: usePreference("role") };
  const countLine = useCountLine();
  const [said, setSaid] = useState("");
  const today = useLocalDay();
  // S-761: a case being deleted is not one of today's cases while its Undo runs.
  const groups = logGroups(useKeptCases(cases), today);
  const keep = (c: GasCase) => batchKeep(c) && !caseDeletes.isPending(c.id);
  const logButton = (rows: GasCase[], group: "today" | "earlier") => {
    const split = batchSplit(rows);
    const acgme = logView(prefs.role).acgme;
    const where = (check = split.check) => batchCheckHref(check, cases, today, acgme, String(Date.now()));
    // Finish later counts only the cases this batch logs.
    const incomplete = split.log.filter((c) => owed(c).length).length;
    const title = batchTitle(group, rows.length, split.log.length, split.check.length, incomplete);
    const parts = batchParts(group, rows.length, split.log.length, split.check.length, incomplete);
    if (!split.log.length)
      return (
        <Button
          title={title}
          subtle
          hint="Each has a value Gas suggested or a question. Opens them so you see every value before it is logged."
          onPress={() => {
            setSaid("");
            router.push(where());
          }}
        />
      );
    const button = (
      <AsyncButton
        title={parts.head}
        label={title}
        subtle={group === "earlier"}
        action={async () => {
          await filingStore.load(); // S-456: `maybeSent` reads it
          const result = await saveToLog(
            caseRecords,
            split.log.map((c) => c.id),
            new Date(),
            incomplete ? "finish-later" : "ready",
            keep,
            maybeSent,
          );
          // A case given a suggestion since this render is left out by `keep`: it is one more to check.
          // S-244: one marked "Not my case" since then is not.
          const toCheck = rows.filter(
            (c) =>
              !caseDeletes.isPending(c.id) &&
              (!batchKeep(c) || result.left.includes(c.id)) && !result.cases.some((x) => x.id === c.id && isNotMine(x)),
          );
          if (result.logged) feel("caseSaved");
          // S-007: the counts this save moved, as on the Quick Log (Gas's own log until ACGME reads them back). Finish
          // later, off a title that leaves cases to check, is said here unless the To finish line below says it.
          const later = acgme ? 0 : result.owed.length;
          setSaid(
            withCount(
              batchSaid(result.logged, toCheck.length, where(toCheck).pathname === "/log", later) +
                (acgme && result.owed.length
                  ? ` ${result.owed.length} still ${result.owed.length === 1 ? "needs" : "need"} details. See To finish on Today.`
                  : ""),
              acgme ? countLine(result.before, result.log) : null,
            ),
          );
        }}
      />
    );
    if (!parts.detail) return button;
    return (
      <View style={{ gap: 4 }}>
        {button}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
          <Txt muted role="secondary">
            {parts.detail}
          </Txt>
        </View>
      </View>
    );
  };
  const batch = (rows: GasCase[], group: "today" | "earlier") => {
    const { log } = batchSplit(rows);
    return (
      <View style={{ gap: 8 }}>
        {log.length ? <BatchTitles rows={log} cases={cases} today={today} /> : null}
        {logButton(rows, group)}
      </View>
    );
  };
  return (
    <>
      {said ? <Notice appear>{said}</Notice> : null}
      {groups.today.length >= min ? batch(groups.today, "today") : null}
      {groups.earlier.length ? batch(groups.earlier, "earlier") : null}
    </>
  );
}
