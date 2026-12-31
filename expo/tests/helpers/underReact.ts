/**
 * A screen's own file under React itself (react-dom, over a stand-in for the page), for faults in how React keeps a state.
 * `screen` keeps states in slots, so it cannot show them: a state set back while drawing (`if (seen !== now) setX(first)`) is
 * lost when the value an event had given it was given again. React does not draw an equal value; it keeps it, and plays it
 * over the one set back, whose drawing had another priority (S-878 to S-880).
 *
 * The kit's parts are names, as in `screen`: each draws the elements in its props, and `parts` gives them in the page's order.
 * Priorities are React's own: `tap` is a press or a letter typed; `later` a timer (a long press is one), a link, or what follows
 * an await; a store's change is always as urgent as a tap.
 */
import type { TestContext } from "node:test";
import * as React from "react";
import * as runtime from "react/jsx-runtime";
import { screen } from "./screen";

type Data = Parameters<typeof screen>[1];
type Props = Record<string, any>;
export type Part = { type: string; props: Props };
export type Way = "tap" | "later";
/** Time for React to draw, and, on a busy Mac, for the work queued behind the timer. */
const rest = async (ms: number) => {
  await new Promise((done) => setTimeout(done, ms));
  for (let i = 0; i < 5; i++) await new Promise((done) => setImmediate(done));
};
/** Waits for what a save or a timer brings; the assertion after it says what is there if it never comes. */
export const until = async (there: () => unknown) => {
  for (let i = 0; i < 400 && !there(); i++) await rest(5);
};

const only = (x: unknown): React.ReactNode[] => [x].flat(Infinity).filter((c) => React.isValidElement(c)) as React.ReactNode[];
const named = new Map<string, React.FunctionComponent<Props> & { part: string }>();
const byName = (part: string) => {
  if (!named.has(part))
    named.set(part, Object.assign((props: Props) => React.createElement(React.Fragment, null, ...Object.values(props).flatMap(only)), { part }));
  return named.get(part)!;
};
/** `make`: React's own jsx, or jsxs for children written out, which need no key. */
const drawnWith = (make: typeof runtime.jsx) => (type: any, props: Props, key?: React.Key) =>
  make(typeof type === "string" ? byName(type) : type, type === React.Fragment ? { children: React.Children.toArray(only(props.children)) } : props, key);

/** What useLocalSearchParams gives; `link` changes it. */
export const Address = React.createContext<Props>({});

/** A page whose address stays as it is, unless the test gives it a navigation of its own. */
const STAYS = { setParams() {} };

/** `page`: what is drawn, given the file's exports. `modules`: as for `screen`; the stores are the real ones. */
export async function underReact(t: TestContext, file: string, data: Data, page: (module: any) => React.ComponentType, modules: Record<string, object> = {}, address: Props = {}) {
  const own = ["window", "document", "event"].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const);
  const on = { addEventListener() {}, removeEventListener() {} };
  const document = { ...on, nodeType: 9, defaultView: { HTMLIFrameElement: class {} }, documentElement: {} };
  const place = { ...on, nodeType: 1, nodeName: "DIV", tagName: "DIV", namespaceURI: "http://www.w3.org/1999/xhtml", ownerDocument: document };
  document.documentElement = place;
  const world = globalThis as Props;
  Object.assign(world, { window: globalThis, document });

  const { module } = screen(file, data, {
    react: React,
    "react/jsx-runtime": { jsx: drawnWith(runtime.jsx), jsxs: drawnWith(runtime.jsxs), Fragment: React.Fragment },
    "services/data": data,
    ...modules,
    "expo-router": { useRouter: () => ({ push() {}, setParams() {} }), useNavigation: () => STAYS, useIsFocused: () => true, ...modules["expo-router"], useLocalSearchParams: () => React.useContext(Address) },
  });
  const Drawn = page(module);
  let setAddress!: (to: Props) => void, again!: (f: (n: number) => number) => void;
  const Root = () => {
    const [now, set] = React.useState(address);
    setAddress = set;
    again = React.useState(0)[1];
    return React.createElement(Address.Provider, { value: now }, React.createElement(Drawn));
  };
  // Its types are not installed.
  const web = (await import("react-dom/client" as string)) as { createRoot: (at: object, more: object) => { render: (x: unknown) => void; unmount: () => void } };
  const thrown: unknown[] = [];
  const root = web.createRoot(place, { onUncaughtError: (e: unknown) => void thrown.push(e) });
  /** `f` as an event of that priority: react-dom reads the kind of event off the window. */
  const step = async (way: Way, f: () => unknown, ms = 8) => {
    world.event = way === "tap" ? { type: "click" } : undefined;
    try {
      f();
    } finally {
      world.event = undefined;
    }
    await rest(ms);
    if (thrown.length) throw thrown[0];
  };
  await step("later", () => root.render(React.createElement(Root)));
  const parts = () => {
    const out: Part[] = [];
    const walk = (fiber: any) => {
      for (let f = fiber; f; f = f.sibling) {
        if (f.type?.part) out.push({ type: f.type.part, props: f.memoizedProps });
        walk(f.child);
      }
    };
    walk((root as any)._internalRoot.current.child);
    return out;
  };
  const redraw = () => step("tap", () => again((n) => n + 1));
  let open = true;
  const close = async () => {
    if (!open) return;
    open = false;
    await step("later", () => root.unmount());
    for (const [k, was] of own) if (was) Object.defineProperty(globalThis, k, was); else delete world[k];
  };
  // A test that fails half way leaves no page behind, whose timers would keep the run waiting.
  t.after(close);
  return {
    parts,
    part: (type: string, test: (props: Props) => unknown = () => true): Props => {
      const found = parts().find((x) => x.type === type && test(x.props));
      if (!found) throw new Error(`No ${type}. There are: ${parts().map((x) => `${x.type} ${x.props.title ?? x.props.label ?? ""}`).join(" | ")}`);
      return found.props;
    },
    step,
    redraw,
    link: (to: Props) => step("later", () => setAddress(to), 20),
    /** The same thing done `times` over; the page is drawn again after the `drawnAfter`-th (0: never). */
    repeat: async (way: Way, { times, drawnAfter }: Repeat, f: () => unknown) => {
      for (let i = 1; i <= times; i++) {
        await step(way, f);
        if (i === drawnAfter) await redraw();
      }
    },
    close,
  };
}

export type Repeat = { times: number; drawnAfter: number };
/** `one` for 1, 2, 3, 4 and 7 repeats, drawn again after none, the first or the second of them; gives what went wrong, by run. */
export async function repeats(one: (r: Repeat) => Promise<string | undefined>): Promise<string[]> {
  const wrong: string[] = [];
  for (const drawnAfter of [0, 1, 2])
    for (const times of [1, 2, 3, 4, 7]) {
      const said = await one({ times, drawnAfter });
      if (said) wrong.push(`${times} times, drawn again after ${drawnAfter || "none"}: ${said}`);
    }
  return wrong;
}
