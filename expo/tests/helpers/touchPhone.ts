/**
 * Fingers on a small screen, told as an iPhone tells them (S-895). Real: React Native's installed responder system
 * (ReactNativeResponder.js) and Pressability.js, which decide which control hears a press and when. Modelled: the tree of views, the
 * scroll view's answers (ScrollView.js), and iOS's events (RCTSurfaceTouchHandler.mm): one for each touched view, which holds every
 * finger that changed in that frame, while its own pageX and pageY are of any one of them (`first`). iOS promises no order, neither of
 * the fingers in `touches` nor of the views: `turned` tells either or both the other way round.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";
import { ROOT } from "./source";

type Props = Record<string, any>;
type Point = [finger: number, x: number, y: number];
const need = createRequire(join(ROOT, "package.json"));

export class Box {
  constructor(readonly name: string, public props: Props, readonly parent: Box | null, readonly rect = [0, 0, 390, 800]) {}
  contains(other: Box | null) {
    for (let b = other; b; b = b.parent) if (b === this) return true;
    return false;
  }
  measure(tell: (...n: number[]) => void) {
    const [x, y, w, h] = this.rect;
    tell(0, 0, w, h, x, y);
  }
}
class ResponderEvent {
  target: unknown;
  currentTarget: unknown;
  constructor(readonly type: string, _: unknown, readonly nativeEvent: unknown) {}
  persist() {}
}
/** What the two files ask for that belongs to the phone or to the renderer. */
const STANDS_IN: Record<string, unknown> = {
  FabricUIManager: { getFabricUIManager: () => ({ setIsJSResponder() {} }) },
  EventInternals: { setCurrentTarget: (e: ResponderEvent, t: unknown) => (e.currentTarget = t), setTarget: (e: ResponderEvent, t: unknown) => (e.target = t) },
  EventTargetInternals: { getEventTargetParent: (b: Box) => b.parent },
  NodeInternals: { getCurrentProps: (b: Box) => b.props, getNativeElementReference: (b: Box) => b },
  ReadOnlyElement: { __esModule: true, default: Box },
  ResponderEvent: { __esModule: true, default: ResponderEvent },
  ReactNativeFeatureFlags: { shouldPressibilityUseW3CPointerEventsForHover: () => false },
  SoundManager: {}, UIManager: {}, Rect: { normalizeRect: (r: unknown) => r },
  Platform: { __esModule: true, default: { OS: "ios" } },
  HoverState: { isHoverEnabled: () => false },
  "PressabilityPerformanceEventEmitter.js": { __esModule: true, default: { emitEvent() {} } },
};
const loaded = new Map<string, { exports: any }>();
const compiled = new Map<string, (...args: unknown[]) => void>();
function installed(file: string): any {
  const had = loaded.get(file);
  if (had) return had.exports;
  const module = { exports: {} as any };
  loaded.set(file, module);
  if (!compiled.has(file)) {
    const preset = [need.resolve("@react-native/babel-preset"), { enableBabelRuntime: false }];
    const { code } = need("@babel/core").transformSync(readFileSync(file, "utf8"), { filename: file, babelrc: false, configFile: false, presets: [preset] });
    compiled.set(file, new Function("module", "exports", "require", "__DEV__", code) as (...args: unknown[]) => void);
  }
  const ask = (id: string) => {
    if (basename(id) in STANDS_IN) return STANDS_IN[basename(id)];
    return id.startsWith(".") ? installed(resolve(dirname(file), id).replace(/(?<!\.js)$/, ".js")) : need(id);
  };
  compiled.get(file)!(module, module.exports, ask, false);
  return module.exports;
}
const RN = join(ROOT, "node_modules/react-native");

/** What React Native's Pressable puts on its view, beside the touch handlers the control was given. */
export function pressable(p: Props): Props {
  const Pressability = installed(join(RN, "Libraries/Pressability/Pressability.js")).default;
  const own = Object.fromEntries(Object.entries(p).filter(([k]) => /^onTouch/.test(k)));
  return { ...new Pressability({ disabled: p.disabled, onPress: p.onPress, onPressIn: p.onPressIn, onLongPress: p.onLongPress }).getEventHandlers(), ...own };
}

export function touchPhone(turned: { fingers?: boolean; views?: boolean } = {}) {
  const order = <T,>(x: T[], turn?: boolean) => (turn ? x.reverse() : x);
  // As after a start of the app. The file keeps one count of fingers for all, and two that land on one view in one frame spoil it.
  const responder = join(RN, "src/private/renderer/events/ReactNativeResponder.js");
  loaded.delete(responder);
  const { processResponderEvent } = installed(responder);
  type Down = { identifier: number; pageX: number; pageY: number; box: Box };
  const fingers = new Map<number, Down>();
  const told = ({ box: _, ...f }: Down) => f;
  const say = (box: Box, what: string, nativeEvent: object) => {
    processResponderEvent(`top${what}`, box, nativeEvent);
    for (let b: Box | null = box; b; b = b.parent) b.props[`on${what}`]?.({ nativeEvent, target: box, currentTarget: b });
  };
  const fire = (what: string, ids: number[], first = ids[0]) => {
    const changed = ids.map((i) => fingers.get(i)!);
    const gone = /End|Cancel/.test(what);
    const touches = order([...fingers.values()].filter((f) => !(gone && ids.includes(f.identifier))), turned.fingers);
    for (const box of order([...new Set(changed.map((f) => f.box))], turned.views))
      say(box, what, {
        ...told(fingers.get(first)!),
        touches: touches.map(told),
        changedTouches: changed.map(told),
        targetTouches: [...fingers.values()].filter((f) => f.box === box).map(told),
      });
    if (gone) ids.forEach((i) => fingers.delete(i));
  };
  return {
    left: () => fingers.size,
    down(list: [...Point, Box][], first?: number) {
      for (const [identifier, pageX, pageY, box] of list) fingers.set(identifier, { identifier, pageX, pageY, box });
      fire("TouchStart", list.map((l) => l[0]), first);
    },
    move(list: Point[], first?: number) {
      for (const [i, pageX, pageY] of list) Object.assign(fingers.get(i)!, { pageX, pageY });
      fire("TouchMove", list.map((l) => l[0]), first);
    },
    up: (ids: number[], first?: number) => fire("TouchEnd", ids, first),
    /** The phone forgets a finger and says nothing to its view, as when a sheet goes; React Native itself hears that it is over. */
    lost(id: number) {
      const { box } = fingers.get(id)!;
      processResponderEvent("topTouchCancel", box, { ...told(fingers.get(id)!), touches: [], changedTouches: [told(fingers.get(id)!)], targetTouches: [] });
      fingers.delete(id);
    },
    cancel: (ids: number[]) => fire("TouchCancel", ids),
    scrolled: (box: Box) => say(box, "Scroll", { contentOffset: { y: 1 } }),
  };
}
