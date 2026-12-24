/**
 * S-612: the frame round the App Store v1 screens that are typed on. It ends at the keyboard, as a Gas 2.0 page does
 * (Screen, components/ui), so the field being typed in and the last line can be reached. Nothing on the screens changes
 * (D-12), nor on the web.
 */
import React, { type ComponentRef, type PropsWithChildren, useContext, useRef } from "react";
import { KeyboardAvoidingView, Platform, type ScrollViewProps } from "react-native";
import { ScrollView } from "../components/ui/ScrollView";
import { HeaderHeightContext } from "expo-router/react-navigation";
import { NumberFields } from "./NumberFields";
import { useTypedInView } from "./useFieldInView";

const useBar = () => useContext(HeaderHeightContext) ?? 0;

export function V1Page({ children }: PropsWithChildren) {
  const bar = useBar();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={bar}>
      {children}
    </KeyboardAvoidingView>
  );
}

/** A v1 page that is one scroll view: the field typed in is kept in view, and Next goes to the next number (S-530). */
export function V1Scroll({ children, ...props }: ScrollViewProps) {
  const bar = useBar();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const typed = useTypedInView(scroll, bar);
  return (
    <V1Page>
      <NumberFields scroll={scroll} top={bar}>
        {/* S-647: the first tap on a chip or a button acts, with the keyboard up too. A row of chips that scrolls by itself needs the same prop. */}
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" {...props} {...typed}>
          {children}
        </ScrollView>
      </NumberFields>
    </V1Page>
  );
}
