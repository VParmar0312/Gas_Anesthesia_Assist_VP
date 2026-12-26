import React, { PropsWithChildren, useState } from "react";
import { Text, View, useWindowDimensions, type ViewStyle } from "react-native";
import { Pressable } from "../../features/Pressable";
import { Appear, useGlove, useTheme } from "../ui";
import { CheckMark, ChevronDown, ChevronUp, Eye, XMark } from "../ui/icons";
import { AX1, metrics, roles, rowFill, textRoles, typeScale } from "../../constants/theme";
import { ProvenanceTag } from "./ProvenanceTag";
import { provenance, type Provenance } from "./model";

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
  /** S-052: hold to edit. Always also reachable by a tap (the section's Edit list), B-10. */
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
  const stacked = useWindowDimensions().fontScale >= AX1;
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
  const body = (
    <View style={{ ...(stacked ? { alignSelf: "stretch" } : rowFill), gap: 4, paddingVertical: 8 }}>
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
    : { ...rowFill, flexDirection: "row", alignItems: "center", gap: 12, minHeight: min };
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {stacked ? null : (
        <View
          accessible={false}
          style={{ width: 4, borderRadius: 999, backgroundColor: suggested ? c.ink : c.line, alignSelf: "stretch" }}
        />
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <View style={stacked ? { flexDirection: "row", flexWrap: "wrap", gap: 8 } : { flexDirection: "row", alignItems: "center", gap: 8 }}>
          {kind === "do" && !suggested ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              aria-checked={checked}
              accessibilityLabel={spoken}
              onPress={onToggle}
              onLongPress={onLongPress}
              delayLongPress={onLongPress ? 500 : undefined}
              accessibilityHint={onLongPress ? "Hold to edit" : undefined}
              style={({ pressed }) => ({ ...line, opacity: pressed ? 0.75 : 1 })}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  borderWidth: 2,
                  borderColor: checked ? r.action.ink : t.muted,
                  backgroundColor: checked ? r.action.ink : t.surface,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {checked ? <CheckMark size={18} color={t.onAccent} strokeWidth={3} /> : null}
              </View>
              {body}
            </Pressable>
          ) : (
            <View
              accessible
              accessibilityLabel={spoken}
              style={line}
            >
              {kind === "know" ? (
                <View style={{ width: 28, alignItems: "center" }}>
                  <Eye size={20} color={t.muted} strokeWidth={2} />
                </View>
              ) : null}
              {body}
            </View>
          )}
          {suggested ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Accept: ${text}`}
                onPress={onAccept}
                style={({ pressed }) => ({
                  width: min,
                  height: min,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: r.action.line,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <CheckMark size={20} color={r.action.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Dismiss: ${text}`}
                onPress={onDismiss}
                style={({ pressed }) => ({
                  width: min,
                  height: min,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.line,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <XMark size={20} color={t.muted} strokeWidth={2.5} />
              </Pressable>
            </>
          ) : children ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              aria-expanded={open}
              accessibilityLabel={`Why: ${text}`}
              onPress={() => setOpen(!open)}
              style={({ pressed }) => ({
                width: min,
                height: min,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Chevron size={18} color={t.muted} strokeWidth={2} />
            </Pressable>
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
