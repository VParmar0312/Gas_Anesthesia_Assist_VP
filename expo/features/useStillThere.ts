import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * T-C3.7a: true until this component itself goes. What it holds can go before it (the lock takes a sheet's content away): a
 * child's clean-up reads here which of the two it was, as React runs a parent's before its children's.
 */
export function useStillThere(): RefObject<boolean> {
  const here = useRef(true);
  useLayoutEffect(() => {
    here.current = true;
    return () => void (here.current = false);
  }, []);
  return here;
}
