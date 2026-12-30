import React, { PropsWithChildren, useState } from "react";
import { Text, View, useWindowDimensions, type AccessibilityActionEvent, type ViewStyle } from "react-native";
import { PressableScale } from "../ui/PressableScale";
import { Appear, MotionTick, useGlove, useTheme } from "../ui";
import { Icon } from "../ui/Icon";
import { AX1, lineFor, metrics, roles, rowFill, textRoles, typeScale } from "../../constants/theme";
import { ProvenanceTag } from "./ProvenanceTag";
import { provenance, type Provenance } from "./model";

/** The tick box, and the column the eye of a "know" item stands in. */
const MARK = 28;

/**
 * One line of the case to-do (04 §5.3). "do" items have a checkbox; "know" items (things to watch for) do not.
 * A suggested item shows Accept and Dismiss instead of a checkbox and is never pre-ticked (D-51).
 * `tools` takes at most two ToolChips; `children` is the longer "why" text, closed by default.
 */
export function TodoItem({
  text,
  from,
  detail,
  kind = "do",
  checked = false,
  onToggle,
  onAccept,
  onDismiss,
  onLongPress,
  tools,
  rich,
  large = false,
  children,
}: PropsWithChildren<{
  text: string;
  /** The same words with emphasis (bold doses); `text` stays the spoken label. */
  rich?: React.ReactNode;
  from: Provenance;
  detail?: string;
  kind?: "do" | "know";
  checked?: boolean;
  onToggle?: () => void;
  onAccept?: () => void;
  onDismiss?: () => void;
  /** S-052: hold to edit. Always also reachable by a tap (the section's Edit list), B-10; VoiceOver has it as an action (S-835). */
  onLongPress?: () => void;
  tools?: React.ReactNode;
  /**
   * U4.2 (S-086): a line in the OR tab's in-room view, for gloved hands: the text a size up (body, 17/25) and the
   * glove target (64 pt) whether or not glove mode is on. The caller sizes `rich` to match.
   */
  large?: boolean;
}>) {
  const t = useTheme();
  const glove = useGlove();
  // S-424: from AX1 the box and the buttons stand above and below the words, which take the whole width.
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= AX1;
  const [open, setOpen] = useState(false);
  const r = roles(t);
  const c = r[provenance[from].role];
  const suggested = from === "suggested";
  const min = glove || large ? metrics.gloveTarget : metrics.target;
  const textRole = large
    ? { ...textRoles.body, fontSize: typeScale.body.size, lineHeight: typeScale.body.line }
    : textRoles.body;
  // S-331: a line that already ends in a full stop gets no second one.
  const spoken = `${text.replace(/\.\s*$/, "")}. ${provenance[from].spoken}.`;
  // C2.P (papercuts-c2r 7): the box, the eye and the buttons stand on the first line of the words, not the middle of the
  // item. `middle` is where that line's middle is; a button taller than the space above it starts at the row's top.
  const buttons = suggested || !!children;
  const half = ((rich ? lineFor(large ? typeScale.body.size : typeScale.callout.size) : textRole.lineHeight) * fontScale) / 2;
  const top = buttons && !stacked ? Math.max(8, min / 2 - half) : 8;
  const middle = top + half;
  const markTop = stacked ? 0 : middle - MARK / 2;
  const buttonTop = stacked ? 0 : middle - min / 2;
  // S-835: an iPhone's case page has no swipe to Edit, so the line says itself that it can be edited.
  const edit = onLongPress && {
    accessibilityActions: [{ name: "edit", label: "Edit" }],
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      if (e.nativeEvent.actionName === "edit") onLongPress();
    },
  };
  const body = (
    <View style={{ ...(stacked ? { alignSelf: "stretch" } : rowFill), gap: 4, paddingTop: top, paddingBottom: 8 }}>
      {rich ? (
        rich
      ) : (
        <Text style={{ ...textRole, color: checked ? t.muted : t.text }}>{text}</Text>
      )}
      <ProvenanceTag from={from} detail={detail} />
    </View>
  );
  const line: ViewStyle = stacked
    ? { width: "100%", alignItems: "flex-start", paddingTop: 8, minHeight: min }
    : { ...rowFill, flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: min };
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {stacked ? null : (
        <View
          accessible={false}
          style={{ width: 4, borderRadius: 999, backgroundColor: suggested ? c.ink : c.line, alignSelf: "stretch" }}
        />
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <View style={stacked ? { flexDirection: "row", flexWrap: "wrap", gap: 8 } : { flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
          {kind === "do" && !suggested ? (
            <PressableScale
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              aria-checked={checked}
              accessibilityLabel={spoken}
              onPress={onToggle}
              onLongPress={onLongPress}
              delayLongPress={onLongPress ? 500 : undefined}
              accessibilityHint={onLongPress ? "Hold to edit" : undefined}
              {...edit}
              style={{ ...line}}
            >
              <MotionTick
                done={checked}
                fill={r.action.ink}
                style={{
                  width: MARK,
                  height: MARK,
                  marginTop: markTop,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: checked ? r.action.ink : t.muted,
                  backgroundColor: t.surface,
                }}
              >
                <Icon name="tick" size={16} color={t.onAccent} weight="semibold" />
              </MotionTick>
              {body}
            </PressableScale>
          ) : (
            <View
              accessible
              accessibilityLabel={spoken}
              {...edit}
              style={line}
            >
              {kind === "know" ? (
                <View style={stacked ? { width: MARK, alignItems: "center" } : { width: MARK, height: MARK, marginTop: markTop, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="watch" color={t.muted} />
                </View>
              ) : null}
              {body}
            </View>
          )}
          {suggested ? (
            <>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Accept: ${text}`}
                onPress={onAccept}
                style={{
                  width: min,
                  height: min,
                  marginTop: buttonTop,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.controlLine,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="tick" color={r.action.ink} weight="semibold" />
              </PressableScale>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Dismiss: ${text}`}
                onPress={onDismiss}
                style={{
                  width: min,
                  height: min,
                  marginTop: buttonTop,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.controlLine,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="close" color={t.muted} weight="semibold" />
              </PressableScale>
            </>
          ) : children ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              aria-expanded={open}
              accessibilityLabel={`Why: ${text}`}
              onPress={() => setOpen(!open)}
              style={{
                width: min,
                height: min,
                marginTop: buttonTop,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name={open ? "chevron-up" : "chevron-down"} color={t.muted} />
            </PressableScale>
          ) : null}
        </View>
        {tools ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 8 }}>{tools}</View> : null}
        {open && children ? (
          <Appear>
            <View style={{ gap: 8, paddingBottom: 8 }}>{children}</View>
          </Appear>
        ) : null}
      </View>
    </View>
  );
}
