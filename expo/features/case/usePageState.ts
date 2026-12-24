/** U2.7: the case page's short-lived state, kept out of CasePage.tsx (400-line limit, U2.1). */
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWindowDimensions } from "react-native";
import { useIsFocused, useNavigation } from "expo-router";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import type { GasCase } from "../../content/caseWorkspace";
import { feel } from "../../services/haptics";
import { markRoom } from "./saveCase";
import { createLeaveGuard, refusedText, type UndoDelete } from "./undoDelete";

/** How long a short message after an action stays above the footer. */
export const FEEDBACK_MS = 6000;

/**
 * S-441: a message drawn over a list being ticked down waits until no line has been ticked for this long. It takes the
 * place of the lowest lines, so at once its Undo came under the finger and the next tap there took the tick back.
 */
export const TICKING_MS = 1500;

/** One way back from what was just done, on the message that says it. */
export type WayBack = { title: "Undo" | "Redo"; onPress: () => void };
/** S-414, S-417: how a part of the case page says what it did, with its way back. `ticking`: after TICKING_MS. */
export const CaseSay = createContext<(text: string, back?: WayBack, ticking?: boolean) => void>(() => undefined);

/** S-596: the page says that the phone refused a change. Short at the accessibility sizes, where the reason ran off the screen. */
export function useRefused() {
  const say = useContext(CaseSay);
  const { fontScale } = useWindowDimensions();
  return (e: unknown, back?: WayBack) => {
    feel("saveFailed");
    say(fontScale >= ACCESSIBILITY_SCALE ? "Not saved. Try again." : refusedText(e), back);
  };
}

/** S-596: a change no button of its own reports: true once the phone kept it, else the page says why, with `back` still offered. */
export function useKept(write: (f: (x: GasCase) => GasCase) => Promise<unknown>) {
  const refused = useRefused();
  return (f: (x: GasCase) => GasCase, back?: WayBack) =>
    write(f).then(
      () => true,
      (e) => {
        refused(e, back);
        return false;
      },
    );
}

/** S-241: true while the case page shows In room, for the parts that save by themselves. */
export const InRoom = createContext(false);

/** S-478: the case a case page shows, for the links on it (usePageCase.ts). */
export const ShownCase = createContext<string | undefined>(undefined);

/** S-241: a page opened on In room (Today's card, OR's Other cases). The OR tab only being shown is not work on it. */
export function useOpenedInRoom(id: string, opened: boolean) {
  useEffect(() => {
    if (opened) void markRoom(id);
  }, [opened, id]);
}

/**
 * What an action did ("Added 12 room setup items…"), shown in a Toast above the footer button so it is in view
 * wherever the page is scrolled. `hush` clears it (the next stage or footer tap); it also clears after FEEDBACK_MS.
 * `focused`: false while another page is in front.
 */
export function useFeedback(focused = true) {
  const [feedback, setFeedback] = useState<{ text: string; back?: WayBack; n: number }>({ text: "", n: 0 });
  useEffect(() => {
    if (!feedback.text) return;
    const t = setTimeout(
      () => setFeedback((f) => (f.n === feedback.n ? { ...f, text: "" } : f)),
      FEEDBACK_MS,
    );
    return () => clearTimeout(t);
  }, [feedback]);
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
  // S-761: what `ticking` holds back is not said while another page is in front; it waits for the way back.
  const held = useRef<() => void>(undefined);
  useEffect(() => {
    if (focused && held.current) waiting.current = setTimeout(held.current, TICKING_MS);
    return () => clearTimeout(waiting.current);
  }, [focused]);
  const drop = () => {
    clearTimeout(waiting.current);
    held.current = undefined;
  };
  const hush = () => {
    drop();
    setFeedback((f) => (f.text ? { ...f, text: "" } : f));
  };
  const back = feedback.back;
  const press = () => {
    hush();
    back?.onPress();
  };
  return {
    text: feedback.text,
    /** The Toast's props. */
    shown: {
      message: feedback.text,
      onUndo: back?.title === "Undo" ? press : undefined,
      action: back?.title === "Redo" ? { title: back.title, onPress: press } : undefined,
    },
    say: (text: string, back?: WayBack, ticking = false) => {
      drop();
      const show = () => {
        held.current = undefined;
        setFeedback((f) => ({ text, back, n: f.n + 1 }));
      };
      // With a message already there the footer is as tall as it gets, so the next one takes its place at once.
      if (!ticking || feedback.text) return show();
      held.current = show;
      waiting.current = setTimeout(show, TICKING_MS);
    },
    hush,
  };
}

/**
 * A pending delete of this case (the Undo window, then the write). The pending list lives at module level, so it
 * outlives the page. The commit asks `mayGoBack` before the store write: whether this page stayed the focused screen
 * for the whole window and still is (createLeaveGuard). The write itself unmounts this page (the route shows its
 * "not found" branch), which marks it left, so the answer must come first. After the write, `deleted` runs the page's
 * onDeleted (on /case/[id]: back, or Today when the page was opened by its address and has nothing behind it) only if
 * the route is still the focused screen: a crisis list pushed over it during the window or the write stays where it
 * is. S-139: a write the phone refused brings the case back; `onFailed` then gets the sentence to show, on the page
 * that shows this case.
 */
export function usePendingDelete(
  deletes: UndoDelete,
  id: string,
  onDeleted?: () => void,
  onFailed?: (message: string) => void,
) {
  useSyncExternalStore(deletes.subscribe, deletes.snapshot, deletes.snapshot);
  const focused = useIsFocused();
  const navigation = useNavigation();
  const [guard] = useState(createLeaveGuard);
  const deleting = deletes.isPending(id);
  const latest = useRef({ id, onDeleted, onFailed, focused });
  useEffect(() => {
    latest.current = { id, onDeleted, onFailed, focused };
  });
  useEffect(
    () =>
      deletes.onFailed((failedId, e) => {
        if (failedId === latest.current.id)
          latest.current.onFailed?.(refusedText(e));
      }),
    [deletes],
  );
  // Blur while the delete is pending, Undo window or write, marks the page left; nothing pending starts it afresh.
  useEffect(() => {
    if (!deleting) guard.reset();
    else if (!focused) guard.leave(true);
  }, [deleting, focused, guard]);
  useEffect(
    () => () => guard.leave(deletes.isPending(latest.current.id)),
    [deletes, guard],
  );
  return {
    deleting,
    /** Asked before the write. The focus read now, as well as the last render's, so an unrendered blur counts. */
    mayGoBack: () =>
      guard.mayNavigate(latest.current.focused && navigation.isFocused()),
    /** Run after the write. `navigation` is the route's, which outlives this page's unmount. */
    deleted: () => {
      if (navigation.isFocused()) latest.current.onDeleted?.();
    },
  };
}
