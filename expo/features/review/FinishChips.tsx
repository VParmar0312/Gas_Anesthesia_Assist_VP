/**
 * U3.8 (S-084): the weekly review's To finish chips. A case-log draft saved to finish later that owes exactly one field
 * with choices (features/log/toFinish.ts, the Log tab's own rule) shows those choices here as chips; one tap completes
 * the case where it stands, as the Log tab's To confirm row does. The options are values the ACGME form accepts or
 * names the resident has used before; Gas never guesses a field (D-22). Nothing here files anything (D-13).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Button, Txt } from "../../components/ui";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { LogField } from "../../content/logQuestions";
import { caseRecords, useStore, workspaceStore } from "../../services/data";
import { answerLogged } from "../../services/workspaceLog";
import { feel } from "../../services/haptics";
import { useKnownNames } from "../log/useKnownNames";
import { asksEmergencyToo, finishRow, finishWith, isToFinish } from "../log/toFinish";

export function FinishChips({
  entry,
  log,
  inset = false,
}: {
  /** The case-log draft the To finish row names; nothing is drawn for a case that is not to finish. */
  entry: AcgmeCase | undefined;
  /** The whole case log, for the attendings and sites the resident has used. */
  log: AcgmeCase[];
  /**
   * U3.8 fix: drawn under its row inside a RowGroup, so the chips line up with the row's text (the row's 16 pt side
   * padding) and stay inside the same item, above the hairline to the next row.
   */
  inset?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const names = useKnownNames(log);
  const { data: pages } = useStore(workspaceStore);
  if (!entry || !isToFinish(entry)) return null;
  const row = finishRow(entry, names);
  if (!row.field || asksEmergencyToo(pages, entry.caseId)) return null;
  const field: LogField = row.field;
  const finish = async (value: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const done = finishWith(entry, field, value, new Date());
      if (!done) return;
      await answerLogged(caseRecords, done, field, value, new Date());
      setFailed(false);
      feel("caseSaved");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={inset ? { gap: 8, paddingHorizontal: 16, paddingBottom: 12 } : { gap: 8 }}>
      <Txt muted role="secondary">
        {row.question}
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {row.options.map((o) => (
          <Button
            key={o}
            title={o}
            subtle
            disabled={busy}
            label={`${row.question} ${o}. Completes ${entry.caseId}.`}
            onPress={() => void finish(o)}
          />
        ))}
      </View>
      {/* A refused write is also named by the storage notice at the top of the review (StoreHealth, Y-07b). */}
      {failed ? (
        <Txt role="secondary">
          Could not save this answer. Open the case log to finish the case.
        </Txt>
      ) : null}
    </View>
  );
}
