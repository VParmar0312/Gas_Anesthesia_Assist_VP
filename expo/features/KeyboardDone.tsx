import React, { useEffect, useState } from "react";
import { InputAccessoryView, Keyboard, Platform, View } from "react-native";
import { Button, FOOTER_TEXT_MAX_SCALE } from "../components/ui/Button";
import { useTheme } from "../components/ui/theme";
import { type NumberField, useNextField } from "./NumberFields";

/**
 * U4.6 (S-090): the iPhone's number pad has no Return key, so a number field gets a bar above the keyboard with one
 * Done that puts the keyboard away. iOS only (React Native's own InputAccessoryView, no new dependency); on the web and
 * Android nothing is drawn. S-526: Field draws one for itself, because iOS shows a bar on the first field with its id only.
 * S-530: Next, beside it, goes to the page's next number field; the last has none. Both stop growing at twice the size, as
 * a sheet's footer buttons do, so the two stay on one line.
 * S-648: the bar is drawn over the keyboard, but React Native leaves its empty holder in the page, right over the field, and
 * the second time a field is drawn it is not hidden: the field then takes no touch. Touches pass through `HOLDER`.
 */
const HOLDER = { position: "absolute", width: 0, height: 0 } as const;

export function KeyboardDone({ id, input, box }: { id: string } & NumberField) {
  const t = useTheme();
  const next = useNextField({ input, box });
  if (Platform.OS !== "ios") return null;
  return (
    <View pointerEvents="none" collapsable={false} style={HOLDER}>
      <InputAccessoryView nativeID={id}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "flex-end",
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderTopWidth: 1,
            borderColor: t.line,
            backgroundColor: t.surface,
          }}
        >
          {next ? <Button title="Next" hint="Goes to the next number field." subtle textMaxScale={FOOTER_TEXT_MAX_SCALE} largeTitle="Next" onPress={next} /> : null}
          <Button title="Done" subtle textMaxScale={FOOTER_TEXT_MAX_SCALE} largeTitle="Done" onPress={() => Keyboard.dismiss()} />
        </View>
      </InputAccessoryView>
    </View>
  );
}

/**
 * U4.6 review: the keyboard's height while it is up (on iOS its frame includes the Done bar), 0 when it is down. The
 * calculator's pinned tray takes its cap from the space above it, and Screen (components/ui) keeps the field being
 * typed in on screen.
 * U4.6 fix 8 (web fallback): on the web, the part of the layout viewport the visual viewport no longer covers (a phone
 * browser's on-screen keyboard), at page zoom 1 and only past 120 px, so a desktop window or a pinch zoom reads 0. The
 * web export's text-size check emulates a keyboard this way, so it lays the page out as iOS does.
 */
export function useKeyboardHeight(): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    if (Platform.OS === "ios") {
      const show = Keyboard.addListener("keyboardWillShow", (e) =>
        setH(e.endCoordinates.height),
      );
      const hide = Keyboard.addListener("keyboardWillHide", () => setH(0));
      return () => {
        show.remove();
        hide.remove();
      };
    }
    const vv = Platform.OS === "web" && typeof window !== "undefined" ? window.visualViewport : null;
    if (!vv) return;
    const read = () => {
      const covered = document.documentElement.clientHeight - vv.height - vv.offsetTop;
      setH(vv.scale === 1 && covered > 120 ? Math.round(covered) : 0);
    };
    read();
    vv.addEventListener("resize", read);
    return () => vv.removeEventListener("resize", read);
  }, []);
  return h;
}
