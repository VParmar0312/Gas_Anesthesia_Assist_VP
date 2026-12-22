import { useEffect, useState } from "react";
import { BOUNCE_MS } from "../utils/tapGuard";

/** S-313: false for BOUNCE_MS after the first draw, then true. `atOnce` skips the wait. */
export function useSettled(atOnce = false): boolean {
  const [settled, setSettled] = useState(atOnce);
  useEffect(() => {
    if (settled) return;
    const timer = setTimeout(() => setSettled(true), BOUNCE_MS);
    return () => clearTimeout(timer);
  }, [settled]);
  return settled;
}
