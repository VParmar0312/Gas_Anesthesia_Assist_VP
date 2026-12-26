import React from "react";
import { View } from "react-native";
import { Choice } from "../../components/ui";
import type { DateOrder, DateQuestion } from "../../content/acgme/listDays";
import { optionLabelCap, wordFitCap } from "../../content/toolLive";
import { dateTitle } from "../../utils/dayTitle";
import { WholeTxt } from "./WholeTxt";

/** S-568: one question for every date of the list, on one of them. */
export function DatesQuestion({ written, days, answer, onAnswer }: DateQuestion & { answer?: DateOrder; onAnswer: (order: DateOrder) => void }) {
  const day = (order: string) => dateTitle(days.find((d) => d.order === order)!.day);
  const options = days.map((d) => d.order);
  const label = `Is ${written} ${options.map(day).join(" or ")}?`;
  return (
    <View style={{ gap: 8 }}>
      <Choice
        label={label}
        options={options}
        display={day}
        value={answer ?? ""}
        onChange={(o) => onAnswer(o as DateOrder)}
        labelCap={(row, size) => optionLabelCap(options.map(day), row, size)}
        titleCap={(row, size) => wordFitCap([label], row, size)}
      />
      <WholeTxt muted role="secondary">Gas reads every date in the list the same way.</WholeTxt>
    </View>
  );
}
