import { useEffect } from "react";
import { useNavigation } from "expo-router";
import { sheetGestureEnabled } from "../content/editorLayout";
import { spot } from "../utils/tapGuard";

/** What the native stack tells a page of its own slide, and of a pull that was given back. */
type Slides = {
  addListener: (type: "transitionStart" | "gestureCancel", told: (e: { data?: { closing?: boolean } }) => void) => () => void;
  isFocused: () => boolean;
};

/**
 * S-138 (5, Y-11b): on the native sheet (iOS form sheet, app/_layout.tsx) the swipe down is switched off while a save
 * runs, so the sheet cannot close half-way and the save still opens its page. Elsewhere nothing is set: a drawn sheet
 * sits inside another screen, whose own gesture setting (the kit's Screen) must stay as it is.
 */
export function useSheetGesture(nativeSheet: boolean, busy: boolean): void {
  const navigation = useNavigation();
  useEffect(() => {
    if (!nativeSheet) return;
    navigation.setOptions({
      gestureEnabled: sheetGestureEnabled({ nativeSheet, busy }),
    });
  }, [navigation, nativeSheet, busy]);
  // S-951: iOS begins to take the sheet away while its page is still there, so it is a pull: a button lets the page go first, and
  // then nobody hears this. It comes before the router drops the page (react-native-screens tells viewWillDisappear, then the
  // dismissal), so the change of path that follows refuses no tap on the page under it, Crisis least of all. A page opened from the
  // sheet covers it, which is told in the same words; but the router has gone there by then, so the sheet is not in front.
  // A sheet that a drag moved and iOS gives back says only gestureCancel (RNSScreen.mm: no viewWillAppear is told while it swipes).
  useEffect(() => {
    if (!nativeSheet) return;
    const page = navigation as unknown as Slides;
    const offs = [
      page.addListener("transitionStart", (e) => {
        if (!e.data?.closing) spot.stays();
        else if (page.isFocused()) spot.pulled(true);
      }),
      page.addListener("gestureCancel", () => spot.stays()),
    ];
    return () => offs.forEach((off) => off());
  }, [navigation, nativeSheet]);
}
