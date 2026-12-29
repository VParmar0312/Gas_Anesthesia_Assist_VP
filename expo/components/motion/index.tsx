import React, { useContext, useMemo, type PropsWithChildren } from "react";
import type { MotionEngine } from "../ui/Motion";
import { MotionScopeContext } from "../ui/StaticScope";

/**
 * C3.1 (T-C3.1): the one door to a motion engine. Only the root layout imports this file; the kit asks the scope.
 *
 * "./engine" is engine.tsx, on React Native's Animated, unless the build was made with GAS_MOTION_ENGINE=reanimated
 * (metro.config.js). It is read here, while the file loads, and not when something is first drawn: Metro tells the app of a
 * fatal error for a late require that throws, even inside a try. An engine that cannot load is no engine: everything is
 * drawn static, and Crisis opens as it always does.
 */
function load(): MotionEngine | null {
  try {
    return (require("./engine") as { engine?: MotionEngine }).engine ?? null; // eslint-disable-line @typescript-eslint/no-require-imports
  } catch {
    return null;
  }
}
const engine = load();
/** What draws motion here: "legacy", "reanimated", or "none" when the engine could not load. */
export const engineName: MotionEngine["name"] | "none" = engine?.name ?? "none";

/** Installs the engine for everything under it. A StaticScope below still turns it off. */
export function MotionProvider({ children }: PropsWithChildren) {
  const above = useContext(MotionScopeContext);
  const scope = useMemo(() => ({ ...above, engine: above.still ? null : engine }), [above]);
  return <MotionScopeContext.Provider value={scope}>{children}</MotionScopeContext.Provider>;
}
