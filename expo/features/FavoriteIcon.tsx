import React, { useState } from "react";
import { Pressable } from "react-native";
import { useTheme } from "../components/ui";
import { Star } from "../components/ui/icons";
import { preferencesStore, toggleFavorite, useStore } from "../services/data";
import { feel } from "../services/haptics";
import { useLock } from "./AppLock";

/**
 * S-008 (packet 008: "header icons for favourite and note, no full-width buttons"): a star in the page's top row.
 * Filled when the page is saved. Hidden while the app is locked (B-14), like the full-width button it replaces.
 */
export function FavoriteIcon({ id }: { id: string }) {
  const t = useTheme();
  const { data: p, loaded } = useStore(preferencesStore);
  const { locked } = useLock();
  const [busy, setBusy] = useState(false);
  if (locked || !loaded) return null;
  const on = p.favorites.includes(id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? "Remove favorite" : "Save favorite"}
      accessibilityState={{ selected: on, busy }}
      accessibilityHint="Saved pages show at the foot of Today and in Library's Favorites."
      disabled={busy}
      hitSlop={4}
      onPress={async () => {
        setBusy(true);
        try {
          await toggleFavorite(id);
          feel("draftSaved");
        } catch {
          feel("saveFailed");
        } finally {
          setBusy(false);
        }
      }}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed || busy ? 0.6 : 1,
      })}
    >
      <Star
        size={22}
        // U2.3b (D-60): amber means caution, so a saved page's star is the accent colour, not amber.
        color={on ? t.accent : t.muted}
        fill={on ? t.accent : "transparent"}
        strokeWidth={2}
      />
    </Pressable>
  );
}
