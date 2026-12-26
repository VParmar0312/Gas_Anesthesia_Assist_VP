import React, { useRef } from "react";
import { type GestureResponderEvent, Text, View, useWindowDimensions } from "react-native";
import { PressableScale, useGlove, usePageWidth, useRoleProps, useTheme } from "../ui";
import { capAt } from "../ui/Txt";
import { useNumeralFace } from "../ui/NumeralFace";
import { useLeading } from "../ui/useLeading";
import { PAGE_SIDES, useFactLines } from "../ui/useFactLines";
import { Icon } from "../ui/Icon";
import { ACCESSIBILITY_SCALE } from "../ui/Row";
import { AX1, roles, roleStyle, rowFill, textRoles, typeScale } from "../../constants/theme";
import { Rail } from "./Rail";
import { textWidthEstimate, titleFitCap } from "../../content/toolLive";
import { liftFact, textWidth } from "../../utils/factLines";
import { owedLine, stageRole, wantsSwipe, type CaseStage } from "./model";

/** S-120: the font scale from which the count moves under the title (between AX1 1.786 and xxxLarge 1.353). */
const COUNT_UNDER_SCALE = 1.6;

/**
 * C2.P (round 3, seen on the SE simulator): under this window height (an iPhone SE is 667 pt) the hero's third line of Next
 * put the foot of Today's Crisis chip under the tab bar in glove mode (14 pt) and hid more of it at 1.24x text. There it has
 * the third line only at the default size without glove mode, where the chip is whole. (From 1.35x `wrap` writes it whole.)
 */
const TALL_WINDOW = 700;

/**
 * One case, at a glance (04 §5.1): when, title, up to four facts, progress, and one line saying what it needs or
 * what is next. The whole card is one button. It is given display strings only; it never holds an identifier.
 */
export function CaseCard({
  title,
  mark,
  when,
  facts = [],
  attending,
  done,
  total,
  stage,
  owed = [],
  next,
  standing = false,
  nameAll = false,
  size = "row",
  wrap = false,
  grouped = false,
  onPress,
}: {
  title: string;
  /** S-242: the day and what separates this case from another of its name, on its own line and never cut. */
  mark?: string;
  when?: string;
  facts?: readonly string[];
  /** C2.R: the one of `facts` the hero draws beside `when` where all of them do not fit one line. */
  attending?: string;
  done: number;
  total: number;
  stage: CaseStage;
  owed?: readonly string[];
  next?: string;
  /** S-325: `next` is how the case stands, not a step: drawn as written, without "Next:". */
  standing?: boolean;
  /** S-377: every owed field is named, on as many lines as that takes (the Log tab's To finish). */
  nameAll?: boolean;
  size?: "hero" | "row" | "compact";
  /**
   * U4.1 (S-085): the facts and next lines wrap instead of ending in an ellipsis, so at large text no fact is lost and
   * the next step reads to its end (Plan: a few cards, read while preparing). Off by default: the other screens keep
   * one line of facts and two of next. S-278: at large text (Row's ACCESSIBILITY_SCALE) both wrap everywhere.
   */
  wrap?: boolean;
  /**
   * U4.1 fix (program rule 2, a border or a fill, never both): the card is drawn with its fill only, as the rows of a
   * grouped list beside it are (Plan). Off by default: the other screens keep the card's hairline border.
   */
  grouped?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  // C1.3: a count takes the screen's numeral face (NumeralFace).
  const face = useNumeralFace();
  // C1.3: the glance line (the facts) takes the iOS leading below AX1 (15/20).
  const glanceLine = useLeading(typeScale.subhead.size);
  const r = roles(t);
  const needs = owedLine(owed, nameAll);
  const compact = size === "compact";
  const hero = size === "hero";
  // U1.6 (S-013): the title takes the cardTitle role (17/25, 600; no cap at AX1 and up, GAS2-U16-1 (a)). The hero card
  // keeps title2 22/28 below AX1 and drops to the cardTitle size at AX1 and up, as screen and section titles do.
  const { fontScale, height } = useWindowDimensions();
  const glove = useGlove();
  const nextLines = hero && (height >= TALL_WINDOW || (fontScale <= 1 && !glove)) ? 3 : 2;
  // S-421: what a case needs wraps there too: "Needs: anes…" named nothing.
  const large = fontScale >= ACCESSIBILITY_SCALE;
  if (large) wrap = true;
  const cardTitle = roleStyle("cardTitle", fontScale);
  const titleStyle =
    hero && fontScale < AX1
      ? { ...cardTitle, fontSize: typeScale.title2.size, lineHeight: typeScale.title2.line }
      : cardTitle;
  // S-623: from AX1, where a title grows without limit, one with a word longer than the card is drawn a little smaller:
  // "Tonsillectomy" broke inside itself. The page's sides, the card's own and its border stand beside it.
  const page = usePageWidth() - PAGE_SIDES - 2;
  const countUnder = fontScale >= COUNT_UNDER_SCALE;
  const step = needs || compact ? needs : next;
  // C2.P (papercuts-c2r 17): there the card keeps the page's 16 pt sides, and gives them up for 8 only where a word drawn
  // in it would not fit between them (a title is judged by the estimate its cap uses, so it is never smaller for this).
  const fits = (text: string | undefined, size: number, widthOf = textWidth) =>
    (text ?? "").split(/\s+/).every((word) => widthOf(word, size) * fontScale <= page - 32);
  const wideSides =
    fits(title, cardTitle.fontSize, textWidthEstimate) &&
    [mark, ...(compact ? [] : facts)].every((text) => fits(text, typeScale.subhead.size)) &&
    [compact ? undefined : when, step].every((text) => fits(text, textRoles.secondary.fontSize));
  const side = countUnder ? (wideSides ? 16 : 8) : hero ? 16 : 12;
  const room = page - 2 * side;
  // C2.R: a wrapped facts line breaks between two facts, with no dot at either end. The page's sides, the card's own, the
  // rail and its gap stand beside it (from AX1 the card's sides alone). The hero's facts wrap too: one line cut the
  // attending inside the word (S-852 item 6).
  const wraps = wrap || hero;
  const beside = PAGE_SIDES + 2 * side + (countUnder ? 0 : 4 + 12);
  const factLines = useFactLines(beside, typeScale.subhead.size);
  const whenLines = useFactLines(beside, textRoles.secondary.fontSize);
  const allFacts = facts.slice(0, 4);
  // Below the large text sizes the hero keeps its facts on one line: where they do not fit, the attending stands beside
  // the day above the title, which has the room (a second line pushed Today's tiles under the tab bar on an iPhone SE).
  const split = hero && !large ? liftFact(allFacts, attending, when, factLines, whenLines) : undefined;
  const eyebrow = split?.when ?? when;
  const factLine = split?.line ?? allFacts.join(" · ");
  const roleTitle = useRoleProps("cardTitle");
  const titleProps = fontScale >= AX1 ? { ...roleTitle, ...capAt(titleFitCap(title, room, cardTitle.fontSize)) } : roleTitle;
  // S-120 (U1.6c): from font scale 1.6 (AX1 and up) the done/total count sits under the title instead of beside it, so
  // the title keeps the card's width and no word of it breaks mid-word. React Native web reports font scale 1, so the
  // header row also wraps: the title column keeps at least two thirds of the row, and a count too wide for the rest
  // (very large text) drops under the title there too. C2.P: under the title it follows the facts, in words, so the
  // number never stands alone with nothing to say what it counts.
  // S-462: a sideways swipe that begins and ends on the card is not a tap. Where a card can be swiped, SwipeRow takes it.
  const from = useRef<{ x: number; y: number }>(undefined);
  const press = (e: GestureResponderEvent) => {
    const at = from.current;
    from.current = undefined;
    const { pageX, pageY } = e.nativeEvent;
    // A key press has no place on the screen, so it is never a swipe.
    if (at && Number.isFinite(pageX - at.x) && wantsSwipe(pageX - at.x, pageY - at.y, { left: true, right: true })) return;
    onPress();
  };
  return (
    <PressableScale
      accessibilityRole="button"
      // S-043 (WCAG 2.5.3, label in name): the card's name is its visible text, in the order it is drawn, so a Voice
      // Control user can say what they see. caseCardLabel's reordered summary failed axe on Today's hero (S-006).
      onPressIn={(e) => (from.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })}
      onPress={press}
      // U1.7: the card dims and shrinks slightly while pressed (04 §2.7 press token).
      scale
      style={{
        flexDirection: "row",
        gap: 12,
        paddingVertical: hero ? 16 : 12,
        // s5-a (S-013): narrower sides from AX1 where a long word needs the room, as the rail below gives up its own.
        paddingHorizontal: side,
        // C1.2: a fill and no line in light and dark; the line returns with the palette's edge (increased contrast, OR-dim).
        borderCurve: "continuous",
        borderRadius: 22,
        ...(grouped ? null : { borderWidth: t.containerEdge, borderColor: t.line }),
        backgroundColor: t.surface,
        minHeight: 48,
      }}
    >
      {/* U2.3c (D-60): the amber "to finish" rail goes with the owed line and its caution icon; with nothing named as
          owed the rail is slate. */}
      {/* s5-a (S-013): from AX1 the rail is not drawn, so the title has the card's full width: beside it, "Tonsillectomy"
          broke inside itself at AX5 on a Pro Max. The rail only repeats what the card says in words. */}
      {countUnder ? null : (
        <Rail done={done} total={total} role={stageRole[stage] === "caution" && !needs ? "neutral" : stageRole[stage]} full={stage === "filed"} />
      )}
      <View style={{ flex: 1, gap: 4 }}>
        {/* U2.6b fix 3: the eyebrow ("Tomorrow") has its own full-width line above the title and count, so at the
            largest text sizes no word of it is narrower than its column ("Tomorro / w" at AX5 on a 375-point phone). */}
        <View>
        {when && !compact ? <Text style={{ ...textRoles.secondary, color: t.muted }}>{eyebrow}</Text> : null}
        <View
          style={
            countUnder
              ? { flexDirection: "column", alignItems: "flex-start", gap: 4 }
              : { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4 }
          }
        >
          <View
            style={countUnder ? { alignSelf: "stretch" } : { ...rowFill, minWidth: "66%" }}
          >
            <Text numberOfLines={compact ? 1 : 2} {...titleProps} style={{ ...titleStyle, color: t.text }}>
              {title}
            </Text>
          </View>
          {total && !countUnder ? (
            <Text
              style={{
                color: t.muted,
                fontSize: typeScale.subhead.size,
                lineHeight: typeScale.subhead.line,
                fontWeight: "600",
                fontVariant: ["tabular-nums"],
                ...face,
              }}
            >
              {done}/{total}
            </Text>
          ) : null}
        </View>
        </View>
        {mark ? (
          <Text style={{ color: t.muted, fontSize: typeScale.subhead.size, lineHeight: typeScale.subhead.line }}>{mark}</Text>
        ) : null}
        {facts.length && !compact ? (
          <Text
            numberOfLines={wraps ? undefined : 1}
            style={{ color: t.muted, fontSize: typeScale.subhead.size, lineHeight: glanceLine }}
          >
            {wraps ? factLines(factLine) : factLine}
          </Text>
        ) : null}
        {total && countUnder ? <Text style={{ ...textRoles.secondary, color: t.muted }}>{`${done} of ${total} done`}</Text> : null}
        {needs ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon name="caution" size={16} color={r.caution.ink} />
            <Text numberOfLines={nameAll || large ? undefined : 1} style={{ flex: 1, ...textRoles.secondary, color: r.caution.ink, fontWeight: "600" }}>
              {needs}
            </Text>
          </View>
        ) : standing && !compact ? (
          <Text style={{ ...textRoles.secondary, color: t.muted }}>{next}</Text>
        ) : next && !compact && wrap ? (
          // U4.1: on Plan the whole next line shows, as its facts do.
          <Text style={{ ...textRoles.secondary, color: t.muted }}>Next: {next}</Text>
        ) : next && !compact ? (
          // S-045: two lines, so an item that opens with its condition still shows the action after the colon. C2.P
          // (papercuts-c2r 3): three on the hero, whose step was cut in mid-phrase on an iPhone SE and Pro, where it fits.
          <Text numberOfLines={nextLines} style={{ ...textRoles.secondary, color: t.muted }}>
            Next: {next}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}
