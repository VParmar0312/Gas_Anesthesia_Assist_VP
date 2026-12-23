/**
 * S-355: the totals ACGME shows, typed once by the resident, and the row on Progress that opens them. Optional. The draft
 * stays here, outside the sheet, which the app lock takes away while Gas is locked (GuardedModal, B-14b).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { AsyncButton, Field, Row, RowGroup, Toast, Txt } from "../../components/ui";
import {
  asOfProblem,
  startingTotals,
  totalsProblems,
  typedCounts,
  type StartingTotals,
} from "../../content/acgme/startingTotals";
import { requirements } from "../../content/cases";
import { startingTotalsStore, useStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { dateTitleIn } from "../../utils/dayTitle";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { KeyboardDone, keyboardDoneId } from "../KeyboardDone";

const DONE = "starting-totals-done";
const titleOf = (id: string) => requirements.find(([, , , ruleId]) => ruleId === id)![1];
const typedFrom = (saved: StartingTotals | null): Record<string, string> =>
  Object.fromEntries(Object.entries(saved?.counts ?? {}).map(([id, n]) => [id, String(n)]));

export function StartingTotalsEntry() {
  const { data: saved, loaded, error } = useStore(startingTotalsStore);
  const today = useLocalDay();
  /**
   * What is typed; null while the sheet is closed. `asOf` is null while the day is today's, so a sheet left open past
   * midnight follows the clock: with the day it was opened, a case filed since would count twice.
   */
  const [draft, setDraft] = useState<{ asOf: string | null; typed: Record<string, string> } | null>(null);
  const day = draft?.asOf ?? today;
  // The reasons show from the first Save on, so a number half typed is not called wrong.
  const [tried, setTried] = useState(false);
  /** Offered back by Undo, until the store is erased or reset elsewhere (`recoveries`). */
  const [cleared, setCleared] = useState<{ totals: StartingTotals | null; recoveries: number } | null>(null);
  const open = () => {
    setCleared(null);
    setTried(false);
    setDraft({ asOf: null, typed: typedFrom(saved) });
  };
  const clear = async () => {
    await startingTotalsStore.update(() => null);
    setCleared({ totals: saved, recoveries: startingTotalsStore.recoveries });
    setDraft(null);
  };
  const problems = draft && tried ? totalsProblems(draft.typed, titleOf) : {};
  const badDate = draft && tried ? asOfProblem(day.trim(), today) : null;
  const save = async () => {
    if (!draft) return;
    setTried(true);
    const asOf = day.trim();
    const [first] = Object.entries(totalsProblems(draft.typed, titleOf));
    const wrong = asOfProblem(asOf, today) ?? (first && `${titleOf(first[0])}: ${first[1]}`);
    if (wrong) throw Error(wrong);
    const counts = typedCounts(draft.typed);
    if (!Object.keys(counts).length) {
      if (saved) return clear();
      throw Error("Type at least one number, or tap Cancel.");
    }
    await startingTotalsStore.update((was) => startingTotals(asOf, counts, new Date(), was));
    setDraft(null);
  };
  const reason = (text: string | null | undefined) =>
    text ? (
      <Txt muted size={13}>
        {text}
      </Txt>
    ) : null;
  return (
    <View style={{ gap: 8 }}>
      <RowGroup>
        <Row
          title={saved ? "ACGME totals" : "Start from your ACGME totals"}
          detail={
            saved
              ? `From ${dateTitleIn(saved.asOf, today)}, typed by you. Update or clear them here.`
              : "Optional. For cases that are on ACGME and not in Gas."
          }
          hint="Opens a sheet with one number for each minimum."
          disabled={!loaded || !!error}
          onPress={open}
        />
      </RowGroup>
      {cleared && !saved && cleared.recoveries === startingTotalsStore.recoveries ? (
        <Toast
          message="ACGME totals cleared."
          // Put back, the message goes with `saved`; refused by the phone, it stays to be tapped again.
          onUndo={() => void startingTotalsStore.update((now) => now ?? cleared.totals).catch(() => {})}
        />
      ) : null}
      {draft ? (
        <CaseEditorSheet
          title="Totals ACGME shows today"
          dirty={draft.asOf !== null || JSON.stringify(typedCounts(draft.typed)) !== JSON.stringify(saved?.counts ?? {})}
          onCancel={() => setDraft(null)}
          actions={<AsyncButton title="Save totals" action={save} />}
        >
          <Txt>Read the numbers on ACGME and type them now. Leave a number blank if you do not have it; 0 means none.</Txt>
          {saved ? (
            <Txt muted>{`These are from ${dateTitleIn(saved.asOf, today)}. The date goes with every number, so check them all.`}</Txt>
          ) : null}
          <Field
            label="Day ACGME showed these (YYYY-MM-DD)"
            value={day}
            onChange={(text) => setDraft({ ...draft, asOf: text === today ? null : text })}
          />
          {reason(badDate)}
          {requirements.map(([, title, minimum, id]) => (
            <View key={id} style={{ gap: 4 }}>
              <Field
                label={`${title} (minimum ${minimum})`}
                value={draft.typed[id] ?? ""}
                onChange={(text) => setDraft({ ...draft, typed: { ...draft.typed, [id]: text } })}
                keyboard="number-pad"
                accessoryId={keyboardDoneId(DONE)}
              />
              {reason(problems[id])}
            </View>
          ))}
          {saved ? <AsyncButton title="Clear these totals" busyTitle="Clearing…" subtle danger action={clear} /> : null}
          <KeyboardDone id={DONE} />
        </CaseEditorSheet>
      ) : null}
    </View>
  );
}
