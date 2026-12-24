/**
 * D-32a: the seven ACGME anesthesia types as a wrapping row of toggle chips with short labels, instead of seven
 * full-width checkboxes. Each chip is a Button, so it keeps the 48 pt (64 pt in glove mode) target and reads its full
 * name to screen readers.
 */
import React from "react";
import { View } from "react-native";
import { Button, Txt } from "../components/ui";
import { AnesthesiaType, anesthesiaTypes } from "../content/acgme/caseModel";

export const shortLabel: Record<AnesthesiaType, string> = {
  General: "General",
  "MAC / sedation": "MAC",
  Spinal: "Spinal",
  Epidural: "Epidural",
  "Combined spinal-epidural": "CSE",
  "Peripheral nerve block, single shot": "Block",
  "Peripheral nerve block, continuous": "Block catheter",
};

export default function TechniqueChips({
  value,
  onChange,
}: {
  value: AnesthesiaType[];
  onChange: (next: AnesthesiaType[]) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Txt size={13}>Technique</Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {anesthesiaTypes.map((a) => {
          const on = value.includes(a);
          return (
            <View
              key={a}
              // S-247: a minimum, as React Native keeps the first percent basis when an iPhone Duo folds.
              style={{ flexGrow: 1, flexBasis: 0, minWidth: "30%" }}
              accessibilityLabel={a}
            >
              <Button
                subtle
                selected={on}
                title={shortLabel[a]}
                onPress={() =>
                  onChange(on ? value.filter((x) => x !== a) : [...value, a])
                }
              />
            </View>
          );
        })}
      </View>
    </View>
  );
}
