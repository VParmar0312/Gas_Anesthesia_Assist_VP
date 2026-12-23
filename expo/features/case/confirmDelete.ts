/**
 * S-075: "Delete this case" asks first. Pure (no react-native import) so the test can inject fakes; CasePage passes
 * Platform.OS, Alert.alert and the browser's confirm.
 *
 * The iOS alert is a native modal that the lock cover may not hide (B-14b), so its words are generic: no procedure,
 * attending or note text ever goes into the title or the message.
 */

export type ConfirmButton = {
  text: string;
  style?: "cancel" | "destructive";
  onPress?: () => void;
};

export type ConfirmDeleteDeps = {
  /** Platform.OS. */
  os: string;
  /** Alert.alert. */
  alert: (title: string, message: string, buttons: ConfirmButton[]) => void;
  /** The browser's confirm(); absent on native. */
  confirm?: (message: string) => boolean;
  /**
   * S-111: true while Gas is locked or covered. Read when Delete is pressed: the alert is a native window that can
   * stay up after the lock engages, so a press then deletes nothing.
   */
  locked?: () => boolean;
  /**
   * S-111: subscribes to Gas going to the background and returns the unsubscribe. Leaving Gas while the alert is open
   * answers it "no", so a Delete pressed on return deletes nothing.
   */
  onBackground?: (cb: () => void) => () => void;
};

export const DELETE_TITLE = "Delete this case?";
export const DELETE_MESSAGE = "This cannot be undone.";

/**
 * Resolves true only when "Delete" is chosen while Gas is unlocked and has stayed in front since the alert opened.
 * The first answer settles it; a later press changes nothing.
 */
export function confirmDelete({
  os,
  alert,
  confirm,
  locked,
  onBackground,
}: ConfirmDeleteDeps): Promise<boolean> {
  // A native platform with no confirm() (Android) also gets the alert rather than deleting unasked.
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
      alert(DELETE_TITLE, DELETE_MESSAGE, [
        { text: "Cancel", style: "cancel", onPress: () => settle(false) },
        {
          text: "Delete",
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
  const yes = confirm(`${DELETE_TITLE} ${DELETE_MESSAGE}`) === true;
  return Promise.resolve(yes && !locked?.());
}

/** The browser's confirm(), bound to its window, or undefined where there is none (native). */
export function browserConfirm(
  scope: { confirm?: unknown } = globalThis as { confirm?: unknown },
): ((message: string) => boolean) | undefined {
  const ask = scope.confirm;
  if (typeof ask !== "function") return undefined;
  return (message) => Boolean(ask.call(scope, message));
}
