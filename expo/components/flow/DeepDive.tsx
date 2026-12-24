import React, { PropsWithChildren, useState } from "react";
import { Text, View } from "react-native";
import { Pressable } from "../../features/Pressable";
import { Appear, useTheme } from "../ui";
import { AlertCircle, ChevronDown, ChevronUp } from "../ui/icons";
import { roles, typeScale, type Role } from "../../constants/theme";

export type DeepDiveKind = "pearl" | "why" | "pitfall" | "differ";
const kinds: Record<DeepDiveKind, { word: string; role: Role }> = {
  // S-141: teal is the action, and a pearl is something to read, as Why is.
  pearl: { word: "Pearl", role: "neutral" },
  why: { word: "Why", role: "neutral" },
  pitfall: { word: "Pitfall", role: "caution" },
  differ: { word: "Sources differ", role: "caution" },
};

/**
 * The third tier (03 §5, 04 §5.9): a one-line takeaway that opens the longer text and its source. Closed by
 * default, so a page reads as glance lines first.
 */
export function DeepDive({
  kind = "why",
  takeaway,
  children,
}: PropsWithChildren<{ kind?: DeepDiveKind; takeaway: string }>) {
  const [open, setOpen] = useState(false);
  const t = useTheme();
  const k = kinds[kind];
  const c = roles(t)[k.role];
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${k.word}: ${takeaway}`}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 48,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        {/* U2.3c (D-60): a pitfall or a disagreement between sources is a caution, so its amber word follows the
            caution icon; colour is never the only signal. */}
        {k.role === "caution" ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
            <AlertCircle size={18} color={c.ink} strokeWidth={2} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: typeScale.subhead.size, lineHeight: typeScale.subhead.line }}>
            <Text style={{ color: c.ink, fontWeight: "700" }}>{k.word} </Text>
            {takeaway}
          </Text>
        </View>
        <Chevron size={18} color={t.muted} strokeWidth={2} />
      </Pressable>
      {open ? (
        <Appear>
          <View style={{ gap: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: c.line }}>{children}</View>
        </Appear>
      ) : null}
    </View>
  );
}
