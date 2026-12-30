import { type ComponentRef, useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
  Keyboard,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  type ScrollView,
  TextInput,
  type View,
} from "react-native";
import {
  focusScrollY,
  keyboardViewport,
  type ScrollTrack,
  trackedScrollY,
  trackScroll,
} from "../content/editorLayout";

/** Space kept between the focused field and the edge of the visible area, in points. */
const REVEAL_MARGIN = 12;

/**
 * S-138 (7, native check): in the native sheet (iOS form sheet) a ScrollView never scrolls a focused field into view by
 * itself, so at the largest text size the autofocused note field sat under the keyboard. When the keyboard shows or
 * moves (iOS posts it again when another field takes focus), and when the scroll area's size changes while it is up
 * (KeyboardAvoidingView's padding), the focused field is measured in the scroll content and the area scrolls by
 * focusScrollY (content/editorLayout.ts). S-138 (7) review: when the content's height changes while the keyboard is up
 * (a multiline field grows or shrinks as text is typed), the focused field is measured again and, if its own height
 * changed, the area follows it, so the line being typed stays above the keyboard; a change elsewhere in the content
 * never moves the area. The native sheet keeps its bar (Cancel, Crisis) above the scroll area, so the
 * area's measured top already starts under the bar and a reveal never moves Crisis (D-74). Off (no listeners) unless `enabled`,
 * which CaseEditorSheet sets only on the native sheet on iOS: the drawn sheet and the web are unchanged.
 * `sheetTop` is the sheet's top in window points (the keyboard's frame is in window points). Reduce Motion: no animation.
 * S-138 (7) review, last pass: the offset is kept by trackScroll (content/editorLayout.ts), so scroll events from the
 * middle of the reveal's own animated scroll never stand for where the area is going. `hold` (the discard question is
 * showing): no reveal; the area goes to its top at once, so the question shows from its first line, and when the
 * question goes (Keep editing) the area returns to where it was, within the content's new height.
 * S-167: `show` puts a node (the Day row a chip opens under the keyboard) in the focused field's place until it is called
 * with null, as Screen's reveal does, also while the keyboard is down (S-619); one too tall shows its top. It goes to the scroll view with the rest, which ignores it.
 * S-887: `shows` names what the area holds. Once it holds something else, that is shown from its top, at once; the field
 * that had the focus then (`left`), on its way out, no longer moves the area.
 */
export function useKeyboardReveal({
  enabled,
  reduced,
  sheetTop,
  hold = false,
  shows,
}: {
  enabled: boolean;
  reduced: boolean;
  sheetTop: number;
  hold?: boolean;
  shows?: string;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const track = useRef<ScrollTrack>({ offset: 0, target: null });
  const held = useRef(false);
  // The offset when the question showed, and the one to go back to once the content has its new height.
  const saved = useRef<number | null>(null);
  const restore = useRef<number | null>(null);
  const area = useRef({ y: 0, height: 0 });
  const contentHeight = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const frame = useRef<number | null>(null);
  // The focused field's height when it was last measured, to tell typing (the field grows) from other changes.
  const last = useRef<{ input: unknown; height: number } | null>(null);
  const shown = useRef<ComponentRef<typeof View> | null>(null);
  const holds = useRef(shows);
  const left = useRef<unknown>(null);
  // Read inside callbacks that run after a render; kept current without re-subscribing.
  const latest = useRef({ reduced, sheetTop });
  useEffect(() => {
    latest.current = { reduced, sheetTop };
  }, [reduced, sheetTop]);

  // `typing`: called because the content's height changed. It acts only when the focused field's own height changed.
  const reveal = useCallback((typing: boolean) => {
    frame.current = null;
    const view = scroll.current;
    if (!view || held.current) return;
    if (restore.current !== null) {
      const y = Math.round(
        Math.min(
          Math.max(0, contentHeight.current - area.current.height),
          Math.max(0, restore.current),
        ),
      );
      restore.current = null;
      if (y !== Math.round(trackedScrollY(track.current))) {
        track.current = trackScroll(track.current, { kind: "scrollTo", y });
        view.scrollTo({ y, animated: false });
      }
    }
    const input = shown.current ?? TextInput.State.currentlyFocusedInput();
    const inner = view.getInnerViewRef();
    if (!input || input === left.current || !inner || (keyboardTop.current === null && !shown.current)) return;
    // Fails (and does nothing) when the focused field is not inside this scroll area.
    input.measureLayout(
      inner,
      (_x, fieldY, _w, fieldHeight) => {
        const node = input === shown.current;
        const grownBy =
          last.current?.input === input ? fieldHeight - last.current.height : 0;
        // The content's new height, which bounds the scroll, may come after a node is set: it is judged again then.
        if (node) typing = false;
        else last.current = { input, height: fieldHeight };
        if (typing && grownBy === 0) return;
        const viewportHeight = keyboardViewport({
          top: latest.current.sheetTop + area.current.y,
          height: area.current.height,
          keyboardTop: keyboardTop.current,
        });
        const y = focusScrollY({
          fieldY,
          fieldHeight: node ? Math.min(fieldHeight, viewportHeight - 2 * REVEAL_MARGIN) : fieldHeight,
          // Where the reveal's own scroll is going while it runs, not a partway offset from its animation.
          scrollY: trackedScrollY(track.current),
          viewportHeight,
          maxScrollY: contentHeight.current - area.current.height,
          margin: REVEAL_MARGIN,
          grownBy,
        });
        if (y === null || held.current) return;
        // The next reveal (fast typing) starts from where this one goes, not from the middle of its animation.
        track.current = trackScroll(track.current, { kind: "scrollTo", y });
        scroll.current?.scrollTo({ y, animated: !latest.current.reduced });
      },
      () => {},
    );
  }, []);

  // One reveal per frame, after the layout the event caused has been applied.
  // A keyboard or layout reveal is not narrowed to typing by a content change in the same frame.
  const pending = useRef(true);
  const schedule = useCallback(
    (typing = false) => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      pending.current = frame.current !== null ? pending.current && typing : typing;
      frame.current = requestAnimationFrame(() => reveal(pending.current));
    },
    [reveal],
  );

  useEffect(() => {
    if (!enabled || Platform.OS !== "ios") return;
    // The keyboard may already be up when the sheet opens.
    keyboardTop.current = Keyboard.metrics()?.screenY ?? null;
    const shown = Keyboard.addListener("keyboardDidShow", (e) => {
      keyboardTop.current = e.endCoordinates.screenY;
      schedule();
    });
    const moved = Keyboard.addListener("keyboardDidChangeFrame", (e) => {
      keyboardTop.current = e.endCoordinates.screenY;
      schedule();
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      keyboardTop.current = null;
      last.current = null;
    });
    return () => {
      shown.remove();
      moved.remove();
      hidden.remove();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [enabled, schedule]);

  const show = useCallback(
    (node: unknown) => {
      shown.current = node as ComponentRef<typeof View> | null;
      if (node) schedule();
    },
    [schedule],
  );

  // S-138 (7) native check, last pass: the discard question opens at its first line, not at the typing offset. A layout
  // effect, so no reveal scheduled by the same commit's layout events runs while the question shows.
  useLayoutEffect(() => {
    if (!enabled || Platform.OS !== "ios") return;
    held.current = hold;
    if (hold) {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      saved.current = trackedScrollY(track.current);
      restore.current = null;
      if (Math.round(saved.current) !== 0) {
        track.current = trackScroll(track.current, { kind: "scrollTo", y: 0 });
        scroll.current?.scrollTo({ y: 0, animated: false });
      }
    } else if (saved.current !== null) {
      // Keep editing: back where it was once the form is back (onContentSizeChange below brings the next reveal).
      restore.current = saved.current;
      saved.current = null;
    }
  }, [enabled, hold]);

  useLayoutEffect(() => {
    if (holds.current === shows) return;
    holds.current = shows;
    if (!enabled) return;
    left.current = TextInput.State.currentlyFocusedInput();
    restore.current = null;
    track.current = trackScroll(track.current, { kind: "scrollTo", y: 0 });
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [enabled, shows]);

  if (!enabled) return {};
  const user = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    track.current = trackScroll(track.current, { kind: "user", y: e.nativeEvent.contentOffset.y });
  };
  return {
    show,
    ref: scroll,
    scrollEventThrottle: 16,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      track.current = trackScroll(track.current, { kind: "scroll", y: e.nativeEvent.contentOffset.y });
    },
    // A drag or fling by the user ends the reveal's own scroll: its offset is taken from then on.
    onScrollBeginDrag: user,
    onMomentumScrollBegin: user,
    onLayout: (e: LayoutChangeEvent) => {
      const { y, height } = e.nativeEvent.layout;
      area.current = { y, height };
      if (keyboardTop.current !== null || shown.current) schedule();
    },
    onContentSizeChange: (_w: number, h: number) => {
      contentHeight.current = h;
      if (shown.current) schedule();
      // S-138 (7) review: typing that grows (or shrinks) the focused field keeps the line being typed in view. After
      // the discard question, the form's new height is known here, so the return to the saved offset runs from here.
      if (keyboardTop.current !== null || restore.current !== null) schedule(true);
    },
  };
}
