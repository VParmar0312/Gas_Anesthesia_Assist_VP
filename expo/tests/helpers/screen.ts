/**
 * A screen's own code run without React Native: the kit, the packages and the other features are names, the hooks keep
 * their state in slots, and content, utils, services and our own hooks (use*) are the real ones. `press` calls what the
 * resident taps; `textIn` is what is drawn. Each part of the file keeps its own state at its place in the tree, and loses
 * it when a draw leaves it out, as in React. It draws no layout, and runs effects only when asked, their clean-up only when
 * the screen is closed; the web audits do that.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import type { TestContext } from "node:test";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ts from "typescript";
import { asRead, type StoreView } from "../../services/store";
import { IosStorage, type Disk } from "./iosStorage";

/** The text size the screens are drawn at; a test that changes it puts 1 back. */
/** The window a test draws in: its text size, and its height (an iPhone SE unless it says otherwise). */
export const textSize = { scale: 1, height: 667 };

type Node = { type: unknown; props: Record<string, any>; key?: unknown };
const element = (type: unknown, props: object, key?: unknown) => ({ type, props, key });
type Data = typeof import("../../services/data");
const ROOT = resolve(__dirname, "../..");
const real = createRequire(__filename);
// As in a release build.
(globalThis as { __DEV__?: boolean }).__DEV__ ??= false;
const isNode = (x: any): x is Node => !!x && typeof x === "object" && "type" in x && "props" in x;
/** Every export is its own name, so a tag reads as "AsyncButton"; a function called gives nothing. */
const names = (more: object): any =>
  new Proxy(more, {
    get: (o: any, k) => (k in o ? o[k] : k === "__esModule" ? true : typeof k === "string" && /^[A-Z]/.test(k) ? k : () => undefined),
  });

/** A palette: any colour of any tone is there. */
const anything: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? anything : undefined) });
const KIT = {
  useTheme: () => anything,
  useRoleStyle: () => ({}),
  useRoleProps: () => ({}),
  /** S-895: the scope round a way to Crisis draws what it holds. */
  AnyFinger: { Provider: "Provider" },
  /** Opened by a link without values. */
  useLocalSearchParams: () => ({}),
  useDoseRoom: (numberSize: number, unitSize = 16) => ({ line: 235, numberSize, unitSize, scale: 1 }),
};

/** Each file once: a test may open hundreds of screens. */
const compiled = new Map<string, string>();
const compile = (path: string) =>
  ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;

/** For `modules`: another file's own parts, drawn with the screen instead of being names. */
export const DRAWN = {};
/**
 * `modules`: what a module gives instead, by its path from expo/. `effects`: run each due effect after a draw. A function
 * is given the tree first, to put its refs in place as React does; then layout effects run too, an effect is cleaned up
 * before it runs again, and useMemo and useCallback keep what they made.
 */
export function screen(file: string, data: Data, modules: Record<string, object> = {}, effects: boolean | ((tree: Node[]) => void) = false) {
  /** The state of each part drawn, by its place. */
  const parts = new Map<string, any[]>();
  let slots: any[] = [];
  /** What a screen reader was told. */
  const spoken: string[] = [];
  let at = 0;
  let drawn = new Set<string>();
  let ids = 0;
  const due: (() => void)[] = [];
  const drawPart = (part: (props: object) => unknown, props: object, place: string) => {
    const outer = [slots, at] as const;
    drawn.add(place);
    if (!parts.has(place)) parts.set(place, []);
    [slots, at] = [parts.get(place)!, 0];
    try {
      return part(props);
    } finally {
      [slots, at] = outer;
    }
  };
  const keep = (first: () => unknown) => {
    const i = at++;
    if (!(i in slots)) slots[i] = first();
    return i;
  };
  const asReact = typeof effects === "function";
  const memo = (make: () => unknown, deps: unknown[]) => {
    const i = keep(() => null);
    if (!slots[i] || deps.some((d, j) => d !== slots[i].deps[j])) slots[i] = { deps, made: make() };
    return slots[i].made;
  };
  const react = {
    Fragment: "Fragment",
    Children: { map: (x: unknown, f: any) => [x].flat(Infinity).map(f), toArray: (x: unknown) => [x].flat(Infinity).filter((c) => c != null && typeof c !== "boolean") },
    useState: (v: unknown) => {
      const i = keep(() => (typeof v === "function" ? v() : v));
      const own = slots;
      return [own[i], (x: unknown) => void (own[i] = typeof x === "function" ? x(own[i]) : x)];
    },
    useReducer: (next: (was: unknown, action: unknown) => unknown, v: unknown) => {
      const i = keep(() => v);
      const own = slots;
      return [own[i], (action: unknown) => void (own[i] = next(own[i], action))];
    },
    useRef: (v: unknown) => slots[keep(() => ({ current: v }))],
    useMemo: (f: () => unknown, deps: unknown[]) => (asReact ? memo(f, deps) : f()),
    useId: () => slots[keep(() => `:r${ids++}:`)],
    useCallback: (f: unknown, deps: unknown[]) => (asReact ? memo(() => f, deps) : f),
    useDeferredValue: (v: unknown) => v,
    // As in React: an effect that ran before calls what the last draw gave.
    useEffectEvent: (f: unknown) => {
      const event = slots[keep(() => ({}))];
      event.now = f;
      return (event.call ??= (...args: unknown[]) => event.now(...args));
    },
    useEffect: (f: () => unknown, deps?: unknown[]) => {
      if (!effects) return;
      const i = keep(() => ({}));
      const slot: { deps?: unknown[]; undo?: unknown } = { deps, undo: slots[i].undo };
      if (!deps || !slots[i].deps || deps.some((d, j) => d !== slots[i].deps[j])) due.push(() => {
        if (asReact && typeof slot.undo === "function") slot.undo();
        slot.undo = f();
      });
      slots[i] = slot;
    },
    useLayoutEffect: (f: () => unknown, deps?: unknown[]) => {
      if (asReact) react.useEffect(f, deps);
    },
    useSyncExternalStore: (join: (draw: () => void) => () => void, get: () => unknown) => {
      if (effects) {
        const i = keep(() => ({}));
        const own = slots;
        if (own[i].join !== join)
          due.push(() => {
            own[i].leave?.();
            own[i] = { join, leave: join(() => {}) };
          });
      }
      return get();
    },
    /** One value at a time: a provider's holds until the next one is drawn. */
    createContext: (first: unknown) => {
      const context = {
        value: first,
        Provider: ({ value, children }: { value: unknown; children: unknown }) => {
          context.value = value;
          return element("Provider", { value, children });
        },
      };
      return context;
    },
    useContext: (context?: { value: unknown }) => context?.value,
    memo: (f: unknown) => f,
    forwardRef: (f: (props: object, ref: unknown) => unknown) => (props: object) => f(props, null),
  };
  const given: Record<string, object> = {
    react: names({ ...react, default: react }),
    "react/jsx-runtime": { jsx: element, jsxs: element, Fragment: "Fragment" },
    "react-native": names({
      AccessibilityInfo: {
        announceForAccessibility: (text: string) => void spoken.push(text),
        // C2.4: no VoiceOver (components/ui/useScreenReader.ts).
        isScreenReaderEnabled: async () => false,
        addEventListener: () => ({ remove: () => {} }),
      },
      AppState: { currentState: "active", addEventListener: () => ({ remove: () => {} }) },
      Keyboard: { dismiss() {}, addListener: () => ({ remove() {} }), metrics: () => undefined },
      Platform: { OS: "ios", select: (o: any) => o.ios ?? o.default },
      StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1 },
      useWindowDimensions: () => ({ width: 375, height: textSize.height, fontScale: textSize.scale }),
    }),
    "services/haptics": { feel: () => {} },
    "services/data": {
      ...data,
      useStore: (s: StoreView<unknown>) => asRead(s),
      useStoreSelect: (s: StoreView<unknown>, f: (x: unknown) => unknown) => f(asRead(s)),
      usePreference: (k: keyof ReturnType<typeof data.preferencesStore.snapshot>["data"]) => data.preferencesStore.snapshot().data[k],
      useCaseProblems: () => data.caseRecords.problems(),
      useCrisisNotSaved: () => data.gasStorage.notSaved(),
    },
    ...modules,
  };
  const loaded = new Map<string, any>();
  const load = (path: string): any => {
    if (loaded.has(path)) return loaded.get(path);
    const exports = {};
    loaded.set(path, exports);
    if (!compiled.has(path)) compiled.set(path, compile(path));
    const js = compiled.get(path)!;
    const need = (name: string) => {
      const own = /^(\.|@\/)/.test(name);
      const full = own ? (name.startsWith("@/") ? join(ROOT, name.slice(2)) : resolve(dirname(path), name)) : name;
      const id = own ? relative(ROOT, full) : name;
      const isDrawn = given[id] === DRAWN;
      // A picture is a number, as in React Native.
      if (id.startsWith("assets/")) return 0;
      if (id in given && !isDrawn) return given[id];
      if (!own || !isDrawn && /^(app|components|features)\//.test(id) && !/\/use[A-Z]\w+$/.test(id)) return names(KIT);
      const at = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((x) => full + x).find((x) => /\.tsx?$/.test(x) && ts.sys.fileExists(x))!;
      return isDrawn || /^services\/|\/use[A-Z]\w+$/.test(id) ? load(at) : real(at);
    };
    new Function("require", "exports", js)(need, exports);
    return exports;
  };
  const module = load(join(ROOT, file));
  /** Draws the component anew. */
  const draw = (part = "default", props: object = {}) => {
    drawn = new Set();
    const tree = nodes(drawPart(module[part], props, part), drawPart, part);
    for (const [place, held] of parts)
      if (place.startsWith(`${part}/`) && !drawn.has(place)) {
        for (const slot of held) slot?.leave?.();
        parts.delete(place);
      }
    if (asReact) effects(tree);
    for (const f of due.splice(0)) f();
    return tree;
  };
  /** The screen goes away: the clean-up of every effect, and no store is listened to. */
  const close = () => [...parts.values()].flat().forEach((x) => [x?.undo, x?.leave].forEach((f) => typeof f === "function" && f()));
  return { module, draw, close, spoken };
}
type DrawPart = (part: (props: object) => unknown, props: object, place: string) => unknown;
/**
 * Every element in a tree, in the order it is drawn, those handed over in a prop included; the file's own parts are drawn.
 * `place`: where in the tree it is, by name and by key or position.
 */
export function nodes(x: any, draw: DrawPart = (part, props) => part(props), place = ""): Node[] {
  if (Array.isArray(x)) return x.flatMap((c, i) => nodes(c, draw, `${place}/${(isNode(c) && c.key) || i}`));
  if (!isNode(x)) return [];
  if (typeof x.type === "function") {
    const own = `${place}/${x.type.name}${x.key ?? ""}`;
    return nodes(draw(x.type as (props: object) => unknown, x.props, own), draw, own);
  }
  return [x, ...Object.entries(x.props).flatMap(([k, v]) => (Array.isArray(v) || isNode(v) ? nodes(v, draw, `${place}/${String(x.type)}/${k}`) : []))];
}
export const textIn = (x: any): string =>
  Array.isArray(x) ? x.map(textIn).join("") : isNode(x) ? textIn(x.props.children) : typeof x === "string" || typeof x === "number" ? String(x) : "";
export const button = (tree: Node[], title: string) => {
  const found = tree.find((n) => n.props.title === title);
  if (!found) throw new Error(`No button: ${title}. There are: ${tree.map((n) => n.props.title).filter(Boolean).join(" | ")}`);
  return found.props;
};
export const press = (tree: Node[], title: string): unknown => {
  const { action, onPress } = button(tree, title);
  return (action ?? onPress)();
};

/** Log's Progress as the tab draws it, with the row of met minimums open. */
export function progressScreen(data: Data, modules: Record<string, object> = {}) {
  // Each minimum's card is its own file, and is drawn too.
  const { module: card } = screen("features/log/MinimumCard.tsx", data, modules);
  const view = screen("features/log/ProgressView.tsx", data, { ...modules, "features/log/MinimumCard": card });
  let target: unknown = null;
  const opened: string[] = [];
  const props = () => ({ target, onTarget: (next: unknown) => void (target = next), onStarter: (id: string) => void opened.push(id) });
  const draw = () => {
    const tree = view.draw("ProgressView", props());
    const met = tree.find((n) => n.type === "Row" && / met$/.test(n.props.title) && !n.props.expanded);
    if (!met) return tree;
    met.props.onPress();
    return view.draw("ProgressView", props());
  };
  /** `folded`: as it opens, the met minimums behind their row. */
  return { draw, folded: () => view.draw("ProgressView", props()), opened };
}

/** services/data.ts as a new launch builds it, over this disk. */
export function appStores(t: TestContext, d: Disk, raw = new IosStorage(d)) {
  for (const name of ["getItem", "setItem", "removeItem", "getAllKeys", "multiGet", "multiSet", "multiRemove", "clear"] as const)
    t.mock.method(AsyncStorage, name, raw[name] as never);
  delete require.cache[require.resolve("../../services/data")];
  return { raw, data: real("../../services/data") as Data };
}
