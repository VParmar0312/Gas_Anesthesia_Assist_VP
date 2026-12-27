import React, { type ComponentRef, type Ref, useCallback, useRef } from "react";
import { Platform, ScrollView as NativeScrollView, type ScrollViewProps } from "react-native";
import { fromRest } from "../../utils/barOffset";
import { keptPlace } from "../../utils/keptPlace";

type Native = ComponentRef<typeof NativeScrollView>;

/**
 * S-668: React Native's ScrollView that keeps the reader's place when the page changes width, as when an iPhone Duo is
 * opened or closed. iOS leaves the scroll where it was in points, and an opened page is shorter: a crisis protocol read
 * past its middle went blank until it was scrolled. The place is kept in proportion, and never past the end. A browser
 * does this itself; with `maintainVisibleContentPosition` iOS holds the first lines, but may still leave the page past its end.
 */
export function ScrollView({
  ref,
  onScroll,
  onLayout,
  onContentSizeChange,
  scrollEventThrottle = 32,
  over = 0,
  ...props
}: ScrollViewProps & {
  ref?: Ref<Native>;
  /** C2.5: how much of the view's top a clear bar stands over (utils/barOffset.ts). */
  over?: number;
}) {
  const own = useRef<Native | null>(null);
  // C2.5: `down` is how far below its rest the page stands, as each scroll event found it: 0 until the first. iOS need not
  // send one for a page at rest, whose offset under a clear bar is minus the bar's height, nor when the bar turns clear or solid.
  const seen = useRef({ down: 0, view: 0, width: 0, height: 0 });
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
    const down = fromRest(y, over);
    if (down === seen.current.down) return;
    seen.current.down = down;
    own.current?.scrollTo({ y, animated: false });
  };
  return (
    <NativeScrollView
      ref={both}
      {...given}
      onScroll={(e) => {
        seen.current.down = fromRest(e.nativeEvent.contentOffset.y, over);
        onScroll?.(e);
      }}
      onLayout={(e) => {
        seen.current.view = e.nativeEvent.layout.height;
        onLayout?.(e);
      }}
      onContentSizeChange={(width, height) => {
        const { down, ...laidOut } = seen.current;
        Object.assign(seen.current, { width, height });
        settle(keptPlace({ ...laidOut, y: down - over }, { width, height }, !!props.maintainVisibleContentPosition, over));
        onContentSizeChange?.(width, height);
      }}
    />
  );
}
