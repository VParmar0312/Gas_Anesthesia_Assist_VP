/**
 * Feature flags (ops/v3/fable/07-ARCHITECTURE.md A10; packet 002). Work beyond the approved scope, or a screen that
 * is mid-migration, ships behind a flag that defaults to off. A flag can be turned on only from the component
 * catalogue (/catalogue) on a development or TestFlight build; nothing reads a flag from the network.
 * Remove a flag in the commit that makes its behaviour the only one.
 *
 * S-073: stored overrides apply only where the switches are shown (development, preview and testflight builds on a
 * phone, as for the feedback header item, D-80). A TestFlight override kept on a phone that later installs the store
 * build (same bundle ID) resolves to the defaults there, and the web preview always runs the defaults.
 */
import { feedbackInHeader, type FeedbackBuild } from "./feedback";

export const flagDefaults = {
  /** 04 §2.3: the OR-dim scheme on the OR tab. */
  orDim: false,
  /** U1.8 tester switch (S-073): the classic (pre-native) shell, for comparing it with the native one. */
  classicShell: false,
  /** S-098: the case-weight dose lines on two drug pages; off until the attending's review is recorded. */
  doseForWeight: false,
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

/**
 * S-073: the catalogue's flag switches show on tester builds on a phone only, never on production or the web.
 * S-111: the simulator build (eas.json "simulator", which extends development) counts as a tester build here, so a
 * flag can be tried in the simulator. The feedback header item keeps its own rule (D-80).
 */
export function flagSwitchesShown(b: Pick<FeedbackBuild, "platform" | "profile">): boolean {
  return feedbackInHeader(b) || (b.platform !== "web" && b.profile === "simulator");
}

/** S-073: the flags in force. Every stored override passes the same gate as the switches. */
export function activeFlags(stored: unknown, b: Pick<FeedbackBuild, "platform" | "profile">): Flags {
  return flagSwitchesShown(b) ? resolveFlags(stored) : { ...flagDefaults };
}
