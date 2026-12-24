import { type ComponentRef, type RefObject, useMemo, useRef } from "react";
import { type GestureResponderEvent, PixelRatio, Platform, type ScrollView, TextInput } from "react-native";
import { typeScale } from "../constants/theme";

/** The space kept between what is brought into view and the edges of what can be seen of the page. */
export const REVEAL_MARGIN = 8;

/** The DOM members React Native's nodes have and its types leave out. */
type Span = { top: number; bottom: number };
type Node = { getBoundingClientRect: () => Span & { height: number }; parentElement: Node | null; tagName: string };
/** React Native's Modal. What is in one is in the page's tree, and its focus event reaches the page, but it is drawn over it. */
const MODAL = "RN:ModalHostView";

const around = new WeakMap<object, object>();
/** For a field that draws its label: `box` holds both, and is what comes into view. */
export const showTogether = (input: object | null, box: object | null) => void (input && box && around.set(input, box));

/**
 * `caret`: about how far down the field the line typed on is, where the finger or the typing has told; React Native does
 * not say. `left`: the page has gone elsewhere since, so only typing brings it back.
 */
type Typed = { input: Node; height: number; caret?: number; left: boolean };

/**
 * S-581: on iOS a field of the page's own that takes focus is scrolled between the bar (`top`) and the keyboard, with its
 * label, and again when what is in view changes (`show`) or the field grows as it is typed in. The page hears the focus
 * event of every field in its scroll view, so no field has to ask, and a field in the footer, a sheet or another page
 * never moves it. One too tall shows its first line, or only the line typed on where there is no room for both.
 * `band`: Screen's; `leave`: the page is being scrolled to something else. Nothing on the web or Android.
 */
export function useFieldInView({ scroll, top, band }: {
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  top: number;
  band: RefObject<{ under: number; animated: boolean }>;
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
      const input = at.input.getBoundingClientRect();
      const line = typeScale.body.line * PixelRatio.getFontScale();
      // Less than half a line is the focused field's thicker border, not typing.
      const grown = Math.abs(input.height - at.height) > line / 2;
      if (typing ? !grown : at.left) return;
      at.left = false;
      const frame = (view as unknown as Node).getBoundingClientRect();
      const head = Math.max(frame.top, top) + REVEAL_MARGIN;
      const foot = frame.bottom - band.current.under - REVEAL_MARGIN;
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
      const whole = (around.get(at.input) as Node | undefined)?.getBoundingClientRect() ?? input;
      const span: Span =
        [whole, input].find((box) => box.height <= room) ??
        (!stay && typed.bottom - input.top <= room ? { top: input.top, bottom: input.top + room } : typed);
      let by = Math.max(0, span.bottom - foot);
      if (span.top - by < head) by = span.top - head;
      if (Math.abs(by) < 1) return;
      view.scrollTo({ y: Math.max(0, frame.top - content.getBoundingClientRect().top + by), animated: band.current.animated });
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
      props: Platform.OS === "ios" ? {
        onFocus: () => {
          field.current = null;
          const input = focused(), content = page();
          for (let node = input; node !== content; node = node.parentElement) if (!node || node.tagName === MODAL) return;
          if (!input) return;
          const caret = touch.current?.on === input ? touch.current.y : undefined;
          touch.current = null;
          field.current = { input, height: input.getBoundingClientRect().height, caret, left: false };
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
  }, [scroll, top, band]);
}
