import React, { useContext } from "react";
import type { MotionEngine } from "./Motion";

/**
 * C1.1 (T-C1.1, craft design rule 12): what moves on a screen. The kit asks this context and never imports an
 * animation engine: the root layout installs one through a MotionProvider (C3.1, components/motion/index.tsx), and where
 * nothing did, there is none.
 *
 * `engine` is null by default, so the static branch is the kit's default code path: with no engine the kit mounts no
 * animated component at all, not even React Native's own (PressableScale draws an immediate opacity press, Toast a plain
 * view). `still` is true only inside a StaticScope, which every crisis route mounts (C3.1).
 */
export type MotionScope = {
  /** The installed engine; null until a MotionProvider installs one, when it could not load, and in a StaticScope. */
  engine: MotionEngine | null;
  /** Inside a StaticScope: nothing animated is mounted, whatever a provider above installed. */
  still: boolean;
};

const NO_ENGINE: MotionScope = { engine: null, still: false };
const STILL: MotionScope = { engine: null, still: true };

export const MotionScopeContext = React.createContext<MotionScope>(NO_ENGINE);

/** Everything below is drawn static: no engine, no animated component, whatever a provider above installed. */
export function StaticScope({ children }: { children: React.ReactNode }) {
  return <MotionScopeContext.Provider value={STILL}>{children}</MotionScopeContext.Provider>;
}

/** True inside a StaticScope. */
export function useStaticScope(): boolean {
  return useContext(MotionScopeContext).still;
}

/** The engine that draws motion here; null where everything is drawn static. */
export function useMotionEngine(): MotionEngine | null {
  return useContext(MotionScopeContext).engine;
}
