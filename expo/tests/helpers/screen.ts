/**
 * A screen's own code run without React Native: the kit, the packages and the other features are names, the hooks keep
 * their state in slots, and content, utils, services and our own hooks (use*) are the real ones. `press` calls what the
 * resident taps; `textIn` is what is drawn. It draws no layout, and runs effects (never their clean-up) only when asked;
 * the web audits do that.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import type { TestContext } from "node:test";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ts from "typescript";
import { IosStorage, type Disk } from "./iosStorage";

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
  useDoseRoom: (numberSize: number, unitSize = 16) => ({ line: 235, numberSize, unitSize, scale: 1 }),
};

/** `modules`: what a module gives instead, by its path from expo/. `effects`: run each due effect after a draw. */
export function screen(file: string, data: Data, modules: Record<string, object> = {}, effects = false) {
  const slots: any[] = [];
  const due: (() => unknown)[] = [];
  let at = 0;
  const keep = (first: () => unknown) => {
    const i = at++;
    if (!(i in slots)) slots[i] = first();
    return i;
  };
  const react = {
    Fragment: "Fragment",
    Children: { toArray: (x: unknown) => [x].flat(Infinity).filter((c) => c != null && typeof c !== "boolean") },
    useState: (v: unknown) => {
      const i = keep(() => (typeof v === "function" ? v() : v));
      return [slots[i], (x: unknown) => void (slots[i] = typeof x === "function" ? x(slots[i]) : x)];
    },
    useRef: (v: unknown) => slots[keep(() => ({ current: v }))],
    useMemo: (f: () => unknown) => f(),
    useId: () => slots[keep(() => `:r${at}:`)],
    useCallback: (f: unknown) => f,
    useEffectEvent: (f: unknown) => f,
    useEffect: (f: () => unknown, deps?: unknown[]) => {
      if (!effects) return;
      const i = keep(() => ({}));
      if (!deps || !slots[i].deps || deps.some((d, j) => d !== slots[i].deps[j])) due.push(f);
      slots[i] = { deps };
    },
    useLayoutEffect: () => {},
    useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
    createContext: () => ({}),
    useContext: () => undefined,
    memo: (f: unknown) => f,
    forwardRef: (f: (props: object, ref: unknown) => unknown) => (props: object) => f(props, null),
  };
  const given: Record<string, object> = {
    react: names({ ...react, default: react }),
    "react/jsx-runtime": { jsx: element, jsxs: element, Fragment: "Fragment" },
    "react-native": names({
      AppState: { currentState: "active", addEventListener: () => ({ remove: () => {} }) },
      Platform: { OS: "ios", select: (o: any) => o.ios ?? o.default },
      StyleSheet: { create: (x: unknown) => x, hairlineWidth: 1 },
      useWindowDimensions: () => ({ width: 375, height: 667, fontScale: 1 }),
    }),
    "services/haptics": { feel: () => {} },
    "services/data": {
      ...data,
      useStore: (s: { snapshot(): unknown }) => s.snapshot(),
      useStoreSelect: (s: { snapshot(): unknown }, f: (x: unknown) => unknown) => f(s.snapshot()),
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
    const js = ts.transpileModule(readFileSync(path, "utf8"), {
      fileName: path,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const need = (name: string) => {
      const own = /^(\.|@\/)/.test(name);
      const full = own ? (name.startsWith("@/") ? join(ROOT, name.slice(2)) : resolve(dirname(path), name)) : name;
      const id = own ? relative(ROOT, full) : name;
      if (id in given) return given[id];
      if (!own || /^(app|components|features)\//.test(id) && !/\/use[A-Z]\w+$/.test(id)) return names(KIT);
      const at = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((x) => full + x).find((x) => /\.tsx?$/.test(x) && ts.sys.fileExists(x))!;
      return /^services\/|\/use[A-Z]\w+$/.test(id) ? load(at) : real(at);
    };
    new Function("require", "exports", js)(need, exports);
    return exports;
  };
  const module = load(join(ROOT, file));
  /** Draws the component anew. */
  const draw = (part = "default", props: object = {}) => {
    at = 0;
    const tree = nodes(module[part](props));
    for (const f of due.splice(0)) f();
    return tree;
  };
  return { module, draw };
}
/** Every element in a tree, in the order it is drawn, those handed over in a prop included; the file's own parts are drawn. */
export function nodes(x: any): Node[] {
  if (Array.isArray(x)) return x.flatMap(nodes);
  if (!isNode(x)) return [];
  if (typeof x.type === "function") return nodes(x.type(x.props));
  return [x, ...Object.values(x.props).flatMap((v) => (Array.isArray(v) || isNode(v) ? nodes(v) : []))];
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

/** services/data.ts as a new launch builds it, over this disk. */
export function appStores(t: TestContext, d: Disk, raw = new IosStorage(d)) {
  for (const name of ["getItem", "setItem", "removeItem", "getAllKeys", "multiGet", "multiSet", "multiRemove", "clear"] as const)
    t.mock.method(AsyncStorage, name, raw[name] as never);
  delete require.cache[require.resolve("../../services/data")];
  return { raw, data: real("../../services/data") as Data };
}
