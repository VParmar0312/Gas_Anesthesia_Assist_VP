/**
 * S-075: "Delete this case" asks first. Pure (no react-native import) so the test can inject fakes; CasePage passes
 * Platform.OS, Alert.alert and the browser's confirm.
 *
 * The iOS alert is a native modal that the lock cover may not hide (B-14b), so its words are generic: no procedure,
 * attending or note text ever goes into the title or the message.
 */

export type ConfirmButton = {
  text: string;
  style: "cancel" | "destructive";
  onPress?: () => void;
};

export type ConfirmDeleteDeps = {
  /** Platform.OS. */
  os: string;
  /** Alert.alert. */
  alert: (title: string, message: string, buttons: ConfirmButton[]) => void;
  /** The browser's confirm(); absent on native. */
  confirm?: (message: string) => boolean;
};

export const DELETE_TITLE = "Delete this case?";
export const DELETE_MESSAGE = "This cannot be undone.";

/** Resolves true only when "Delete" is chosen. */
export function confirmDelete({
  os,
  alert,
  confirm,
}: ConfirmDeleteDeps): Promise<boolean> {
  // A native platform with no confirm() (Android) also gets the alert rather than deleting unasked.
  if (os === "ios" || typeof confirm !== "function")
    return new Promise((resolve) =>
      alert(DELETE_TITLE, DELETE_MESSAGE, [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: "Delete", style: "destructive", onPress: () => resolve(true) },
      ]),
    );
  return Promise.resolve(confirm(`${DELETE_TITLE} ${DELETE_MESSAGE}`) === true);
}

/** The browser's confirm(), bound to its window, or undefined where there is none (native). */
export function browserConfirm(
  scope: { confirm?: unknown } = globalThis as { confirm?: unknown },
): ((message: string) => boolean) | undefined {
  const ask = scope.confirm;
  if (typeof ask !== "function") return undefined;
  return (message) => Boolean(ask.call(scope, message));
}
