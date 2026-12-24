/**
 * U3.4 (S-058): "Forget the ACGME pages Gas learned" asks first, in the shape of features/case/confirmDelete.ts. Pure
 * (no react-native import) so the test can inject fakes; the filing screen passes Platform.OS, Alert.alert, the
 * browser's confirm, the lock and Gas going to the background.
 *
 * The iOS alert is a native modal that the lock cover may not hide (B-14b), so its words are generic: no case label,
 * procedure, site or attending ever goes into the title or the message.
 */
import type { ConfirmButton } from "../case/confirmDelete";

export { browserConfirm } from "../case/confirmDelete";

export type ConfirmForgetDeps = {
  /** Platform.OS. */
  os: string;
  /** Alert.alert. */
  alert: (title: string, message: string, buttons: ConfirmButton[]) => void;
  /** The browser's confirm(); absent on native. */
  confirm?: (message: string) => boolean;
  /** True while Gas is locked or covered, read when Forget is pressed: a press then forgets nothing. */
  locked?: () => boolean;
  /** Subscribes to Gas going to the background and returns the unsubscribe; leaving Gas answers "no". */
  onBackground?: (cb: () => void) => () => void;
  /** S-238: another question asked the same way. Its words go in the same alert, so they never name a case (B-14b). */
  words?: { title: string; message: string; button: string; plain?: true };
};

export const FORGET_TITLE = "Forget the ACGME pages?";
export const FORGET_MESSAGE =
  "Next time, Gas asks you to show it the case entry form and your case list again.";
export const FORGET_BUTTON = "Forget";

/** S-238: asked before a held case is let go when Gas has read no list page without it. */
export const NOT_ON_LIST = {
  title: "Did you check your ACGME list?",
  message: "Gas has not read it. If the case is already there, filing it again makes a second entry.",
  button: "Not on ACGME",
  plain: true,
} as const;

/** S-494: asked each time before a case Gas submitted is let go. */
export const NEVER_ARRIVED = {
  title: "Is it on no page of your ACGME list?",
  message: "Gas pressed Submit for it, and ACGME can take a while to show a case. If it is there, filing it again makes a second entry.",
  button: "Not on ACGME",
  plain: true,
} as const;

/** S-697: asked before a held case that ACGME's list showed once, and no longer shows, is let go. */
export const GONE_FROM_LIST = {
  title: "Was its entry deleted on ACGME?",
  message: "Your list showed this case before. If it is still on any page of it, filing it again makes a second entry.",
  button: "Not on ACGME",
  plain: true,
} as const;

/** S-360. */
export const FORGET_SPELLINGS = {
  title: "Forget remembered spellings?",
  message: "Gas will no longer put ACGME's words in place of yours. Cases that already have them stay as they are. Preferences and checklists you saved under your own words may no longer open on those cases.",
  button: "Forget",
} as const;

/**
 * Resolves true only when its button is chosen while Gas is unlocked and has stayed in front since the alert opened.
 * The first answer settles it; a later press changes nothing.
 */
export function confirmForget({
  os,
  alert,
  confirm,
  locked,
  onBackground,
  words = { title: FORGET_TITLE, message: FORGET_MESSAGE, button: FORGET_BUTTON },
}: ConfirmForgetDeps): Promise<boolean> {
  if (os === "ios" || typeof confirm !== "function")
    return new Promise((resolve) => {
      let settled = false;
      let off: (() => void) | undefined;
      const settle = (yes: boolean) => {
        if (settled) return;
        settled = true;
        off?.();
        off = undefined;
        resolve(yes);
      };
      alert(words.title, words.message, [
        { text: "Cancel", style: "cancel", onPress: () => settle(false) },
        {
          text: words.button,
          ...(words.plain ? {} : { style: "destructive" as const }),
          onPress: () => settle(locked?.() ? false : true),
        },
      ]);
      // Subscribed after the alert opens; a fake alert that answers at once has already settled.
      if (!settled && onBackground) {
        off = onBackground(() => settle(false));
        if (settled) {
          off();
          off = undefined;
        }
      }
    });
  const yes = confirm(`${words.title} ${words.message}`) === true;
  return Promise.resolve(yes && !locked?.());
}
