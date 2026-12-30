/**
 * An iPhone SE in points, 375 x 667 (or a taller phone), with the window boxes, focus and keyboard events React Native
 * gives a page. A scroll stops where React Native's stops on iOS (`ios`, below). Not here: what iOS does of its own accord,
 * such as moving the page while the keyboard comes or goes; only a phone shows that. For the tests of what is typed in above
 * the keyboard (S-581, S-611, S-612).
 */
import type { TestContext } from "node:test";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";

export type Place = { top: number; height: number; label?: number };
export const BAR = 64;
export const FOOT = 667;
export const KEYBOARD = 260;
export const LABEL = 28;

export function phone(t: TestContext, { os = "ios", reduced = false, height: tall = FOOT }: { os?: string; reduced?: boolean; height?: number } = {}) {
  const scrolls: { y: number; animated: boolean }[] = [];
  const view = { offset: 0, top: 0, foot: tall };
  /**
   * What iOS has as a scroll arrives: the content's height, and the scroll view's own, which follows the keyboard's animation
   * and so is late. RCTScrollViewComponentView.mm scrollTo goes no further than one less the other, but with
   * scrollToOverflowEnabled (`past`). A test that does not set them has a long page.
   */
  const ios = { content: 3000, height: tall, past: false };
  const listeners: [string, (e: object) => void][] = [];
  const frames: (() => void)[] = [];
  const spoken: string[] = [];
  const g = globalThis as { requestAnimationFrame?: unknown; cancelAnimationFrame?: unknown };
  const was = [g.requestAnimationFrame, g.cancelAnimationFrame];
  t.after(() => void ([g.requestAnimationFrame, g.cancelAnimationFrame] = was));
  g.requestAnimationFrame = (f: () => void) => frames.push(f);
  g.cancelAnimationFrame = (n: number) => void (frames[n - 1] = () => {});
  const flush = () => {
    for (const f of frames) f();
    frames.length = 0;
  };
  let focused: any = null;
  let keyboard = 0;
  const node = (at: () => { top: number; height: number }, parentElement: unknown, tagName = "RN:View", more = {}): any => ({
    parentElement,
    tagName,
    getBoundingClientRect: () => ({ top: at().top, bottom: at().top + at().height, height: at().height }),
    measureInWindow: (f: (...box: number[]) => void) => f(0, at().top, 335, at().height),
    measureLayout: (_: unknown, f: (...box: number[]) => void) => f(0, at().top - view.top + view.offset, 335, at().height),
    ...more,
  });
  const scroll: any = node(() => ({ top: view.top, height: view.foot - view.top }), null, "RN:ScrollView", {
    getInnerViewRef: () => content,
    scrollTo: (to: { y: number; animated: boolean }) => {
      scrolls.push(to);
      view.offset = ios.past ? to.y : Math.min(to.y, Math.max(0, ios.content - ios.height));
    },
  });
  const content: any = node(() => ({ top: view.top - view.offset, height: ios.content }), scroll);
  /** On the page, `top` from its start. */
  const inPage = (place: Place, parent: unknown = content) => node(() => ({ top: view.top - view.offset + place.top, height: place.height }), parent);
  const native = new Proxy(
    {
      AppState: { currentState: "active", addEventListener: () => ({ remove: () => {} }) },
      Platform: { OS: os, select: (o: any) => o[os] ?? o.default },
      PixelRatio: { getFontScale: () => 1 },
      StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1 },
      TextInput: { State: { currentlyFocusedInput: () => focused }, toString: () => "TextInput" },
      useWindowDimensions: () => ({ width: 375, height: tall, fontScale: 1 }),
      Keyboard: {
        metrics: () => (keyboard ? { screenY: tall - keyboard, height: keyboard } : undefined),
        dismiss: () => {},
        addListener: (name: string, f: (e: object) => void) => {
          const entry: (typeof listeners)[number] = [name, f];
          listeners.push(entry);
          return { remove: () => void listeners.splice(listeners.indexOf(entry), 1) };
        },
      },
      AccessibilityInfo: { announceForAccessibility: (words: string) => void spoken.push(words), isReduceMotionEnabled: async () => reduced, isScreenReaderEnabled: async () => false, addEventListener: () => ({ remove: () => {} }) },
    } as Record<string, unknown>,
    { get: (o, k) => (typeof k === "string" && k in o ? o[k] : k) },
  );
  return {
    spoken, ios,
    scrolls, view, scroll, content, node, inPage, native, flush,
    focus: (input: unknown) => void (focused = input),
    /** iOS says it will show, and is there; the page's foot goes up with it. */
    setKeyboard: (height: number) => {
      keyboard = height;
      view.foot = tall - height;
      const e = { endCoordinates: { height, screenY: tall - height } };
      for (const [name, f] of [...listeners]) if (height ? /WillShow|DidShow|DidChangeFrame/.test(name) : /Hide/.test(name)) f(e);
    },
  };
}
export const common = (reduced = false, bottom = 0) => ({
  "components/ui/useReducedMotion": { useReducedMotion: () => reduced },
  "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 20, bottom }) },
});
