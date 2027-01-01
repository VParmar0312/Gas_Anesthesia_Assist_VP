/**
 * T-C3.6b, moved here by T-C3.6c for the sheets that followed: a sheet that is a page of its own on the iPhone, run under React
 * itself with the page that opens it, over a stand-in for the router that keeps its rules: a guarded page is not removed, and a
 * change of pages comes after the drawing that asked for it. The lock and the app switcher draw nothing of what a sheet holds.
 */
import assert from "node:assert/strict";
import * as React from "react";
import type { TestContext } from "node:test";
import { coverScreen, sheetCover } from "../../content/appLock";
import { Disk } from "./iosStorage";
import { row } from "./cases";
import { appStores, DRAWN, textIn, textSize } from "./screen";
import { underReact } from "./underReact";

const LOG = "/log";

/** The app's pages, one over another. */
export function pages(first: string[], home = LOG) {
  let stack = [...first];
  const did: string[] = [];
  const guards = new Map<string, { on: boolean; asked: () => void }>();
  const listeners = new Set<() => void>();
  /** What a page asked its navigation to tell it: "<page> <event>". */
  const heard = new Map<string, Set<(e: object) => void>>();
  const go = (to: string[]) => {
    const kept = stack.filter((x) => guards.get(x)?.on && !to.includes(x));
    if (kept.length) return kept.forEach((x) => guards.get(x)!.asked());
    stack = to;
    listeners.forEach((f) => f());
  };
  let waiting: (() => void)[] | undefined;
  /** The router takes what it was asked one drawing later, in the order it was asked; while it is busy it takes nothing. */
  const soon = (what: string, to: () => string[]) => {
    did.push(what);
    const take = () => go(to());
    if (waiting) waiting.push(take);
    else setTimeout(take, 0);
  };
  const router = {
    push: (href: string) => soon(`push ${href}`, () => [...stack, href]),
    back: () => soon("back", () => stack.slice(0, -1)),
    replace: (href: string) => soon(`replace ${href}`, () => [...stack.slice(0, -1), href]),
    dismissTo: (href: string) => soon(`dismissTo ${href}`, () => [home, href]),
    canGoBack: () => stack.length > 1,
  };
  const Route = React.createContext("");
  const useStack = () => React.useSyncExternalStore((f) => (listeners.add(f), () => void listeners.delete(f)), () => stack);
  return {
    did, router, Route, useStack,
    /** S-826: a busy phone, whose router takes nothing until the test says so: never by the clock, which a busy Mac outruns. */
    busy: () => {
      const all: (() => void)[] = (waiting = []);
      return function free() {
        const take = all.shift();
        if (!take) return void (waiting = undefined);
        take();
        setTimeout(free, 8);
      };
    },
    now: () => stack,
    pull: () => go(stack.slice(0, -1)),
    /** As the router tells a page of its own slide. */
    tell: (at: string, event: string, data: object) => heard.get(`${at} ${event}`)?.forEach((f) => f({ data })),
    /** Any other way back to the page that opens it, as a tap on its tab. */
    toHome: () => go([home]),
    /** The part of the page that opens it is taken away, as the Log tab's cases are while it stands on Progress. */
    leave: () => go(["elsewhere"]),
    module: {
      useRouter: () => router,
      useIsFocused: () => useStack().at(-1) === React.useContext(Route),
      // As the router does: a page is closed by its name, wherever it stands over another, and nothing is when it has gone.
      useNavigation: () => {
        const at = React.useContext(Route);
        return React.useMemo(() => ({
          setOptions() {},
          addListener: (event: string, f: (e: object) => void) => {
            const of = heard.get(`${at} ${event}`) ?? new Set();
            heard.set(`${at} ${event}`, of.add(f));
            return () => void of.delete(f);
          },
          getState: () => ({ key: "root" }),
          dispatch: ({ type, target }: { type: string; target: string }) => {
            assert.deepEqual([type, target], ["POP", "root"]);
            soon(`close ${at}`, () => (stack.indexOf(at) > 0 ? stack.filter((x) => x !== at) : stack));
          },
        }), [at]);
      },
      usePreventRemove: (on: boolean, asked: () => void) => {
        const at = React.useContext(Route);
        React.useLayoutEffect(() => {
          guards.set(at, { on, asked });
          return () => void guards.delete(at);
        });
        return () => void guards.set(at, { on: false, asked });
      },
    },
  };
}

/** The words of a stand-in for the kit, and what a screen of this kind needs of it. */
export const kit = (more: object = {}) =>
  new Proxy({ RevealContext: React.createContext(null), useTheme: () => ({ tones: { teal: {} } }), useGlove: () => false, useRoleStyle: () => ({}), useRoleProps: () => ({}), useRevealInScreen: () => () => {}, ...more } as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : k === "__esModule" ? true : k) });
/** The component of `file` named `entry` on the page `home`, and its default one as the page `route`. */
export async function sheetPhone(
  t: TestContext,
  { file, entry, route, home = LOG, first = [home], sheet = true, modules = {}, before }: {
    file: string; entry: string; route: string; home?: string; first?: string[]; sheet?: boolean; modules?: Record<string, object>;
    before?: (data: typeof import("../../services/data")) => Promise<unknown>;
  },
) {
  const { data, raw } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await before?.(data);
  const nav = pages(first, home);
  let lock = { locked: false, hidden: false };
  const p = await underReact(
    t,
    file,
    data,
    (m) =>
      function App() {
        const stack = nav.useStack();
        const at = (on: string, part: React.FunctionComponent) =>
          stack.includes(on) ? React.createElement(nav.Route.Provider, { value: on, key: on }, React.createElement(part)) : null;
        return React.createElement(React.Fragment, null, at(home, m[entry]), at(route, m.default));
      },
    {
      "features/CaseEditorSheet": DRAWN,
      // Both hosts of a sheet, as the lock leaves them: nothing of what they hold is drawn while Gas is locked or hidden.
      "features/AppLock": {
        useLock: () => lock,
        Private: ({ children, fallback = null }: any) => (lock.locked ? fallback : children),
        GuardedSheet: ({ children }: any) => (sheetCover(lock.locked || lock.hidden, lock.hidden) === "content" ? children : null),
        // A drawn one goes as its page is no longer in front, too, while the component that holds it stays. The lock covers it only
        // where the page under it is private (coverScreen): over Today what is personal has to go by itself.
        GuardedModal: ({ children }: any) => {
          const focused = nav.module.useIsFocused();
          return !focused || coverScreen(["(tabs)", ...home.split("/").filter(Boolean)], lock.locked, lock.hidden) ? null : children;
        },
      },
      "content/shell": { NATIVE_SHEET: sheet, nativeSheetOn: (os: string, on: boolean) => on && os === "ios" },
      "components/ui/Pressable": { Leaving: React.createContext(true), AnyFinger: React.createContext(false) },
      "components/ui/Motion": { ScrolledBy: React.createContext(null) },
      "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
      "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
      "react-native-safe-area-context": { SafeAreaView: "SafeAreaView", useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
      "components/ui": kit(),
      "components/ui/theme": { FilledButtons: React.createContext(true) },
      "components/ui/Txt": { BAR_CAP_MARK: {}, capAt: () => ({}), largeContent: (title: string) => ({ title }) },
      "components/ui/Button": { FOOTER_TEXT_MAX_SCALE: 1.35, FooterTextScale: { Provider: "Provider" } },
      "components/ui/styles": { BAR_TEXT_MAX_SCALE: 1.35 },
      "components/ui/useReducedMotion": { useReducedMotion: () => true },
      "features/SheetFooter": { SheetFooter: "SheetFooter", SheetEdge: "SheetEdge", SheetShown: "SheetShown", Rising: "Rising", MoreBelow: "MoreBelow", SamePlace: "SamePlace" },
      "features/useFieldInView": { useTypedInView: () => ({}), useShowIn: () => () => {}, scrolled: () => ({ y: 0 }) },
      "features/useKeyboardReveal": { useKeyboardReveal: () => ({}) },
      "features/useSettled": { useSettled: () => true },
      "features/useSheetGesture": { useSheetGesture: () => {} },
      "expo-router": nav.module,
      ...modules,
    },
  );
  const settle = () => p.step("later", () => {}, 20);
  const has = (title: string) => p.parts().some((x) => x.props.title === title);
  const tap = async (title: string, times = 1) => {
    const at = p.parts().find((x) => x.props.title === title && (x.props.onPress || x.props.action));
    assert.ok(at, `${title} is there: ${p.parts().map((x) => x.props.title ?? x.props.label).filter(Boolean).join(" | ")}`);
    await p.step("tap", () => {
      for (let i = 0; i < times; i++) void (at.props.onPress ?? at.props.action)();
    });
    await settle();
  };
  const field = (label: string) => p.parts().find((x) => x.type === "Field" && x.props.label.startsWith(label))?.props;
  return {
    data, raw, nav, tap, has, field, settle, parts: p.parts, step: p.step,
    type: async (label: string, text: string) => {
      await p.step("tap", () => field(label)!.onChange(text));
    },
    asks: () => p.parts().some((x) => /Discard your changes\?/.test(textIn(x as never))),
    toast: () => p.parts().find((x) => x.type === "Toast")?.props,
    lock: async (to: typeof lock) => {
      lock = to;
      await p.redraw();
    },
    close: p.close,
  };
}

/** The first-run sheet over Today, once the welcome sample is logged. `scale`: the text size. */
export const firstRun = (t: TestContext, { before, scale = 1, ...opts }: Partial<Parameters<typeof sheetPhone>[1]> & { scale?: number } = {}) => {
  textSize.scale = scale;
  t.after(() => void (textSize.scale = 1));
  return sheetPhone(t, {
    file: "features/welcome/FirstRunSheet.tsx", entry: "FirstRunSheet", route: "/first-run", home: "/today",
    modules: { "features/TrainingSetup": DRAWN, "features/Refused": DRAWN, "features/case/undoDelete": { refusedText: (e: Error) => e.message } },
    ...opts,
    before: async (data) => {
      await data.acgmeCaseStore.update(() => [{ ...row("G-22222"), sample: true } as never]);
      await data.preferencesStore.update((v) => ({ ...v, role: "resident" as const }));
      await before?.(data);
    },
  });
};
