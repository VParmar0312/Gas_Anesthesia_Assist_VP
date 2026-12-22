import React, { type ComponentRef, useEffect, useRef } from "react";
import { View } from "react-native";
import { Notice, useRevealInScreen } from "../components/ui";

/**
 * s5-a (U5.2), S-316: why a button refused (Save on the case form, Calculate on the malignant hyperthermia page), scrolled
 * into view as it appears, as the button may be at the edge of the screen. Then let go of, so a field tapped next is not
 * scrolled away. Give it a new `key` for each try, so the same reason twice shows twice.
 */
export function Refused({ reason }: { reason: string }) {
  const reveal = useRevealInScreen();
  const box = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    reveal(box.current);
    const letGo = setTimeout(() => reveal(null), 500);
    return () => {
      clearTimeout(letGo);
      reveal(null);
    };
  }, [reveal]);
  return (
    <View ref={box}>
      <Notice error appear>
        {reason}
      </Notice>
    </View>
  );
}
