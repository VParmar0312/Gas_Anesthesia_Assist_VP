/**
 * T-C3.6b: the two sides of a sheet that is a page of its own on the iPhone and drawn in place elsewhere (content/sheetHold.ts
 * has the draft and the rule). `useSheetOwner` is for what opens it, `useSheetPage` for the page. Starting totals is the first.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { type Href, useIsFocused, useRouter } from "expo-router";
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
 */
export function useSheetPage<Draft, Said>(hold: SheetHold<Draft, Said>, home: Href): void {
  const router = useRouter();
  const isOpen = useSyncExternalStore(hold.subscribe, hold.isOpen, hold.isOpen);
  const stays = isOpen && sheetIsPage();
  useEffect(() => {
    if (stays) return;
    if (router.canGoBack()) router.back();
    else router.replace(home);
  }, [stays, home, router]);
}
