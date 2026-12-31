import React, { useEffect, useSyncExternalStore } from "react";
import { useWindowDimensions } from "react-native";
import { MessageFooter, Toast, usePageWidth } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { useGlove } from "../../components/ui/theme";
import { metrics } from "../../constants/theme";
import { createSlot } from "../../utils/slot";
import { toastFit } from "../../utils/toastFit";
import { lockedNow, useLock } from "../AppLock";
import { useToastLife } from "../useToastLife";

/** What the menu of a result did last. An object of its own each time, so the same words said again are a new message. */
const said = createSlot<{ message: string; n: number } | null>(null);
const leave = () => said.set(null);
let n = 0;

/**
 * C3.5 (T-C3.5): a result's menu saved or removed its page, and the row draws no star, so the Library says it. Not once Gas is
 * locked or out of sight: the person has gone, and the message would wait for them.
 */
export function sayStar(saved: boolean) {
  if (!lockedNow()) said.set({ message: saved ? "Saved to Favorites" : "Removed from Favorites", n: ++n });
}

/** Room for one short line at the largest text, the message's own sides with it: a result is about as tall. */
const STAR_HEIGHT = 84;

/**
 * The Library's own message, above the tab bar for as long as every message without Undo stays (utils/toastLife.ts). S-888 (53): at the
 * accessibility sizes it is one short line, no higher than STAR_HEIGHT, or on an iPhone SE it covered the result it speaks of;
 * VoiceOver says it whole.
 */
export function StarSaid() {
  const last = useSyncExternalStore(said.subscribe, said.get, said.get);
  const { locked, hidden } = useLock();
  const away = locked || hidden;
  const stays = useToastLife(last, {}, leave);
  // Gas is covered, or the Library goes: it is not said again when they come back.
  useEffect(() => (away ? leave() : undefined), [away]);
  useEffect(() => leave, []);
  const { fontScale } = useWindowDimensions();
  const width = usePageWidth();
  const target = useGlove() ? metrics.gloveTarget : metrics.target;
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const line = last && large ? last.message.split(" ")[0] : (last?.message ?? "");
  const maxScale = large ? toastFit({ message: line, cross: stays, width, fontScale, height: Math.max(STAR_HEIGHT, target + 16), target }) : undefined;
  return <MessageFooter>{last ? <Toast key={last.n} message={line} spoken={last.message} maxScale={maxScale} onClose={stays ? leave : undefined} /> : null}</MessageFooter>;
}
