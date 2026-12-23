/** S-353: the question before cases from a list or from the older log are added (content/acgme/onAcgme.ts). */
import React from "react";
import { View } from "react-native";
import { Choice, Txt } from "../../components/ui";
import { ANSWERS, type Answer } from "../../content/acgme/onAcgme";

/** `n` cases to add; `kept`, how many of the list are in Gas already, so the answer is not about them. */
export function OnAcgmeQuestion({
  n,
  kept = 0,
  answer,
  onAnswer,
}: {
  n: number;
  kept?: number;
  answer: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const one = n === 1;
  return (
    <View style={{ gap: 8 }}>
      <Choice
        label={`${one ? "Is this" : "Are these"} completely logged on ACGME?`}
        // Some says nothing about one case, unless it was the answer when there were more.
        options={ANSWERS.filter((a) => a !== "Some" || !one || answer === a)}
        display={(a) => (one && a === "Yes, all" ? "Yes" : a)}
        value={answer}
        onChange={(a) => onAnswer(a as Answer)}
      />
      <Txt muted size={13}>
        Gas has not checked ACGME, so it takes your word. It never offers to file the cases you say are there.
      </Txt>
      {kept ? (
        <Txt muted size={13}>
          {`This is only about the ${n} to add. ${kept} already in Gas ${
            kept === 1
              ? "stays as it is, and Gas still offers to file it if it is"
              : "stay as they are, and Gas still offers to file any that are"
          } ready.`}
        </Txt>
      ) : null}
    </View>
  );
}
