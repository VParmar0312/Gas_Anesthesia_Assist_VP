/**
 * S-179 (stranger review of a346f7c): the wrap-up include row's values, drawn after its check (WrapUp.tsx): what the one
 * Log would file, in one wrapping line, each value still suggested followed by the Suggested mark (D-51, C-28). The check
 * speaks only its own label, so the line has its own, in the confirmation card's spoken form (LogConfirmCard).
 * Fix pass (design review): one text rhythm. Every item is one 13/19 line, so a row with suggestions and a row without
 * wrap at the same 19 pt step; the mark is drawn inline at the text's size (ProvenanceTag's 28 pt minimum and 17 pt
 * caption line raised its line); each value stays whole with its mark, so a line breaks only between values.
 * Fix pass 2 (design review): no " · " separators, which hung at the end of a wrapped line ("ASA 2 ·"); values are set
 * apart by a fixed 12 pt horizontal gap (columnGap only, so the 19 pt line step is untouched), and the mark is one weight
 * lighter than a label (medium, 500) so the value stays the hero.
 * S-189: each extra row a build suggested (wrapUpExtra) is labelled ("Lines: Arterial line") and takes its own line
 * under the confirmation fields' line. Every line keeps the 12 pt gap and no separator, so none starts or ends with one.
 */
import React from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { Row, Txt, useTheme } from "../../components/ui";
import { scaledIconSize } from "../../components/ui/Icon";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { Sparkles } from "../../components/ui/icons";
import { provenance, provenanceText } from "../../components/flow/model";
import { roles, typeScale } from "../../constants/theme";
import { wrapUpExtra, wrapUpValuesSpoken, wrapUpValueText, type WrapValue } from "./wrapUpValues";

/**
 * The Suggested mark at the value text's size: the sparkle within the cap height, the word on the same 19 pt line
 * (footnote 13/19, the size and leading the secondary role draws).
 */
function SuggestedMark({ fontScale }: { fontScale: number }) {
  const ink = roles(useTheme())[provenance.suggested.role].ink;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginLeft: 4 }}>
      {/* Lucide draws within about 20 of its 24 units: a 10 pt box gives an 8 pt sparkle, under 13 pt text's 9 pt caps. */}
      <Sparkles size={scaledIconSize(10, fontScale)} color={ink} strokeWidth={2} />
      <Text style={{ color: ink, fontSize: typeScale.footnote.size, lineHeight: typeScale.footnote.line, fontWeight: "400" }}>{provenanceText("suggested")}</Text>
    </View>
  );
}

/**
 * Where the line starts: under the include row's title, past the check's circle (24 pt, grown with the text, as Check
 * draws it) and its 12 pt gap, inside the row's own 16 pt inset (`check`); under a Row's title, past its side padding,
 * its 20 pt leading icon and 12 pt gap, as Row and RowGroup's hairline place it, the icon above the title from
 * ACCESSIBILITY_SCALE (`row`); or under a bare title at the 16 pt inset (`text`).
 */
type Lead = "check" | "row" | "text";

export function IncludeValues({ values, lead = "check" }: { values: readonly WrapValue[]; lead?: Lead }) {
  const { fontScale } = useWindowDimensions();
  const icon = lead === "row" && fontScale < ACCESSIBILITY_SCALE ? scaledIconSize(20, fontScale) + 12 : 0;
  const left = lead === "check" ? scaledIconSize(24, fontScale) + 12 : 16 + icon;
  if (!values.length) return null;
  const sets = [values.filter((v) => !wrapUpExtra(v)), ...values.filter(wrapUpExtra).map((v) => [v])].filter(
    (set) => set.length,
  );
  return (
    <View
      accessible
      accessibilityLabel={wrapUpValuesSpoken(values)}
      style={{ paddingLeft: left, paddingRight: lead === "check" ? 0 : 16, paddingBottom: 8 }}
    >
      {sets.map((set) => (
        <View key={set[0].field} style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12 }}>
          {set.map((v) => (
            <View key={v.field} style={{ flexDirection: "row", alignItems: "center", flexShrink: 1 }}>
              <Txt muted role="secondary">
                {wrapUpValueText(v)}
              </Txt>
              {v.suggested ? <SuggestedMark fontScale={fontScale} /> : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * S-179 fix pass 3: a question card's head (its title, its reopened Row or its folded Row) with the values line under
 * it when a value is still suggested (wrapUpShownValues); otherwise the head alone, unchanged, so a Row stays RowGroup's
 * direct child and keeps its hairline inset.
 */
export function withValues(head: React.ReactElement, values: readonly WrapValue[]): React.ReactElement {
  if (!values.length) return head;
  return (
    <View key={head.key ?? undefined}>
      {head}
      <IncludeValues values={values} lead={head.type === Row ? "row" : "text"} />
    </View>
  );
}
