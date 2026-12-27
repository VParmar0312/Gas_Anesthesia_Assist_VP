import { useLayoutEffect } from "react";
import { Appearance, Platform } from "react-native";
import { preferencesStore, usePreference, useStoreSelect } from "../services/data";
import { appearanceTeller } from "../utils/appearance";

const tell = appearanceTeller(Appearance);

/** C2.5: the root's; iPhone only. As soon as the choice is read, while the splash still covers the app. */
export function useAppearance(): void {
  const theme = usePreference("theme");
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  useLayoutEffect(() => {
    if (Platform.OS === "ios" && loaded) tell(theme);
  }, [theme, loaded]);
}
