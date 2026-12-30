import React, { useEffect, useState, useSyncExternalStore } from "react";
import { PressableScale } from "../components/ui/PressableScale";
import { Notice, useTheme } from "../components/ui";
import { Icon } from "../components/ui/Icon";
import { preferencesStore, toggleFavorite, useStoreSelect } from "../services/data";
import { feel } from "../services/haptics";
import type { BarAction } from "../content/barItems";
import { useLock } from "./AppLock";
import { refusedText } from "./case/undoDelete";

// The star is drawn in the screen's bar, away from its page, so what it could not save is kept here for the page.
let refused = { id: "", text: "" };
const listeners = new Set<() => void>();
const setRefused = (id: string, text: string) => {
  refused = { id, text };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const now = () => refused;

/** S-596: first on every page with the star: the sentence for a star the phone refused to save. */
export function FavoriteRefused({ id }: { id: string }) {
  const last = useSyncExternalStore(subscribe, now, now);
  useEffect(() => () => setRefused("", ""), [id]);
  return last.id === id ? <Notice error appear>{last.text}</Notice> : null;
}

/**
 * Saves or removes a page, says so by touch, and keeps what the phone refused for whoever shows it (FavoriteRefused). True once it
 * is written: a control that does not turn as the star does must then say it in words (design rule: never by touch alone).
 */
export async function switchFavorite(id: string): Promise<boolean> {
  setRefused("", "");
  try {
    await toggleFavorite(id);
    feel("draftSaved");
    return true;
  } catch (e) {
    feel("saveFailed");
    setRefused(id, refusedText(e));
    return false;
  }
}

/**
 * C2.5: the page's star, for the React icon below and for the system's own bar item (Screen's `barActions`): what it says,
 * whether the page is saved and what a press does. Null while the app is locked (B-14) and until the saved pages are read.
 */
export function useStarItem(id: string): BarAction | null {
  // Its own two facts, so a write of anything else (a recent page) does not draw the page again.
  const on = useStoreSelect(preferencesStore, (s) => s.data.favorites.includes(id));
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const { locked } = useLock();
  const [busy, setBusy] = useState(false);
  if (locked || !loaded) return null;
  return {
    key: "star",
    title: on ? "Remove favorite" : "Save favorite",
    hint: "Saved pages show at the foot of Today and in Library's Favorites.",
    icon: on ? "star.fill" : "star",
    iconOnly: true,
    selected: on,
    tint: on ? "accent" : undefined,
    busy,
    onPress: async () => {
      if (busy) return;
      setBusy(true);
      await switchFavorite(id);
      setBusy(false);
    },
  };
}

/**
 * S-008 (packet 008: "header icons for favourite and note, no full-width buttons"): a star in the page's top row.
 * Filled when the page is saved. Hidden while the app is locked (B-14), like the full-width button it replaces.
 */
export function FavoriteIcon({ id }: { id: string }) {
  const t = useTheme();
  const star = useStarItem(id);
  if (!star) return null;
  const { selected: on, busy } = star;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={star.title}
      accessibilityState={{ selected: on, busy }}
      accessibilityHint={star.hint}
      disabled={busy}
      hitSlop={4}
      restOpacity={busy ? 0.6 : 1}
      onPress={star.onPress}
      style={{
        minWidth: 44,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* U2.3b (D-60): amber means caution, so a saved page's star is the accent colour, not amber. It is filled, too. */}
      <Icon name={on ? "starred" : "star"} size={24} color={on ? t.accent : t.muted} />
    </PressableScale>
  );
}
