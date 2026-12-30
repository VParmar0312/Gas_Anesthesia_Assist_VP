import React, { type ComponentRef, type Ref, useContext, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { Leaving } from "../ui/Pressable";
import { PressableScale } from "../ui/PressableScale";
import { Button, Field, Notice, useGlove, useTheme } from "../ui";
import { Icon } from "../ui/Icon";
import { ACCESSIBILITY_SCALE } from "../ui/Row";
import { useNumeralFace } from "../ui/NumeralFace";
import { metrics, roles, rowFill, textRoles, typeScale } from "../../constants/theme";
import { ProvenanceTag } from "./ProvenanceTag";
import { chooseAnswer, onlyThisLabel } from "./model";
import { spot } from "../../utils/tapGuard";
import type { HalfAnswer } from "../../content/answerHold";

export interface Question {
  field: string;
  question: string;
  options: string[];
  /** Every value the form accepts; undefined for a typed field. */
  allowed?: string[];
  suggested?: string;
  hint?: string;
  multi: boolean;
  allowOther: boolean;
  /** U3.3: words to show for an option whose value is not itself readable (a reopened date: "Today"). */
  labels?: Readonly<Record<string, string>>;
  /**
   * U3.3 review fix: the answers already on the case, chosen when the card opens (a reopened multi question), so adding
   * a technique keeps the ones there. An asked question leaves it unset. A chosen value that is still a suggestion is
   * marked, through `suggested` (one value) or `suggestedPicked` (D-51).
   */
  picked?: readonly string[];
  /** S-523: Done with nothing chosen is an answer too: none of them. */
  mayBeEmpty?: boolean;
  /** U3.3 fix (D-51): chosen answers that are still a suggestion; each is marked Suggested, as `suggested` is. */
  suggestedPicked?: readonly string[];
}

/**
 * One follow-up question (04 §5.5): a short question and 52-pt answers. Tapping an answer is the answer; there is
 * no Next button. A multi-answer question has Done, and beside each answer an "Only this" button that answers with
 * that one value at once (S-039, D-76: one technique in one tap). "Other" opens the remaining accepted values, or a
 * text field for a typed answer. Nothing is pre-selected: a suggested answer is only marked. A reopened question
 * starts with the case's own answers chosen (`picked`, U3.3); any of them still a suggestion keeps its mark.
 * S-272: at large text "Only this" sits close under its answer, with a wide gap before the next answer so it is not
 * taken for that one's, and the Suggested mark sits under the words, as Row stacks.
 * A typed answer saves when the field loses focus, on Return, or with "Use"; while text is typed, "Skip for now"
 * is not offered, so typed text is never dropped (Z-02b).
 * C3.4: once answered, the card is on its way out for a moment (MotionAdvance): the field it still holds answers nothing.
 * S-892: nor while its sheet asks whether to discard it. What is typed or half chosen is told to `onHalf` as it changes, and
 * `half` gives it back to a card drawn anew, after the app lock or Crisis.
 */
export function QuestionCard({
  q,
  position,
  onAnswer,
  onSkip,
  problem,
  heading,
  half,
  onHalf,
}: {
  q: Question;
  /** "1 of 3"; omitted when the questions are shown together. */
  position?: string;
  onAnswer: (values: string[]) => void;
  onSkip?: () => void;
  /** Why a typed answer may not be kept, if it may not (content/typedFields.ts typedProblem). */
  problem?: (typed: string) => string | undefined;
  /** C3.4: the question's own words, for the sheet to move VoiceOver to. */
  heading?: Ref<ComponentRef<typeof Text>>;
  half?: HalfAnswer;
  onHalf?: (half: HalfAnswer) => void;
}) {
  const t = useTheme();
  // C1.3: a count takes the screen's numeral face (NumeralFace).
  const face = useNumeralFace();
  const glove = useGlove();
  const r = roles(t);
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  const [other, openOther] = useState(half?.other ?? false);
  const [picked, setPicked] = useState<string[]>(() => [...(half?.picked ?? q.picked ?? [])]);
  const [typed, writeTyped] = useState(half?.typed ?? "");
  const typedField = !q.allowed;
  const rest = (q.allowed ?? []).filter((v) => !q.options.includes(v));
  const options = other ? [...q.options, ...rest] : q.options;
  const text = typed.trim();
  const refused = text ? problem?.(text) : undefined;
  const leaving = useContext(Leaving);
  const hold = (change: Partial<HalfAnswer>) => {
    if (!leaving) onHalf?.({ typed, picked, other, ...change });
  };
  const setOther = (on: boolean) => {
    openOther(on);
    hold({ other: on });
  };
  const setTyped = (words: string) => {
    writeTyped(words);
    hold({ typed: words });
  };
  const commitTyped = () => {
    if (leaving || !text || refused) return;
    spot.changed();
    onAnswer([text]);
  };
  const choose = (v: string, how: "toggle" | "only") => {
    const next = chooseAnswer(q, picked, v, how);
    setPicked(next.picked);
    if (!next.answer) return hold({ picked: next.picked });
    // S-416: the next question, or the entry, takes this one's place; "Other" below puts an answer where it was.
    spot.changed();
    onAnswer(next.answer);
  };
  const min = glove ? metrics.gloveTarget : 52;
  const isSuggested = (v: string) =>
    v === q.suggested || !!q.suggestedPicked?.includes(v);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        {position ? (
          <Text
            style={{
              ...textRoles.secondary,
              color: t.muted,
              fontVariant: ["tabular-nums"],
              ...face,
            }}
          >
            {position}
          </Text>
        ) : null}
        <Text
          ref={heading}
          accessibilityRole="header"
          style={{
            color: t.text,
            fontSize: typeScale.title2.size,
            lineHeight: typeScale.title2.line,
            fontWeight: "600",
          }}
        >
          {q.question}
        </Text>
        {q.hint ? (
          <Text style={{ color: t.muted, fontSize: typeScale.subhead.size, lineHeight: typeScale.subhead.line }}>
            {q.hint}
          </Text>
        ) : null}
      </View>
      <View
        accessibilityRole={q.multi ? undefined : "radiogroup"}
        style={{ gap: stacked && q.multi ? 24 : 8 }}
      >
        {options.map((v) => {
          const on = picked.includes(v);
          const row = (
            <PressableScale
              key={v}
              accessibilityRole={q.multi ? "checkbox" : "radio"}
              accessibilityState={{ checked: on }}
              aria-checked={on}
              accessibilityLabel={`${q.question} ${q.labels?.[v] ?? v}${isSuggested(v) ? ", suggested" : ""}`}
              onPress={() => choose(v, "toggle")}
              style={{
                // Beside "Only this" the answer takes the rest of the row; a single choice is a column of its own.
                ...(stacked ? null : q.multi ? rowFill : { flex: 1 }),
                minHeight: min,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 12,
                borderWidth: on ? 2 : 1,
                borderColor: on ? r.action.ink : t.controlLine,
                backgroundColor: on ? r.action.fill : t.surface,
              }}
            >
              <View
                style={{
                  flex: 1,
                  flexDirection: stacked ? "column" : "row",
                  alignItems: stacked ? "flex-start" : "center",
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    ...(stacked ? null : rowFill),
                    color: t.text,
                    fontSize: typeScale.body.size,
                    lineHeight: typeScale.body.line,
                    fontWeight: on ? "600" : "400",
                  }}
                >
                  {q.labels?.[v] ?? v}
                </Text>
                {isSuggested(v) ? <ProvenanceTag from="suggested" /> : null}
              </View>
              {on ? (
                <Icon name="tick" color={r.action.ink} weight="semibold" />
              ) : null}
            </PressableScale>
          );
          if (!q.multi) return row;
          // A sibling of the answer row, not inside it, so each is its own control for touch and the screen reader.
          return (
            <View key={v} style={{ flexDirection: stacked ? "column" : "row", gap: stacked ? 4 : 8 }}>
              {row}
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={onlyThisLabel(q.question, v)}
                onPress={() => choose(v, "only")}
                style={{
                  minHeight: min,
                  minWidth: min,
                  justifyContent: "center",
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.controlLine,
                  backgroundColor: t.surface,
                }}
              >
                <Text
                  style={{
                    color: r.action.ink,
                    fontSize: typeScale.subhead.size,
                    lineHeight: typeScale.subhead.line,
                    fontWeight: "600",
                  }}
                >
                  Only this
                </Text>
              </PressableScale>
            </View>
          );
        })}
        {q.allowOther &&
        !other &&
        (rest.length || (typedField && q.options.length)) ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`${q.question} Other`}
            onPress={() => {
              spot.changed();
              setOther(true);
            }}
            style={{
              minHeight: min,
              justifyContent: "center",
              paddingHorizontal: 16,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: t.controlLine,
              backgroundColor: t.surface,
            }}
          >
            <Text style={{ color: t.muted, fontSize: typeScale.body.size, lineHeight: typeScale.body.line }}>
              Other…
            </Text>
          </PressableScale>
        ) : null}
      </View>
      {typedField && (other || !q.options.length) ? (
        <>
          <Field
            label={`${q.question.replace(/\?$/, "")}, as on your ACGME list`}
            value={typed}
            onChange={setTyped}
            onBlur={commitTyped}
            onSubmit={commitTyped}
            autoFocus={other}
          />
          {refused ? <Notice error>{refused}</Notice> : null}
          {text && !refused ? (
            <Button
              title={`Use “${text.slice(0, 40)}”`}
              onPress={commitTyped}
            />
          ) : null}
        </>
      ) : null}
      {q.multi ? (
        <Button
          title="Done"
          disabled={!picked.length && !q.mayBeEmpty}
          onPress={() => {
            spot.changed();
            onAnswer(picked);
          }}
        />
      ) : null}
      {onSkip && !text ? (
        <Button
          title="Skip for now"
          label={`Skip for now: ${q.question}`}
          subtle
          onPress={() => {
            spot.changed();
            onSkip();
          }}
        />
      ) : null}
    </View>
  );
}
