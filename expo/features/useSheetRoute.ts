/**
 * T-C3.6b: the two sides of a sheet that is a page of its own on the iPhone and drawn in place elsewhere (content/sheetHold.ts
 * has the draft and the rule). `useSheetOwner` is for what opens it, `useSheetPage` for the page. Starting totals is the first.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { type Href, useIsFocused, useNavigation, useRouter } from "expo-router";
import type { SheetHold } from "../content/sheetHold";
import { NATIVE_SHEET, nativeSheetOn } from "../content/shell";

/** Whether such a sheet is a page of its own on this phone. */
export const sheetIsPage = (): boolean => nativeSheetOn(Platform.OS, NATIVE_SHEET);

/**
 * 'Close, then push': a page opened from inside a sheet is pushed by the page under it, once that one is in front again. A push
 * from the sheet itself opens as a modal over it and can end in a red box; right after the close it may land under it (S3).
 */
export function useAfterSheet<Draft, Said>(hold: SheetHold<Draft, Said>): void {
  const router = useRouter();
  const focused = useIsFocused();
  const next = useSyncExternalStore(hold.subscribe, hold.next, hold.next);
  useEffect(() => {
    if (!focused || !next) return;
    const href = hold.takeNext();
    if (href) router.push(href as Href);
  }, [focused, next, hold, router]);
}

/** `drawn`: draw the twin here. `said`: what the sheet handed back as it closed, until it is opened again or this page goes. */
export function useSheetOwner<Draft, Said>(hold: SheetHold<Draft, Said>, href: Href) {
  const router = useRouter();
  const [here, setHere] = useState(false);
  const isOpen = useSyncExternalStore(hold.subscribe, hold.isOpen, hold.isOpen);
  const said = useSyncExternalStore(hold.subscribe, hold.said, hold.said);
  useEffect(() => () => hold.heard(), [hold]);
  useAfterSheet(hold);
  return {
    drawn: here && isOpen,
    said,
    /** From the tap itself, never from an effect: that would run once for every place that shows the opener. */
    open: (first: () => Draft) => {
      if (!hold.open(first)) return;
      if (sheetIsPage()) router.push(href);
      else setHere(true);
    },
  };
}

/**
 * The draft as it is typed, for the sheet however it is drawn: while this is mounted, the sheet is there. `live` is false once the
 * draft is gone; the last one is still given then, for the moment in which the sheet slides out.
 */
export function useSheetDraft<Draft, Said>(hold: SheetHold<Draft, Said>): { draft: Draft | null; live: boolean } {
  useEffect(() => {
    const went = hold.came();
    return () => went();
  }, [hold]);
  const draft = useSyncExternalStore(hold.subscribe, hold.draft, hold.draft);
  const [last, setLast] = useState(draft);
  if (draft !== null && draft !== last) setLast(draft);
  return { draft: draft ?? last, live: draft !== null };
}

/**
 * For the route's own page, which goes by itself once there is no draft: after Save, Discard and Close, after an erase, and at
 * once when a link opened it with nothing held, or where the sheet is drawn in place. `home`: where such a link leads.
 *
 * S-898: it closes itself and never "the page in front". A save that ended as Crisis was pressed asked to go back after Crisis had
 * been asked for, and the router, which takes them in turn, took Crisis away. Its screen's `dispatch` names this page as the one
 * to go, `target` its own stack: with the page gone by then, the router does nothing.
 * (`home` needs no such care: only a link from outside finds no page below, and then there is no draft that a save could end.)
 */
export function useSheetPage<Draft, Said>(hold: SheetHold<Draft, Said>, home: Href): void {
  const router = useRouter();
  const navigation = useNavigation();
  const isOpen = useSyncExternalStore(hold.subscribe, hold.isOpen, hold.isOpen);
  const stays = isOpen && sheetIsPage();
  useEffect(() => {
    if (stays) return;
    if (router.canGoBack()) navigation.dispatch({ type: "POP", payload: { count: 1 }, target: navigation.getState()?.key });
    else router.replace(home);
  }, [stays, home, router, navigation]);
}
