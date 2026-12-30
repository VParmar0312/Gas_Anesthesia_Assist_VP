/**
 * One case in the wrap-up sheet (WrapUp.tsx, which holds the answers): the check of a case that owes nothing, the folded
 * row of an answered one, or its open questions as chips. A plain function, not a component: it keeps no state, and the
 * sheet draws what it returns in its own tree (T-C3.2, moved out for the features/log 400-line cap).
 * C3.4 (Advance): when a case folds to its one row, or opens again, what is under it takes its place at once and the new look
 * rises into its own. The old one is not kept: it is the taller, and would lie over the cases below.
 */
import React from "react";
import { View } from "react-native";
import { Button, Check, MotionAdvance, Row, Txt } from "../../components/ui";
import { feel } from "../../services/haptics";
import { IncludeValues, withValues } from "./IncludeValues";
import { questionSpot, rowSpot, type useSpots } from "./useReadNext";
import {
  wrapUpFolded,
  wrapUpIncludable,
  type wrapUpPlan,
  wrapUpShownValues,
  wrapUpSuggestedHint,
  wrapUpSummary,
  wrapUpToggle,
  wrapUpTypes,
  type WrapAnswer,
  type WrapCard,
  type WrapQuestion,
} from "./wrapUpModel";

/** What the sheet hands its rows: the plan, the resident's answers and checks, and what a tap does. */
type RowState = {
  plan: ReturnType<typeof wrapUpPlan>;
  included: ReadonlySet<string>;
  setIncluded: (change: (all: ReadonlySet<string>) => ReadonlySet<string>) => void;
  answers: Record<string, WrapAnswer[]>;
  reopened: ReadonlySet<string>;
  reopen: (id: string, on: boolean) => void;
  chosen: (id: string, field: string) => string[];
  choose: (id: string, q: WrapQuestion, option: string) => void;
  /** The way to the case's own page, for a detail no chip gives. */
  casePage: (c: WrapCard) => React.ReactNode;
  /** Where VoiceOver can be moved to once a case has folded; while it runs (`listening`) nothing moves. */
  at: ReturnType<typeof useSpots>["at"];
  listening: boolean;
};

export function wrapUpRow({ plan, included, setIncluded, answers, reopened, reopen, chosen, choose, casePage, at, listening }: RowState) {
  const look = (c: WrapCard) => {
    // A case that owes nothing: one check on its row; the Log takes it only once checked (never logged unseen). Fix
    // pass: the selection circle (Check round), and a hint that states the case's state; the footer alone says to check
    // it. Fix pass 5: only a case the Log can take (wrapUpIncludable); one that asks nothing yet is not ready (a problem
    // no question asks) names its case page instead.
    if (!c.questions.length && !wrapUpIncludable(c, plan.ready))
      return (
        <View key={c.id} style={{ gap: 4, paddingTop: 12 }}>
          <View style={{ gap: 2, paddingHorizontal: 16 }}>
            <Txt bold>{c.title}</Txt>
            <Txt muted role="secondary">
              Needs a detail typed in on its case page.
            </Txt>
          </View>
          {casePage(c)}
        </View>
      );
    if (wrapUpIncludable(c, plan.ready))
      return (
        <View key={c.id} style={{ paddingHorizontal: 16 }}>
          <Check
            flat
            round
            label={`Log ${c.title}. It owes nothing.`}
            labelNode={
              <View style={{ gap: 2 }}>
                <Txt>{c.title}</Txt>
                <Txt muted role="secondary">
                  {included.has(c.id) ? "Owes nothing. Logged when you tap Log." : "Owes nothing."}
                  {wrapUpSuggestedHint(c.values, included.has(c.id))}
                </Txt>
              </View>
            }
            checked={included.has(c.id)}
            onPress={() => {
              feel("answerChosen");
              setIncluded((all) => wrapUpToggle(all, c.id));
            }}
          />
          {/* S-179: what the Log would file, so no value is logged unseen; a suggested value says so (D-51). */}
          <IncludeValues values={c.values} />
        </View>
      );
    const summary = wrapUpSummary(c, answers[c.id]);
    const shown = wrapUpShownValues(plan.cases.find((x) => x.id === c.id));
    // Fix pass (native feel): an answered case's mark is a status, a plain checkmark in the row's muted ink (Row's
    // icon), never the circle or the accent of the include control above, so only that control reads as tappable.
    if (wrapUpFolded(c.id, plan.ready, reopened))
      return withValues(
        <Row
          key={c.id}
          title={summary}
          icon="tick"
          expanded={false}
          label={`${summary}. Ready to log.`}
          hint="Shows its questions again."
          onPress={() => reopen(c.id, true)}
        />,
        shown,
      );
    return (
      <View key={c.id} style={{ gap: 12, paddingBottom: 12 }}>
        {withValues(reopened.has(c.id) && plan.ready.includes(c.id) ? (
          <Row
            title={summary}
            icon="tick"
            expanded
            label={`${summary}. Ready to log.`}
            hint="Folds it to one row."
            onPress={() => reopen(c.id, false)}
          />
        ) : (
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <Txt bold>{c.title}</Txt>
          </View>
        ), shown)}
        {c.questions.map((q) => {
          const values = chosen(c.id, q.field);
          return (
            <View key={q.field} style={{ gap: 8, paddingHorizontal: 16 }}>
              {/* Fix pass (typography): the question in the label role, the text colour; only the help under it is grey. */}
              <View ref={at(questionSpot(c.id, q.field))} collapsable={false}>
                <Txt role="label">{q.question}</Txt>
              </View>
              {!q.options.length ? (
                <Txt muted role="secondary">
                  Type it on the case page.
                </Txt>
              ) : null}
              {q.options.length > 0 && q.hint ? (
                <Txt muted role="secondary">
                  {q.hint}
                </Txt>
              ) : null}
              {q.options.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {q.options.map((o) => (
                    <Button
                      key={o}
                      title={o}
                      subtle
                      wrap
                      selected={values.includes(o)}
                      label={`${c.title}: ${q.question} ${o}`}
                      onPress={() => choose(c.id, q, o)}
                    />
                  ))}
                </View>
              ) : null}
              {q.options.length > 0 && q.allowOther ? (
                <Txt muted role="secondary">
                  Not listed? Type it on the case page.
                </Txt>
              ) : null}
            </View>
          );
        })}
        {wrapUpTypes(c, plan.ready) ? casePage(c) : null}
      </View>
    );
  };
  const row = (c: WrapCard) => {
    const folded = wrapUpFolded(c.id, plan.ready, reopened);
    return (
      <MotionAdvance key={c.id} id={folded ? "folded" : "open"} leaves={false} instant={listening}>
        {folded ? (
          <View ref={at(rowSpot(c.id))} collapsable={false}>
            {look(c)}
          </View>
        ) : (
          look(c)
        )}
      </MotionAdvance>
    );
  };
  return row;
}
