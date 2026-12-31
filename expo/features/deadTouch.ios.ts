import RawEventEmitter from "react-native/Libraries/Core/RawEventEmitter";

/**
 * T-C3.7a (S-899): a finger that comes down on a view which React has let go and iOS has not taken off the screen yet.
 * React Native gives such a touch to no component: its target is null by then (UIManagerBinding.cpp dispatchEventToJS, "will be
 * dropped"). The renderer still names every event it is handed on this emitter first, the ones without a target too
 * (ReactFabric dispatchEvent), and leaves `target` out of theirs; that is the only place where the finger can be heard.
 * The points are the sheet's own, as those of any touch in it. Should React Native take the emitter away, nothing is heard here
 * and the rest of features/CrisisCatch.ios.tsx is as it was. tests/crisis-press-c37a.test.ts reads both files of the library.
 */
export function onDeadTouch(heard: (x: number, y: number) => void): () => void {
  const sub = RawEventEmitter?.addListener("topTouchStart", ({ nativeEvent: e }) => {
    const at = e?.changedTouches?.[0];
    if (e && e.target == null && typeof at?.pageX === "number" && typeof at.pageY === "number") heard(at.pageX, at.pageY);
  });
  return () => sub?.remove();
}
