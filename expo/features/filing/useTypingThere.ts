import { useContext, useEffect, useState } from "react";
import { Keyboard, Platform, TextInput } from "react-native";
import { HeaderHeightContext } from "expo-router/react-navigation";

/** Gas's pinned button with its margins, and the gap above ACGME's page. */
const FOOTER = 72;
/** Never so low that ACGME's page has no room for a field and its label. */
const LEAST = 160;

/**
 * S-768: typing in a field on ACGME's page. Nothing scrolls the screen for such a field, so on a small iPhone the keyboard
 * covered the sign-in while the resident typed in it. `times` counts the keyboard coming up there, to bring the page up;
 * `room` is what is then left for it between the bar and the pinned button, so iOS keeps the field inside that. Fields of
 * Gas's own do not count.
 */
export function useTypingThere(): { times: number; room?: number } {
  const bar = useContext(HeaderHeightContext) ?? 0;
  const [there, setThere] = useState<{ times: number; top?: number }>({ times: 0 });
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let up = false;
    const show = Keyboard.addListener("keyboardWillShow", (e) => {
      const top = e.endCoordinates.screenY;
      // From one field there to the next iOS says it again; the page is already in place, or where the resident put it.
      if (!TextInput.State.currentlyFocusedInput()) setThere(up ? (t) => ({ ...t, top }) : (t) => ({ times: t.times + 1, top }));
      up = true;
    });
    const hide = Keyboard.addListener("keyboardWillHide", () => {
      up = false;
      setThere((t) => ({ times: t.times }));
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return { times: there.times, room: there.top === undefined ? undefined : Math.max(LEAST, there.top - bar - FOOTER) };
}
