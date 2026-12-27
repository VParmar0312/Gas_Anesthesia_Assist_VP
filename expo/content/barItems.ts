/**
 * C2.5 (T-C2.5, craft program §3.3): what stands at the right of a screen's bar, in order: the page's own actions on a
 * page with Back; Feedback (tester builds, D-80) and the Preferences gear on a root; Crisis last. The same conditions as
 * the kit's right-hand group (components/ui/index.tsx) and headerRightShown, which is true exactly when this list has an
 * item (tests/bar-items.test.ts). Crisis is here exactly where D-74 allows a header Crisis: never on Today, OR, the
 * Library root or the crisis list (headerCrisisOnRoot), and never on a protocol, which passes `crisis: false`.
 *
 * Pure: it asks nothing of React Native. An item says what it is; the screen gives each its press by `key`.
 */
import { headerCrisisOnRoot, headerPrefsOnRoot } from "./routes";

/** A bar item without its press (BarItem of the native bar pair). */
export type BarItemSpec = {
  key: string;
  /** The word drawn, or the spoken name of an icon. */
  title: string;
  /** An SF Symbols name. */
  icon?: string;
  iconOnly?: boolean;
  /** danger: Crisis. accent: the page has a note, or is saved. */
  tint?: "danger" | "accent";
  /** Spoken after the name. */
  hint?: string;
  /** On now, as a saved page's star is: for the React icon. Screen leaves it out of what the system draws. */
  selected?: boolean;
};
/**
 * A page's own action (the note, the star) as the bar draws it: what it is, and its press. `busy`, while the press before is
 * being saved, is no part of what the item is: told to iOS, it would make every button of the bar anew, twice for one press.
 */
export type BarAction = BarItemSpec & { onPress: () => void; busy?: boolean };

/** The items every screen shares. The icons are the kit's own (components/ui/Icon.tsx: feedback, settings). */
export const FEEDBACK_ITEM = { key: "feedback", title: "Feedback", icon: "message", iconOnly: true } as const satisfies BarItemSpec;
export const PREFERENCES_ITEM = { key: "preferences", title: "Preferences", icon: "gearshape", iconOnly: true } as const satisfies BarItemSpec;
export const CRISIS_ITEM = { key: "crisis", title: "Crisis", tint: "danger" } as const satisfies BarItemSpec;
/** At the left, on a page iOS draws no Back for: the first of its stack, or one whose Back goes somewhere of its own. */
export const BACK_ITEM = { key: "back", title: "Back", icon: "chevron.backward", iconOnly: true } as const satisfies BarItemSpec;
type SharedItem = typeof FEEDBACK_ITEM | typeof PREFERENCES_ITEM | typeof CRISIS_ITEM;

export function barItems<Action extends BarItemSpec>(o: {
  /** The screen's own path while it is in front (S-117: never a pushed page's). */
  path: string;
  /** The page has Back. */
  back: boolean;
  /** Y-03: false on a crisis protocol itself. */
  crisis: boolean;
  /** The page's own actions, in order (note, then star). */
  actions: readonly Action[];
  /** feedbackInHeader (content/feedback.ts): a tester build on the phone. */
  feedback: boolean;
}): (Action | SharedItem)[] {
  return [
    ...(o.back ? o.actions : []),
    ...(!o.back && o.feedback ? [FEEDBACK_ITEM] : []),
    ...(!o.back && headerPrefsOnRoot(o.path) ? [PREFERENCES_ITEM] : []),
    ...(o.crisis && headerCrisisOnRoot(o.path) ? [CRISIS_ITEM] : []),
  ];
}
