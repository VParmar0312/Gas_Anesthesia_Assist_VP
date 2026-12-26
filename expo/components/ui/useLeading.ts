import { useWindowDimensions } from "react-native";
import { leading, type TypeSize } from "../../constants/theme";
import { useStaticScope } from "./StaticScope";

/**
 * C1.3 (craft program §3.2 "Type"): the line height of a one- or two-line row, label or chip at the phone's text size:
 * the iOS leading of the size below the first accessibility size (16/21 for a row's title), the reading leading from
 * AX1 up and inside a StaticScope, which the crisis routes mount from unit C3.1. No crisis route draws a Row, a Chip
 * or a CaseCard today (tests/type-rhythm.test.ts), so a crisis page's leading is unchanged either way.
 */
export function useLeading(size: TypeSize): number {
  const { fontScale } = useWindowDimensions();
  return leading(size, fontScale, useStaticScope());
}
