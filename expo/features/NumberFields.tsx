/**
 * S-530: Next on the bar over the iPhone's number pad (features/KeyboardDone.tsx). A page or a sheet holds its own number
 * fields; Next goes to the one after this on the page, in the order it is read, and brings it into view. iOS only, as
 * only there a field draws the bar and joins.
 */
import React, {
  type ComponentRef,
  createContext,
  type PropsWithChildren,
  type RefObject,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { Keyboard, type ScrollView, type TextInput, type View } from "react-native";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { scrollY } from "../utils/barOffset";

/** The DOM members React Native's nodes have and its types leave out. */
type Rect = { top: number; bottom: number };
type Placed = { getBoundingClientRect: () => Rect; compareDocumentPosition: (other: unknown) => number };
const FOLLOWING = 4;
const placed = (node: unknown) => node as Placed | null;

/** A number field: what is typed in, and all of the field with its label. */
export type NumberField = { input: RefObject<ComponentRef<typeof TextInput> | null>; box: RefObject<ComponentRef<typeof View> | null> };

/** Whether `b` comes after `a` on the page. */
const follows = (a: NumberField, b: NumberField): boolean =>
  !!a.input.current && !!b.input.current && (placed(a.input.current)!.compareDocumentPosition(b.input.current) & FOLLOWING) !== 0;

/** The fields on one page. A field that comes later in time (a second count) may stand anywhere on it. */
function fieldsOnPage() {
  const fields = new Map<NumberField, () => void>();
  /** Worked out once for each set of fields: a letter typed draws every field again. */
  let last: NumberField | undefined;
  const changed = () => {
    last = undefined;
    for (const draw of fields.values()) draw();
  };
  return {
    join: (field: NumberField, draw: () => void) => {
      fields.set(field, draw);
      changed();
      return () => {
        fields.delete(field);
        changed();
      };
    },
    hasNext: (field: NumberField): boolean => {
      if (!last) for (const f of fields.keys()) if (!last || follows(last, f)) last = f;
      return fields.has(field) && field !== last;
    },
    next: (field: NumberField): NumberField | undefined => {
      let first: NumberField | undefined;
      for (const f of fields.keys()) if (follows(field, f) && (!first || follows(f, first))) first = f;
      return first;
    },
  };
}

const Page = createContext<{ fields: ReturnType<typeof fieldsOnPage>; show: (field: NumberField) => void } | null>(null);
/** The space kept between a field and the edges of what is in view. */
const MARGIN = 8;

/** Around the scroll view of a page or sheet. `top`: where the bar over it ends, when the scroll view goes on under it. */
export function NumberFields({ scroll, top = 0, children }: PropsWithChildren<{ scroll: RefObject<ComponentRef<typeof ScrollView> | null>; top?: number }>) {
  const reduced = useReducedMotion();
  const [fields] = useState(fieldsOnPage);
  const page = useMemo(
    () => ({
      fields,
      /** One too tall to show whole ends where the view ends, as its number is under its label. */
      show: ({ box }: NumberField) => {
        const view = scroll.current;
        const frame = placed(view)?.getBoundingClientRect();
        const content = placed(view?.getInnerViewRef())?.getBoundingClientRect();
        const at = placed(box.current)?.getBoundingClientRect();
        if (!view || !frame || !content || !at) return;
        const head = Math.max(frame.top, top) + MARGIN;
        const foot = Math.min(frame.bottom, Keyboard.metrics()?.screenY ?? Infinity) - MARGIN;
        const by = at.bottom > foot ? at.bottom - foot : Math.max(Math.min(0, at.top - head), at.bottom - foot);
        if (Math.abs(by) >= 1) view.scrollTo({ y: scrollY(frame.top - content.top + by, top, frame.top), animated: !reduced });
      },
    }),
    [fields, scroll, top, reduced],
  );
  return <Page.Provider value={page}>{children}</Page.Provider>;
}

/** Goes to the number field after this one; undefined on the last, and where there is no NumberFields. */
export function useNextField({ input, box }: NumberField): (() => void) | undefined {
  const page = useContext(Page);
  const fields = page?.fields;
  const [field] = useState<NumberField>(() => ({ input, box }));
  const join = useCallback((draw: () => void) => fields?.join(field, draw) ?? (() => {}), [fields, field]);
  const more = useSyncExternalStore(join, () => fields?.hasNext(field) ?? false);
  if (!more) return undefined;
  return () => {
    const next = fields?.next(field);
    if (!next) return;
    next.input.current?.focus();
    page?.show(next);
  };
}
