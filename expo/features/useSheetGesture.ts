import { useEffect } from "react";
import { useNavigation } from "expo-router";
import { sheetGestureEnabled } from "../content/editorLayout";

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
}
