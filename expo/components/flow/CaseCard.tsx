import React from "react";
import { Text, View } from "react-native";
import { PressableScale, useTheme } from "../ui";
import { AlertCircle } from "../ui/icons";
import { roles } from "../../constants/theme";
import { Rail } from "./Rail";
import { owedLine, stageRole, type CaseStage } from "./model";

/**
 * One case, at a glance (04 §5.1): when, title, up to four facts, progress, and one line saying what it needs or
 * what is next. The whole card is one button. It is given display strings only; it never holds an identifier.
 */
export function CaseCard({
  title,
  when,
  facts = [],
  done,
  total,
  stage,
  owed = [],
  next,
  size = "row",
  onPress,
}: {
  title: string;
  when?: string;
  facts?: readonly string[];
  done: number;
  total: number;
  stage: CaseStage;
  owed?: readonly string[];
  next?: string;
  size?: "hero" | "row" | "compact";
  onPress: () => void;
}) {
  const t = useTheme();
  const r = roles(t);
  const needs = owedLine(owed);
  const compact = size === "compact";
  const hero = size === "hero";
  return (
    <PressableScale
      accessibilityRole="button"
      // S-043 (WCAG 2.5.3, label in name): the card's name is its visible text, in the order it is drawn, so a Voice
      // Control user can say what they see. caseCardLabel's reordered summary failed axe on Today's hero (S-006).
      onPress={onPress}
      // U1.7: the card dims and shrinks slightly while pressed (04 §2.7 press token).
      scale
      style={{
        flexDirection: "row",
        gap: 12,
        padding: hero ? 16 : 12,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: t.line,
        backgroundColor: t.surface,
        minHeight: 48,
      }}
    >
      <Rail done={done} total={total} role={stageRole[stage]} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flex: 1 }}>
            {when && !compact ? <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>{when}</Text> : null}
            <Text
              numberOfLines={compact ? 1 : 2}
              style={{ color: t.text, fontSize: hero ? 22 : 17, lineHeight: hero ? 28 : 25, fontWeight: "700" }}
            >
              {title}
            </Text>
          </View>
          {total ? (
            <Text style={{ color: t.muted, fontSize: 15, lineHeight: 22, fontWeight: "700", fontVariant: ["tabular-nums"] }}>
              {done}/{total}
            </Text>
          ) : null}
        </View>
        {facts.length && !compact ? (
          <Text numberOfLines={1} style={{ color: t.muted, fontSize: 15, lineHeight: 22 }}>
            {facts.slice(0, 4).join(" · ")}
          </Text>
        ) : null}
        {needs ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <AlertCircle size={15} color={r.caution.ink} strokeWidth={2} />
            <Text numberOfLines={1} style={{ flex: 1, color: r.caution.ink, fontSize: 13, lineHeight: 19, fontWeight: "600" }}>
              {needs}
            </Text>
          </View>
        ) : next && !compact ? (
          // S-045: two lines, so an item that opens with its condition still shows the action after the colon.
          <Text numberOfLines={2} style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
            Next: {next}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}
