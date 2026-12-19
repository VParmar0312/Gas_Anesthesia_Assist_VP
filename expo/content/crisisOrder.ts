/**
 * S-145 (owner item GAS2-S2-13, default (a)): at the accessibility text sizes the Crisis chip moves up the first screen,
 * so it stays reachable without scrolling. Below AX1 the order is unchanged. The threshold is AX1, the same one the text
 * roles (roleStyle) and the case card use, so every large-text change starts at the same size.
 *
 * Pure functions, so D-74 (exactly one Crisis chip on Today and on OR) and B-14 (crisis is never behind the lock) can be
 * checked by a unit test at any font scale.
 */
import { AX1 } from "../constants/theme";

/** What Today's first screen draws, top to bottom. */
export type TodayPart = "capture" | "next" | "pill" | "repeat" | "crisis";
/** What the OR tab draws at its top, in both views: the subtitle (meta), the Crisis chip, the primary action. */
export type OrPart = "meta" | "crisis" | "primary";
/** Where Today's one Crisis chip is drawn: under the capture bar (TodayNext) or in its own row under Repeat last. */
export type TodaySlot = "capture" | "tools";

/** True from AX1 up (useWindowDimensions().fontScale): the Crisis chip comes before the case details. */
export function crisisFirst(fontScale: number): boolean {
  return fontScale >= AX1;
}

/** Today's first screen in order. Below AX1 the chip sits under Repeat last; from AX1 it sits under the capture bar. */
export function todayFirstScreen(fontScale: number): TodayPart[] {
  return crisisFirst(fontScale)
    ? ["capture", "crisis", "next", "pill", "repeat"]
    : ["capture", "next", "pill", "repeat", "crisis"];
}

/** The OR tab's top in order. From AX1 the chip comes before the subtitle, so it is not pushed down by long text. */
export function orFirstScreen(fontScale: number): OrPart[] {
  return crisisFirst(fontScale) ? ["crisis", "meta", "primary"] : ["meta", "crisis", "primary"];
}

/**
 * Today's one Crisis chip. Under the capture bar only at AX1 and up while unlocked: the capture bar's section is private,
 * so while locked the chip keeps its own row outside the lock (B-14). Always exactly one slot (D-74).
 */
export function todayCrisisSlot(fontScale: number, locked: boolean): TodaySlot {
  return crisisFirst(fontScale) && !locked ? "capture" : "tools";
}
