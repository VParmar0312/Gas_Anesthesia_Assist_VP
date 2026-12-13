import React, { PropsWithChildren, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Appear, useGlove, useTheme } from "../ui";
import { CheckMark, ChevronDown, ChevronUp, Eye, XMark } from "../ui/icons";
import { metrics, roles } from "../../constants/theme";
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
  tools,
  rich,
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
  tools?: React.ReactNode;
}>) {
  const t = useTheme();
  const glove = useGlove();
  const [open, setOpen] = useState(false);
  const r = roles(t);
  const c = r[provenance[from].role];
  const suggested = from === "suggested";
  const min = glove ? metrics.gloveTarget : metrics.target;
  const spoken = `${text}. ${provenance[from].spoken}.`;
  const body = (
    <View style={{ flex: 1, gap: 4, paddingVertical: 8 }}>
      {rich ? (
        <View style={{ opacity: checked ? 0.6 : 1 }}>{rich}</View>
      ) : (
        <Text style={{ color: checked ? t.muted : t.text, fontSize: 16, lineHeight: 23 }}>{text}</Text>
      )}
      <ProvenanceTag from={from} detail={detail} />
    </View>
  );
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <View
        accessible={false}
        style={{ width: 4, borderRadius: 999, backgroundColor: suggested ? c.ink : c.line, alignSelf: "stretch" }}
      />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {kind === "do" && !suggested ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              aria-checked={checked}
              accessibilityLabel={spoken}
              onPress={onToggle}
              style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: min }}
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
              style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: min }}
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
                style={{
                  width: min,
                  height: min,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: r.action.line,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CheckMark size={20} color={r.action.ink} strokeWidth={2.5} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Dismiss: ${text}`}
                onPress={onDismiss}
                style={{
                  width: min,
                  height: min,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: t.line,
                  alignItems: "center",
                  justifyContent: "center",
                }}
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
              style={{ width: min, height: min, alignItems: "center", justifyContent: "center" }}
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
