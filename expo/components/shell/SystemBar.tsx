import type { PropsWithChildren, ReactNode } from "react";

/** C2.5: the web and Android keep the kit's own bar (components/ui/BarSystem.tsx); the iPhone's file is SystemBar.ios.tsx. */
export function SystemBar({ children }: PropsWithChildren): ReactNode {
  return children;
}
