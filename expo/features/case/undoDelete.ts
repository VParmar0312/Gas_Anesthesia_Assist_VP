/**
 * U2.7 (S-004): "Delete this case" with Undo instead of a question. Pure (no react-native import, like
 * confirmDelete.ts) so the test can inject the timer, the lock and the background; CaseHistory makes the one instance
 * the app uses, at module level, so a pending delete outlives the case page that started it (the OR tab can unmount it).
 *
 * The rules:
 * - Delete marks the case pending; the case page shows only "Case deleted." with Undo. Nothing is removed yet.
 * - After the window (about 6 s) the delete commits, unless Gas is locked or covered then: the case is kept.
 * - Undo during the window keeps the case. Undo while Gas is locked does nothing (the toast is under the lock cover).
 * - Delete pressed while Gas is locked does nothing.
 * - Gas going to the background during the window cancels the delete: the case stays, so nothing is lost unseen.
 * - S-139: a write the phone refuses brings the case back and tells the `onFailed` listeners why, after the case is
 *   back, so the page can say it was not deleted.
 */
import { NOT_SAVED } from "../../services/store";

export const UNDO_DELETE_MS = 6000;
export const DELETED_MESSAGE = "Case deleted.";

export type UndoDeleteDeps = {
  /** Runs fn once after ms; returns a cancel. */
  setTimer: (fn: () => void, ms: number) => () => void;
  /** True while Gas is locked or covered (lockedNow). */
  locked: () => boolean;
  /** Subscribes to Gas going to the background; returns the unsubscribe. */
  onBackground: (cb: () => void) => () => void;
  ms?: number;
};

type Entry = {
  /** "waiting" during the Undo window; "committing" while the store write runs. */
  state: "waiting" | "committing";
  cancelTimer: () => void;
  off: () => void;
};

/** S-139: the sentence for a refused delete, the same words the store keeps as its writeError (services/store.ts). */
export const refusedText = (e: unknown) =>
  e instanceof Error ? e.message : NOT_SAVED;

type FailedListener = (id: string, error: unknown) => void;

export function createUndoDelete({
  setTimer,
  locked,
  onBackground,
  ms = UNDO_DELETE_MS,
}: UndoDeleteDeps) {
  const pending = new Map<string, Entry>();
  const listeners = new Set<() => void>();
  const failedListeners = new Set<FailedListener>();
  let version = 0;
  const notify = () => {
    version++;
    listeners.forEach((l) => l());
  };
  const stopWatching = (e: Entry) => {
    e.cancelTimer();
    e.off();
  };
  /** Ends the window and keeps the case. Only a waiting delete can be called off. */
  const keep = (id: string) => {
    const e = pending.get(id);
    if (!e || e.state !== "waiting") return false;
    pending.delete(id);
    stopWatching(e);
    notify();
    return true;
  };
  return {
    /**
     * Marks the case pending and commits it after the window. Returns false (and does nothing) while Gas is locked or
     * when the case is already pending.
     */
    start(id: string, commit: () => unknown): boolean {
      if (locked() || pending.has(id)) return false;
      const entry: Entry = {
        state: "waiting",
        cancelTimer: () => {},
        off: () => {},
      };
      pending.set(id, entry);
      entry.off = onBackground(() => keep(id));
      entry.cancelTimer = setTimer(() => {
        if (pending.get(id) !== entry || entry.state !== "waiting") return;
        // A commit that finds Gas locked keeps the case.
        if (locked()) {
          keep(id);
          return;
        }
        entry.state = "committing";
        stopWatching(entry);
        notify();
        // The page keeps showing the toast until the write is done; a refused write brings the case back, and only
        // then are the failure listeners told (S-139), so the message lands on a page that shows the case again.
        const result: { refused: boolean; error?: unknown } = {
          refused: false,
        };
        void Promise.resolve()
          .then(commit)
          .catch((error: unknown) => {
            result.refused = true;
            result.error = error;
          })
          .finally(() => {
            if (pending.get(id) === entry) pending.delete(id);
            notify();
            if (result.refused)
              failedListeners.forEach((l) => l(id, result.error));
          });
      }, ms);
      notify();
      return true;
    },
    /** Keeps the case. Does nothing while Gas is locked, once the delete is being written, or when nothing is pending. */
    undo(id: string): boolean {
      if (locked()) return false;
      return keep(id);
    },
    /** True from Delete until the write is done: the page shows only the Undo toast. */
    isPending: (id: string) => pending.has(id),
    /** C2.4: the cases still inside the Undo window, the last deleted at the end. */
    waiting: () => [...pending].flatMap(([id, e]) => (e.state === "waiting" ? [id] : [])),
    /** True only inside the Undo window. */
    isWaiting: (id: string) => pending.get(id)?.state === "waiting",
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Changes whenever the pending set changes (for useSyncExternalStore). */
    snapshot: () => version,
    /**
     * S-139: told when a delete's write was refused, after the case is shown again. `refusedText(error)` is the
     * sentence to show. Returns the unsubscribe.
     */
    onFailed(listener: FailedListener): () => void {
      failedListeners.add(listener);
      return () => {
        failedListeners.delete(listener);
      };
    },
  };
}

export type UndoDelete = ReturnType<typeof createUndoDelete>;

/**
 * Whether the case page may navigate back once its delete is written. The page counts as left when it lost focus or
 * unmounted at any moment while its delete was pending (the Undo window and the write that follows). A page that was
 * left never navigates, even if it is in front again by then, so a screen opened over it during the window (the crisis
 * list from the header) is never popped. A page that stayed the focused screen throughout navigates back.
 */
export function createLeaveGuard() {
  let left = false;
  return {
    /** Nothing is pending (Undo, a kept case, or a finished write): the next delete starts with the page in view. */
    reset: () => {
      left = false;
    },
    /** The page blurred or unmounted. It counts only while this page's delete is pending. */
    leave: (pending: boolean) => {
      if (pending) left = true;
    },
    /** Called from the delete's commit: navigate only if the page never left and is the focused screen now. */
    mayNavigate: (focusedNow: boolean) => !left && focusedNow,
  };
}
