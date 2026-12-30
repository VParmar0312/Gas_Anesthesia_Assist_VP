import type { PropsWithChildren, ReactNode } from "react";

/** C3.5: the web and Android draw the Library's rows with no menu (features/library/useRowMenu.ts); the iPhone's file is RowMenu.ios.tsx. */
export function RowMenu({ children }: PropsWithChildren): ReactNode {
  return children;
}
