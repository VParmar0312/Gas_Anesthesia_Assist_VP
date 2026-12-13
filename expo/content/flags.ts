/**
 * Feature flags (ops/v3/fable/07-ARCHITECTURE.md A10; packet 002). Work beyond the approved scope, or a screen that
 * is mid-migration, ships behind a flag that defaults to off. A flag can be turned on only from the component
 * catalogue (/catalogue) on a development or TestFlight build; nothing reads a flag from the network.
 * Remove a flag in the commit that makes its behaviour the only one.
 */
export const flagDefaults = {
  /** Packet 003: the one Capture sheet replaces paste-plan, pre-chart, board and new-case. */
  captureSheet: false,
  /** Packet 004: the case page built from stages and collapsible sections. */
  flowCasePage: false,
  /** Packet 005: ask-to-finish logging (question sheet, then the confirmation card). */
  askToFinish: false,
  /** 04 §2.3: the OR-dim scheme on the OR tab. */
  orDim: false,
} as const;
export type Flag = keyof typeof flagDefaults;
export type Flags = Record<Flag, boolean>;
export const flagNames = Object.keys(flagDefaults) as Flag[];

/** Stored overrides are untrusted: unknown names and non-boolean values are dropped. */
export function resolveFlags(overrides: unknown): Flags {
  const out: Flags = { ...flagDefaults };
  if (overrides && typeof overrides === "object")
    for (const k of flagNames) {
      const v = (overrides as Record<string, unknown>)[k];
      if (typeof v === "boolean") out[k] = v;
    }
  return out;
}
