/**
 * Which finger a touch event of React Native speaks of. iOS sends a view one event that holds every finger that changed in that
 * frame, also those on other views, and the event's own pageX and pageY are of any of them (TouchEventEmitter.cpp): a hand that
 * rests on the page and trembles would be read as the finger on Crisis. `targetTouches` are the fingers on the view itself.
 */
export type Finger = { identifier?: number | string; pageX: number; pageY: number };
type Touched = { nativeEvent: Finger & { changedTouches?: readonly Finger[]; targetTouches?: readonly Finger[] } };

/** The fingers that have just come down on this view. */
export const landedOn = ({ nativeEvent: e }: Touched): readonly Finger[] =>
  e.targetTouches ? (e.changedTouches ?? []).filter((c) => e.targetTouches!.some((t) => t.identifier === c.identifier)) : [e];
/** Whether a finger is on this view beside those the event tells of. */
export const othersOn = ({ nativeEvent: e }: Touched): boolean => !!e.targetTouches?.some((t) => !e.changedTouches?.some((c) => c.identifier === t.identifier));
/** The one that has, where one is enough. */
export const landed = (e: Touched): Finger => landedOn(e)[0] ?? e.nativeEvent;
/** The fingers a later event tells of. */
export const changed = ({ nativeEvent: e }: Touched): readonly Finger[] => e.changedTouches ?? [e];

/** That finger in a later event, or undefined when the event is about others. */
export function sameFinger({ nativeEvent: e }: Touched, was: Finger | null): Finger | undefined {
  if (!was) return undefined;
  if (was.identifier === undefined || !e.changedTouches) return e;
  return e.changedTouches.find((c) => c.identifier === was.identifier);
}
