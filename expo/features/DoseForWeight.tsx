import React, { useId, useState } from "react";
import { View } from "react-native";
import { Field, Notice } from "../components/ui";
import { useDoseForWeight } from "../services/doseForWeight";
import { DoseRows, ProductLines } from "./DoseLine";
import { doseLinesFor, sharedWeightIsAdult, weightError, WEIGHT_BASIS, WEIGHT_FIELD, WEIGHT_TOOL } from "./doseFor";
import type { DrugPage } from "./drugPage";
import { KeyboardDone, keyboardDoneId } from "./KeyboardDone";
import { SharedValueChip, useSharedValues } from "./SharedValueChips";

/**
 * S-098: a weight field and this page's own doses per kg times that weight (features/doseFor.ts). Drawn only with the
 * doseForWeight flag on (off by default; a store build and the web cannot turn it on) and on a page in the weight-basis
 * map. The weight is typed, or tapped from the body size tool's chip; never read from a case, never filled unasked,
 * never stored.
 */
export function DoseForWeight({ page }: { page: DrugPage }) {
  const on = useDoseForWeight();
  if (!on || !WEIGHT_BASIS[page.id]) return null;
  return <WeightDoses page={page} />;
}

function WeightDoses({ page }: { page: DrugPage }) {
  const [weight, setWeight] = useState("");
  // An unfinished number is not an error: the message waits until the field is left.
  const [left, setLeft] = useState(false);
  const shareOn = useSharedValues();
  const doneId = `dose-weight-${useId()}`;
  const error = left && weight.trim() ? weightError(weight) : "";
  return (
    <View testID="dose-for-weight" style={{ gap: 8 }}>
      <Field
        label={WEIGHT_FIELD.label}
        unit={WEIGHT_FIELD.unit}
        keyboard="decimal-pad"
        value={weight}
        onChange={(v) => {
          setWeight(v);
          setLeft(false);
        }}
        onBlur={() => setLeft(true)}
        accessoryId={keyboardDoneId(doneId)}
      />
      <KeyboardDone id={doneId} />
      <SharedValueChip on={shareOn && sharedWeightIsAdult()} tool={WEIGHT_TOOL} id="weight" current={weight} fill={setWeight} clear />
      {error ? <Notice error>{error}</Notice> : null}
      <View accessibilityLiveRegion="polite">
        <ProductLines.Provider value>
          <DoseRows rows={doseLinesFor(page, weight)} noHero chipRow={-1} />
        </ProductLines.Provider>
      </View>
    </View>
  );
}
