/**
 * C1.1 (T-C1.1, craft design rule 11): a binary that has some native modules and not others, for tests that import and
 * draw a component as an iPhone made before a module was linked would. Modelled on helpers/screen.ts: our files are
 * compiled with TypeScript and run with a hand-made require.
 *
 * The module registry ("expo" and "expo-modules-core"):
 * - requireOptionalNativeModule(name) gives the module, or null when the binary has none of that name
 *   (node_modules/expo-modules-core/src/requireNativeModule.ts:33).
 * - requireNativeModule(name) THROWS "Cannot find native module" when it is absent (the same file, line 19).
 * - requireNativeView(name, view) THROWS when the module is absent. This is stricter than a phone, where the missing
 *   view only warns as it is made and fails when it is drawn (NativeViewManagerAdapter.native.tsx:66): a test that
 *   passes here never asked for the view at all.
 *
 * The native packages of Build A are not imitated: their own source files (node_modules/<package>/src, the .ios file
 * where there is one) run against this registry, so `import "expo-keep-awake"` throws without ExpoKeepAwake because
 * its ExpoKeepAwake.ts:2 does. expo-router is too large to run here and is in every binary; its toolbar and link
 * preview are modelled: each asks for its native view when it is drawn (build/toolbar/native.ios.js:37,
 * build/link/preview/native.js:70).
 *
 * React is a small runtime, as in screen.ts: state is kept per place in the tree, effects run after a draw, a context
 * holds its provider's value for what is drawn inside it. React Native's views are names; every animated component
 * (any capitalised member of Animated but Value, and Animated.createAnimatedComponent) is a name that starts with
 * "Animated".
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";

const ROOT = resolve(__dirname, "../..");
const real = createRequire(__filename);
// As in a release build.
(globalThis as { __DEV__?: boolean }).__DEV__ ??= false;

export type El = { type: unknown; props: Record<string, any>; key?: unknown };
/** A host element as drawn: a React Native view, a native view of a module, or text. */
export type Drawn = { type: string; props: Record<string, any> };

const FRAGMENT = "Fragment";
const isEl = (x: any): x is El => !!x && typeof x === "object" && "type" in x && "props" in x;
const element = (type: unknown, props: Record<string, any> | null, key?: unknown): El => ({ type, props: props ?? {}, key });

/** The source entry of each native package of Build A, from node_modules. */
export const PACKAGES: Record<string, string> = {
  "expo-glass-effect": "expo-glass-effect/src/index",
  "expo-keep-awake": "expo-keep-awake/src/index",
  "expo-image": "expo-image/src/index",
  "expo-sharing": "expo-sharing/src/index",
  "expo-store-review": "expo-store-review/src/StoreReview",
  "@expo/ui/swift-ui": "@expo/ui/src/swift-ui/index",
};

const compiled = new Map<string, string>();
const compile = (path: string) =>
  ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;

/** Anything asked of it is there: a capitalised name is a view of that name, anything else a function that gives nothing. */
const soft = (more: Record<string, unknown> = {}): any =>
  new Proxy(more, {
    get: (o: any, k) => (k in o ? o[k] : k === "__esModule" ? true : typeof k === "string" && /^[A-Z]/.test(k) ? k : () => undefined),
  });

/**
 * React Native's Animated: every capitalised member other than what is given (Value) is an animated component, named
 * "Animated.<member>" (Animated.View, Animated.Image, Animated.FlatList, Animated.SectionList and any added later), so
 * a test that looks for /^Animated/ sees each of them. Anything else is a function that gives nothing.
 */
const animatedOf = (more: Record<string, unknown>): any =>
  new Proxy(more, {
    get: (o: any, k) => (k in o ? o[k] : k === "__esModule" ? true : typeof k === "string" && /^[A-Z]/.test(k) ? `Animated.${k}` : () => undefined),
  });

export type BinaryOptions = {
  /** The native module names this binary has. */
  present: readonly string[];
  /** Platform.OS; it also picks .ios or .web files. */
  os?: "ios" | "web" | "android";
  /** Platform.Version. */
  version?: string;
  /** What a module gives instead: by its path from expo/ without the extension, or by its package name. */
  given?: Record<string, unknown>;
  /** The phone's text size (Dynamic Type), 1 at the default. */
  fontScale?: number;
};

export function nativeBinary({ present, os = "ios", version = "26.2", given = {}, fontScale = 1 }: BinaryOptions) {
  const has = (name: string) => present.includes(name);
  /** Every call made on a native module, as "Module.method". */
  const calls: string[] = [];
  /** Every package whose own files were run, in order. */
  const imported: string[] = [];
  const nativeModule = (name: string) =>
    new Proxy(
      // What expo-glass-effect reads as plain values (isLiquidGlassAvailable.ios.ts:18).
      { isLiquidGlassAvailable: true, isGlassEffectAPIAvailable: true } as Record<string, unknown>,
      {
        get: (o, k) =>
          typeof k !== "string" || k === "then"
            ? undefined
            : k in o
              ? o[k]
              : (...args: unknown[]) => (calls.push(`${name}.${k}(${args.map(String).join(",")})`), Promise.resolve(undefined)),
      },
    );
  const modules = new Map<string, unknown>();
  const optionalModule = (name: string) => {
    if (!has(name)) return null;
    if (!modules.has(name)) modules.set(name, nativeModule(name));
    return modules.get(name);
  };
  const requireNativeModule = (name: string) => {
    const found = optionalModule(name);
    if (!found) throw new Error(`Cannot find native module '${name}'`);
    return found;
  };
  const requireNativeView = (name: string, view?: string) => {
    if (!has(name)) throw new Error(`Cannot find native view '${view ?? "default"}': no native module '${name}' in this binary`);
    return `native:${name}.${view ?? "default"}`;
  };
  const registry = soft({
    requireOptionalNativeModule: optionalModule,
    requireNativeModule,
    requireNativeView,
    requireNativeViewManager: requireNativeView,
    NativeModule: class {},
    SharedObject: class {},
    SharedRef: class {},
    UnavailabilityError: class extends Error {},
    Platform: { OS: os },
  });

  // --- React, small ---
  type Slot = any;
  const parts = new Map<string, Slot[]>();
  let slots: Slot[] = [];
  let at = 0;
  const due: (() => void)[] = [];
  const keep = (first: () => unknown) => {
    const i = at++;
    if (!(i in slots)) slots[i] = first();
    return i;
  };
  type Context = { stack: unknown[]; Provider: unknown };
  const react: Record<string, unknown> = {
    Fragment: FRAGMENT,
    createElement: (type: unknown, props: Record<string, any> | null, ...children: unknown[]) =>
      element(type, { ...props, ...(children.length ? { children: children.length === 1 ? children[0] : children } : null) }, props?.key),
    useState: (v: unknown) => {
      const i = keep(() => (typeof v === "function" ? (v as () => unknown)() : v));
      const own = slots;
      return [own[i], (x: unknown) => void (own[i] = typeof x === "function" ? (x as (old: unknown) => unknown)(own[i]) : x)];
    },
    useReducer: (next: (old: unknown, act: unknown) => unknown, v: unknown) => {
      const i = keep(() => v);
      const own = slots;
      return [own[i], (act: unknown) => void (own[i] = next(own[i], act))];
    },
    useRef: (v: unknown) => slots[keep(() => ({ current: v }))],
    useMemo: (f: () => unknown, deps: unknown[]) => {
      const i = keep(() => null);
      if (!slots[i] || deps.some((d, j) => !Object.is(d, slots[i].deps[j]))) slots[i] = { deps, made: f() };
      return slots[i].made;
    },
    useCallback: (f: unknown) => f,
    useEffectEvent: (f: unknown) => f,
    useId: () => slots[keep(() => `:r${parts.size}:`)],
    useEffect: (f: () => unknown, deps?: unknown[]) => {
      const i = keep(() => ({}));
      const slot = slots[i];
      if (deps && slot.deps && deps.every((d, j) => d === slot.deps[j])) return;
      slot.deps = deps;
      due.push(() => {
        if (typeof slot.undo === "function") slot.undo();
        slot.undo = f();
      });
    },
    // C3.4: a Field gives its focus to the ref it was handed; no test here asks for it.
    useImperativeHandle() {},
    useSyncExternalStore: (_join: unknown, get: () => unknown) => get(),
    createContext: (first: unknown) => {
      const context: Context = { stack: [first], Provider: null };
      context.Provider = { provides: context };
      return context;
    },
    // A context of a package that is only a name here holds nothing.
    useContext: (context?: Context) => (context?.stack ? context.stack[context.stack.length - 1] : undefined),
    memo: (f: unknown) => f,
    // C2.3: a Panel reads its first and last part.
    Children: { toArray: (x: unknown) => [x].flat(Infinity).filter((c) => c != null && typeof c !== "boolean") },
    isValidElement: isEl,
    // A package may declare a class component (expo-image's Image); none is drawn here.
    Component: class {},
    PureComponent: class {},
    forwardRef: (f: (props: object, ref: unknown) => unknown) => (props: object) => f(props, null),
  };
  react.useLayoutEffect = react.useEffect;
  react.default = react;
  react.__esModule = true;

  // --- React Native: views are names ---
  class Value {
    constructor(public value: number) {}
    setValue(v: number) {
      this.value = v;
    }
    stopAnimation() {}
    interpolate() {
      return this;
    }
  }
  const settle = { start: (done?: () => void) => done?.(), stop() {} };
  const reactNative = soft({
    Platform: { OS: os, Version: version, select: (o: Record<string, unknown>) => o[os] ?? o.native ?? o.default },
    StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1, flatten: (x: unknown) => x, absoluteFill: {} },
    AccessibilityInfo: {
      isReduceMotionEnabled: () => Promise.resolve(false),
      isReduceTransparencyEnabled: () => Promise.resolve(false),
      isDarkerSystemColorsEnabled: () => Promise.resolve(false),
      addEventListener: () => ({ remove() {} }),
      announceForAccessibility() {},
    },
    I18nManager: { isRTL: false, getConstants: () => ({ isRTL: false }) },
    useWindowDimensions: () => ({ width: 375, height: 667, fontScale }),
    useColorScheme: () => "light",
    // The style of a pressable may be a function of its press state: it is asked, as React Native asks it.
    Pressable: function Pressable({ style, children, ...rest }: Record<string, any>) {
      return element("Pressable", {
        ...rest,
        style: typeof style === "function" ? style({ pressed: false }) : style,
        // What the same pressable draws while a finger is down.
        pressedStyle: typeof style === "function" ? style({ pressed: true }) : style,
        children: typeof children === "function" ? children({ pressed: false }) : children,
      });
    },
    // C3.2: every timing names its curve; a curve is its own points.
    Easing: { linear: "linear", bezier: (...points: number[]) => points.join() },
    Animated: animatedOf({
      Value,
      timing: () => settle,
      spring: () => settle,
      createAnimatedComponent: (of: unknown) => `Animated(${typeof of === "function" ? of.name : String(of)})`,
    }),
  });

  // --- expo-router, modelled: the native views are asked for when the component is drawn ---
  const viewOf = (module: string, view: string, name: string) =>
    Object.defineProperty((props: Record<string, any>) => element(requireNativeView(module, view), props), "name", { value: name });
  const Toolbar = Object.assign(viewOf("ExpoRouterToolbarModule", "RouterToolbarHostView", "StackToolbar"), {
    Button: viewOf("ExpoRouterToolbarModule", "RouterToolbarItemView", "StackToolbarButton"),
    Menu: viewOf("ExpoRouterToolbarModule", "RouterToolbarItemView", "StackToolbarMenu"),
  });
  const Link = Object.assign((props: Record<string, any>) => element("Link", props), {
    Trigger: ({ children }: Record<string, any>) => element(FRAGMENT, { children }),
    Preview: viewOf("ExpoRouterNativeLinkPreview", "NativeLinkPreviewView", "LinkPreview"),
    Menu: viewOf("ExpoRouterNativeLinkPreview", "LinkPreviewNativeActionView", "LinkMenu"),
    MenuAction: viewOf("ExpoRouterNativeLinkPreview", "LinkPreviewNativeActionView", "LinkMenuAction"),
  });
  const expoRouter = soft({ Link, Stack: Object.assign((props: Record<string, any>) => element("Stack", props), { Toolbar }) });

  const builtIn: Record<string, unknown> = {
    react,
    "react/jsx-runtime": { jsx: element, jsxs: element, Fragment: FRAGMENT },
    "react-native": reactNative,
    expo: registry,
    "expo-modules-core": registry,
    "expo-router": expoRouter,
  };

  // --- the loader ---
  const ends =
    os === "ios"
      ? [".ios.tsx", ".ios.ts", ".native.tsx", ".native.ts", ".tsx", ".ts"]
      : os === "web"
        ? [".web.tsx", ".web.ts", ".tsx", ".ts"]
        : [".android.tsx", ".android.ts", ".native.tsx", ".native.ts", ".tsx", ".ts"];
  const fileOf = (full: string) =>
    ["", ...ends, ...ends.map((e) => `/index${e}`)].map((e) => full + e).find((p) => /\.tsx?$/.test(p) && ts.sys.fileExists(p));
  const loaded = new Map<string, any>();
  const load = (path: string): any => {
    if (loaded.has(path)) return loaded.get(path);
    const module = { exports: {} as any };
    loaded.set(path, module.exports);
    if (!compiled.has(path)) compiled.set(path, compile(path));
    const inPackage = path.includes("/node_modules/");
    const need = (name: string): unknown => {
      const own = /^\.|^@\//.test(name);
      if (!own) {
        if (name in given) return given[name];
        if (name in builtIn) return builtIn[name];
        if (name in PACKAGES) return loadPackage(name);
        return soft();
      }
      const full = name.startsWith("@/") ? join(ROOT, name.slice(2)) : resolve(dirname(path), name);
      const id = relative(ROOT, full);
      if (!inPackage && id in given) return given[id];
      const file = fileOf(full);
      // A picture, a font or a JSON file.
      if (!file) return 0;
      // Our content, constants and pure arithmetic never ask for React Native: they are the real ones.
      return !inPackage && /^(content|constants|utils)\//.test(id) ? real(file) : load(file);
    };
    try {
      new Function("require", "exports", "module", compiled.get(path)!)(need, module.exports, module);
    } catch (e) {
      // As on a phone: a file that threw while loading is not kept as if it had loaded.
      loaded.delete(path);
      throw e;
    }
    loaded.set(path, module.exports);
    return module.exports;
  };
  const loadPackage = (name: string) => {
    const file = fileOf(join(ROOT, "node_modules", PACKAGES[name]));
    if (!file) throw new Error(`nativeBinary: ${name} is not installed at node_modules/${PACKAGES[name]}`);
    const exports = load(file);
    imported.push(name);
    return exports;
  };

  // --- drawing ---
  const drawAll = (x: unknown, place: string): Drawn[] => {
    if (Array.isArray(x)) return x.flatMap((c, i) => drawAll(c, `${place}/${(isEl(c) && c.key) || i}`));
    if (typeof x === "string" || typeof x === "number") return [{ type: "#text", props: { value: String(x) } }];
    if (!isEl(x)) return [];
    const { type, props } = x;
    if (type === FRAGMENT) return drawAll(props.children, place);
    if (typeof type === "function") {
      const own = `${place}/${type.name}${x.key ?? ""}`;
      const outer = [slots, at] as const;
      if (!parts.has(own)) parts.set(own, []);
      [slots, at] = [parts.get(own)!, 0];
      let made: unknown;
      try {
        made = (type as (props: object) => unknown)(props);
      } finally {
        [slots, at] = outer;
      }
      return drawAll(made, own);
    }
    if (type && typeof type === "object" && "provides" in type) {
      const context = (type as { provides: Context }).provides;
      context.stack.push(props.value);
      try {
        return drawAll(props.children, `${place}/Provider`);
      } finally {
        context.stack.pop();
      }
    }
    return [{ type: String(type), props }, ...drawAll(props.children, `${place}/${String(type)}`)];
  };
  /** Draws, runs the effects, lets what they asked the system settle, and draws again: what is on screen then. */
  const render = async (el: El): Promise<Drawn[]> => {
    drawAll(el, "");
    for (const f of due.splice(0)) f();
    await new Promise((done) => setImmediate(done));
    const tree = drawAll(el, "");
    for (const f of due.splice(0)) f();
    return tree;
  };
  /** The screen goes away: the clean-up of every effect. */
  const close = () => {
    for (const held of parts.values()) for (const slot of held) if (slot && typeof slot.undo === "function") slot.undo();
    parts.clear();
  };

  return {
    /** Loads a file of ours by its path from expo/, without the extension: the .ios file on an iPhone. */
    load: (file: string) => {
      const path = fileOf(join(ROOT, file));
      if (!path) throw new Error(`nativeBinary: no file ${file}`);
      return load(path);
    },
    /** `import "<package>"` as this binary runs it. */
    importPackage: (name: string) => (name in PACKAGES ? loadPackage(name) : builtIn[name]),
    h: react.createElement as (type: unknown, props?: Record<string, any> | null, ...children: unknown[]) => El,
    render,
    close,
    calls,
    imported,
    registry: registry as { requireOptionalNativeModule(name: string): unknown; requireNativeModule(name: string): unknown; requireNativeView(name: string, view?: string): string },
  };
}

/** The type names of what was drawn. */
export const typesOf = (tree: Drawn[]): string[] => tree.map((n) => n.type);
/** The text that was drawn. */
export const wordsOf = (tree: Drawn[]): string => tree.filter((n) => n.type === "#text").map((n) => n.props.value).join(" ");
