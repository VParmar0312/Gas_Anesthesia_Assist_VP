import React from "react";
import { useRouter } from "expo-router";
import { Button } from "../components/ui";
import { AnyFinger } from "../components/ui/Pressable";
import { StaticScope } from "../components/ui/StaticScope";

/** S-041, D-74: where the Crisis chip goes, the list of crisis scenarios (each protocol one tap from it). */
export const CRISIS_LIST = "/(tabs)/or/crisis" as const;

/**
 * S-041, D-74 (owner, run 139: "Have a single crisis chip which opens into the various crisis scenarios"): one Crisis
 * chip replaces the seven protocol chips, on Today's bottom tools row and on the OR tab. It keeps the danger tone
 * (subtle danger, Y-15) so it stands apart from the other tools, and the 48 pt button minimum (B-11). The spoken name
 * starts with the visible word (WCAG 2.5.3). C3.1: static, so it never depends on the motion engine; its press is a dim.
 */
export function CrisisChip() {
  const router = useRouter();
  return (
    <StaticScope>
      <AnyFinger.Provider value>
      <Button
        subtle
        danger
        title="Crisis"
        label="Crisis scenarios"
        hint="Opens the list of crisis protocols; each opens with one tap."
        onPress={() => router.push(CRISIS_LIST)}
        once
      />
      </AnyFinger.Provider>
    </StaticScope>
  );
}
