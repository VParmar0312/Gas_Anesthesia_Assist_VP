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
 */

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

export function createUndoDelete({
  setTimer,
  locked,
  onBackground,
  ms = UNDO_DELETE_MS,
}: UndoDeleteDeps) {
  const pending = new Map<string, Entry>();
  const listeners = new Set<() => void>();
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
        // The page keeps showing the toast until the write is done; a refused write brings the case back.
        void Promise.resolve()
          .then(commit)
          .catch(() => undefined)
          .finally(() => {
            if (pending.get(id) === entry) pending.delete(id);
            notify();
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
