import React from "react";
import { Text, View } from "react-native";
import { PressableScale } from "../ui/PressableScale";
import { roleProps, useTheme } from "../ui";
import { largeContent } from "../ui/Txt";
import { Icon } from "../ui/Icon";
import { evidenceLevels, roles, textRoles, type EvidenceLevel } from "../../constants/theme";

/**
 * Evidence strength (04 §5.8; ADR-005 §7, D-23): bars, word and colour together. "Sources differ" (D-52) replaces
 * the level and is never hidden. Rose is never used here.
 */
export function EvidenceBadge({
  level,
  differ = false,
  year,
  onPress,
}: {
  level: EvidenceLevel;
  differ?: boolean;
  year?: string;
  onPress?: () => void;
}) {
  const t = useTheme();
  const e = evidenceLevels[level];
  const c = differ ? roles(t).caution : t.tones[e.tone];
  const word = differ ? "Sources differ" : year ? `${e.label} · ${year}` : e.label;
  return (
    <PressableScale
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={differ ? "Sources differ" : e.spoken}
      disabled={!onPress}
      // Off is its normal state where it opens nothing, so it keeps its look.
      restOpacity={1}
      onPress={onPress}
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        // A tappable chip keeps the 48-pt target (B-11); a static one stays compact.
        ...(onPress ? { minHeight: 48, minWidth: 48 } : null),
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: c.fill,
      }}
    >
      {/* U2.3c (D-60): "Sources differ" is a caution, so its amber word follows the caution icon. */}
      {differ ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
          <Icon name="caution" size={16} color={c.ink} />
        </View>
      ) : null}
      {!differ && e.bars ? (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2 }}>
          {[1, 2, 3].map((n) => (
            <View
              key={n}
              style={{ width: 3, height: 4 + n * 3, borderRadius: 999, backgroundColor: n <= e.bars ? c.ink : c.line }}
            />
          ))}
        </View>
      ) : null}
      {/* C1.3: the label's cap (x2): the word is shown large on a long press with Larger Text on. */}
      <Text {...roleProps("label")} {...largeContent(word)} style={{ ...textRoles.label, color: c.ink }}>
        {word}
      </Text>
    </PressableScale>
  );
}
