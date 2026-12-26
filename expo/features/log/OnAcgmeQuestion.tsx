/** S-353: the question before cases from a list or from the older log are added (content/acgme/onAcgme.ts). */
import React from "react";
import { View } from "react-native";
import { Choice } from "../../components/ui";
import { ANSWERS, type Answer } from "../../content/acgme/onAcgme";
import { optionLabelCap, wordFitCap } from "../../content/toolLive";
import { WholeTxt } from "./WholeTxt";

/**
 * `n` cases in all, `here` of them in Gas already and ready to file (S-516); `doubt`, the line on those that stay to
 * finish also after Yes (S-518).
 */
export function OnAcgmeQuestion({
  n,
  here = 0,
  doubt = "",
  answer,
  onAnswer,
}: {
  n: number;
  here?: number;
  doubt?: string;
  answer: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const one = n === 1;
  // Some says nothing about one case, unless it was the answer when there were more.
  const options = ANSWERS.filter((a) => a !== "Some" || !one || answer === a);
  const label = `${one ? "Is this" : "Are these"} completely logged on ACGME?`;
  return (
    <View style={{ gap: 8 }}>
      <Choice
        label={label}
        options={options}
        display={(a) => (one && a === "Yes, all" ? "Yes" : a)}
        value={answer}
        onChange={(a) => onAnswer(a as Answer)}
        labelCap={(row, size) => optionLabelCap(options, row, size)}
        titleCap={(row, size) => wordFitCap([label], row, size)}
      />
      <WholeTxt muted role="secondary">
        Gas has not checked ACGME, so it takes your word. It never offers to file the cases you say are there.
      </WholeTxt>
      {here ? (
        <WholeTxt muted role="secondary">
          {`This is about ${n > here ? `the ${n - here} to add and ` : ""}${here} already in Gas, under Ready to file. No leaves ${here === 1 ? "it" : "them"} there.`}
        </WholeTxt>
      ) : null}
      {doubt ? <WholeTxt muted role="secondary">{doubt}</WholeTxt> : null}
    </View>
  );
}
