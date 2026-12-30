import React, { PropsWithChildren, useState } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import { PressableScale } from "../ui/PressableScale";
import { Appear, MotionComplete, MotionFold, useGlove, useTheme } from "../ui";
import { Icon, type IconName } from "../ui/Icon";
import { ACCESSIBILITY_SCALE } from "../ui/Row";
import { useNumeralFace } from "../ui/NumeralFace";
import { useDoseRoom } from "../ui/Txt";
import { useMeasuredRoom } from "../ui/useMeasuredRoom";
import { openDoses, spokenIfOpened } from "../../utils/highlight";
import { AX1, metrics, roles, rowFill, textRoles, tube, typeScale } from "../../constants/theme";
import { Fraction } from "./Fraction";
import { Rail } from "./Rail";
import { sectionLabel, sectionLabelDrawn } from "./model";
import { TurnChevron } from "./SectionMotion";

const WEB = Platform.OS === "web";
/**
 * A collapsible part of the case to-do with its progress (04 §5.2). Collapsed, it shows the next unchecked item as
 * one line; open, it shows its TodoItems and one sources line. Renders nothing when it has no items. No height
 * animation, so Reduce Motion needs no separate path; the content fades in through Appear, which honours it. C3.3: a Fold
 * that never glides, on either engine: its lines hold doses, and nothing on the page may pass over them.
 * U2.4: the chevron turns and the rail fills through components/flow/SectionMotion.tsx, which honour it too.
 * C2.7: the tube stands beside the header at the header's own height, open or closed (S-050): beside an open list its
 * float, at 0 done, stood at the list's end, off the screen.
 */
export function ChecklistSection({
  title,
  icon,
  done,
  total,
  next,
  know = 0,
  ifNeeded = 0,
  sources,
  defaultOpen = false,
  open: controlled,
  onOpenChange,
  large = false,
  filed = false,
  finishing = false,
  children,
}: PropsWithChildren<{
  title: string;
  icon?: IconName;
  done: number;
  total: number;
  /** Items to keep in mind, which have no checkbox. A section of only these is drawn, with their count. */
  know?: number;
  /** S-681: steps whose condition is not met ("If pregnant"): not counted, and named while the section is closed. */
  ifNeeded?: number;
  /** The first unchecked item, shown while collapsed. */
  next?: string;
  sources?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** U4.2 (S-086): in the OR tab's in-room view the header keeps the glove target (64 pt) whether or not glove mode is on. */
  large?: boolean;
  /** C2.7: a section of a filed case, which is past counting: its tube keeps its level, with no float. */
  filed?: boolean;
  /** C3.3 (Complete): its last line was just ticked and it is held open; until it folds, a check that pops stands for the count. */
  finishing?: boolean;
}>) {
  const t = useTheme();
  // C1.3: a count takes the screen's numeral face (NumeralFace).
  const face = useNumeralFace();
  const [nextRoom, onNextLayout] = useMeasuredRoom(useDoseRoom(textRoles.secondary.fontSize, textRoles.secondary.fontSize, "400"));
  const glove = useGlove();
  // S-275: at large text the count sits under the title, as Row stacks; beside it the two were drawn over each other.
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  const bare = fontScale >= AX1;
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  if (!total && !know && !ifNeeded) return null;
  const complete = total > 0 && done >= total;
  const r = roles(t);
  const ink = complete ? r.success.ink : t.text;
  // Progress is included in the spoken button label. The fraction is a visual duplicate.
  const fraction = <Fraction done={done} total={total} silent />;
  const count = total ? (
    <MotionComplete
      // At the largest sizes the count is the section's only progress, so it stays.
      done={finishing && complete && !bare}
      // Under the title the column would stretch it, and it would pop from the column's middle.
      style={stacked ? { alignSelf: "flex-start" } : undefined}
      count={fraction}
      check={
        // In the count's own room, so nothing beside it moves.
        <View style={{ alignSelf: "flex-start", alignItems: "center", justifyContent: "center" }}>
          <View style={{ opacity: 0 }}>{fraction}</View>
          <View style={{ position: "absolute" }}>
            <Icon name="tick" color={r.success.ink} weight="semibold" scale={fontScale} />
          </View>
        </View>
      }
    />
  ) : (
    <Text
      accessible={false}
      aria-hidden
      style={{
        color: t.muted,
        fontSize: typeScale.subhead.size,
        lineHeight: typeScale.subhead.line,
        fontWeight: "600",
        fontVariant: ["tabular-nums"],
        ...face,
      }}
    >
      {know ? `${know} to know` : ""}
    </Text>
  );
  return (
    <View
      style={{
        flexDirection: "row",
        gap: tube.gap,
        padding: 12,
        // S-424: from AX1 no rail, whose progress the count says in words, and the words take the page's whole column.
        ...(bare ? { paddingHorizontal: 8, marginHorizontal: -8 } : null),
        borderRadius: 22,
        // U3.3 third fix pass (density, 04 §2.5 rule 2): a fill and no border, never both. C2.3 (S-859): the palette's edge
        // in increased contrast and OR-dim, as on Card and Panel.
        backgroundColor: t.surface,
        borderWidth: t.containerEdge,
        borderColor: t.line,
      }}
    >
      {bare ? null : (
        <Rail
          done={done}
          total={total}
          length={glove || large ? metrics.gloveTarget : metrics.target}
          float={!filed}
          full={filed && complete}
        />
      )}
      <MotionFold gap={4} style={{ flex: 1 }}>
        {/* S-886 (4): in a row the count is part of the button, before its chevron, as a Row's value is. */}
        <View style={{ flexDirection: stacked ? "column" : "row", alignItems: stacked ? "stretch" : "center", gap: stacked ? 0 : 8 }}>
          <PressableScale
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            aria-expanded={open}
            accessibilityLabel={sectionLabel(title, done, total, know)}
            aria-label={WEB ? sectionLabelDrawn(title, done, total, know) : undefined}
            onPress={() => {
              setOwn(!open);
              onOpenChange?.(!open);
            }}
            style={{
              ...(stacked ? null : rowFill),
              minHeight: glove || large ? metrics.gloveTarget : metrics.target,
              justifyContent: "center",
              gap: 2,
            }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              {icon ? <Icon name={icon} color={ink} weight="medium" /> : null}
              <Text
                style={{
                  flex: 1,
                  color: ink,
                  fontSize: typeScale.body.size,
                  lineHeight: typeScale.body.line,
                  fontWeight: "600",
                }}
              >
                {title}
              </Text>
              {/* A browser reads the title and the count beside it as one run of letters, "case0/3": a space of no size parts them. */}
              {WEB ? <Text aria-hidden style={{ position: "absolute" }}>{" "}</Text> : null}
              {stacked ? null : count}
              <TurnChevron open={open} color={t.muted} />
            </View>
          </PressableScale>
          {stacked ? count : null}
        </View>
        {!open && !complete && next ? (
          <Text
            // S-421: whole at large text, as on a case card: one line held "Next: Cefazol…", and could cut a dose.
            numberOfLines={stacked ? undefined : 1}
            onLayout={onNextLayout}
            // Spoken as written where a dose was opened at its unit (as every other openDoses site; the web reads the text).
            accessibilityLabel={Platform.OS === "web" ? undefined : spokenIfOpened(`Next: ${next}`, nextRoom)}
            style={{ ...textRoles.secondary, color: t.muted }}
          >
            {/* C1.3: at the largest text sizes a dose in the next step stays with its unit ("Cefazolin 2" / "g IV"). */}
            Next: {openDoses(next, nextRoom)}
          </Text>
        ) : !open && ifNeeded ? (
          <Text style={{ ...textRoles.secondary, color: t.muted }}>
            {ifNeeded === 1 ? "1 more if it applies" : `${ifNeeded} more if they apply`}
          </Text>
        ) : null}
        {open ? (
          <Appear>
            <View style={{ gap: 4 }}>
              {children}
              {sources ? (
                <Text
                  style={{
                    color: t.muted,
                    fontSize: typeScale.caption.size,
                    lineHeight: typeScale.caption.line,
                    paddingTop: 4,
                  }}
                >
                  Sources: {sources}
                </Text>
              ) : null}
            </View>
          </Appear>
        ) : null}
      </MotionFold>
    </View>
  );
}
