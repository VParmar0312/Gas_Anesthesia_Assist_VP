/**
 * S-355: the totals ACGME shows, typed once by the resident, and the row on Progress that opens them. Optional.
 * T-C3.6b: on the iPhone the sheet is a page of its own (app/starting-totals.tsx, a form sheet); on the web and Android it is
 * drawn over Progress. What is typed is in `hold`, outside the sheet: the app lock takes the sheet's parts away while Gas is
 * locked (B-14b), and Crisis the page itself.
 */
import React, { useState } from "react";
import { AccessibilityInfo, Platform, useWindowDimensions, View } from "react-native";
import { AsyncButton, Field, MotionLeave, Notice, Row, RowGroup, Toast, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { space, typeScale } from "../../constants/theme";
import {
  asOfProblem,
  startingTotals,
  totalsProblems,
  typedCounts,
  type StartingTotals,
} from "../../content/acgme/startingTotals";
import { requirements } from "../../content/cases";
import { sheetHold } from "../../content/sheetHold";
import { startingTotalsStore, useStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { dateTitleIn } from "../../utils/dayTitle";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { Refused, ShownOnAsk } from "../Refused";
import { useHeldReasons } from "./useHeldReasons";
import { sheetIsPage, useSheetDraft, useSheetOwner, useSheetPage } from "../useSheetRoute";

const titleOf = (id: string) => requirements.find(([, , , ruleId]) => ruleId === id)![1];
/** The rows from the top down. */
const ROWS = ["day", ...requirements.map(([, , , id]) => id)];
/** Why each row cannot be saved. */
const problemsOf = ({ typed }: Pick<Draft, "typed">, day: string, today: string): Record<string, string> => {
  const badDay = asOfProblem(day.trim(), today);
  return { ...(badDay ? { day: badDay } : null), ...totalsProblems(typed, titleOf) };
};
const typedFrom = (saved: StartingTotals | null): Record<string, string> =>
  Object.fromEntries(Object.entries(saved?.counts ?? {}).map(([id, n]) => [id, String(n)]));

type Draft = {
  /** Null while the day is today's, so a sheet left open past midnight follows the clock: with the day it was opened, a case
   * filed since would count twice. */
  asOf: string | null;
  typed: Record<string, string>;
  /** The reasons show from the first Save on, so a number half typed is not called wrong. */
  tried: boolean;
};
/** Offered back by Undo, until the store is erased or reset elsewhere (`recoveries`). */
type Cleared = { totals: StartingTotals | null; recoveries: number };
const hold = sheetHold<Draft, Cleared>(
  ({ asOf, typed }) =>
    asOf !== null || JSON.stringify(typedCounts(typed)) !== JSON.stringify(startingTotalsStore.snapshot().data?.counts ?? {}),
);

/** The row on Progress, what the sheet says as it closes, and the sheet itself where it is no page of its own. */
export function StartingTotalsEntry() {
  const { data: saved, loaded, error } = useStore(startingTotalsStore);
  const today = useLocalDay();
  const { open, said: cleared, drawn } = useSheetOwner(hold, "/starting-totals");
  return (
    <View style={{ gap: 8 }}>
      <RowGroup>
        <Row
          title={saved || error ? "ACGME totals" : "Start from your ACGME totals"}
          detail={
            error
              ? "Could not be read."
              : saved
              ? `From ${dateTitleIn(saved.asOf, today)}, typed by you. Update or clear them here.`
              : "Optional. For cases that are on ACGME and not in Gas."
          }
          hint="Opens a sheet with one number for each minimum."
          disabled={!loaded || !!error}
          onPress={() => open(() => ({ asOf: null, typed: typedFrom(saved), tried: false }))}
        />
      </RowGroup>
      <MotionLeave>
      {cleared && !saved && cleared.recoveries === startingTotalsStore.recoveries ? (
        <Toast
          message="ACGME totals cleared."
          // Put back, the message goes with `saved`; refused by the phone, it stays to be tapped again.
          onUndo={() => void startingTotalsStore.update((now) => now ?? cleared.totals).catch(() => {})}
        />
      ) : null}
      </MotionLeave>
      {drawn ? <TotalsSheet native={false} /> : null}
    </View>
  );
}

/** The route's page. */
export default function StartingTotalsPage() {
  useSheetPage(hold, "/log");
  return sheetIsPage() ? <TotalsSheet native /> : null;
}

function TotalsSheet({ native }: { native: boolean }) {
  const { data: saved } = useStore(startingTotalsStore);
  const today = useLocalDay();
  const { draft, live } = useSheetDraft(hold);
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  /**
   * S-897: what the last Save was refused for, said in the form: at the row it is about (`at`), which comes into view, else at the top.
   * In the footer it covered the whole form at the largest text. `n`: which try it was, so the same reason twice shows twice.
   */
  const [refused, setRefused] = useState({ at: "", why: "", n: 0 });
  // S-888 (74, 80): each wrong row is marked, its box and its reason, not the one the Save was refused for alone.
  const problems = draft?.tried ? problemsOf(draft, draft.asOf ?? today, today) : {};
  const { reasons, box } = useHeldReasons(problems, ROWS, refused.n);
  if (!draft) return null;
  const { typed } = draft;
  const day = draft.asOf ?? today;
  const set = (part: Partial<Draft>) => {
    const to = { ...draft, ...part };
    hold.change(to);
    // Put right, the refusal of a row is over: wrong again on the way to another number ("1" of "120"), it moves nothing under the
    // typing. The reason at the top stays until the next Save: gone, it would take the box being typed in up with it.
    if (refused.at && !problemsOf(to, to.asOf ?? today, today)[refused.at]) setRefused((was) => ({ ...was, at: "", why: "" }));
  };
  /** The row a Save is refused for, the first from the top that is wrong: its reason is said, and it comes into view. */
  const wrongRow = () => ROWS.find((id) => problemsOf(draft, day, today)[id]) ?? "";
  const clear = async () => {
    if (!hold.isOpen()) return;
    await startingTotalsStore.update(() => null);
    hold.done({ totals: saved, recoveries: startingTotalsStore.recoveries });
  };
  const save = async () => {
    if (!hold.isOpen()) return;
    set({ tried: true });
    const asOf = day.trim();
    const at = wrongRow();
    const why = problemsOf(draft, day, today)[at];
    if (why) throw Error(at === "day" ? why : `${titleOf(at)}: ${why}`);
    const counts = typedCounts(typed);
    if (!Object.keys(counts).length) {
      if (saved) return clear();
      throw Error("Type at least one number, or tap Cancel.");
    }
    await startingTotalsStore.update((was) => startingTotals(asOf, counts, new Date(), was));
    hold.done();
  };
  // The box over a reason, about as tall as it is drawn. Its label is too tall to come with them at the large sizes.
  const boxOver = Math.round(large ? 2 * space.lg + typeScale.body.line * fontScale : 64 * Math.max(1, fontScale));
  const reason = (key: string) => {
    const why = reasons[key];
    if (!why) return null;
    const words = (
      <Notice error appear>
        {/* The row's name may be over the view there. */}
        {large && key !== "day" ? `${titleOf(key)}: ${why.text}` : why.text}
      </Notice>
    );
    if (why.gone) return <View style={{ opacity: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>{words}</View>;
    return refused.why && refused.at === key ? <ShownOnAsk key={refused.n} ask={refused.n} over={boxOver}>{words}</ShownOnAsk> : <View>{words}</View>;
  };
  // One card of rows, each a title and a box; from the accessibility sizes each field stands by itself, box under label.
  const row = (key: string, field: React.ReactNode, why: React.ReactNode) => (
    <View key={key} style={large ? { gap: 4 } : { paddingHorizontal: space.lg, paddingBottom: why ? space.sm : 0 }}>
      {field}
      {why}
    </View>
  );
  const Rows = large ? React.Fragment : RowGroup;
  return (
    <CaseEditorSheet
      title="Totals ACGME shows today"
      nativeSheet={native}
      dirty={live && hold.worth(draft)}
      onCancel={() => hold.done()}
      actions={
        <AsyncButton
          title="Save totals"
          action={save}
          onError={(why) => {
            setRefused((was) => ({ at: why ? wrongRow() : "", why, n: was.n + 1 }));
            if (why && Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(why);
          }}
        />
      }
    >
      {refused.why && !refused.at ? <Refused key={refused.n} reason={refused.why} /> : null}
      <Txt>Read the numbers on ACGME and type them now. Leave a number blank if you do not have it; 0 means none.</Txt>
      {saved ? (
        <Txt muted>{`These are from ${dateTitleIn(saved.asOf, today)}. The date goes with every number, so check them all.`}</Txt>
      ) : null}
      <Rows>
        {row(
          "day",
          <Field
            label="Day ACGME showed these (YYYY-MM-DD)"
            inline={{ title: "Day ACGME showed these", note: "(YYYY-MM-DD)", width: 136 }}
            value={day}
            onChange={(text) => set({ asOf: text === today ? null : text })}
            wrong={problems.day}
            {...box("day")}
          />,
          reason("day"),
        )}
      </Rows>
      <Rows>
        {requirements.map(([, title, minimum, id]) =>
          row(
            id,
            <Field
              label={`${title} (minimum ${minimum})`}
              inline={{ title, note: `(minimum ${minimum})`, width: 72 }}
              value={typed[id] ?? ""}
              onChange={(text) => set({ typed: { ...typed, [id]: text } })}
              keyboard="number-pad"
              wrong={problems[id]}
              {...box(id)}
            />,
            reason(id),
          ),
        )}
      </Rows>
      {saved ? <AsyncButton title="Clear these totals" busyTitle="Clearing…" subtle danger action={clear} /> : null}
    </CaseEditorSheet>
  );
}
