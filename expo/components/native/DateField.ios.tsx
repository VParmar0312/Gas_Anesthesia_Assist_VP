import React from "react";
import { NATIVE } from "../../content/native";
import { optional } from "./optional";
import { DateFieldTwin, type DateFieldProps } from "./twins";
import { useNativeOn } from "./useNativeOn";

export type { DateFieldProps } from "./twins";

type Lib = typeof import("@expo/ui/swift-ui");
// eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only after the optional-module lookup
const swiftUi = optional(NATIVE.dateField.module, () => require("@expo/ui/swift-ui") as Lib);

/**
 * C1.1 (design rule 11, S-202): the system's date picker (@expo/ui, SwiftUI). Its popover opens above the lock cover,
 * so a private screen uses it only after the app-switcher check of the unit that turns it on. With the switch off or
 * on a binary without the module, the React date control handed over as children is drawn.
 */
export function DateField(props: DateFieldProps) {
  const on = useNativeOn("dateField");
  const lib = on ? swiftUi() : null;
  if (!lib) return <DateFieldTwin {...props} />;
  const { label, value, onChange, min, max } = props;
  return (
    <lib.Host matchContents>
      <lib.DatePicker
        title={label}
        selection={value}
        range={min || max ? { start: min, end: max } : undefined}
        displayedComponents={["date"]}
        onDateChange={onChange}
      />
    </lib.Host>
  );
}
