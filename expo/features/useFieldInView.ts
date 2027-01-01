import { type ComponentRef, type RefObject, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { type GestureResponderEvent, PixelRatio, Platform, type ScrollView, TextInput } from "react-native";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { typeScale } from "../constants/theme";
import { scrollY } from "../utils/barOffset";

/** The space kept between what is brought into view and the edges of what can be seen of the page. */
export const REVEAL_MARGIN = 8;

/** The DOM members React Native's nodes have and its types leave out. */
type Span = { top: number; bottom: number };
type Node = { getBoundingClientRect: () => Span & { height: number }; parentElement: Node | null; tagName: string };
/** React Native's Modal. What is in one is in the page's tree, and its focus event reaches the page, but it is drawn over it. */
const MODAL = "RN:ModalHostView";

const around = new WeakMap<object, object>();
/** For a field that draws its label: `box` holds both, and is what comes into view. A box may stand in a larger one. */
export const showTogether = (input: object | null, box: object | null) => void (input && box && around.set(input, box));

/**
 * `caret`: about how far down the field the line typed on is, where the finger or the typing has told; React Native does
 * not say. `whole`: how tall the field was with all that goes with it. `left`: the page has gone elsewhere since, so only
 * typing brings it back.
 */
type Typed = { input: Node; height: number; whole: number; caret?: number; left: boolean };

/** The field and what goes with it, the largest first. */
const boxesOf = (input: Node) => {
  const boxes = [input.getBoundingClientRect()];
  for (let box = around.get(input); box; box = around.get(box)) boxes.unshift((box as Node).getBoundingClientRect());
  return boxes;
};

const NO_STRIP: RefObject<number> = { current: 0 };

/**
 * S-581: on iOS a field of the page's own that takes focus is scrolled between the bar (`top`) and the keyboard, with its
 * label, and again when what is in view changes (`show`) or the field grows as it is typed in. The page hears the focus
 * event of every field in its scroll view, so no field has to ask, and a field in the footer, a sheet or another page
 * never moves it. One too tall shows its first line, or only the line typed on where there is no room for both.
 * `band`: Screen's; `leave`: the page is being scrolled to something else. Nothing on the web or Android.
 * `strip`: a sheet's, how far its scroll view goes on under the home bar, and so behind the keyboard.
 */
export function useFieldInView({ scroll, top, band, strip = NO_STRIP }: {
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  top: number;
  band: RefObject<{ under: number; animated: boolean }>;
  strip?: RefObject<number>;
}) {
  const field = useRef<Typed | null>(null);
  /** `was`: the caret before the finger, which may be there to scroll. */
  const touch = useRef<{ on: unknown; y: number; was?: number } | null>(null);
  return useMemo(() => {
    const focused = () => TextInput.State.currentlyFocusedInput() as unknown as Node | null;
    const page = () => (scroll.current?.getInnerViewRef() ?? null) as unknown as Node | null;
    const show = (typing: boolean) => {
      const at = field.current, view = scroll.current, content = page();
      if (!at || !view || !content || focused() !== at.input) return;
      const boxes = boxesOf(at.input);
      const whole = boxes[0], input = boxes[boxes.length - 1];
      const line = typeScale.body.line * PixelRatio.getFontScale();
      // Less than half a line is the focused field's thicker border, not typing.
      const grown = Math.abs(input.height - at.height) > line / 2;
      // A number that is refused says why under its field.
      const taller = whole.height - at.whole > line / 2;
      if (typing) at.whole = whole.height;
      if (typing ? !grown && !taller : at.left) return;
      at.left = false;
      const frame = (view as unknown as Node).getBoundingClientRect();
      const head = Math.max(frame.top, top) + REVEAL_MARGIN;
      const foot = frame.bottom - band.current.under - strip.current - REVEAL_MARGIN;
      const room = foot - head;
      if (grown) {
        // A tap in an empty or short field puts the typing at the end of its text, wherever the finger was. So one that
        // fitted shows its end: the line typed on is no further from that than the field was tall.
        at.caret = at.height <= room ? input.height : (at.caret ?? at.height) + input.height - at.height;
        at.height = input.height;
      }
      const caret = input.top + Math.min(Math.max(at.caret ?? 0, 0), input.height);
      const typed = { top: Math.max(input.top, caret - line), bottom: Math.min(input.bottom, caret + line) };
      // Too tall: from its first line where that and the line typed on both fit, unless that line is in view already.
      const stay = grown || (at.caret !== undefined && typed.top >= head && typed.bottom <= foot);
      const span: Span =
        boxes.find((box) => box.height <= room) ??
        (!stay && typed.bottom - input.top <= room ? { top: input.top, bottom: input.top + room } : typed);
      let by = Math.max(0, span.bottom - foot);
      if (span.top - by < head) by = span.top - head;
      if (Math.abs(by) < 1) return;
      view.scrollTo({ y: scrollY(frame.top - content.getBoundingClientRect().top + by, top, frame.top), animated: band.current.animated });
    };
    // After the layout the event caused.
    const soon = (typing: boolean) => {
      if (field.current) requestAnimationFrame(() => show(typing));
    };
    const leave = () => {
      if (field.current) field.current.left = true;
    };
    return {
      show: () => soon(false),
      leave,
      /** The field is off the page: not even typing brings it back. */
      drop: () => void (field.current = null),
      props: Platform.OS === "ios" ? {
        onFocus: () => {
          field.current = null;
          const input = focused(), content = page();
          for (let node = input; node !== content; node = node.parentElement) if (!node || node.tagName === MODAL) return;
          if (!input) return;
          const caret = touch.current?.on === input ? touch.current.y : undefined;
          touch.current = null;
          field.current = { input, height: input.getBoundingClientRect().height, whole: boxesOf(input)[0].height, caret, left: false };
          soon(false);
        },
        onTouchStart: (e: GestureResponderEvent) => {
          const y = e.nativeEvent.locationY, at = field.current;
          touch.current = { on: e.target, y, was: at?.caret };
          if (at && touch.current.on === at.input) at.caret = y;
        },
        onScrollBeginDrag: () => {
          const at = field.current;
          if (at && touch.current?.on === at.input) at.caret = touch.current.was;
          touch.current = null;
          leave();
        },
        onContentSizeChange: () => soon(true),
      } : null,
    };
  }, [scroll, top, band, strip]);
}

/** How far down a scroll view is, and how far down it goes. */
export function scrolled(view: ComponentRef<typeof ScrollView> | null) {
  const content = view?.getInnerViewRef();
  if (!view || !content) return { y: 0, end: 0 };
  const [frame, page] = [view, content].map((node) => (node as unknown as Node).getBoundingClientRect());
  return { y: Math.max(0, frame.top - page.top), end: Math.max(0, page.height - frame.height) };
}

type Placed = { measureInWindow: (told: (x: number, y: number, width: number, height: number) => void) => void };
/**
 * S-897: a drawn sheet's own way to bring a node into view (RevealContext), at once. Without one, what is in the sheet asked the page
 * under it, which scrolled in its place. One too tall shows its top. `strip`: as useFieldInView's.
 */
export function useShowIn(scroll: RefObject<ComponentRef<typeof ScrollView> | null>, strip = NO_STRIP) {
  return useCallback(
    (node: Placed | null) => {
      if (!node) return;
      // After the layout of the same change.
      requestAnimationFrame(() => {
        const view = scroll.current;
        if (!view) return;
        const frame = (view as unknown as Node).getBoundingClientRect();
        node.measureInWindow((_x, y, _w, height) => {
          let by = Math.max(0, y + height + REVEAL_MARGIN - (frame.bottom - strip.current));
          if (y - by < frame.top + REVEAL_MARGIN) by = y - frame.top - REVEAL_MARGIN;
          if (Math.abs(by) >= 1) view.scrollTo({ y: scrollY(scrolled(view).y + by, 0, frame.top), animated: false });
        });
      });
    },
    [scroll, strip],
  );
}

/**
 * S-611, S-612: the same for a scroll view that nothing is drawn over, as in the sheets Gas draws and on the v1.0.0 pages:
 * its frame ends at the keyboard or at the button pinned there. Its props go on the scroll view; none on the web or Android.
 * What takes the place of all it holds is shown from its top, at once and before it is drawn, on the web too:
 * S-887: `shows` names what the scroll view holds. Once it holds something else, a field of what was there, on its way out
 * with the focus, no longer moves it.
 * T-C3.6a: `ask.on`: the discard question stands in the form's place. Once it is gone the form is back at `ask.from`, as on
 * the native sheet (useKeyboardReveal's `hold`). The sheet reads that (`scrolled`) before it asks: by the time the question is
 * laid out a browser has cut the offset down to the question's height.
 */
export function useTypedInView(
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>,
  top = 0,
  shows?: string,
  ask?: { on: boolean; from: RefObject<number> },
  strip?: RefObject<number>,
) {
  const reduced = useReducedMotion();
  const band = useRef({ under: 0, animated: false });
  useLayoutEffect(() => {
    band.current.animated = !reduced;
  }, [reduced]);
  const typed = useFieldInView({ scroll, top, band, strip });
  const shown = useRef(shows);
  useLayoutEffect(() => {
    if (shown.current === shows) return;
    shown.current = shows;
    typed.leave();
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, shows, typed]);
  const on = !!ask?.on, from = ask?.from;
  const asked = useRef(on);
  useLayoutEffect(() => {
    if (asked.current === on) return;
    asked.current = on;
    if (on) typed.drop();
    scroll.current?.scrollTo({ y: on ? 0 : Math.min(from?.current ?? 0, scrolled(scroll.current).end), animated: false });
  }, [scroll, on, from, typed]);
  // As the keyboard comes up iOS still has the scroll view near its full height, and would stop the scroll short of the last
  // fields (S-625 is the same prop on a Screen). No blank is left: a field and its margin end before the page does.
  return typed.props && { ...typed.props, onLayout: typed.show, scrollToOverflowEnabled: true };
}
