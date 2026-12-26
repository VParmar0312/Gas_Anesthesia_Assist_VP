import React, { createContext, useContext, type ReactNode } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import { textRoles } from "../constants/theme";
import { drawnUnit, useDoseRoom, useRoleProps, useRoleStyle, useTheme } from "../components/ui";
import { useMeasuredRoom } from "../components/ui/useMeasuredRoom";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { doseChipSpan, doseLineRuns, spokenIfOpened, unbreakable } from "../utils/highlight";
import { splitUse } from "./doseRows";

/**
 * S-098: around lines that end in a product ("2 mg/kg × 70 kg (…) = 140 mg IV"): only the number after the "=" takes the
 * numeral role; the numbers before it keep the body size and weight (tabular), so the product stands out.
 */
export const ProductLines = createContext(false);

/**
 * U1.6b (rule 3): one dose string on a drug page, as one flowing Text. Only the first dose range is the hero (U1.6c: a
 * range followed by a dose unit and not after a comparison sign, see doseLineParts; a weight band such as "≥ 50 kg" or
 * an inhaled agent's MAC percentage is never the hero): the numeralLarge role (22/28, tabular, no Dynamic Type cap) in
 * the bold weight, the size and weight the propofol amount line had before. Every other range on the same string
 * (maintenance, sedation, "max 4 mg", a threshold) takes the numeral role (17/25, 600, tabular), so each population row
 * has at most one hero number. Units, routes, words and the separators between doses stay
 * running text in the regular weight. A number range never breaks across lines (unbreakable), nor splits from its unit
 * or its comparison sign (U2.8c, keepDoseLine), except at the largest text sizes where the two do not fit one line (s5-a,
 * openTooLong). Style only: the text is
 * the dose string unchanged (D-12). A line cut into one row per use is drawn by DoseRows, below (S-361).
 *
 * Not numeralHero (34/41, capped at x1.3, 04 §2.4): its cap would leave the dose, the most important text on the page,
 * smaller than a later numeral from AX3 and smaller than its own unit text from AX4 (44.2 px against 57.1 and 60.7 px
 * at AX5), and 34 px would be a ninth rendered font size. With no cap the hero is 22 x scale, at every text size at least the
 * numeral (17 x scale) and the running text (16 x scale) beside it.
 *
 * U2.8c (S-080): `noHero` whenever the page shows a NumberChip (drug-1's label rows, or a chip in this line): the chip
 * is then the one focal number, so this line's first dose takes the numeral role like the rest rather than draw larger
 * than the chip. `chip`, when given, is drawn in place of the span doseChipSpan cut it from, and the rest of the line
 * runs after it, so the amount shows once (with the span read back the line is the dose string unchanged, D-12); the
 * line's text is then its accessibility label on iOS and Android, so the amount is spoken. Every
 * unit takes the unit role (400, muted) at the running text's size, as in a body line and a chip (doseLineRuns).
 */
export function DoseLine({
  text,
  noHero = false,
  chip,
}: {
  text: string;
  noHero?: boolean;
  chip?: ReactNode;
}) {
  const t = useTheme();
  const hero = useRoleStyle("numeralLarge");
  const heroProps = useRoleProps("numeralLarge");
  const numeral = useRoleStyle("numeral");
  const numeralProps = useRoleProps("numeral");
  // S-830: the hero is drawn at 700; without one the first dose takes the numeral role's 600.
  // C1.3: at accessibility sizes the line is the width this text was laid out in (useMeasuredRoom).
  const [room, onLayout] = useMeasuredRoom(useDoseRoom((noHero ? textRoles.numeral : textRoles.numeralLarge).fontSize, 16, noHero ? "600" : "700"));
  // The page's own column: a checklist row, which `room` is measured for, is 68 pt narrower.
  const wide = { ...room, column: room.line + 68 };
  const products = useContext(ProductLines);
  const span = chip ? doseChipSpan(text) : null;
  const draw = (s: string) =>
    doseLineRuns(s, room).map((p, i, runs) =>
      p.kind === "hero" && !noHero ? (
        <Text key={i} {...heroProps} style={{ ...hero, fontWeight: "700", color: t.text }}>
          {unbreakable(p.text)}
        </Text>
      ) : p.kind === "hero" || p.kind === "numeral" ? (
        <Text
          key={i}
          {...numeralProps}
          style={
            products && !runs.slice(0, i).some((r) => r.text.includes("="))
              ? { fontVariant: ["tabular-nums"] }
              : { ...numeral, color: t.text }
          }
        >
          {unbreakable(p.text)}
        </Text>
      ) : p.kind === "unit" ? (
        <Text key={i} style={{ fontWeight: "400", color: t.muted }}>
          {drawnUnit(p.text, runs[i - 1]?.text, wide)}
        </Text>
      ) : (
        p.text
      ),
    );
  const line = (
    <Text onLayout={onLayout} style={{ ...textRoles.body, color: t.text }}>
      {span ? (
        <>
          {/* U2.8c fix: the words before the chip ("≥ 50 kg: ") take the same runs as the rest of the line. */}
          {draw(span.before)}
          {chip}
          {draw(span.after)}
        </>
      ) : (
        draw(text)
      )}
    </Text>
  );
  // s5-a: a line whose doses were opened at the largest text sizes is spoken as written, without the break marks.
  // S-503: so is one with a unit held at its slash.
  const opened = Platform.OS === "web" || span ? undefined : (spokenIfOpened(text, room) ?? (text.includes("/") ? text : undefined));
  if (opened)
    return (
      <View accessible accessibilityLabel={opened}>
        {line}
      </View>
    );
  // U2.8c fix: a chip inside the line is an inline view, which iOS leaves out of a Text's spoken label, so a screen reader
  // would read the line without its amount. Wherever a chip sits in the line, the line is one element whose label is
  // its own words. The web reads the chip's text in place (DOM order), so it keeps the plain line.
  return span && Platform.OS !== "web" ? (
    <View accessible accessibilityLabel={text}>
      {line}
    </View>
  ) : (
    line
  );
}

/**
 * S-361: a dose line as one row per use (features/doseRows.ts), every row open. A row is one flowing DoseLine, so its
 * dose starts right after its use. From the largest standard text size the use sits on its own line above its dose, and
 * the space between rows grows with the text, so each use reads with its own dose. DoseLine draws every part, so
 * numbers, units and the chip look as they do in a whole line. On iOS and Android a row is one element, spoken as written.
 */
export function DoseRows({
  rows,
  noHero,
  chip,
  chipRow,
}: {
  rows: string[];
  noHero: boolean;
  chip?: ReactNode;
  /** The row the chip was cut from; -1 for none. */
  chipRow: number;
}) {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <View style={{ gap: stacked ? 8 * fontScale : 8 }}>
      {rows.map((row, i) => {
        const { use, amount } = stacked ? splitUse(row) : { use: null, amount: row };
        return (
          <View
            key={i}
            testID="dose-row"
            {...(Platform.OS === "web" ? null : { accessible: true, accessibilityLabel: row })}
          >
            {use ? <DoseLine text={use} noHero /> : null}
            <DoseLine text={amount} noHero={noHero} chip={i === chipRow ? chip : undefined} />
          </View>
        );
      })}
    </View>
  );
}
