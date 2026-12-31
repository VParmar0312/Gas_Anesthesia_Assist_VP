import React, { useState, type ComponentProps, type ComponentRef, type ReactNode } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import { AX1, lineFor, typeScale } from "../../constants/theme";
import { CHIP_INSET, titleFitCap } from "../../content/toolLive";
import { Answers } from "./Answers";
import { Button } from "./Button";
import { Row, RowGroup } from "./Row";
import { s } from "./styles";
import { useGlove, useTheme } from "./theme";
import { largeContent, Txt } from "./Txt";
/** Y-08: "system" shows as "System"; for stored option values that are lower-case words, never for units. */
export const sentence = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export function Choice({
  label,
  options,
  value,
  onChange,
  display = (option: string) => option,
  expanded,
  trailing,
  labelCap,
  titleCap,
  list = false,
  onOpen,
  answers = false,
  optionBox,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  /** Y-08: how an option reads on screen; the stored value stays as it is. */
  display?: (option: string) => string;
  /**
   * U3.2 fix (S-082, B-10): for an option that opens more choices instead of being one (Start a case's third day
   * chip), whether what it opens is open, so VoiceOver says "expanded" or "collapsed"; undefined for every other one.
   */
  expanded?: (option: string) => boolean | undefined;
  /**
   * U3.8 fix (touch): a control drawn after the options on the same row that is not one of them, such as the case
   * month's Earlier disclosure, so it can look unlike the selectable chips.
   */
  trailing?: ReactNode;
  /**
   * U4.6 fix 7 (typography): the largest text scale for the option labels, given the options row's width (pt) and the
   * labels' font size (pt), so a label wraps only between words (the calculator's optionLabelCap). Unset: from AX1,
   * the largest that keeps every word whole, never under AX1.
   */
  labelCap?: (rowWidth: number, fontSize: number) => number | undefined;
  /**
   * U4.6 fix 8 (typography): the same for the choice's own label (bold, 16 pt), so "Concentration unit" wraps between
   * its words at the largest sizes. Unset: no cap.
   */
  titleCap?: (rowWidth: number, fontSize: number) => number | undefined;
  /** S-205: a long set of options as one grouped list, a tick on the chosen row, instead of a stack of chips. */
  list?: boolean;
  /** S-682: given, a list is folded to its chosen row, and a tap on that row calls this to show every option. */
  onOpen?: () => void;
  /** C2.2: two short answers as one two-segment control beside the label, with an unanswered state. */
  answers?: boolean;
  /** S-742: gives the box of each chip, for a page that brings the one tapped into view. Not for a list. */
  optionBox?: (option: string, box: ComponentRef<typeof View> | null) => void;
}) {
  const glove = useGlove();
  const { width, fontScale } = useWindowDimensions();
  // The options row's measured width; until it is laid out, the window less the screen's 20 pt sides.
  const [row, setRow] = useState(0);
  const large = fontScale >= AX1;
  // S-731: with no rule of its own, from AX1 a set's labels are drawn as large as its longest word has room for, as titles are.
  const fit = labelCap ?? ((room: number, size: number) => (large ? titleFitCap(options.map(display).join(" "), room - CHIP_INSET, size) : undefined));
  const cap = fit(
    row || Math.max(0, width - 40),
    glove ? typeScale.body.size : typeScale.callout.size,
  );
  const t = useTheme();
  const own = titleCap?.(row || Math.max(0, width - 40), TITLE_SIZE);
  if (answers) return <Answers label={label} options={options} value={value} onChange={onChange} display={display} />;
  return (
    <View style={{ gap: 8 }}>
      {titleCap ? (
        <Text
          {...(own
            ? Platform.OS === "web"
              ? ({ maxFontSizeMultiplier: own, dataSet: { fscap: String(own) } } as object)
              : { maxFontSizeMultiplier: own }
            : null)}
          // C1.3: a capped label is shown large on a long press with Larger Text on (iOS Large Content Viewer).
          {...(own ? largeContent(label) : null)}
          style={{
            color: t.text,
            fontSize: TITLE_SIZE,
            lineHeight: lineFor(TITLE_SIZE),
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
      ) : (
        <Txt bold>{label}</Txt>
      )}
      {list ? (
        <View onLayout={(e) => setRow(e.nativeEvent.layout.width)}>
          <RowGroup>
            {onOpen ? (
              <Row
                key="change"
                title={display(value)}
                value="Change"
                label={`${label}: ${display(value)}. Change`}
                expanded={false}
                titleMaxScale={labelCap?.(Math.max(0, (row || width - 40) - TICK_ROOM), typeScale.body.size)}
                onPress={onOpen}
              />
            ) : options.map((option) => (
              <Row
                key={option}
                title={display(option)}
                label={`${label}: ${display(option)}`}
                selected={value === option}
                // The tick at its largest and the gap before it take their room from the words.
                titleMaxScale={labelCap?.(Math.max(0, (row || width - 40) - TICK_ROOM), typeScale.body.size)}
                onPress={() => onChange(option)}
              />
            ))}
          </RowGroup>
        </View>
      ) : (
      <View
        style={s.wrap}
        onLayout={labelCap || titleCap || large ? (e) => setRow(e.nativeEvent.layout.width) : undefined}
      >
        {options.map((option) => (
          <Option
            key={option}
            box={optionBox && ((node) => optionBox(option, node))}
            title={display(option)}
            label={`${label}: ${display(option)}`}
            subtle
            selected={value === option}
            expanded={expanded?.(option)}
            wrap
            textMaxScale={cap}
            onPress={() => onChange(option)}
          />
        ))}
        {trailing}
      </View>
      )}
    </View>
  );
}

/** A chip, in a box of its own only where the page asks for it. */
function Option({ box, ...chip }: ComponentProps<typeof Button> & { box?: (node: ComponentRef<typeof View> | null) => void }) {
  if (!box) return <Button {...chip} />;
  return (
    <View ref={box} style={{ maxWidth: "100%" }}>
      <Button {...chip} />
    </View>
  );
}

/** The choice's own label: Txt bold's default (16 pt, callout). */
const TITLE_SIZE = 16;
/** A row's tick at twice its 20 pt size, and the 12 pt gap before it. */
const TICK_ROOM = 52;
