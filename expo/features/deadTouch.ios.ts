import RawEventEmitter from "react-native/Libraries/Core/RawEventEmitter";

type Tagged = { __nativeTag?: number; children?: ArrayLike<object> };
/** The native tags of a view and of all that stands in it: a touch names the innermost one. */
export function tagsIn(view: object | null): ReadonlySet<number> {
  const tags = new Set<number>();
  const add = (v: Tagged) => {
    if (typeof v.__nativeTag === "number") tags.add(v.__nativeTag);
    Array.from(v.children ?? []).forEach(add);
  };
  if (view) add(view);
  return tags;
}

/**
 * T-C3.7a (S-899): a finger that comes down on a view which React has let go and iOS has not taken off the screen yet, or that came
 * down just before while JavaScript was busy with the save. React Native gives such a touch to no component any more. The
 * renderer still names every event on this emitter first (ReactFabric dispatchEvent), with the tag of the view under the finger
 * (simulator r17: 7 of 7 named the sheet's own Crisis), or with no `target` at all once the view is forgotten
 * (UIManagerBinding.cpp dispatchEventToJS). That is the only place where the finger can be heard.
 * `tags`: the views it may name, which are gone by now. The page under the sheet has a Crisis of its own near the same place; its
 * touches name another view, and it answers them itself.
 * The points are the sheet's own, as those of any touch in it. For `ms`, or until `heard` says that the finger was for it: the timer only
 * ends the listening. Should React Native take the emitter away, nothing is heard here and all else is as it was.
 * tests/crisis-press-c37a.test.ts reads the files of the library that this rests on.
 */
export function onDeadTouch(heard: (x: number, y: number) => boolean, tags: ReadonlySet<number>, ms: number): void {
  const sub = RawEventEmitter?.addListener("topTouchStart", ({ nativeEvent: e }) => {
    const at = e?.changedTouches?.[0];
    if (!e || (e.target != null && !tags.has(e.target))) return;
    if (typeof at?.pageX === "number" && typeof at.pageY === "number" && heard(at.pageX, at.pageY)) end();
  });
  const timer = setTimeout(() => sub?.remove(), ms);
  const end = () => {
    clearTimeout(timer);
    sub?.remove();
  };
}
