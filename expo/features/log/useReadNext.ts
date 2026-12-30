import { type ComponentRef, useCallback, useEffect, useRef } from "react";
import { AccessibilityInfo, Platform, type Text, type View } from "react-native";
import type { WrapAnswer, WrapCard } from "./wrapUpModel";

type Spot = ComponentRef<typeof Text> | ComponentRef<typeof View>;

/**
 * C3.4 (T-C3.4): the places VoiceOver can be moved to, by name. `at(name)` is the ref of one; `read(name)` moves VoiceOver to
 * it, on a phone (the web's focus stays where it is, S-280). A place that has left the screen is never cleared, so what leaves
 * by a motion, a moment after the next one of the same name came, cannot take its place away.
 */
export function useSpots() {
  const spots = useRef(new Map<string, Spot>());
  const at = useCallback(
    (name: string) => (node: Spot | null) => {
      if (node) spots.current.set(name, node);
    },
    [],
  );
  const read = useCallback((name: string) => {
    const node = spots.current.get(name);
    if (node && Platform.OS !== "web") AccessibilityInfo.sendAccessibilityEvent(node, "focus");
  }, []);
  return { at, read };
}

/**
 * What to read after a change of what is shown, from `was` to `now`: the one where the first that left stood, or the last there
 * is; when none left, the first that came. Null when nothing changed: an answer that was not saved leaves its question, and
 * VoiceOver, where they are.
 */
export function nextToRead(was: readonly string[], now: readonly string[]): string | null {
  const left = was.findIndex((name) => !now.includes(name));
  if (left < 0) return now.find((name) => !was.includes(name)) ?? null;
  return now[Math.min(left, now.length - 1)] ?? null;
}

/** The log sheet: once its questions change, VoiceOver is on the one that took the answered one's place; not as it opens. */
export function useReadNext(shown: readonly string[]) {
  const { at, read } = useSpots();
  const all = JSON.stringify(shown);
  const was = useRef(all);
  useEffect(() => {
    const next = nextToRead(JSON.parse(was.current) as string[], JSON.parse(all) as string[]);
    was.current = all;
    if (next !== null) read(next);
  }, [all, read]);
  return at;
}

/** Wrap up's places: a question's words, and the one row a case folds to. */
export const questionSpot = (id: string, field: string) => `${id} ${field}`;
export const rowSpot = (id: string) => `${id} row`;
/** Wrap up, once the case `id` has folded: the next question without an answer, below it and then from the top; else its row. */
export function afterFold(cards: readonly WrapCard[], answers: Readonly<Record<string, readonly WrapAnswer[]>>, id: string): string {
  const i = cards.findIndex((c) => c.id === id);
  for (const c of [...cards.slice(i + 1), ...cards.slice(0, i)]) {
    const q = c.questions.find((x) => !answers[c.id]?.some((a) => a.field === x.field && a.values.length));
    if (q) return questionSpot(c.id, q.field);
  }
  return rowSpot(id);
}
/** Wrap up: VoiceOver's place once an answer folds its case. `answered(id)` is said as an answer is given. */
export function useReadAfterFold(folded: (id: string) => boolean, next: (id: string) => string) {
  const { at, read } = useSpots();
  const given = useRef<string | null>(null);
  useEffect(() => {
    const id = given.current;
    given.current = null;
    if (id !== null && folded(id)) read(next(id));
  });
  const answered = useCallback((id: string) => void (given.current = id), []);
  return { at, answered };
}
