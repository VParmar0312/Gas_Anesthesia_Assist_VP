import React, { type ComponentRef, type Ref, useCallback, useRef } from "react";
import { Platform, ScrollView as NativeScrollView, type ScrollViewProps } from "react-native";
import { keptPlace } from "../../utils/keptPlace";

type Native = ComponentRef<typeof NativeScrollView>;

/**
 * S-668: React Native's ScrollView that keeps the reader's place when the page changes width, as when an iPhone Duo is
 * opened or closed. iOS leaves the scroll where it was in points, and an opened page is shorter: a crisis protocol read
 * past its middle went blank until it was scrolled. The place is kept in proportion, and never past the end. A browser
 * does this itself; with `maintainVisibleContentPosition` iOS holds the first lines, but may still leave the page past its end.
 */
export function ScrollView({ ref, onScroll, onLayout, onContentSizeChange, scrollEventThrottle = 32, ...props }: ScrollViewProps & { ref?: Ref<Native> }) {
  const own = useRef<Native | null>(null);
  const seen = useRef({ y: 0, view: 0, width: 0, height: 0 });
  const both = useCallback(
    (node: Native | null) => {
      own.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
    [ref],
  );
  const given = { ...props, onScroll, onLayout, onContentSizeChange, scrollEventThrottle };
  if (Platform.OS === "web" || props.horizontal) return <NativeScrollView ref={both} {...given} />;
  const settle = (y: number) => {
    if (y === seen.current.y) return;
    seen.current.y = y;
    own.current?.scrollTo({ y, animated: false });
  };
  return (
    <NativeScrollView
      ref={both}
      {...given}
      onScroll={(e) => {
        seen.current.y = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
      onLayout={(e) => {
        seen.current.view = e.nativeEvent.layout.height;
        onLayout?.(e);
      }}
      onContentSizeChange={(width, height) => {
        const before = { ...seen.current };
        Object.assign(seen.current, { width, height });
        settle(keptPlace(before, { width, height }, !!props.maintainVisibleContentPosition));
        onContentSizeChange?.(width, height);
      }}
    />
  );
}
