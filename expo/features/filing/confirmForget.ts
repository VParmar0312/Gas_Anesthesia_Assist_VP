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
};

export const FORGET_TITLE = "Forget the ACGME pages?";
export const FORGET_MESSAGE =
  "Next time, Gas asks you to show it the case entry form and your case list again.";
export const FORGET_BUTTON = "Forget";

/**
 * Resolves true only when "Forget" is chosen while Gas is unlocked and has stayed in front since the alert opened.
 * The first answer settles it; a later press changes nothing.
 */
export function confirmForget({
  os,
  alert,
  confirm,
  locked,
  onBackground,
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
      alert(FORGET_TITLE, FORGET_MESSAGE, [
        { text: "Cancel", style: "cancel", onPress: () => settle(false) },
        {
          text: FORGET_BUTTON,
          style: "destructive",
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
  const yes = confirm(`${FORGET_TITLE} ${FORGET_MESSAGE}`) === true;
  return Promise.resolve(yes && !locked?.());
}
